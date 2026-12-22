from datetime import datetime, timedelta, timezone
from decimal import Decimal

import numpy as np
import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.locations import locations_match
from app.models.catalog import Category, Product
from app.models.enums import OrderStatus
from app.models.orders import Order, OrderItem
from app.models.user import User
from app.schemas.ai import FairPriceRead
from app.services.inventory import available_quantities


def _price_value(value: float) -> Decimal:
    return Decimal(str(round(value, 2))).quantize(Decimal("0.01"))


def estimate_fair_price(
    db: Session,
    *,
    category_slug: str,
    unit: str,
    location: str | None,
) -> FairPriceRead:
    category = db.scalar(
        select(Category).where(Category.slug == category_slug)
    )
    if category is None:
        raise ValueError(f"Unknown category: {category_slug}")

    listings = list(
        db.scalars(
            select(Product)
            .join(User, Product.farmer_id == User.id)
            .where(
                Product.category_id == category.id,
                Product.unit == unit,
                Product.is_active.is_(True),
                User.is_active.is_(True),
            )
        ).all()
    )
    sold_rows = db.execute(
        select(OrderItem.unit_price, Product.location, OrderItem.quantity, Order.created_at)
        .join(Order, OrderItem.order_id == Order.id)
        .join(Product, OrderItem.product_id == Product.id)
        .where(
            Product.category_id == category.id,
            OrderItem.unit == unit,
            Order.status == OrderStatus.DELIVERED,
            Order.payment_status == "paid",
            Order.created_at >= datetime.now(timezone.utc) - timedelta(days=180),
        )
    ).all()

    local_listings = [
        product
        for product in listings
        if location and locations_match(product.location, location)
    ]
    local_sales = [
        row for row in sold_rows
        if location and locations_match(row.location, location)
    ]

    all_prices = [float(product.price) for product in listings]
    all_prices.extend(float(row.unit_price) for row in sold_rows)
    local_prices = [float(product.price) for product in local_listings]
    local_prices.extend(float(row.unit_price) for row in local_sales)
    use_local_prices = bool(location and len(local_prices) >= 3)
    selected_prices = local_prices if use_local_prices else all_prices
    sources: list[str] = []
    if listings:
        sources.append("Current active VEYA listings")
    if sold_rows:
        sources.append("Completed, paid VEYA orders from the last 180 days")

    stock_products = local_listings if use_local_prices else listings
    stock_by_product = available_quantities(db, stock_products)
    available_supply = sum(stock_by_product.values())

    thirty_day_start = datetime.now(timezone.utc) - timedelta(days=30)
    delivered_units_last_30_days = sum(
        row.quantity
        for row in sold_rows
        if row.created_at is not None
        and (
            row.created_at.replace(tzinfo=timezone.utc)
            if row.created_at.tzinfo is None
            else row.created_at
        ) >= thirty_day_start
        and (not location or locations_match(row.location, location))
    )
    demand_to_supply_ratio = (
        round(delivered_units_last_30_days / available_supply, 3)
        if available_supply > 0
        else None
    )

    explanation = [
        f"Found {len(listings)} active listings and {len(sold_rows)} paid, delivered order lines for {category.name} per {unit}; order history covers the last 180 days."
    ]
    if location:
        explanation.append(
            "Location matching uses listing text, not map coordinates or measured distance."
        )
    if use_local_prices:
        explanation.append(
            f"Used {len(local_prices)} comparable observations matching the requested location."
        )
    else:
        explanation.append(
            "Used category and unit comparisons across all locations because there were fewer than three local price observations."
        )
    explanation.append(
        "No external live market feed or seasonal calendar is connected."
    )

    if len(selected_prices) < 3:
        explanation.append(
            "At least three comparable observations are required before suggesting a price."
        )
        return FairPriceRead(
            status="insufficient_data",
            category_slug=category.slug,
            unit=unit,
            suggested_price=None,
            lower_bound=None,
            upper_bound=None,
            listing_comparables=len(listings),
            completed_sale_comparables=len(sold_rows),
            local_listing_comparables=len(local_listings),
            available_supply=available_supply,
            completed_units_last_30_days=delivered_units_last_30_days,
            demand_to_supply_ratio=demand_to_supply_ratio,
            suggestion_basis=(
                "No price suggestion is available until at least three comparable observations exist."
            ),
            data_sources=sources,
            explanation=explanation,
        )

    prices = pd.Series(selected_prices, dtype="float64")
    lower_bound, upper_bound = np.quantile(prices.to_numpy(), [0.25, 0.75])
    median_price = float(prices.median())
    if demand_to_supply_ratio is None or delivered_units_last_30_days == 0:
        suggested_price = median_price
        suggestion_basis = (
            "Suggested price is the observed median; there is not enough recent demand-to-stock data to adjust within the price range."
        )
    elif demand_to_supply_ratio >= 1:
        suggested_price = float(upper_bound)
        suggestion_basis = (
            "Recent paid sales met or exceeded currently available supply, so the upper quartile of observed prices is suggested."
        )
    elif demand_to_supply_ratio <= 0.25:
        suggested_price = float(lower_bound)
        suggestion_basis = (
            "Current supply is at least four times recent paid sales, so the lower quartile of observed prices is suggested."
        )
    else:
        suggested_price = median_price
        suggestion_basis = (
            "Supply and recent paid sales are in a middle range, so the observed median is suggested."
        )
    return FairPriceRead(
        status="ready",
        category_slug=category.slug,
        unit=unit,
        suggested_price=_price_value(suggested_price),
        lower_bound=_price_value(float(lower_bound)),
        upper_bound=_price_value(float(upper_bound)),
        listing_comparables=len(listings),
        completed_sale_comparables=len(sold_rows),
        local_listing_comparables=len(local_listings),
        available_supply=available_supply,
        completed_units_last_30_days=delivered_units_last_30_days,
        demand_to_supply_ratio=demand_to_supply_ratio,
        suggestion_basis=suggestion_basis,
        data_sources=sources,
        explanation=explanation,
    )
