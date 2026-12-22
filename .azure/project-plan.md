# VEYA Marketplace

**Status**: Stage 7 complete; awaiting user verification
**Scope**: Build the VEYA direct farmer-to-customer marketplace as specified by the user. Complete one stage at a time and pause for user verification after each stage.

## Product

VEYA connects farmers directly with nearby customers, improves price transparency, reduces food waste, and provides farmers with data-informed selling tools.

## Technology

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router DOM, Lucide React |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | PostgreSQL |
| AI | Python, Pandas, NumPy, scikit-learn |
| Deployment | GitHub, Vercel (frontend), Render (backend) |

## Design

Use the VEYA palette: forest green `#315C38`, sage `#A9BD91`, ivory `#F7F8F2`, harvest gold `#DDA66A`, dark green text `#253D2B`, secondary text `#657467`, and white `#FFFFFF`. Use Manrope or Plus Jakarta Sans, a mobile-first layout, accessible contrast, restrained motion, rounded surfaces, and genuine produce imagery. Create an original leaf-and-growth/connection mark.

## Stages

1. **Project structure and design system** — complete; user verified and approved.
2. **Public pages** — complete; user verified and approved. Includes home, demo product discovery/details, how it works, about, and registration/login routes.
3. **Customer experience** — complete; user verified and approved. Includes browser-only demo cart, wishlist, profile, checkout, local orders, order tracking, categories, and sample farmer search. No real payment or farmer notification occurs.
4. **Farmer experience** — complete; user verified and approved. Includes browser-only listing and stock management, anonymous sample order workflows, local analytics, farm profile, and clearly labelled rule-based decision-support previews.
5. **Admin experience** — complete; user verified and approved. Includes separate fictional records, browser-local search/moderation controls, sample order status management, and aggregate demo reports. Routes remain explicitly unprotected previews, not a live admin console.
6. **Backend and persistence** — complete; user verified and approved. Includes FastAPI routes, SQLAlchemy models, SQLite development/PostgreSQL support, Alembic migrations, Argon2 password hashing, JWT authentication, role-protected customer/farmer/admin APIs, and an admin-provisioning CLI. The frontend remains disconnected; checkout records unpaid orders and does not claim payment success or send farmer notifications.
7. **AI features** — complete; awaiting user verification. Includes a minimum-sample fair-price estimate from VEYA listings/paid completed orders, a scikit-learn Random Forest forecast requiring 14 observed sales days, a clearly labelled stock-coverage surplus heuristic, and weighted farmer recommendations using listing location text, relative price, availability, and ratings. No external market or seasonal data is claimed; empty history produces explicit insufficient-data responses. The frontend pages remain demo-only and are not connected to the AI endpoints.
8. **API integration, verification, and deployment preparation** — connect frontend authentication and marketplace/AI pages to the backend, then run end-to-end checks and prepare Vercel/Render deployment configuration.

No later stage starts until the user verifies the preceding stage.
