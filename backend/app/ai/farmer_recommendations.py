from uuid import UUID

import pandas as pd
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.ai.locations import locations_match
from app.models.catalog import Category, Product
from app.models.orders import Review
from app.models.user import FarmerProfile, User
from app.schemas.ai import FarmerRecommendation, FarmerRecommendationsRead
from app.services.inventory import available_quantities

LOCATION_WEIGHT = 0.35
PRICE_WEIGHT = 0.30
AVAILABILITY_WEIGHT = 0.20
RATING_WEIGHT = 0.15


def recommend_farmers(
    db: Session,
    *,
    category_slug: str,
    unit: str | None,
    customer_location: str | None,
) -> FarmerRecommendationsRead:
    category = db.scalar(
        select(Category).where(Category.slug == category_slug)
    )
    if category is None:
        raise ValueError(f"Unknown category: {category_slug}")

    statement = (
        select(Product, FarmerProfile)
        .join(FarmerProfile, Product.farmer_id == FarmerProfile.user_id)
        .join(User, Product.farmer_id == User.id)
        .where(
            Product.category_id == category.id,
            Product.is_active.is_(True),
            User.is_active.is_(True),
        )
    )
    if unit:
        statement = statement.where(Product.unit == unit)
    rows = list(db.execute(statement).all())
    available_by_product = available_quantities(
        db,
        (product for product, _ in rows),
    )
    candidates = [
        (product, profile)
        for product, profile in rows
        if available_by_product[product.id] > 0
    ]

    location_basis = (
        "Location uses text matching against your saved or supplied city; no coordinates or measured distance are used."
        if customer_location
        else "No customer city is available; ranking uses listing price, stock, and ratings only."
    )
    ranking_basis = (
        "Relative score weights: location 35%, price 30%, available stock 20%, rating "
        "15%. When location or rating data is absent, that factor is omitted and the "
        "remaining weights are rescaled."
    )
    if not candidates:
        return FarmerRecommendationsRead(
            status="no_matching_farmers",
            location_basis=location_basis,
            ranking_basis=ranking_basis,
            recommendations=[],
        )

    farmer_ratings = db.execute(
        select(
            Product.farmer_id,
            func.avg(Review.rating),
            func.count(Review.id),
        )
        .join(Review, Review.product_id == Product.id)
        .group_by(Product.farmer_id)
    ).all()
    rating_by_farmer = {
        farmer_id: (float(average_rating), int(review_count))
        for farmer_id, average_rating, review_count in farmer_ratings
    }

    frame = pd.DataFrame(
        [
            {
                "product": product,
                "profile": profile,
                "farmer_id": product.farmer_id,
                "price": float(product.price),
                "unit": product.unit,
                "available_quantity": available_by_product[product.id],
                "location_match": bool(
                    customer_location
                    and locations_match(profile.location, customer_location)
                ),
                "average_rating": rating_by_farmer.get(product.farmer_id, (None, 0))[0],
                "review_count": rating_by_farmer.get(product.farmer_id, (None, 0))[1],
            }
            for product, profile in candidates
        ]
    )
    frame["price_score"] = frame.groupby("unit")["price"].transform(
        lambda prices: (
            0.5
            if prices.max() == prices.min()
            else (prices.max() - prices) / (prices.max() - prices.min())
        )
    )
    max_available = max(frame["available_quantity"])
    frame["availability_score"] = frame["available_quantity"] / max_available
    frame["rating_score"] = frame["average_rating"].map(
        lambda rating: rating / 5 if pd.notna(rating) else None
    )

    def calculate_score(row: pd.Series) -> float:
        factors = [
            (float(row["price_score"]), PRICE_WEIGHT),
            (float(row["availability_score"]), AVAILABILITY_WEIGHT),
        ]
        if customer_location:
            factors.append((float(row["location_match"]), LOCATION_WEIGHT))
        if pd.notna(row["rating_score"]):
            factors.append((float(row["rating_score"]), RATING_WEIGHT))
        total_weight = sum(weight for _, weight in factors)
        return sum(value * weight for value, weight in factors) / total_weight * 100

    frame["score"] = frame.apply(calculate_score, axis=1)

    recommendations: list[FarmerRecommendation] = []
    seen_farmers: set[UUID] = set()
    for row in frame.sort_values(
        ["score", "price_score", "available_quantity"],
        ascending=[False, False, False],
        na_position="last",
    ).itertuples(index=False):
        farmer_id = row.farmer_id
        if farmer_id in seen_farmers:
            continue
        seen_farmers.add(farmer_id)

        group_prices = frame.loc[frame["unit"] == row.unit, "price"]
        average_rating = (
            float(row.average_rating)
            if pd.notna(row.average_rating)
            else None
        )
        review_count = int(row.review_count) if pd.notna(row.review_count) else 0
        reasons = [
            (
                "Location text matches your city."
                if row.location_match
                else "Location text does not match your city."
            )
            if customer_location
            else "Location was not used because no customer city is available.",
            (
                "Price is at or below comparable listing prices."
                if row.price <= group_prices.median()
                else "Price is above the median of comparable listing prices."
            ),
            f"{row.available_quantity} {row.unit} currently available.",
        ]
        if average_rating is not None:
            reasons.append(
                f"Average rating is {average_rating:.1f} from {review_count} review(s)."
            )
        else:
            reasons.append("No customer review rating is available yet.")

        recommendations.append(
            FarmerRecommendation(
                farmer_id=farmer_id,
                farm_name=row.profile.farm_name,
                location=row.profile.location,
                product_id=row.product.id,
                product_name=row.product.name,
                price=row.product.price,
                unit=row.product.unit,
                available_quantity=row.available_quantity,
                average_rating=average_rating,
                review_count=review_count,
                score=round(float(row.score), 1),
                reasons=reasons,
            )
        )

    return FarmerRecommendationsRead(
        status="ready",
        location_basis=location_basis,
        ranking_basis=ranking_basis,
        recommendations=recommendations,
    )
