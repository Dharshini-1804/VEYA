from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.catalog import Product
from app.models.orders import Order, OrderItem


def deduct_order_inventory(db: Session, order: Order) -> None:
    quantities = db.execute(
        select(OrderItem.product_id, func.sum(OrderItem.quantity))
        .where(OrderItem.order_id == order.id)
        .group_by(OrderItem.product_id)
    ).all()
    reserved_by_product = {
        product_id: int(quantity) for product_id, quantity in quantities
    }

    locked_products: dict[UUID, Product] = {}
    for product_id in sorted(reserved_by_product, key=str):
        product = db.scalar(
            select(Product)
            .where(Product.id == product_id)
            .with_for_update()
        )
        if product is None or product.available_quantity < reserved_by_product[product_id]:
            raise HTTPException(
                status_code=409,
                detail="Available stock no longer covers this order.",
            )
        locked_products[product_id] = product

    for product_id, quantity in reserved_by_product.items():
        locked_products[product_id].available_quantity -= quantity
