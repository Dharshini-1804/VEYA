import re
from decimal import Decimal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_roles
from app.db.session import get_db
from app.models.catalog import Category, Product
from app.models.enums import UserRole
from app.models.user import FarmerProfile, User
from app.schemas.auth import FarmerProfileRead, FarmerProfileUpdate
from app.schemas.catalog import CategoryRead, ProductCreate, ProductRead, ProductUpdate
from app.services.inventory import available_quantities, available_quantity

router = APIRouter(tags=["catalog"])


def product_response(
    product: Product,
    category: Category,
    farmer: FarmerProfile,
    *,
    available_stock: int | None = None,
) -> ProductRead:
    return ProductRead(
        id=product.id,
        farmer_id=product.farmer_id,
        name=product.name,
        slug=product.slug,
        category=CategoryRead.model_validate(category),
        farm_name=farmer.farm_name,
        price=product.price,
        unit=product.unit,
        available_quantity=(
            product.available_quantity if available_stock is None else available_stock
        ),
        location=product.location,
        description=product.description,
        photo_url=product.photo_url,
        is_active=product.is_active,
        created_at=product.created_at,
    )


def get_product_with_details(
    db: Session,
    product_id: UUID,
    *,
    active_only: bool = True,
    farmer_active_only: bool = True,
) -> tuple[Product, Category, FarmerProfile] | None:
    statement = (
        select(Product, Category, FarmerProfile)
        .join(Category, Product.category_id == Category.id)
        .join(FarmerProfile, Product.farmer_id == FarmerProfile.user_id)
        .join(User, Product.farmer_id == User.id)
        .where(Product.id == product_id)
    )
    if active_only:
        statement = statement.where(Product.is_active.is_(True))
    if farmer_active_only:
        statement = statement.where(User.is_active.is_(True))
    result = db.execute(statement).first()
    if result is None:
        return None
    return result[0], result[1], result[2]


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:80] or f"produce-{uuid4().hex[:8]}"


@router.get("/categories", response_model=list[CategoryRead])
def list_categories(db: Session = Depends(get_db)) -> list[Category]:
    return list(db.scalars(select(Category).order_by(Category.name)).all())


@router.get("/products", response_model=list[ProductRead])
def list_products(
    search: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=40),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[ProductRead]:
    statement = (
        select(Product, Category, FarmerProfile)
        .join(Category, Product.category_id == Category.id)
        .join(FarmerProfile, Product.farmer_id == FarmerProfile.user_id)
        .join(User, Product.farmer_id == User.id)
        .where(Product.is_active.is_(True), User.is_active.is_(True))
    )
    if search:
        statement = statement.where(Product.name.ilike(f"%{search.strip()}%"))
    if category:
        statement = statement.where(Category.slug == category)
    if min_price is not None:
        statement = statement.where(Product.price >= min_price)
    if max_price is not None:
        statement = statement.where(Product.price <= max_price)

    results = list(db.execute(
        statement.order_by(Product.created_at.desc()).limit(limit).offset(offset)
    ))
    stock_by_product = available_quantities(db, (row[0] for row in results))
    return [
        product_response(
            product,
            category_row,
            farmer,
            available_stock=stock_by_product[product.id],
        )
        for product, category_row, farmer in results
    ]


@router.get("/products/{product_id}", response_model=ProductRead)
def read_product(product_id: UUID, db: Session = Depends(get_db)) -> ProductRead:
    result = get_product_with_details(db, product_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found.")
    product, category, farmer = result
    return product_response(
        product,
        category,
        farmer,
        available_stock=available_quantity(db, product),
    )


@router.post(
    "/products",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.FARMER)),
) -> ProductRead:
    category = db.scalar(select(Category).where(Category.slug == payload.category_slug))
    if category is None:
        raise HTTPException(status_code=422, detail="Unknown product category.")

    profile = db.get(FarmerProfile, current_user.id)
    if profile is None:
        raise HTTPException(
            status_code=409,
            detail="Create a farm profile before listing products.",
        )

    slug = slugify(payload.name)
    if db.scalar(
        select(Product.id).where(
            Product.farmer_id == current_user.id,
            Product.slug == slug,
        )
    ) is not None:
        slug = f"{slug[:88]}-{uuid4().hex[:8]}"

    product = Product(
        farmer_id=current_user.id,
        category_id=category.id,
        slug=slug,
        name=payload.name.strip(),
        price=payload.price,
        unit=payload.unit.strip(),
        available_quantity=payload.available_quantity,
        location=payload.location.strip(),
        description=payload.description.strip(),
        photo_url=str(payload.photo_url) if payload.photo_url else None,
    )
    db.add(product)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        constraint_name = getattr(getattr(error.orig, "diag", None), "constraint_name", None)
        if (
            constraint_name == "uq_products_farmer_slug"
            or "UNIQUE constraint failed: products.farmer_id, products.slug"
            in str(error.orig)
        ):
            raise HTTPException(
                status_code=409,
                detail="A product with this name already exists for your farm.",
            ) from None
        raise
    db.refresh(product)
    return product_response(
        product,
        category,
        profile,
        available_stock=available_quantity(db, product),
    )


@router.patch("/products/{product_id}", response_model=ProductRead)
def update_product(
    product_id: UUID,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProductRead:
    result = get_product_with_details(
        db,
        product_id,
        active_only=False,
        farmer_active_only=current_user.role is not UserRole.ADMIN,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Product not found.")

    product, category, farmer = result
    if current_user.role is not UserRole.ADMIN and product.farmer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You cannot edit this product.")

    values = payload.model_dump(exclude_unset=True)
    if any(value is None for key, value in values.items() if key != "photo_url"):
        raise HTTPException(
            status_code=422,
            detail="Required product fields cannot be set to null.",
        )
    category_slug = values.pop("category_slug", None)
    if category_slug is not None:
        category = db.scalar(select(Category).where(Category.slug == category_slug))
        if category is None:
            raise HTTPException(status_code=422, detail="Unknown product category.")
        product.category_id = category.id

    requested_stock = values.get("available_quantity")
    if requested_stock is not None:
        locked_product = db.scalar(
            select(Product)
            .where(Product.id == product.id)
            .with_for_update()
        )
        if locked_product is None:
            raise HTTPException(status_code=404, detail="Product not found.")
        reserved_stock = (
            locked_product.available_quantity
            - available_quantity(db, locked_product)
        )
        if requested_stock < reserved_stock:
            raise HTTPException(
                status_code=409,
                detail="Stock cannot be reduced below quantities reserved in pending orders.",
            )
        product = locked_product

    for key, value in values.items():
        if key == "photo_url":
            setattr(product, key, str(value) if value else None)
        elif value is not None:
            setattr(product, key, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(product)
    return product_response(
        product,
        category,
        farmer,
        available_stock=available_quantity(db, product),
    )


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_product(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found.")
    if current_user.role is not UserRole.ADMIN and product.farmer_id != current_user.id:
        raise HTTPException(status_code=403, detail="You cannot remove this product.")

    product.is_active = False
    db.commit()


@router.get("/farmer/products", response_model=list[ProductRead])
def list_farmer_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.FARMER)),
) -> list[ProductRead]:
    results = db.execute(
        select(Product, Category, FarmerProfile)
        .join(Category, Product.category_id == Category.id)
        .join(FarmerProfile, Product.farmer_id == FarmerProfile.user_id)
        .where(Product.farmer_id == current_user.id)
        .order_by(Product.created_at.desc())
    )
    results = list(results)
    stock_by_product = available_quantities(db, (row[0] for row in results))
    return [
        product_response(
            product,
            category,
            farmer,
            available_stock=stock_by_product[product.id],
        )
        for product, category, farmer in results
    ]


@router.get("/farmer/profile", response_model=FarmerProfileRead)
def read_farmer_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.FARMER)),
) -> FarmerProfile:
    profile = db.get(FarmerProfile, current_user.id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Farm profile not found.")
    return profile


@router.put("/farmer/profile", response_model=FarmerProfileRead)
def update_farmer_profile(
    payload: FarmerProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.FARMER)),
) -> FarmerProfile:
    profile = db.get(FarmerProfile, current_user.id)
    if profile is None:
        profile = FarmerProfile(user_id=current_user.id, **payload.model_dump())
        db.add(profile)
    else:
        profile.farm_name = payload.farm_name.strip()
        profile.location = payload.location.strip()
        profile.phone = payload.phone

    db.commit()
    db.refresh(profile)
    return profile
