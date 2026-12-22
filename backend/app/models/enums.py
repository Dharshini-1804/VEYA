from enum import Enum


class UserRole(str, Enum):
    CUSTOMER = "customer"
    FARMER = "farmer"
    ADMIN = "admin"


class OrderStatus(str, Enum):
    AWAITING_PAYMENT = "awaiting_payment"
    PLACED = "placed"
    ACCEPTED = "accepted"
    PREPARING = "preparing"
    READY = "ready"
    DELIVERED = "delivered"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


ORDER_RESERVATION_STATUSES = (
    OrderStatus.AWAITING_PAYMENT,
    OrderStatus.PLACED,
    OrderStatus.ACCEPTED,
    OrderStatus.PREPARING,
    OrderStatus.READY,
)
