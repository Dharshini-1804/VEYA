import argparse
from getpass import getpass

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.enums import UserRole
from app.models.user import User


def create_admin() -> int:
    try:
        email = str(TypeAdapter(EmailStr).validate_python(input("Admin email: "))).lower()
    except ValidationError:
        print("Enter a valid email address.")
        return 2

    password = getpass("Admin password (12+ characters): ")
    confirmation = getpass("Confirm password: ")
    if len(password) < 12:
        print("Admin passwords must be at least 12 characters.")
        return 2
    if password != confirmation:
        print("Passwords do not match.")
        return 2

    with SessionLocal() as db:
        if db.scalar(select(User.id).where(User.email == email)) is not None:
            print("An account with this email already exists.")
            return 2

        db.add(
            User(
                email=email,
                password_hash=hash_password(password),
                role=UserRole.ADMIN,
            )
        )
        db.commit()

    print("Admin account created. No password was displayed or stored in source files.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="VEYA backend administration commands.")
    parser.add_argument("command", choices=["create-admin"])
    args = parser.parse_args()

    if args.command == "create-admin":
        return create_admin()
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
