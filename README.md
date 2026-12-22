# VEYA

VEYA is a direct farmer-to-customer marketplace focused on fresh local produce, transparent pricing, and simpler selling.

## Project status

The project is being built in verified stages. **Stage 8** connects the frontend to the authenticated FastAPI backend. Registration and login create real customer/farmer accounts; role-aware workspaces load account data from protected APIs. Anonymous access remains a clearly labelled local demo. Payment processing is not configured, so checkout creates orders that remain `awaiting_payment` with `payment_status="not_processed"`.

## Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router DOM, Lucide React
- Backend: FastAPI, SQLAlchemy, Pydantic
- Database: SQLAlchemy models and Alembic migrations; SQLite locally, PostgreSQL through `VEYA_DATABASE_URL`
- Deployment targets: Vercel for the frontend and Render for the backend

## Routes in the current stage

- `/` — home
- `/products` — demo catalog with working search, category, and maximum-price filters
- `/products/:slug` — demo product details
- `/how-it-works` and `/about`
- `/login`, `/register`, `/register/customer`, and `/register/farmer`
- `/design-system` — design-system preview
- `/customer/dashboard`, `/customer/products`, `/customer/products/:id`, `/customer/categories`, and `/customer/farmers` — account-backed catalog and recommendations when signed in; clearly labelled previews otherwise
- `/customer/cart`, `/customer/wishlist`, `/customer/checkout`, `/customer/orders`, and `/customer/orders/:orderId/tracking` — API-backed account data and unpaid order records when signed in
- `/customer/profile` and `/customer/help`
- `/farmer/dashboard`, `/farmer/products`, `/farmer/products/new`, `/farmer/products/:id/edit`, `/farmer/stock`, `/farmer/orders`, `/farmer/analytics`, and `/farmer/profile` — live account workflows when signed in
- `/farmer/assistant`, `/farmer/fair-price`, `/farmer/demand`, and `/farmer/surplus` — authenticated decision-support APIs, with demo previews for anonymous access
- `/farmer/help`
- `/admin/dashboard`, `/admin/customers`, `/admin/farmers`, `/admin/products`, `/admin/orders`, and `/admin/reports` — protected live APIs for administrator accounts; fictional preview otherwise

The English/Tamil/Hindi selector localizes public navigation and key controls, as well as customer navigation, dashboard and checkout/profile form labels.

Public `/products` and anonymous customer/farmer/admin workspaces remain labelled previews using fictional data. When authenticated, customer catalog, categories, farmer recommendations, product details, cart, wishlist, checkout, orders/tracking, and profile pages use the VEYA API. Checkout creates order records only; no payment is taken and no farmer is notified. Customer recommendations use textual location matching, not GPS or geographic distance.

Authenticated farmer workspaces create, edit, deactivate, and manage live products and stock; view account orders and paid/delivered sales; update the farm profile; and call the fair-price, demand-forecast, and surplus-detection APIs. Product images use an optional URL; file uploads and identity verification are not connected. Anonymous farmer pages continue to use separate browser-only demo records.

Authenticated administrator workspaces use the protected admin APIs to manage account activation, product visibility, order status transitions, and aggregate reports. The unauthenticated admin route is only a fictional preview and does not grant administrator privileges.

Authentication uses short-lived JWTs held in React memory only; refreshing the page signs the user out. The API reloads each account and checks role permissions for protected routes. The fair-price endpoint compares VEYA listings and paid, delivered order history; demand forecasting requires at least 14 observed sales days; surplus detection is a stock-coverage heuristic, not spoilage prediction. No external market or seasonal data source is connected. Orders reserve stock while awaiting payment; cancellation releases reservations. Delivery requires confirmed payment.

## Requirements

- Node.js 20.19+ or 22.12+
- Python 3.11+

## Run the frontend

From the project root:

```powershell
cd frontend
npm install
cd ..
npm run dev
```

The Vite development server prints the local URL when it starts.
The frontend defaults to `http://127.0.0.1:8000/api/v1`. To use another backend URL, set `VITE_API_BASE_URL` before starting Vite, for example `$env:VITE_API_BASE_URL="https://api.example.com/api/v1"` in PowerShell.

## Run the API

From the project root in PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
Copy-Item .env.example .env
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```

The local API defaults to `sqlite:///./veya.db`; migrations create the schema and seed the Vegetables, Fruits, and Greens categories. Configure `VEYA_DATABASE_URL` in `backend/.env` to use PostgreSQL. Development generates a temporary signing key unless one is configured, so active tokens will not survive an API restart. Set a unique `VEYA_SECRET_KEY` of at least 32 characters before production deployment; production startup rejects a missing or undersized key. Configure `VEYA_CORS_ORIGINS` with the deployed frontend origin.

Create the first administrator from a terminal after migrating the database:

```powershell
python -m app.cli create-admin
```

Admin registration is not available through the public registration endpoint. The health checks are `/health` and `/ready`; interactive API documentation is at `http://127.0.0.1:8000/docs`.

The versioned API includes:

- `/api/v1/auth` — customer/farmer registration, login, and current user
- `/api/v1/categories` and `/api/v1/products` — public catalog and farmer listing management
- `/api/v1/customer/profile` and `/api/v1/farmer/profile`
- `/api/v1/cart` and `/api/v1/wishlist`
- `/api/v1/orders` and `/api/v1/reviews`
- `/api/v1/farmer/orders` — farmer order listing and status changes
- `/api/v1/admin/users`, `/products`, `/orders`, and `/reports` — admin-only management
- `/api/v1/farmer/ai/fair-price` — median and interquartile range from comparable active listings and paid completed orders; recent demand-to-stock context selects a quartile, with a minimum sample requirement
- `/api/v1/farmer/ai/demand-forecast` — deterministic Random Forest forecast from up to 90 days of paid, delivered order history; requires at least 14 sale days
- `/api/v1/farmer/ai/surplus-detection` — transparent stock-coverage heuristic from available inventory and 30-day paid sales; not an expiry or spoilage prediction
- `/api/v1/customer/recommendations` — listing-based farmer ranking using location text, relative price, available stock, and ratings when present; weights and missing-data behavior are returned with the results

The AI endpoints return `insufficient_data` or an empty result rather than fabricating a price, forecast, rating, or recommendation. Fair-price comparisons use VEYA data only, not a live external market feed or seasonal calendar. Farmer location matching is textual, not geospatial. Checkout currently marks orders `not_processed`; connecting a payment provider is required before paid-sales data can populate the forecasting and surplus analyses.

## Checks

Run from the project root:

```powershell
npm run lint
npm run build
```

Run focused backend checks from `backend`:

```powershell
python -m pytest
python -m alembic check
```

## Deployment

Production deployment is intentionally deferred until the deployment stage. The planned targets are Vercel (frontend) and Render (FastAPI backend). Configure production environment variables in the hosting providers; never commit credentials or secrets.
