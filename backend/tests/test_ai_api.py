from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.models.enums import OrderStatus
from app.models.orders import Order, OrderItem
from app.models.user import User


def register(
    client: TestClient,
    email: str,
    role: str = "customer",
) -> tuple[dict[str, str], dict[str, str]]:
    payload: dict[str, str] = {
        "full_name": "AI Test Account",
        "email": email,
        "password": "secure-test-password",
        "role": role,
    }
    if role == "farmer":
        payload["farm_name"] = f"{email.split('@')[0]} Farm"
        payload["farm_location"] = "Market Town, Region"
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201, response.text
    data = response.json()
    return {"Authorization": f"Bearer {data['access_token']}"}, data["user"]


def create_listing(
    client: TestClient,
    headers: dict[str, str],
    *,
    name: str,
    price: str,
    quantity: int,
) -> dict:
    response = client.post(
        "/api/v1/products",
        json={
            "name": name,
            "category_slug": "fruits",
            "price": price,
            "unit": "kg",
            "available_quantity": quantity,
            "location": "Market Town, Region",
        },
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_ai_returns_insufficient_data_instead_of_fabricating(
    client: TestClient,
) -> None:
    farmer_headers, _ = register(client, "new-farmer@example.com", "farmer")
    customer_headers, _ = register(client, "new-customer@example.com")
    product = create_listing(
        client,
        farmer_headers,
        name="New Guava",
        price="25.00",
        quantity=20,
    )

    price = client.get(
        "/api/v1/farmer/ai/fair-price",
        params={"category_slug": "fruits", "unit": "kg"},
        headers=farmer_headers,
    )
    assert price.status_code == 200
    assert price.json()["status"] == "insufficient_data"
    assert price.json()["suggested_price"] is None

    forecast = client.get(
        "/api/v1/farmer/ai/demand-forecast",
        params={"product_id": product["id"]},
        headers=farmer_headers,
    )
    assert forecast.status_code == 200
    assert forecast.json()["status"] == "insufficient_data"
    assert forecast.json()["daily_forecast"] == []

    surplus = client.get(
        "/api/v1/farmer/ai/surplus-detection",
        headers=farmer_headers,
    )
    assert surplus.status_code == 200
    assert surplus.json()["products"][0]["risk"] == "insufficient_data"

    recommendation = client.get(
        "/api/v1/customer/recommendations",
        params={"category_slug": "fruits", "unit": "kg"},
        headers=customer_headers,
    )
    assert recommendation.status_code == 200
    assert recommendation.json()["status"] == "ready"
    assert recommendation.json()["recommendations"][0]["farmer_id"] == product["farmer_id"]

    assert client.get(
        "/api/v1/farmer/ai/surplus-detection",
        headers=customer_headers,
    ).status_code == 403


def test_ai_uses_current_listings_and_paid_completed_sales(
    client: TestClient,
    test_session_factory: sessionmaker,
) -> None:
    first_farmer_headers, _ = register(client, "price1@example.com", "farmer")
    second_farmer_headers, _ = register(client, "price2@example.com", "farmer")
    third_farmer_headers, _ = register(client, "price3@example.com", "farmer")
    customer_headers, customer = register(client, "history-buyer@example.com")

    create_listing(
        client,
        first_farmer_headers,
        name="Market Guava One",
        price="10.00",
        quantity=100,
    )
    create_listing(
        client,
        second_farmer_headers,
        name="Market Guava Two",
        price="20.00",
        quantity=100,
    )
    create_listing(
        client,
        third_farmer_headers,
        name="Market Guava Three",
        price="30.00",
        quantity=100,
    )
    customer_profile = client.put(
        "/api/v1/customer/profile",
        json={"city": "Market Town"},
        headers=customer_headers,
    )
    assert customer_profile.status_code == 200

    fair_price = client.get(
        "/api/v1/farmer/ai/fair-price",
        params={
            "category_slug": "fruits",
            "unit": "kg",
            "location": "Market Town",
        },
        headers=first_farmer_headers,
    )
    assert fair_price.status_code == 200
    assert fair_price.json()["status"] == "ready"
    assert fair_price.json()["suggested_price"] == "20.00"
    assert fair_price.json()["local_listing_comparables"] == 3

    recommendations = client.get(
        "/api/v1/customer/recommendations",
        params={"category_slug": "fruits", "unit": "kg"},
        headers=customer_headers,
    )
    assert recommendations.status_code == 200
    assert len(recommendations.json()["recommendations"]) == 3
    assert all(
        item["average_rating"] is None
        and "No customer review rating is available yet." in item["reasons"]
        for item in recommendations.json()["recommendations"]
    )

    product = client.get(
        "/api/v1/farmer/products",
        headers=first_farmer_headers,
    ).json()[0]
    with test_session_factory() as db:
        customer_id = UUID(customer["id"])
        for days_ago in range(20, -1, -1):
            order = Order(
                customer_id=customer_id,
                farmer_id=UUID(product["farmer_id"]),
                status=OrderStatus.DELIVERED,
                payment_status="paid",
                subtotal=Decimal("10.00"),
                delivery_address="1 Test Road",
                delivery_city="Market Town",
                delivery_postal_code="12345",
                created_at=datetime.now(timezone.utc) - timedelta(days=days_ago),
            )
            db.add(order)
            db.flush()
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=UUID(product["id"]),
                    product_name=product["name"],
                    farm_name="price1 Farm",
                    quantity=1,
                    unit="kg",
                    unit_price=Decimal("10.00"),
                )
            )
        unpaid_order = Order(
            customer_id=customer_id,
            farmer_id=UUID(product["farmer_id"]),
            status=OrderStatus.DELIVERED,
            payment_status="not_processed",
            subtotal=Decimal("1000.00"),
            delivery_address="1 Test Road",
            delivery_city="Market Town",
            delivery_postal_code="12345",
            created_at=datetime.now(timezone.utc),
        )
        db.add(unpaid_order)
        db.flush()
        db.add(
            OrderItem(
                order_id=unpaid_order.id,
                product_id=UUID(product["id"]),
                product_name=product["name"],
                farm_name="price1 Farm",
                quantity=100,
                unit="kg",
                unit_price=Decimal("10.00"),
            )
        )
        db.commit()

    forecast = client.get(
        "/api/v1/farmer/ai/demand-forecast",
        params={"product_id": product["id"], "forecast_days": 7},
        headers=first_farmer_headers,
    )
    assert forecast.status_code == 200, forecast.text
    forecast_data = forecast.json()
    assert forecast_data["status"] == "ready"
    assert forecast_data["observed_sale_days"] >= 14
    assert forecast_data["delivered_units_last_30_days"] == 21
    assert len(forecast_data["daily_forecast"]) == 7
    assert forecast_data["predicted_units"] >= 0

    surplus = client.get(
        "/api/v1/farmer/ai/surplus-detection",
        headers=first_farmer_headers,
    )
    assert surplus.status_code == 200, surplus.text
    guava_surplus = next(
        item for item in surplus.json()["products"]
        if item["product_id"] == product["id"]
    )
    assert guava_surplus["risk"] == "high"
    assert guava_surplus["suggested_discount_percent"] == 10
