from collections.abc import Iterable
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.catalog import Product
from app.models.enums import ORDER_RESERVATION_STATUSES
from app.models.orders import Order, OrderItem


def available_quantities(
    db: Session,
    products: Iterable[Product],
) -> dict[UUID, int]:
    product_list = list(products)
    if not product_list:
        return {}

    product_ids = [product.id for product in product_list]
    reserved_rows = db.execute(
        select(OrderItem.product_id, func.sum(OrderItem.quantity))
        .join(Order, OrderItem.order_id == Order.id)
        .where(
            OrderItem.product_id.in_(product_ids),
            Order.status.in_(ORDER_RESERVATION_STATUSES),
        )
        .group_by(OrderItem.product_id)
    ).all()
    reserved_by_product = {
        product_id: int(quantity) for product_id, quantity in reserved_rows
    }

    return {
        product.id: max(
            product.available_quantity - reserved_by_product.get(product.id, 0),
            0,
        )
        for product in product_list
    }


def available_quantity(db: Session, product: Product) -> int:
    return available_quantities(db, [product])[product.id]
