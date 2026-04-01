# Smart Billing & Stock Intelligence System

A full-stack inventory management and billing application with AI-powered features for predictive restocking, automated invoice collection, and customer churn detection.

## Architecture

```
┌──────────────────────────────────────────────────┐
│                   Frontend (React)                │
│  Vite + TypeScript + Tailwind CSS + Framer Motion │
│                                                    │
│  Pages: Dashboard | Products | Customers           │
│         Billing   | Analytics | Landing            │
│                                                    │
│  API Client (src/lib/api.ts) ──── /api/* ─────────┤
└──────────────────────────────────┬─────────────────┘
                                   │ HTTP (JSON)
                                   │ Dev: Vite proxy → :8000
                                   │ Prod: Vercel rewrites
┌──────────────────────────────────▼─────────────────┐
│                 Backend (Flask)                      │
│  Python 3 + Flask + SQLAlchemy + Flask-CORS          │
│                                                      │
│  Endpoints: /api/products     (GET, POST)            │
│             /api/customers    (GET, POST)             │
│             /api/invoices     (GET, POST)             │
│             /api/dashboard/stats   (GET)              │
│             /api/analytics/revenue (GET)              │
│             /api/analytics/stock   (GET)              │
│             /api/health            (GET)              │
│                                                      │
│  Validation → Stock Deduction → Response              │
└──────────────────────────────────┬─────────────────┘
                                   │
                        ┌──────────▼──────────┐
                        │   SQLite (Dev)       │
                        │   PostgreSQL (Prod)  │
                        └─────────────────────┘
```

## Tech Stack

| Layer     | Technology                          | Rationale                                        |
|-----------|-------------------------------------|--------------------------------------------------|
| Frontend  | React 19 + TypeScript + Vite        | Type safety, fast HMR, modern bundling           |
| Styling   | Tailwind CSS v4                     | Utility-first, consistent design tokens          |
| Animation | Framer Motion                       | Physics-based transitions, layout animations     |
| Backend   | Python + Flask                      | Lightweight, explicit routing, easy testing       |
| ORM       | Flask-SQLAlchemy                    | Clean model definitions, migration-ready         |
| Database  | SQLite (dev) / PostgreSQL (prod)    | Zero-config locally, scalable in production      |
| Auth      | Clerk (optional)                    | Drop-in auth with demo mode fallback             |

## Key Technical Decisions

### 1. Input Validation at API Boundary
Every POST endpoint validates all fields before touching the database. Empty names, negative prices, and negative stock values are rejected with structured `{ "error": "message" }` responses and appropriate HTTP status codes (400, 404).

**Why:** Prevents invalid states from ever entering the database. The frontend displays these error messages directly via toast notifications.

### 2. Atomic Stock Deduction on Invoice Creation
When an invoice is created, stock is deducted atomically within the same database transaction. If any item has insufficient stock, the entire transaction is rolled back.

**Why:** Prevents the invalid state of negative inventory. This is the most critical business rule in a billing system.

### 3. Status Derived from Stock Level
Product status (`in_stock`, `low_stock`, `out_of_stock`) is automatically computed from the stock quantity via `Product.update_status()`. The UI never sets status manually.

**Why:** A single source of truth eliminates inconsistency between stock count and status label.

### 4. Currency in ₹ (INR)
All monetary values use Indian Rupees. The frontend formats using `toLocaleString('en-IN')` for proper comma placement (e.g., ₹10,999). The backend stores raw float values without currency symbols.

### 5. Separation of Concerns
- `models.py` — Data models and business logic (status derivation)
- `routes.py` — HTTP handling, validation, and response formatting
- `database.py` — Database connection configuration
- `api.ts` — Single typed API client for all frontend-backend communication

### 6. Demo Mode
The app works without Clerk authentication keys. When `VITE_CLERK_PUBLISHABLE_KEY` is not set, it runs in demo mode with a mock user avatar.

## Setup Instructions

### Prerequisites
- Python 3.9+
- Node.js 18+

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # macOS/Linux
pip install -r requirements.txt
python api/index.py             # Starts on http://localhost:8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                     # Starts on http://localhost:5173
```

The Vite dev server automatically proxies `/api/*` requests to the Flask backend.

### Run Tests
```bash
cd backend
source venv/bin/activate
python -m unittest test_api -v
```

## Database Schema

```
products
├── id          VARCHAR(36) PK
├── name        VARCHAR(100) NOT NULL
├── price       FLOAT NOT NULL
├── stock       INTEGER NOT NULL DEFAULT 0
├── status      VARCHAR(20) DEFAULT 'in_stock'
└── created_at  DATETIME

customers
├── id          VARCHAR(36) PK
├── name        VARCHAR(100) NOT NULL
├── contact     VARCHAR(100) NOT NULL
├── total_spend FLOAT DEFAULT 0.0
├── last_order  VARCHAR(50)
├── risk        VARCHAR(20) DEFAULT 'low'
└── risk_reason TEXT

invoices
├── id            VARCHAR(36) PK
├── customer_name VARCHAR(100) NOT NULL
├── total_amount  FLOAT NOT NULL
├── status        VARCHAR(20) DEFAULT 'pending'
└── created_at    DATETIME

invoice_items
├── id           VARCHAR(36) PK
├── invoice_id   VARCHAR(36) FK → invoices.id
├── product_id   VARCHAR(36) FK → products.id
├── product_name VARCHAR(100) NOT NULL
├── quantity     INTEGER NOT NULL
└── unit_price   FLOAT NOT NULL
```

## API Endpoints

| Method | Endpoint                | Description                              |
|--------|-------------------------|------------------------------------------|
| GET    | `/api/health`           | Health check                             |
| GET    | `/api/products`         | List all products                        |
| POST   | `/api/products`         | Create product (validates name, price ≥0)|
| GET    | `/api/customers`        | List all customers                       |
| POST   | `/api/customers`        | Create customer (validates name, contact)|
| GET    | `/api/invoices`         | List all invoices with items             |
| POST   | `/api/invoices`         | Create invoice, deduct stock atomically  |
| GET    | `/api/dashboard/stats`  | Aggregated stats (revenue, counts)       |
| GET    | `/api/analytics/revenue`| Monthly revenue from paid invoices       |
| GET    | `/api/analytics/stock`  | Per-product stock levels                 |

## Tradeoffs & Known Limitations

1. **SQLite for local dev**: Not suitable for concurrent writes in production. The app is designed to swap to PostgreSQL via the `DATABASE_URL` environment variable with zero code changes.

2. **No database migrations**: Using `db.create_all()` for simplicity. In production, would use Flask-Migrate/Alembic for versioned schema changes.

3. **Seed data on startup**: The database is seeded with sample data if empty. This is convenient for demos but would be removed in production.

4. **AI features are simulated**: OCR scanning, supplier negotiation, and churn prediction show realistic UI flows but don't connect to actual ML models. This is clearly scoped as a UI/UX demonstration.

5. **No pagination**: Product and customer lists load all records. Would add cursor-based pagination for datasets > 1000 rows.

6. **Float for currency**: Using float for monetary values. In a production billing system, would use `Decimal` or store amounts in paise (integer) to avoid floating-point precision issues.

## AI Usage Disclosure

This project was developed with AI assistance (Gemini/Claude) for:
- Boilerplate generation (model definitions, route structure)
- UI component styling (Tailwind classes, animation configurations)
- Test case structure

All AI-generated code was reviewed, tested, and modified to fit the project's architecture. Key decisions (validation rules, stock deduction logic, data flow architecture) were made by the developer.

## Extension Approach

To add a new feature (e.g., "Purchase Orders"):
1. Add model in `backend/api/models.py`
2. Add validated routes in `backend/api/routes.py`
3. Add tests in `backend/test_api.py`
4. Add typed API methods in `frontend/src/lib/api.ts`
5. Create page component in `frontend/src/pages/`
6. Add route in `frontend/src/App.tsx`

This pattern ensures each new feature follows the same boundaries without impacting existing code.
