import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.enums import OrderStatus
from app.models.catalog import Product
from app.models.orders import Order, OrderItem
from app.schemas.ai import DailyDemandForecast, DemandForecastRead

HISTORY_WINDOW_DAYS = 90
MINIMUM_SALE_DAYS = 14


def _features(day: pd.Timestamp, prior_values: list[float]) -> list[float]:
    return [
        float(day.day_of_week),
        float(day.day_of_year),
        float(day.month),
        prior_values[-1],
        prior_values[-7],
        float(np.mean(prior_values[-7:])),
    ]


def forecast_product_demand(
    db: Session,
    product: Product,
    *,
    forecast_days: int,
) -> DemandForecastRead:
    today = pd.Timestamp.now(tz="UTC").normalize()
    start = today - pd.Timedelta(days=HISTORY_WINDOW_DAYS - 1)
    history_rows = db.execute(
        select(Order.created_at, OrderItem.quantity)
        .join(OrderItem, OrderItem.order_id == Order.id)
        .where(
            OrderItem.product_id == product.id,
            Order.status == OrderStatus.DELIVERED,
            Order.payment_status == "paid",
            Order.created_at >= start.to_pydatetime(),
        )
    ).all()

    daily_index = pd.date_range(
        end=today,
        periods=HISTORY_WINDOW_DAYS,
        freq="D",
        tz="UTC",
    )
    daily_series = pd.Series(0.0, index=daily_index, dtype="float64")
    if history_rows:
        history = pd.DataFrame(
            {
                "date": pd.to_datetime(
                    [row.created_at for row in history_rows],
                    utc=True,
                ).floor("D"),
                "quantity": [row.quantity for row in history_rows],
            }
        )
        daily_sales = history.groupby("date")["quantity"].sum()
        daily_series = daily_series.add(daily_sales, fill_value=0.0)

    values = daily_series.to_numpy(dtype="float64").tolist()
    observed_sale_days = int(np.count_nonzero(values))
    recent_units = int(round(sum(values[-30:])))
    methodology = (
        "A deterministic Random Forest uses the last 90 days of paid, delivered VEYA "
        "orders, weekday/month signals, and recent sales lags. High demand means the "
        "forecast is at least 125% of the recent 28-day average for the same horizon. "
        "It does not use external market data or a seasonal crop calendar."
    )
    if observed_sale_days < MINIMUM_SALE_DAYS:
        return DemandForecastRead(
            status="insufficient_data",
            product_id=product.id,
            product_name=product.name,
            history_window_days=HISTORY_WINDOW_DAYS,
            observed_sale_days=observed_sale_days,
            delivered_units_last_30_days=recent_units,
            forecast_days=forecast_days,
            predicted_units=None,
            high_demand=None,
            daily_forecast=[],
            recommendation=(
                f"At least {MINIMUM_SALE_DAYS} separate days of paid, delivered sales "
                "are needed before this product can be forecast."
            ),
            methodology=methodology,
        )

    features: list[list[float]] = []
    targets: list[float] = []
    for index in range(7, len(values)):
        features.append(_features(daily_index[index], values[:index]))
        targets.append(values[index])

    model = RandomForestRegressor(
        n_estimators=100,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=1,
    )
    model.fit(features, targets)

    forecast_values: list[float] = []
    forecast_history = list(values)
    forecast_start = daily_index[-1] + pd.Timedelta(days=1)
    for offset in range(forecast_days):
        day = forecast_start + pd.Timedelta(days=offset)
        prediction = float(
            model.predict([_features(day, forecast_history)])[0]
        )
        predicted_units = round(max(prediction, 0.0), 2)
        forecast_values.append(predicted_units)
        forecast_history.append(predicted_units)

    historical_daily_average = float(np.mean(values[-28:]))
    expected_baseline = historical_daily_average * forecast_days
    predicted_total = round(sum(forecast_values), 2)
    high_demand = bool(
        expected_baseline > 0
        and predicted_total >= expected_baseline * 1.25
    )
    recommendation = (
        "Recent completed-order patterns suggest higher-than-usual demand. Consider "
        "checking harvest and listing availability."
        if high_demand
        else "Use this forecast as a planning aid and compare it with your current stock."
    )
    daily_forecast = [
        DailyDemandForecast(
            day=(forecast_start + pd.Timedelta(days=offset)).date(),
            predicted_units=forecast_value,
        )
        for offset, forecast_value in enumerate(forecast_values)
    ]

    return DemandForecastRead(
        status="ready",
        product_id=product.id,
        product_name=product.name,
        history_window_days=HISTORY_WINDOW_DAYS,
        observed_sale_days=observed_sale_days,
        delivered_units_last_30_days=recent_units,
        forecast_days=forecast_days,
        predicted_units=predicted_total,
        high_demand=high_demand,
        daily_forecast=daily_forecast,
        recommendation=recommendation,
        methodology=methodology,
    )
