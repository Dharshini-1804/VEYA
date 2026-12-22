from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.db.session import get_db
from app.models.catalog import Product
from app.models.enums import OrderStatus, UserRole
from app.models.orders import Order
from app.models.user import User
from app.schemas.admin import AdminReportRead
from app.schemas.auth import AdminUserRead, UserActivationUpdate
from app.schemas.catalog import ProductRead
from app.schemas.orders import OrderRead, OrderStatusUpdate
from app.api.routes.catalog import get_product_with_details, product_response
from app.api.routes.orders import build_order_responses
from app.services.inventory import available_quantities
from app.services.order_inventory import deduct_order_inventory

router = APIRouter(prefix="/admin", tags=["administration"])


@router.get("/users", response_model=list[AdminUserRead])
def list_users(
    role: UserRole | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> list[User]:
    statement = select(User).order_by(User.created_at.desc())
    if role is not None:
        statement = statement.where(User.role == role)
    return list(db.scalars(statement).all())


@router.patch("/users/{user_id}/active", response_model=AdminUserRead)
def set_user_active(
    user_id: UUID,
    payload: UserActivationUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(UserRole.ADMIN)),
) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.id == current_admin.id and not payload.is_active:
        raise HTTPException(
            status_code=409,
            detail="An administrator cannot disable their own account.",
        )
    user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return user


@router.get("/products", response_model=list[ProductRead])
def list_all_products(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> list[ProductRead]:
    results = db.scalars(
        select(Product).order_by(Product.created_at.desc())
    ).all()
    stock_by_product = available_quantities(db, results)
    response: list[ProductRead] = []
    for product in results:
        details = get_product_with_details(
            db,
            product.id,
            active_only=False,
            farmer_active_only=False,
        )
        if details is not None:
            response.append(
                product_response(
                    *details,
                    available_stock=stock_by_product[product.id],
                )
            )
    return response


@router.get("/orders", response_model=list[OrderRead])
def list_all_orders(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> list[OrderRead]:
    statement = select(Order).order_by(Order.created_at.desc())
    if status_filter is not None:
        statement = statement.where(Order.status == status_filter)
    orders = list(db.scalars(statement).all())
    return build_order_responses(db, orders)


@router.patch("/orders/{order_id}/status", response_model=OrderRead)
def set_order_status(
    order_id: UUID,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> OrderRead:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")
    allowed_transitions: dict[OrderStatus, set[OrderStatus]] = {
        OrderStatus.AWAITING_PAYMENT: {OrderStatus.CANCELLED},
        OrderStatus.PLACED: {OrderStatus.ACCEPTED, OrderStatus.REJECTED, OrderStatus.CANCELLED},
        OrderStatus.ACCEPTED: {OrderStatus.PREPARING, OrderStatus.CANCELLED},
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


@router.get("/reports", response_model=AdminReportRead)
def read_admin_reports(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> AdminReportRead:
    customer_counts = db.execute(
        select(
            func.count(User.id),
            func.coalesce(
                func.sum(case((User.is_active.is_(True), 1), else_=0)),
                0,
            ),
        )
        .where(User.role == UserRole.CUSTOMER)
    ).one()
    farmer_counts = db.execute(
        select(
            func.count(User.id),
            func.coalesce(
                func.sum(case((User.is_active.is_(True), 1), else_=0)),
                0,
            ),
        )
        .where(User.role == UserRole.FARMER)
    ).one()
    total_products = db.execute(
        select(func.count(Product.id))
    ).scalar_one()
    active_product_count = db.execute(
        select(func.count(Product.id))
        .join(User, Product.farmer_id == User.id)
        .where(Product.is_active.is_(True), User.is_active.is_(True))
    ).scalar_one()
    order_counts = db.execute(
        select(func.count(Order.id)).select_from(Order)
    ).scalar_one()
    delivered_count = db.execute(
        select(func.count(Order.id))
        .where(Order.status == OrderStatus.DELIVERED)
    ).scalar_one()
    delivered_subtotal = db.execute(
        select(func.coalesce(func.sum(Order.subtotal), Decimal("0.00")))
        .where(Order.status == OrderStatus.DELIVERED)
    ).scalar_one()
    status_counts = db.execute(
        select(Order.status, func.count(Order.id)).group_by(Order.status)
    ).all()

    return AdminReportRead(
        total_customers=customer_counts[0],
        active_customers=customer_counts[1] or 0,
        total_farmers=farmer_counts[0],
        active_farmers=farmer_counts[1] or 0,
        total_products=total_products,
        active_products=active_product_count,
        total_orders=order_counts,
        delivered_orders=delivered_count,
        delivered_order_subtotal=delivered_subtotal or Decimal("0.00"),
        orders_by_status={status.value: count for status, count in status_counts},
    )
