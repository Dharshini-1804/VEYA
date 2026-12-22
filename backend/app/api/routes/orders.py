from collections import defaultdict
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_roles
from app.db.session import get_db
from app.models.catalog import CartItem, Product
from app.models.enums import ORDER_RESERVATION_STATUSES, OrderStatus, UserRole
from app.models.orders import Order, OrderItem, Review
from app.models.user import FarmerProfile, User
from app.schemas.orders import (
    CheckoutRequest,
    CheckoutResponse,
    OrderItemRead,
    OrderRead,
    OrderStatusUpdate,
    ReviewCreate,
    ReviewRead,
)
from app.services.order_inventory import deduct_order_inventory

router = APIRouter(tags=["orders"])

payment_notice = (
    "Payment processing is not configured. These orders remain awaiting payment; "
    "stock is reserved until cancellation. No payment was taken and no farmer was notified."
)


def build_order_responses(
    db: Session,
    orders: list[Order],
) -> list[OrderRead]:
    if not orders:
        return []

    order_ids = [order.id for order in orders]
    items = db.scalars(
        select(OrderItem)
        .where(OrderItem.order_id.in_(order_ids))
        .order_by(OrderItem.product_name)
    ).all()
    items_by_order: dict[UUID, list[OrderItemRead]] = defaultdict(list)
    for item in items:
        items_by_order[item.order_id].append(
            OrderItemRead(
                product_id=item.product_id,
                product_name=item.product_name,
                farm_name=item.farm_name,
                quantity=item.quantity,
                unit=item.unit,
                unit_price=item.unit_price,
            )
        )

    return [
        OrderRead(
            id=order.id,
            farmer_id=order.farmer_id,
            status=order.status,
            payment_status=order.payment_status,
            subtotal=order.subtotal,
            delivery_address=order.delivery_address,
            delivery_city=order.delivery_city,
            delivery_postal_code=order.delivery_postal_code,
            created_at=order.created_at,
            items=items_by_order[order.id],
        )
        for order in orders
    ]


def get_order_for_user(
    db: Session,
    order_id: UUID,
    user: User,
) -> Order:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    if user.role is UserRole.CUSTOMER and order.customer_id != user.id:
        raise HTTPException(status_code=404, detail="Order not found.")
    if user.role is UserRole.FARMER and order.farmer_id != user.id:
        raise HTTPException(status_code=404, detail="Order not found.")
    return order


@router.post(
    "/orders/checkout",
    response_model=CheckoutResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_checkout_orders(
    payload: CheckoutRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> CheckoutResponse:
    rows = db.execute(
        select(CartItem, Product, FarmerProfile, User)
        .join(Product, CartItem.product_id == Product.id)
        .join(FarmerProfile, Product.farmer_id == FarmerProfile.user_id)
        .join(User, Product.farmer_id == User.id)
        .where(CartItem.customer_id == current_user.id)
        .with_for_update()
    ).all()
    if not rows:
        raise HTTPException(status_code=409, detail="Your cart is empty.")

    pending_reservations = db.execute(
        select(OrderItem.product_id, func.sum(OrderItem.quantity))
        .join(Order, OrderItem.order_id == Order.id)
        .where(Order.status.in_(ORDER_RESERVATION_STATUSES))
        .group_by(OrderItem.product_id)
    ).all()
    reserved_by_product = {
        product_id: int(quantity) for product_id, quantity in pending_reservations
    }

    products_by_farmer: dict[
        UUID, list[tuple[CartItem, Product, FarmerProfile]]
    ] = defaultdict(list)
    for cart_item, product, farmer_profile, farmer_user in rows:
        if not product.is_active:
            raise HTTPException(
                status_code=409,
                detail=f"{product.name} is no longer available.",
            )
        if not farmer_user.is_active:
            raise HTTPException(
                status_code=409,
                detail=f"{farmer_profile.farm_name} is currently unavailable.",
            )
        reserved_quantity = reserved_by_product.get(product.id, 0)
        if cart_item.quantity + reserved_quantity > product.available_quantity:
            raise HTTPException(
                status_code=409,
                detail=f"Requested quantity for {product.name} is no longer available.",
            )
        products_by_farmer[product.farmer_id].append(
            (cart_item, product, farmer_profile)
        )

    created_orders: list[Order] = []
    for farmer_id, farmer_rows in products_by_farmer.items():
        subtotal = sum(
            (
                Decimal(product.price) * cart_item.quantity
                for cart_item, product, _ in farmer_rows
            ),
            start=Decimal("0.00"),
        )
        order = Order(
            customer_id=current_user.id,
            farmer_id=farmer_id,
            status=OrderStatus.AWAITING_PAYMENT,
            payment_status="not_processed",
            subtotal=subtotal,
            delivery_address=payload.address.strip(),
            delivery_city=payload.city.strip(),
            delivery_postal_code=payload.postal_code.strip(),
        )
        db.add(order)
        db.flush()
        for cart_item, product, farmer_profile in farmer_rows:
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    product_name=product.name,
                    farm_name=farmer_profile.farm_name,
                    quantity=cart_item.quantity,
                    unit=product.unit,
                    unit_price=product.price,
                )
            )
        created_orders.append(order)

    db.execute(
        CartItem.__table__.delete().where(CartItem.customer_id == current_user.id)
    )
    db.commit()
    for order in created_orders:
        db.refresh(order)

    return CheckoutResponse(
        orders=build_order_responses(db, created_orders),
        payment_notice=payment_notice,
    )


@router.get("/orders", response_model=list[OrderRead])
def list_customer_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> list[OrderRead]:
    orders = list(
        db.scalars(
            select(Order)
            .where(Order.customer_id == current_user.id)
            .order_by(Order.created_at.desc())
        ).all()
    )
    return build_order_responses(db, orders)


@router.post("/orders/{order_id}/cancel", response_model=OrderRead)
def cancel_customer_order(
    order_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> OrderRead:
    order = get_order_for_user(db, order_id, current_user)
    if order.status not in (OrderStatus.AWAITING_PAYMENT, OrderStatus.PLACED):
        raise HTTPException(
            status_code=409,
            detail="This order can no longer be cancelled by the customer.",
        )
    order.status = OrderStatus.CANCELLED
    db.commit()
    db.refresh(order)
    return build_order_responses(db, [order])[0]


@router.get("/farmer/orders", response_model=list[OrderRead])
def list_farmer_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.FARMER)),
) -> list[OrderRead]:
    orders = list(
        db.scalars(
            select(Order)
            .where(Order.farmer_id == current_user.id)
            .order_by(Order.created_at.desc())
        ).all()
    )
    return build_order_responses(db, orders)


@router.patch("/farmer/orders/{order_id}/status", response_model=OrderRead)
def update_farmer_order_status(
    order_id: UUID,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.FARMER)),
) -> OrderRead:
    order = get_order_for_user(db, order_id, current_user)
    allowed_transitions: dict[OrderStatus, set[OrderStatus]] = {
        OrderStatus.PLACED: {OrderStatus.ACCEPTED, OrderStatus.REJECTED},
        OrderStatus.ACCEPTED: {OrderStatus.PREPARING},
        OrderStatus.PREPARING: {OrderStatus.READY},
        OrderStatus.READY: {OrderStatus.DELIVERED},
    }
    if payload.status not in allowed_transitions.get(order.status, set()):
        raise HTTPException(
            status_code=409,
            detail="The requested order status transition is not allowed.",
        )
    if (
        payload.status is OrderStatus.DELIVERED
        and order.payment_status != "paid"
    ):
        raise HTTPException(
            status_code=409,
            detail="An order cannot be delivered before payment is confirmed.",
        )
    if payload.status is OrderStatus.DELIVERED:
        deduct_order_inventory(db, order)

    order.status = payload.status
    db.commit()
    db.refresh(order)
    return build_order_responses(db, [order])[0]


@router.post(
    "/reviews",
    response_model=ReviewRead,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> Review:
    order = db.get(Order, payload.order_id)
    if order is None or order.customer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order.status is not OrderStatus.DELIVERED:
        raise HTTPException(
            status_code=409,
            detail="Reviews are available after an order is delivered.",
        )

    purchased_item = db.scalar(
        select(OrderItem).where(
            OrderItem.order_id == order.id,
            OrderItem.product_id == payload.product_id,
        )
    )
    if purchased_item is None:
        raise HTTPException(
            status_code=422,
            detail="This product was not included in the selected order.",
        )

    review = Review(
        order_id=order.id,
        customer_id=current_user.id,
        product_id=payload.product_id,
        rating=payload.rating,
        comment=payload.comment.strip(),
    )
    db.add(review)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        sqlite_unique_error = (
            "UNIQUE constraint failed: reviews.customer_id, reviews.product_id"
        )
        constraint_name = getattr(getattr(error.orig, "diag", None), "constraint_name", None)
        if (
            constraint_name == "uq_review_customer_product"
            or sqlite_unique_error in str(error.orig)
        ):
            raise HTTPException(
                status_code=409,
                detail="You have already reviewed this product.",
            ) from None
        raise
    db.refresh(review)
    return review
