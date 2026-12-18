# AURA — Everyday Living, Elevated

A complete, mobile-first online shop for the AURA lifestyle brand, built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4** and **lucide-react**.

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## What's in the shop

| Page | What shoppers can do |
|---|---|
| `/` Home | Categories, banners, Best Sellers, Best Deals, Featured products |
| `/products` | All products with search, category chips, filters (category, price, colour, size, rating, discount, in stock) and sorting. Phones get a Flipkart-style Sort / Filter bar at the bottom and infinite scroll. Filters stay in the URL, so results can be shared |
| `/products/[id]` | Swipeable photo gallery, colour swatches and size buttons (sold-out options crossed out), quantity, stock left, offers with copyable coupon codes, delivery date and pincode check, highlights, description, similar / recently viewed products. **Add to bag** and **Buy now** stay pinned at the bottom on phones |
| `/cart` | Change quantity, remove or save for later, coupon codes, free-delivery progress bar, full price breakdown |
| `/checkout` | Guest checkout or signed-in with saved addresses, Indian address form with state list, order summary, **Razorpay** (UPI, cards, net banking, wallets) or **Cash on Delivery** |
| `/orders/[id]` | Confirmation, progress tracker (placed → confirmed → packed → shipped → delivered), courier tracking, Pay now for unpaid orders, cancel before packing |
| `/track` | Find an order with the order number + mobile number |
| `/account` | Sign in / create account, order history, saved addresses |
| `/wishlist` | Saved products |

Bag and wishlist are kept in the browser, so they survive reloads.

### How orders stay correct

- **Prices are always recalculated on the server** when an order is placed. The browser only sends product, option and quantity.
- **Stock is per option** (for example "Sage / M"). It is reserved when an order is placed, given back when an order is cancelled, and two people can never buy the same last item.
- **Online payments** are confirmed only after the Razorpay signature is checked. If a shopper doesn't finish paying within 30 minutes, the order is cancelled and the stock is released.

## Admin dashboard (`/admin`)

| Section | What you can do |
|---|---|
| **Overview** | Orders today, sales for the last 7 days, orders to ship, low stock, things to fix |
| **Orders** | Tabs by status, search, order details, one-click Confirm → Packed → Shipped (with courier + tracking number) → Delivered, cancel with automatic restock, payment status (mark refunded), notes the customer sees, CSV export |
| **Products** | Add/edit/duplicate/delete, main photo + up to 8 more photos, highlights, full description, **options and variants** (colour with swatch colours, size, capacity, pack… up to 3 options) with price, MRP, stock, SKU and photo for each combination, live/draft, bulk actions, CSV import |
| **Homepage sections** | Choose and order Best Sellers, Best Deals and Featured products |
| **Categories, Banners** | Images, colours, order, show/hide |
| **Coupons** | % or flat ₹ off, minimum order, maximum discount, expiry date, usage limit, show as public offer, usage count |
| **Customers** | Accounts with order count and total spent |
| **Settings & payments** | Delivery fee, free-delivery amount, delivery days, return days, max quantity, Cash on Delivery on/off + fee + limit, Razorpay on/off and connection status |

## Setup

1. Copy `.env.example` to `.env.local` and set at least `ADMIN_PASSWORD`. Until then the admin password is `aura-admin`.
2. For online payments, add your Razorpay keys (test keys first) to `.env.local` and restart. Without keys the shop offers Cash on Delivery only.
3. `npm install`, then `npm run dev` → shop at http://localhost:3000, admin at http://localhost:3000/admin.

Testing payments: with `rzp_test_` keys use Razorpay's test cards, or the UPI id `success@razorpay`.

## Database (MySQL)

The shop works in two modes, chosen by one line in `.env.local`:

| `DATABASE_URL` | Where data is stored |
|---|---|
| not set | JSON files in `content/` and photos in `uploads/` (quick to try) |
| `mysql://…` | **MySQL / MariaDB**: everything, including uploaded photos |

### Set up MySQL on Windows (XAMPP, easiest)

1. Download **XAMPP** from apachefriends.org and install it (only **MySQL** and **phpMyAdmin** are needed).
2. Open the **XAMPP Control Panel** and click **Start** next to **MySQL**. It turns green.
3. In `.env.local` add:
   ```
   DATABASE_URL=mysql://root:@localhost:3306/aura_store
   ```
   (XAMPP's user is `root` with no password, so there is nothing after the colon.)
4. In the VS Code terminal:
   ```
   npm install
   npm run db:check
   npm run dev
   ```
5. Open http://localhost:3000. On this first start the shop **creates the `aura_store` database and its tables**, then **copies in your current products, stock, orders, customers and uploaded photos** from `content/` and `uploads/`. The terminal prints what was copied.
6. To look at the data, open http://localhost/phpmyadmin → `aura_store`.

Using MySQL Installer (MySQL Community Server) instead works the same. Put the root password you chose in the URL: `mysql://root:YourPassword@localhost:3306/aura_store`.

### Tables

| Table | Contents |
|---|---|
| `store_content` | Catalogue, banners, sections, coupons, settings (row 1 = current, row 2 = previous version) |
| `inventory` | Stock per product / variant |
| `orders` | One row per order: number, date, status, phone, customer, total + full details |
| `customers` | Accounts (passwords are hashed) |
| `media` | Photos uploaded in the admin and profile photos |
| `app_secrets` | Key used to sign customer logins |

The import runs only once, while the database is empty. After that MySQL is the source of truth, so the files in `content/` are no longer updated. Back up with phpMyAdmin → Export, or `mysqldump aura_store > backup.sql`.

**Going live:** most Indian hosts (Hostinger, cPanel, a VPS) offer MySQL. Create a database there, put its URL in the server's environment, and run `npm run build && npm start`. On Vercel use a hosted MySQL such as PlanetScale, Aiven or TiDB Cloud.

## Where the data lives (without a database)

| File | Contents |
|---|---|
| `content/store.json` | Products, variants, categories, banners, sections, coupons, settings |
| `content/inventory.json` | Stock for each product / variant |
| `content/orders.json` | Orders (not committed to git: has customer details) |
| `content/customers.json` | Customer accounts with hashed passwords (not committed to git) |
| `uploads/` | Photos uploaded in the admin, served at `/api/media/<file>` |

All storage goes through `lib/content.ts`, which picks `lib/storage/mysql.ts` or `lib/storage/files.ts`.

## Emails, sign-in and policy pages

- **Order emails**: customers get an email (product photos, prices, delivery address, tracking) when an order is placed, confirmed, packed, shipped, delivered or cancelled. Set `SMTP_*` and `MAIL_FROM` in `.env.local`; until then each email is saved as an HTML file in `content/outbox`. Preview and test-send in Admin → Settings.
- **Sign-in**: email + password always works. "Continue with Google", "Continue with Facebook" and mobile number (SMS code) appear once their keys are set (see `.env.example`). While developing, the SMS code is shown on screen.
- **Policy pages**: Privacy policy, Returns & refunds, Shipping policy and Terms at `/policies/...`, edited in Admin → Policy pages and linked from the footer.
- **Marketplace links**: add Amazon, Flipkart and Meesho links to a product (or import them from ASIN / FSN columns) and the product page shows "Buy on …" buttons. With no links, nothing is shown.

## Project structure

```
app/
  page.tsx                     home (uses the shop layout)
  (shop)/layout.tsx            header, footer, bag & wishlist for every shop page
  (shop)/products/…            listing + product page
  (shop)/cart, checkout, orders/[id], track, account, wishlist
  admin/                       dashboard + login
  api/quote                    bag totals (server-side prices, coupons, stock)
  api/checkout (+ verify, pay) place order, Razorpay payment + signature check
  api/razorpay/webhook         payment confirmation from Razorpay
  api/orders/track, cancel     order lookup and customer cancellation
  api/account/…                customer register / login / logout / addresses
  api/admin/…                  content, inventory, orders, customers, uploads
components/                    storefront building blocks (Navbar, ProductCard…)
components/shop/               listing, product page, bag, checkout, order, account
components/admin/              dashboard screens
context/StoreContext.tsx       bag, wishlist, signed-in customer, toasts
data/products.ts               catalogue types, helpers, validation
data/orders.ts                 order types + the price calculation
lib/content.ts                 picks the storage: lib/storage/mysql.ts or lib/storage/files.ts
lib/shop.ts, payments.ts, razorpay.ts, customer-auth.ts, auth.ts
```

## Before going live

- Set strong `ADMIN_PASSWORD` and `SESSION_SECRET` values.
- Switch to live Razorpay keys (after Razorpay KYC) and add the webhook.
- Replace the illustrations with real product photos from the admin.
- Add your own shipping, returns, privacy and terms pages (the footer links point to placeholders).
- Order emails/SMS aren't sent yet. Razorpay emails payment receipts, and customers can follow their order page or `/track`.
