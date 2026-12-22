from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import OrderStatus


class CheckoutRequest(BaseModel):
    address: str = Field(min_length=4, max_length=240)
    city: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=4, max_length=20)

    @field_validator("address", "city", "postal_code", mode="before")
    @classmethod
    def trim_delivery_fields(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value


class OrderItemRead(BaseModel):
    product_id: UUID
    product_name: str
    farm_name: str
    quantity: int
    unit: str
    unit_price: Decimal


class OrderRead(BaseModel):
    id: UUID
    farmer_id: UUID
    status: OrderStatus
    payment_status: str
    subtotal: Decimal
    delivery_address: str
    delivery_city: str
    delivery_postal_code: str
    created_at: datetime
    items: list[OrderItemRead]

class CheckoutResponse(BaseModel):
    orders: list[OrderRead]
    payment_notice: str


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class ReviewCreate(BaseModel):
    order_id: UUID
    product_id: UUID
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)


class ReviewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_id: UUID
    product_id: UUID
    rating: int
    comment: str
    created_at: datetime
