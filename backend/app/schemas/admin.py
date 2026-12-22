from decimal import Decimal

from pydantic import BaseModel


class AdminReportRead(BaseModel):
    total_customers: int
    active_customers: int
    total_farmers: int
    active_farmers: int
    total_products: int
    active_products: int
    total_orders: int
    delivered_orders: int
    delivered_order_subtotal: Decimal
    orders_by_status: dict[str, int]
