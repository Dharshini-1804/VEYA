from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.demand_forecast import forecast_product_demand
from app.ai.fair_price import estimate_fair_price
from app.ai.farmer_recommendations import recommend_farmers
from app.ai.surplus_detection import detect_surplus
from app.api.dependencies import require_roles
from app.db.session import get_db
from app.models.catalog import Product
from app.models.enums import UserRole
from app.models.user import CustomerProfile, User
from app.schemas.ai import (
    DemandForecastRead,
    FairPriceRead,
    FarmerRecommendationsRead,
    SurplusDetectionRead,
)

router = APIRouter(tags=["decision support"])


@router.get("/farmer/ai/fair-price", response_model=FairPriceRead)
def read_fair_price_estimate(
    category_slug: str = Query(min_length=1, max_length=40),
    unit: str = Query(min_length=1, max_length=30),
    location: str | None = Query(default=None, max_length=160),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.FARMER)),
) -> FairPriceRead:
    try:
        return estimate_fair_price(
            db,
            category_slug=category_slug.strip(),
            unit=unit.strip(),
            location=location.strip() if location else None,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from None


@router.get("/farmer/ai/demand-forecast", response_model=DemandForecastRead)
def read_demand_forecast(
    product_id: UUID,
    forecast_days: int = Query(default=7, ge=1, le=14),
    db: Session = Depends(get_db),
    current_farmer: User = Depends(require_roles(UserRole.FARMER)),
) -> DemandForecastRead:
    product = db.scalar(
        select(Product).where(
            Product.id == product_id,
            Product.farmer_id == current_farmer.id,
        )
    )
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found.")
    return forecast_product_demand(
        db,
        product,
        forecast_days=forecast_days,
    )


@router.get("/farmer/ai/surplus-detection", response_model=SurplusDetectionRead)
def read_surplus_detection(
    db: Session = Depends(get_db),
    current_farmer: User = Depends(require_roles(UserRole.FARMER)),
) -> SurplusDetectionRead:
    return detect_surplus(db, farmer_id=current_farmer.id)


@router.get(
    "/customer/recommendations",
    response_model=FarmerRecommendationsRead,
)
def read_farmer_recommendations(
    category_slug: str = Query(min_length=1, max_length=40),
    unit: str | None = Query(default=None, max_length=30),
    location: str | None = Query(default=None, max_length=160),
    db: Session = Depends(get_db),
    current_customer: User = Depends(require_roles(UserRole.CUSTOMER)),
) -> FarmerRecommendationsRead:
    profile = db.get(CustomerProfile, current_customer.id)
    preferred_location = (
        location.strip()
        if location and location.strip()
        else profile.city if profile and profile.city else None
    )
    try:
        return recommend_farmers(
            db,
            category_slug=category_slug.strip(),
            unit=unit.strip() if unit and unit.strip() else None,
            customer_location=preferred_location,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from None
