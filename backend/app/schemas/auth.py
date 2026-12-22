from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

from app.models.enums import UserRole


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["customer", "farmer"]
    phone: str | None = Field(default=None, max_length=30)
    farm_name: str | None = Field(default=None, min_length=2, max_length=120)
    farm_location: str | None = Field(default=None, min_length=2, max_length=160)

    @field_validator("full_name", "farm_name", "farm_location", mode="before")
    @classmethod
    def trim_names_and_locations(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def farmer_profile_required(self) -> "RegisterRequest":
        if self.role == "farmer" and not self.farm_name:
            raise ValueError("Farm name is required for farmer registration.")
        if self.role == "farmer" and not self.farm_location:
            raise ValueError("Farm location is required for farmer registration.")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    role: UserRole
    is_active: bool


class AdminUserRead(UserRead):
    created_at: datetime


class UserActivationUpdate(BaseModel):
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserRead


class CustomerProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name: str
    phone: str | None
    address: str | None
    city: str | None
    postal_code: str | None


class CustomerProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=240)
    city: str | None = Field(default=None, max_length=100)
    postal_code: str | None = Field(default=None, max_length=20)

    @field_validator("full_name", "phone", "address", "city", "postal_code", mode="before")
    @classmethod
    def trim_profile_fields(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value


class FarmerProfileRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    farm_name: str
    location: str
    phone: str | None


class FarmerProfileUpdate(BaseModel):
    farm_name: str = Field(min_length=2, max_length=120)
    location: str = Field(min_length=2, max_length=160)
    phone: str | None = Field(default=None, max_length=30)

    @field_validator("farm_name", "location", "phone", mode="before")
    @classmethod
    def trim_farmer_fields(cls, value: Any) -> Any:
        return value.strip() if isinstance(value, str) else value

