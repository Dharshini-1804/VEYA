from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.db.session import get_db
from app.models.catalog import CartItem, Category, Product, WishlistItem
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.catalog import CartItemUpdate, CartLineRead, WishlistItemRead, CategoryRead
from app.services.inventory import available_quantities, available_quantity

router = APIRouter(tags=["shopping"])


@router.get("/cart", response_model=list[CartLineRead])
def read_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> list[CartLineRead]:
    rows = list(db.execute(
        select(CartItem, Product, Category, User)
        .join(Product, CartItem.product_id == Product.id)
        .join(Category, Product.category_id == Category.id)
        .join(User, Product.farmer_id == User.id)
        .where(CartItem.customer_id == current_user.id)
        .order_by(CartItem.updated_at.desc())
    ))
    stock_by_product = available_quantities(
        db,
        (product for _, product, _, _ in rows),
    )
    return [
        CartLineRead(
            product_id=item.product_id,
            name=product.name,
            category=CategoryRead.model_validate(category),
            price=product.price,
            unit=product.unit,
            quantity=item.quantity,
            available_quantity=stock_by_product[product.id],
            subtotal=Decimal(product.price) * item.quantity,
            photo_url=product.photo_url,
            is_active=product.is_active and farmer.is_active,
        )
        for item, product, category, farmer in rows
    ]


@router.put("/cart/items/{product_id}", response_model=CartLineRead)
def set_cart_item(
    product_id: UUID,
    payload: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> CartLineRead:
    product_row = db.execute(
        select(Product, User)
        .join(User, Product.farmer_id == User.id)
        .where(Product.id == product_id)
        .with_for_update()
    ).first()
    if product_row is None:
        raise HTTPException(status_code=404, detail="Product is not available.")
    product, farmer = product_row
    if not product.is_active or not farmer.is_active:
        raise HTTPException(status_code=404, detail="Product is not available.")
    stock_available = available_quantity(db, product)
    if payload.quantity > stock_available:
        raise HTTPException(
            status_code=409,
            detail="Requested quantity exceeds current available stock.",
        )

    item = db.scalar(
        select(CartItem).where(
            CartItem.customer_id == current_user.id,
            CartItem.product_id == product_id,
        )
    )
    if item is None:
        item = CartItem(
            customer_id=current_user.id,
            product_id=product_id,
            quantity=payload.quantity,
        )
        db.add(item)
    else:
        item.quantity = payload.quantity

    db.commit()
    db.refresh(item)
    category = db.get(Category, product.category_id)
    if category is None:
        raise HTTPException(status_code=500, detail="Product category is unavailable.")

    return CartLineRead(
        product_id=product.id,
        name=product.name,
        category=CategoryRead.model_validate(category),
        price=product.price,
        unit=product.unit,
        quantity=item.quantity,
        available_quantity=stock_available,
        subtotal=Decimal(product.price) * item.quantity,
        photo_url=product.photo_url,
        is_active=product.is_active,
    )


@router.delete(
    "/cart/items/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_cart_item(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> Response:
    item = db.scalar(
        select(CartItem).where(
            CartItem.customer_id == current_user.id,
            CartItem.product_id == product_id,
        )
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Cart item not found.")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/wishlist", response_model=list[WishlistItemRead])
def read_wishlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> list[WishlistItemRead]:
    rows = list(db.execute(
        select(WishlistItem, Product, Category, User)
        .join(Product, WishlistItem.product_id == Product.id)
        .join(Category, Product.category_id == Category.id)
        .join(User, Product.farmer_id == User.id)
        .where(WishlistItem.customer_id == current_user.id)
        .order_by(WishlistItem.created_at.desc())
    ))
    stock_by_product = available_quantities(
        db,
        (product for _, product, _, _ in rows),
    )
    return [
        WishlistItemRead(
            product_id=item.product_id,
            name=product.name,
            category=CategoryRead.model_validate(category),
            price=product.price,
            unit=product.unit,
            available_quantity=stock_by_product[product.id],
            photo_url=product.photo_url,
            is_active=product.is_active and farmer.is_active,
        )
        for item, product, category, farmer in rows
    ]


@router.put(
    "/wishlist/{product_id}",
    response_model=WishlistItemRead,
    status_code=status.HTTP_200_OK,
)
def save_wishlist_item(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> WishlistItemRead:
    product_row = db.execute(
        select(Product, User)
        .join(User, Product.farmer_id == User.id)
        .where(Product.id == product_id)
    ).first()
    if product_row is None:
        raise HTTPException(status_code=404, detail="Product is not available.")
    product, farmer = product_row
    if not product.is_active or not farmer.is_active:
        raise HTTPException(status_code=404, detail="Product is not available.")
    stock_available = available_quantity(db, product)

    item = db.scalar(
        select(WishlistItem).where(
            WishlistItem.customer_id == current_user.id,
            WishlistItem.product_id == product_id,
        )
    )
    if item is None:
        db.add(WishlistItem(customer_id=current_user.id, product_id=product_id))
        db.commit()

    category = db.get(Category, product.category_id)
    if category is None:
        raise HTTPException(status_code=500, detail="Product category is unavailable.")
    return WishlistItemRead(
        product_id=product.id,
        name=product.name,
        category=CategoryRead.model_validate(category),
        price=product.price,
        unit=product.unit,
        available_quantity=stock_available,
        photo_url=product.photo_url,
        is_active=product.is_active,
    )


@router.delete(
    "/wishlist/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_wishlist_item(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> Response:
    item = db.scalar(
        select(WishlistItem).where(
            WishlistItem.customer_id == current_user.id,
            WishlistItem.product_id == product_id,
        )
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Wishlist item not found.")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
