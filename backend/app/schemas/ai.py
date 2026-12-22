from datetime import date
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel


class FairPriceRead(BaseModel):
    status: Literal["ready", "insufficient_data"]
    category_slug: str
    unit: str
    suggested_price: Decimal | None
    lower_bound: Decimal | None
    upper_bound: Decimal | None
    listing_comparables: int
    completed_sale_comparables: int
    local_listing_comparables: int
    available_supply: int
    completed_units_last_30_days: int
    demand_to_supply_ratio: float | None
    suggestion_basis: str
    data_sources: list[str]
    explanation: list[str]


class DailyDemandForecast(BaseModel):
    day: date
    predicted_units: float


class DemandForecastRead(BaseModel):
    status: Literal["ready", "insufficient_data"]
    product_id: UUID
    product_name: str
    history_window_days: int
    observed_sale_days: int
    delivered_units_last_30_days: int
    forecast_days: int
    predicted_units: float | None
    high_demand: bool | None
    daily_forecast: list[DailyDemandForecast]
    recommendation: str
    methodology: str


class SurplusProductRead(BaseModel):
    product_id: UUID
    product_name: str
    unit: str
    available_quantity: int
    delivered_units_last_30_days: int
    observed_sale_days: int
    coverage_days: float | None
    risk: Literal["high", "watch", "low", "no_stock", "insufficient_data"]
    suggested_discount_percent: int | None
    recommendation: str


class SurplusDetectionRead(BaseModel):
    assessment_basis: str
    products: list[SurplusProductRead]


class FarmerRecommendation(BaseModel):
    farmer_id: UUID
    farm_name: str
    location: str
    product_id: UUID
    product_name: str
    price: Decimal
    unit: str
    available_quantity: int
    average_rating: float | None
    review_count: int
    score: float
    reasons: list[str]


class FarmerRecommendationsRead(BaseModel):
    status: Literal["ready", "no_matching_farmers"]
    location_basis: str
    ranking_basis: str
    recommendations: list[FarmerRecommendation]
