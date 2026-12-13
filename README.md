# Wahm Al Khayal — Perfume Shop

Modern Arabic RTL perfume storefront + Node/Express order backend + admin dashboard.

## Products & pricing
- 1 perfume: 950 DZD
- 2 perfumes: 2,000 DZD
- 3 perfumes / PACK: 2,250 DZD
- Products: Khayal Afternoon, Khayal Midnight, Khayal Intense
- The included product photos are the uploaded photos from the owner.

## Run locally
1. Install Node.js 18+.
2. Open a terminal in this folder.
3. Run `npm install`
4. Set an admin password:
   - Windows PowerShell: `$env:ADMIN_PASSWORD="your-password"`
   - macOS/Linux: `export ADMIN_PASSWORD="your-password"`
5. Run `npm start`
6. Open `http://localhost:3000`
7. Admin dashboard: `http://localhost:3000/admin`

If ADMIN_PASSWORD is not set, the server uses `change-me-now`. Change this before putting the site online.

## Backend
- POST `/api/orders` creates an order and stores it in `data/orders.json`.
- GET `/api/admin/orders` returns orders with the admin password.
- PATCH `/api/admin/orders/:id` updates order status.
- Product catalog is stored in `data/products.json`.

For real production use, move orders to a database and use proper authentication/HTTPS rather than the simple demo admin password.
