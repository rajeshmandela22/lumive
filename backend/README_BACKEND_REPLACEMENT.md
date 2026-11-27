# ShopEase backend replacement

This backend is intended to sit beside (not inside) `Frontend` in the main `ShopEase` folder. It serves the frontend at http://localhost:5000 and exposes APIs under /api.

## Before replacing
1. Rename your current `backend` folder to `backend_backup`.
2. Extract this package and copy the `backend` folder beside `Frontend`.
3. Copy your existing `.env` file from `backend_backup` into the new `backend` folder. Never share or commit it.
4. Keep the old folder until the new backend passes all tests.

## Required environment variables
DB_HOST, DB_PORT=3306, DB_USER, DB_PASSWORD, DB_NAME=ecommerce_db, FIREBASE_SERVICE_ACCOUNT_JSON (or configure Google Application Default Credentials), PORT=5000, HOST=0.0.0.0.

FIREBASE_SERVICE_ACCOUNT_JSON must be valid service-account JSON stored as a single-line escaped JSON value or loaded via your secure environment manager. Do not put the service-account file in the frontend.

## Install and run (PowerShell)
```powershell
cd backend
npm install
npm run dev
```
Open http://localhost:5000/api/health and http://localhost:5000/products.html.

## Database
Your existing RDS data must be preserved. Read `database/MIGRATION_README.txt` and take an RDS snapshot/export before applying any SQL. Run only missing-column/table statements. Do not drop ecommerce_db. `schema.sql` is for a fresh database; `seed.sql` is for seeding a fresh database and should not be rerun unless you intend to update seeded product records.

## Firebase
Fill `Frontend/register/js/firebase-config.js` with the Firebase Web App config from Firebase Console. Enable Email/Password provider. Backend Admin SDK needs service-account credentials or Application Default Credentials.

## API endpoints
Public: GET /api/products, GET /api/products/:id, GET /api/feedback, POST /api/contact.
Authenticated: /api/customers/me, /api/cart, /api/wishlist, /api/orders, POST /api/feedback.
Admin: /api/admin/* (Firebase-authenticated account must also have role='admin' in MySQL).

Payment gateway is not included: UPI/card are recorded as pending; this backend does not charge cards or verify UPI payments. COD can be used for actual order placement.
