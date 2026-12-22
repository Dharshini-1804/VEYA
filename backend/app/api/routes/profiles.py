from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.user import CustomerProfile, User
from app.schemas.auth import CustomerProfileRead, CustomerProfileUpdate

router = APIRouter(prefix="/customer/profile", tags=["profiles"])


@router.get("", response_model=CustomerProfileRead)
def read_customer_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> CustomerProfile:
    profile = db.get(CustomerProfile, current_user.id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Customer profile not found.")
    return profile


@router.put("", response_model=CustomerProfileRead)
def update_customer_profile(
    payload: CustomerProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> CustomerProfile:
    profile = db.get(CustomerProfile, current_user.id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Customer profile not found.")

    values = payload.model_dump(exclude_unset=True)
    if any(value is None for value in values.values()):
        raise HTTPException(
            status_code=422,
            detail="Profile fields cannot be set to null.",
        )
    for key, value in values.items():
        setattr(profile, key, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(profile)
    return profile
