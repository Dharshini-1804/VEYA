from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, field_validator


class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category_slug: str = Field(min_length=1, max_length=40)
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    unit: str = Field(min_length=1, max_length=30)
    available_quantity: int = Field(ge=0, le=1_000_000)
    location: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=1000)
    photo_url: AnyHttpUrl | None = None

    @field_validator("name", "category_slug", "unit", "location", mode="before")
    @classmethod
    def trim_listing_fields(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    category_slug: str | None = Field(default=None, min_length=1, max_length=40)
    price: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    unit: str | None = Field(default=None, min_length=1, max_length=30)
    available_quantity: int | None = Field(default=None, ge=0, le=1_000_000)
    location: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    photo_url: AnyHttpUrl | None = None
    is_active: bool | None = None

    @field_validator(
        "name",
        "category_slug",
        "unit",
        "location",
        mode="before",
    )
    @classmethod
    def trim_optional_listing_fields(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value


class ProductRead(BaseModel):
    id: UUID
    farmer_id: UUID
    name: str
    slug: str
    category: CategoryRead
    price: Decimal
    unit: str
    available_quantity: int
    location: str
    description: str
    photo_url: str | None
    is_active: bool
    created_at: datetime


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=1000)


class CartLineRead(BaseModel):
    product_id: UUID
    name: str
    category: CategoryRead
    price: Decimal
    unit: str
    quantity: int
    available_quantity: int
    subtotal: Decimal
    photo_url: str | None
    is_active: bool


class WishlistItemRead(BaseModel):
    product_id: UUID
    name: str
    category: CategoryRead
    price: Decimal
    unit: str
    available_quantity: int
    photo_url: str | None
    is_active: bool

