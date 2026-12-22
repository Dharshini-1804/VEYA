from datetime import datetime, timedelta, timezone
from uuid import UUID

import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.catalog import Product
from app.models.enums import OrderStatus
from app.models.orders import Order, OrderItem
from app.schemas.ai import SurplusDetectionRead, SurplusProductRead
from app.services.inventory import available_quantities

HISTORY_WINDOW_DAYS = 30
MINIMUM_SOLD_UNITS = 3
MINIMUM_SALE_DAYS = 3
WATCH_COVERAGE_DAYS = 14
HIGH_RISK_COVERAGE_DAYS = 30


def detect_surplus(
    db: Session,
    *,
    farmer_id: UUID,
) -> SurplusDetectionRead:
    products = list(
        db.scalars(
            select(Product)
            .where(
                Product.farmer_id == farmer_id,
                Product.is_active.is_(True),
            )
            .order_by(Product.name)
        ).all()
    )
    if not products:
        return SurplusDetectionRead(
            assessment_basis=(
                "Only active listings are assessed. No active listings are available."
            ),
            products=[],
        )

    product_ids = [product.id for product in products]
    sales_start = datetime.now(timezone.utc) - timedelta(days=HISTORY_WINDOW_DAYS)
    sales_rows = db.execute(
        select(OrderItem.product_id, Order.created_at, OrderItem.quantity)
        .join(Order, OrderItem.order_id == Order.id)
        .where(
            OrderItem.product_id.in_(product_ids),
            Order.status == OrderStatus.DELIVERED,
            Order.payment_status == "paid",
            Order.created_at >= sales_start,
        )
    ).all()
    sales_by_product: dict[UUID, tuple[int, int]] = {}
    if sales_rows:
        sales = pd.DataFrame(
            {
                "product_id": [row.product_id for row in sales_rows],
                "date": pd.to_datetime(
                    [row.created_at for row in sales_rows],
                    utc=True,
                ).floor("D"),
                "quantity": [row.quantity for row in sales_rows],
            }
        )
        for product_id, group in sales.groupby("product_id"):
            sales_by_product[product_id] = (
                int(group["quantity"].sum()),
                int(group["date"].nunique()),
            )

    available_by_product = available_quantities(db, products)
    assessments: list[SurplusProductRead] = []
    for product in products:
        sold_units, sale_days = sales_by_product.get(product.id, (0, 0))
        stock = available_by_product[product.id]

        if stock == 0:
            assessments.append(
                SurplusProductRead(
                    product_id=product.id,
                    product_name=product.name,
                    unit=product.unit,
                    available_quantity=0,
                    delivered_units_last_30_days=sold_units,
                    observed_sale_days=sale_days,
                    coverage_days=0,
                    risk="no_stock",
                    suggested_discount_percent=None,
                    recommendation="No available stock is currently listed.",
                )
            )
            continue

        if sold_units < MINIMUM_SOLD_UNITS or sale_days < MINIMUM_SALE_DAYS:
            assessments.append(
                SurplusProductRead(
                    product_id=product.id,
                    product_name=product.name,
                    unit=product.unit,
                    available_quantity=stock,
                    delivered_units_last_30_days=sold_units,
                    observed_sale_days=sale_days,
                    coverage_days=None,
                    risk="insufficient_data",
                    suggested_discount_percent=None,
                    recommendation=(
                        "There is not enough recent paid, delivered order history to "
                        "estimate unsold-stock risk."
                    ),
                )
            )
            continue

        average_daily_sales = sold_units / HISTORY_WINDOW_DAYS
        coverage_days = round(stock / average_daily_sales, 1)
        if coverage_days >= HIGH_RISK_COVERAGE_DAYS:
            risk = "high"
            discount = 10
            recommendation = (
                "Consider a clearly labelled 10% promotion and review the next harvest "
                "quantity."
            )
        elif coverage_days >= WATCH_COVERAGE_DAYS:
            risk = "watch"
            discount = 5
            recommendation = (
                "Consider a clearly labelled 5% promotion and monitor upcoming sales."
            )
        else:
            risk = "low"
            discount = None
            recommendation = "Current stock coverage is within the low-risk range."

        assessments.append(
            SurplusProductRead(
                product_id=product.id,
                product_name=product.name,
                unit=product.unit,
                available_quantity=stock,
                delivered_units_last_30_days=sold_units,
                observed_sale_days=sale_days,
                coverage_days=coverage_days,
                risk=risk,
                suggested_discount_percent=discount,
                recommendation=recommendation,
            )
        )

    return SurplusDetectionRead(
        assessment_basis=(
            "Uses available stock and paid, delivered VEYA orders from the last 30 days. "
            f"Watch begins at {WATCH_COVERAGE_DAYS} days of stock coverage; high risk "
            f"begins at {HIGH_RISK_COVERAGE_DAYS} days. This is a stock-coverage "
            "heuristic, not a crop-age, expiry, or spoilage prediction."
        ),
        products=assessments,
    )
