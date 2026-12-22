from decimal import Decimal
from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.core.security import hash_password
from app.models.enums import OrderStatus, UserRole
from app.models.orders import Order, OrderItem
from app.models.user import User


def register(
    client: TestClient,
    email: str,
    role: str = "customer",
) -> tuple[dict[str, str], dict[str, str]]:
    payload: dict[str, str] = {
        "full_name": "Test Account",
        "email": email,
        "password": "secure-test-password",
        "role": role,
    }
    if role == "farmer":
        payload["farm_name"] = "Test Farm"
        payload["farm_location"] = "Test District"
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201, response.text
    data = response.json()
    return {"Authorization": f"Bearer {data['access_token']}"}, data["user"]


def create_admin(test_session_factory: sessionmaker) -> UUID:
    with test_session_factory() as db:
        admin = User(
            email="admin@example.com",
            password_hash=hash_password("secure-admin-password"),
            role=UserRole.ADMIN,
        )
        db.add(admin)
        db.commit()
        return admin.id


def test_registration_login_and_role_protection(client: TestClient) -> None:
    customer_headers, _ = register(client, "customer@example.com")
    farmer_headers, _ = register(client, "farmer@example.com", "farmer")

    assert client.get(
        "/api/v1/customer/profile",
        headers=customer_headers,
    ).status_code == 200
    assert client.get(
        "/api/v1/farmer/profile",
        headers=customer_headers,
    ).status_code == 403
    assert client.get(
        "/api/v1/farmer/profile",
        headers=farmer_headers,
    ).status_code == 200

    forbidden_registration = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Privileged Account",
            "email": "intruder@example.com",
            "password": "secure-test-password",
            "role": "admin",
        },
    )
    assert forbidden_registration.status_code == 422

    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "customer@example.com", "password": "incorrect"},
    )
    assert bad_login.status_code == 401
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "customer@example.com",
            "password": "secure-test-password",
        },
    )
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"

    whitespace_registration = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "   ",
            "email": "whitespace@example.com",
            "password": "secure-test-password",
            "role": "customer",
        },
    )
    assert whitespace_registration.status_code == 422


def test_product_cart_checkout_and_pending_stock_reservation(
    client: TestClient,
) -> None:
    farmer_headers, _ = register(client, "seller@example.com", "farmer")
    customer_headers, _ = register(client, "buyer@example.com")
    second_customer_headers, _ = register(client, "buyer2@example.com")
    product_payload = {
        "name": "Fresh Tomato",
        "category_slug": "vegetables",
        "price": "42.50",
        "unit": "kg",
        "available_quantity": 5,
        "location": "Test District",
        "description": "A test listing.",
    }
    created = client.post(
        "/api/v1/products",
        json=product_payload,
        headers=farmer_headers,
    )
    assert created.status_code == 201, created.text
    product_id = created.json()["id"]

    duplicate_name = client.post(
        "/api/v1/products",
        json=product_payload,
        headers=farmer_headers,
    )
    assert duplicate_name.status_code == 201, duplicate_name.text
    assert duplicate_name.json()["slug"] != created.json()["slug"]

    put_cart = client.put(
        f"/api/v1/cart/items/{product_id}",
        json={"quantity": 3},
        headers=customer_headers,
    )
    assert put_cart.status_code == 200, put_cart.text
    checkout = client.post(
        "/api/v1/orders/checkout",
        json={
            "address": "123 Test Street",
            "city": "Test City",
            "postal_code": "12345",
        },
        headers=customer_headers,
    )
    assert checkout.status_code == 201, checkout.text
    result = checkout.json()
    assert result["orders"][0]["status"] == "awaiting_payment"
    assert result["orders"][0]["payment_status"] == "not_processed"
    assert "No payment was taken" in result["payment_notice"]

    stock_change = client.patch(
        f"/api/v1/products/{product_id}",
        json={"available_quantity": 2},
        headers=farmer_headers,
    )
    assert stock_change.status_code == 409

    listed = client.get("/api/v1/products")
    tomato = next(item for item in listed.json() if item["id"] == product_id)
    assert tomato["available_quantity"] == 2
    second_cart = client.put(
        f"/api/v1/cart/items/{product_id}",
        json={"quantity": 3},
        headers=second_customer_headers,
    )
    assert second_cart.status_code == 409

    order_id = result["orders"][0]["id"]
    cancelled = client.post(
        f"/api/v1/orders/{order_id}/cancel",
        headers=customer_headers,
    )
    assert cancelled.status_code == 200
    tomato = next(
        item
        for item in client.get("/api/v1/products").json()
        if item["id"] == product_id
    )
    assert tomato["available_quantity"] == 5
    stock_change = client.patch(
        f"/api/v1/products/{product_id}",
        json={"available_quantity": 2},
        headers=farmer_headers,
    )
    assert stock_change.status_code == 200
    assert stock_change.json()["available_quantity"] == 2


def test_admin_access_reports_and_account_deactivation(
    client: TestClient,
    test_session_factory: sessionmaker,
) -> None:
    customer_headers, customer = register(client, "customer@example.com")
    farmer_headers, farmer = register(client, "farmer@example.com", "farmer")
    product = client.post(
        "/api/v1/products",
        json={
            "name": "Red Onion",
            "category_slug": "vegetables",
            "price": "35.00",
            "unit": "kg",
            "available_quantity": 12,
            "location": "Test District",
        },
        headers=farmer_headers,
    )
    assert product.status_code == 201

    create_admin(test_session_factory)
    admin_login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@example.com",
            "password": "secure-admin-password",
        },
    )
    assert admin_login.status_code == 200
    admin_headers = {
        "Authorization": f"Bearer {admin_login.json()['access_token']}"
    }

    assert client.get("/api/v1/admin/users", headers=customer_headers).status_code == 403
    users = client.get("/api/v1/admin/users", headers=admin_headers)
    assert users.status_code == 200
    assert any(user["id"] == customer["id"] for user in users.json())
    assert all("password_hash" not in user for user in users.json())

    reports = client.get("/api/v1/admin/reports", headers=admin_headers)
    assert reports.status_code == 200
    assert reports.json()["total_customers"] == 1
    assert reports.json()["active_farmers"] == 1
    assert reports.json()["active_products"] == 1

    cart_item = client.put(
        f"/api/v1/cart/items/{product.json()['id']}",
        json={"quantity": 1},
        headers=customer_headers,
    )
    assert cart_item.status_code == 200
    disable_farmer = client.patch(
        f"/api/v1/admin/users/{farmer['id']}/active",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert disable_farmer.status_code == 200
    assert client.get("/api/v1/products").json() == []
    assert client.get(
        "/api/v1/admin/reports",
        headers=admin_headers,
    ).json()["active_products"] == 0
    assert client.get(
        "/api/v1/admin/products",
        headers=admin_headers,
    ).json()[0]["is_active"]
    assert client.get(
        "/api/v1/cart",
        headers=customer_headers,
    ).json()[0]["is_active"] is False
    checkout = client.post(
        "/api/v1/orders/checkout",
        json={
            "address": "123 Test Street",
            "city": "Test City",
            "postal_code": "12345",
        },
        headers=customer_headers,
    )
    assert checkout.status_code == 409

    disabled = client.patch(
        f"/api/v1/admin/users/{customer['id']}/active",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert disabled.status_code == 200
    assert client.get("/api/v1/auth/me", headers=customer_headers).status_code == 401

    admin_id = admin_login.json()["user"]["id"]
    self_disable = client.patch(
        f"/api/v1/admin/users/{admin_id}/active",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert self_disable.status_code == 409


def test_admin_cannot_skip_order_transitions(
    client: TestClient,
    test_session_factory: sessionmaker,
) -> None:
    farmer_headers, _ = register(client, "seller@example.com", "farmer")
    customer_headers, _ = register(client, "buyer@example.com")
    product = client.post(
        "/api/v1/products",
        json={
            "name": "Green Pepper",
            "category_slug": "vegetables",
            "price": "50.00",
            "unit": "kg",
            "available_quantity": 4,
            "location": "Test District",
        },
        headers=farmer_headers,
    )
    assert product.status_code == 201
    client.put(
        f"/api/v1/cart/items/{product.json()['id']}",
        json={"quantity": 1},
        headers=customer_headers,
    )
    checkout = client.post(
        "/api/v1/orders/checkout",
        json={
            "address": "123 Test Street",
            "city": "Test City",
            "postal_code": "12345",
        },
        headers=customer_headers,
    )
    assert checkout.status_code == 201
    order_id = checkout.json()["orders"][0]["id"]

    create_admin(test_session_factory)
    admin_login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@example.com",
            "password": "secure-admin-password",
        },
    )
    admin_headers = {
        "Authorization": f"Bearer {admin_login.json()['access_token']}"
    }
    delivered = client.patch(
        f"/api/v1/admin/orders/{order_id}/status",
        json={"status": "delivered"},
        headers=admin_headers,
    )
    assert delivered.status_code == 409

    cancelled = client.patch(
        f"/api/v1/admin/orders/{order_id}/status",
        json={"status": "cancelled"},
        headers=admin_headers,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"


def test_review_requires_delivery_and_rejects_duplicate(
    client: TestClient,
    test_session_factory: sessionmaker,
) -> None:
    farmer_headers, farmer = register(client, "seller@example.com", "farmer")
    customer_headers, customer = register(client, "buyer@example.com")
    product = client.post(
        "/api/v1/products",
        json={
            "name": "Sweet Mango",
            "category_slug": "fruits",
            "price": "80.00",
            "unit": "kg",
            "available_quantity": 3,
            "location": "Test District",
        },
        headers=farmer_headers,
    )
    assert product.status_code == 201

    with test_session_factory() as db:
        delivered_order = Order(
            customer_id=UUID(customer["id"]),
            farmer_id=UUID(farmer["id"]),
            status=OrderStatus.DELIVERED,
            payment_status="not_processed",
            subtotal=Decimal("80.00"),
            delivery_address="123 Test Street",
            delivery_city="Test City",
            delivery_postal_code="12345",
        )
        db.add(delivered_order)
        db.flush()
        db.add(
            OrderItem(
                order_id=delivered_order.id,
                product_id=UUID(product.json()["id"]),
                product_name="Sweet Mango",
                farm_name="Test Farm",
                quantity=1,
                unit="kg",
                unit_price=Decimal("80.00"),
            )
        )
        db.commit()
        order_id = delivered_order.id

    review_payload = {
        "order_id": str(order_id),
        "product_id": product.json()["id"],
        "rating": 5,
        "comment": "Fresh produce.",
    }
    first_review = client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers=customer_headers,
    )
    assert first_review.status_code == 201, first_review.text
    duplicate_review = client.post(
        "/api/v1/reviews",
        json=review_payload,
        headers=customer_headers,
    )
    assert duplicate_review.status_code == 409


def test_delivery_requires_confirmed_payment_and_deducts_stock(
    client: TestClient,
    test_session_factory: sessionmaker,
) -> None:
    farmer_headers, farmer = register(client, "delivery-farmer@example.com", "farmer")
    _, customer = register(client, "delivery-customer@example.com")
    product = client.post(
        "/api/v1/products",
        json={
            "name": "Delivery Carrot",
            "category_slug": "vegetables",
            "price": "30.00",
            "unit": "kg",
            "available_quantity": 4,
            "location": "Test District",
        },
        headers=farmer_headers,
    )
    assert product.status_code == 201

    with test_session_factory() as db:
        order = Order(
            customer_id=UUID(customer["id"]),
            farmer_id=UUID(farmer["id"]),
            status=OrderStatus.READY,
            payment_status="not_processed",
            subtotal=Decimal("60.00"),
            delivery_address="123 Test Street",
            delivery_city="Test City",
            delivery_postal_code="12345",
        )
        db.add(order)
        db.flush()
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=UUID(product.json()["id"]),
                product_name="Delivery Carrot",
                farm_name="Test Farm",
                quantity=2,
                unit="kg",
                unit_price=Decimal("30.00"),
            )
        )
        db.commit()
        order_id = order.id

    unpaid_delivery = client.patch(
        f"/api/v1/farmer/orders/{order_id}/status",
        json={"status": "delivered"},
        headers=farmer_headers,
    )
    assert unpaid_delivery.status_code == 409
    before_delivery = client.get(
        f"/api/v1/products/{product.json()['id']}"
    ).json()
    assert before_delivery["available_quantity"] == 2

    with test_session_factory() as db:
        order = db.get(Order, order_id)
        assert order is not None
        order.payment_status = "paid"
        db.commit()

    delivered = client.patch(
        f"/api/v1/farmer/orders/{order_id}/status",
        json={"status": "delivered"},
        headers=farmer_headers,
    )
    assert delivered.status_code == 200
    assert delivered.json()["status"] == "delivered"
    after_delivery = client.get(
        f"/api/v1/products/{product.json()['id']}"
    ).json()
    assert after_delivery["available_quantity"] == 2
