# VeloStore — Headless Mini E-Commerce Cart & Checkout API

A full-stack **Laravel 10 + React (TypeScript + Vite + Tailwind CSS)** headless e-commerce platform featuring structured **Laravel API Resources**, **product size/color variants**, a **coupon discount engine**, **persistent guest & authenticated user cart merging**, transactional **checkout**, and an interactive **order tracking page**.

---

## Key Features

- **Headless Catalog & Variants (`ProductResource`, `ProductVariantResource`):**
  - Category filtering & live product search (`Apparel`, `Footwear`, `Accessories`, `Workspace`).
  - Per-variant SKU, size, color swatch (`color_hex`), price delta, and real-time stock tracking.
- **Persistent Guest & User Cart (`X-Cart-Token` + Sanctum):**
  - Guest shoppers receive a persistent `X-Cart-Token` UUID stored in `localStorage` so cart items and coupons survive page refreshes.
  - Signing in or registering automatically merges the guest cart and coupon into the customer's persistent database cart.
- **Coupon Discount Engine:**
  - Supports percentage (`SAVE20`, `WELCOME10`) and fixed-amount (`FLAT15`) coupons with minimum subtotal, expiration date, active status, and max-usage validation.
  - Free shipping automatically applied when post-discount subtotal is \$100+, otherwise \$8 flat rate.
- **Atomic Checkout & Stock Management:**
  - `DB::transaction` with `lockForUpdate()` prevents overselling, deducts variant stock, increments coupon usage, and generates unique order numbers (`ORD-YYYY-XXXX`).
- **Order Tracking & Fulfillment Timeline:**
  - Public order lookup by Order Number + Email (`GET /api/orders/track/{orderNumber}`).
  - Visual 4-step fulfillment timeline (`Confirmed` -> `Packed` -> `Shipped` -> `Delivered`) plus interactive **Simulate Next Fulfillment Step** demo button.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Backend API** | Laravel 10 (PHP 8.1+), Laravel API Resources, Sanctum |
| **Database** | MySQL or SQLite (default for instant local setup) |
| **Frontend SPA** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| **Testing** | PHPUnit Feature Tests (`tests/Feature/StorefrontFlowTest.php`) |

---

## Project Structure

```text
laravel-react-headless-store/
├── backend/                          # Laravel 10 Headless API
│   ├── app/
│   │   ├── Http/Controllers/Api/     # Auth, Product, Cart, Checkout, Order controllers
│   │   ├── Http/Resources/           # ProductResource, CartResource, OrderResource
│   │   ├── Models/                   # Product, ProductVariant, Coupon, Cart, Order
│   │   └── Services/CartService.php  # Guest + User cart resolution & merge
│   ├── database/
│   │   ├── migrations/               # Products, Variants, Coupons, Carts, Orders
│   │   └── seeders/DatabaseSeeder.php
│   ├── routes/api.php
│   └── tests/Feature/StorefrontFlowTest.php
├── frontend/                         # React + TypeScript + Vite Storefront
│   ├── src/
│   │   ├── api.ts                    # Sanctum + X-Cart-Token client
│   │   ├── types.ts
│   │   └── App.tsx                   # Storefront, Variant Picker, Cart Drawer, Checkout & Tracker
│   └── vite.config.ts                # Proxies /api -> http://127.0.0.1:8001
└── README.md
```

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Public | Filterable catalog with variants |
| `GET` | `/api/products/{slug}` | Public | Single product & variants |
| `GET` | `/api/cart` | Guest / Sanctum | Fetch persistent cart & totals |
| `POST` | `/api/cart/items` | Guest / Sanctum | Add variant to cart |
| `PATCH` | `/api/cart/items/{id}` | Guest / Sanctum | Update item quantity |
| `DELETE` | `/api/cart/items/{id}` | Guest / Sanctum | Remove item from cart |
| `POST` | `/api/cart/coupon` | Guest / Sanctum | Validate & apply coupon code |
| `DELETE` | `/api/cart/coupon` | Guest / Sanctum | Remove applied coupon |
| `POST` | `/api/checkout` | Guest / Sanctum | Validate stock & place order |
| `GET` | `/api/orders/track/{orderNumber}` | Public | Order tracking lookup |
| `POST` | `/api/orders/{orderNumber}/advance-status` | Public (Demo) | Advance fulfillment status |
| `POST` | `/api/auth/register` | Public | Register & merge guest cart |
| `POST` | `/api/auth/login` | Public | Login & merge guest cart |
| `GET` | `/api/orders` | Sanctum | Authenticated customer orders |

---

## Step-by-Step Installation Guide

### Prerequisites
- **PHP >= 8.1** (`pdo_sqlite` or `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `zip`)
- **Composer >= 2.x**
- **Node.js >= 18.x** & **npm**

### Step 1: Clone the Repository
```bash
git clone https://github.com/girid3220-ship-it/laravel-react-headless-store.git
cd laravel-react-headless-store
```

### Step 2: Setup Laravel Backend (`backend/`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```
- **SQLite (Default):**
  ```bash
  touch database/database.sqlite
  ```
- **Or MySQL:** Create database `velostore_headless` and update `DB_CONNECTION=mysql` + credentials in `backend/.env`.

Run migrations, seed sample catalog + coupons + demo order, and start the API server on port `8001`:
```bash
php artisan migrate --seed
php artisan serve --port=8001
```

### Step 3: Setup React Frontend (`frontend/`)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5174`** in your browser.

### Demo Data & Coupon Codes
- **Demo Customer:** `demo@velostore.dev` / `password123`
- **Sample Trackable Order:** `ORD-2026-1001` (`demo@velostore.dev`)
- **Coupons:** `SAVE20` (20% off \$50+), `FLAT15` (\$15 off \$40+), `WELCOME10` (10% off)

### Run Automated Tests
```bash
cd backend
php artisan test
```

---

## Author
**Deepak Giri** — Full-Stack Developer (Laravel, React, PHP, MySQL, PrestaShop)
- Portfolio: https://deepakgiri001.vercel.app
- GitHub: https://github.com/girid3220-ship-it
- LinkedIn: https://www.linkedin.com/in/deepak-giri01/
