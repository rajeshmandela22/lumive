# ShopEase / LUMIVÉ frontend replacement pack

Copy the files from this `Frontend` folder into your existing `Frontend` folder, preserving the same folder structure. Allow Windows to replace matching files.

## Files included

- `index.html`, `products.html`, `script.js`: fetch products from `GET /api/products`; add products to the authenticated database cart and wishlist.
- `js/api.js`: shared API helper that attaches the current Firebase ID token.
- `register/js/firebase-config.js`: **new file**. Paste your Firebase Web App configuration into the placeholders.
- `register/js/auth.js`, `register/login.html`: shared Firebase registration/login flow and backend account synchronization.
- `cart/cart.html`, `cart/cart.js`: database-backed shopping bag.
- `wishlist.html`, `wishlist.js`: database-backed wishlist.
- `cart/profile.html`, `cart/profile.js`: customer profile, saved address fields, and backend order history.
- `payment.html`, `payment.js`: checkout using `GET /api/orders/quote` and `POST /api/orders`.
- `my-orders.html`, `orders.js`: order history loaded from the backend.
- `order_confirmation/ordercnf.html`, `order_confirmation/script.js`: dynamic order confirmation.
- `admin/admin.html`, `admin/admin.js`: admin dashboard wired to admin API paths.
- `feedback/feedback.html`, `feedback/feedback.js`: expects feedback endpoints to be added in the backend phase.
- `contact/contact.html`, `contact/contact.js`: submit customer messages to the contact API that will be added in the backend phase.
- `contact/about.html`: fixes the broken shared-script path; no dynamic backend integration is needed.
- `checkout/checkout.html`: redirects the old duplicate checkout path to the canonical `payment.html`.

## Setup instructions

1. Keep your existing CSS files. This pack reuses the current stylesheets.
2. Open `Frontend/register/js/firebase-config.js` and paste your Firebase Web App configuration from Firebase Console → Project settings → General → Your apps. This is the public web configuration, not the Admin service-account JSON.
3. Run the Express backend and open `http://localhost:5000`. Do not open the HTML files directly with `file://`.
4. Login is required for cart, wishlist, checkout, profile, and order history.
5. Cash on Delivery is the only payment option that actually places an order. UPI/card are shown as unavailable until a payment gateway is integrated.
6. The admin dashboard requires a MySQL user whose `role` is `admin`.

## Backend phase dependencies

The backend update must align the schema with the customer profile controller, ensure admin-created product IDs are generated, make public product routes read-only, use relational `orders` for admin reporting and status updates, and add feedback endpoints. The customer and reviews admin listings also need backend endpoints.

## Obsolete frontend files

- `catalogue.json` is not used by the updated root product script.
- `cart/script.js` is an old localStorage catalogue script and is no longer loaded by the updated profile or cart pages.
- `checkout/checkout.js` is not used; `checkout/checkout.html` redirects to `payment.html`.
