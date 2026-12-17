# RUNWAY. — V10 alpha

**The art of getting dressed.** An original fashion commerce learning template, built on the V2 runway redesign. MIT-licensed source code. All imagery, merchandise, prices and store activity are illustrative. Fashion images are AI-generated.

![RUNWAY collection](public/images/collection.webp)

## What's included

| Phase | Implementation |
| --- | --- |
| 1–2 | Editorial identity, responsive interactive runway, five looks, drag/swipe, keyboard navigation, animated transitions, clothing hotspots |
| 3 | Dedicated collection and product routes, search, gender and stock filters, sort, related pieces, size and quantity selection |
| 4 | Persistent SQLite catalogue, size-level inventory, order snapshots and API routes; automatic one-time seed of 5 looks and 15 products |
| 5 | Private studio login, dashboard metrics, product creation/editing/unpublishing, size stock editing, collection names/colors, order status management |
| 6 | Persistent browser bag, server-validated simulated checkout, transactional stock reservation, order reference, cancellation/restocking, retry deduplication |
| 7 | Dynamic runway management, image uploads, product galleries, drag/click hotspot editor, custom categories, cleaner unnumbered hero, V6 database migration |

## V10 — Release hardening

V10 keeps the V9 design, data and admin controls. Upgrade from V9 (including the lint fix) by stopping the server, making a copy of the entire `data/` directory and `.env.local`, extracting the V10 patch into your project root, and running `npm install`. Do not overwrite your existing `.env.local`. No database reset is needed; the migration only adds indexes. The full ZIP contains no private store data or credentials.

- **Catalogue performance:** single joined catalogue/variant query, indexed collection and session lookups, reuse of a catalogue snapshot, no hidden distant model image rendering, image decoding/loading priorities. These are code-level optimizations; Lighthouse scores have not been measured.
- **Accessibility:** skip-to-content link, visible focus states, keyboard-focusable runway, reduced-motion scroll handling, labelled navigation and loading/error feedback. This is not a complete WCAG audit.
- **Security:** exact-origin validation (including scheme), admin authorization before reading protected request bodies, strict JSON content types, atomic login-throttle updates, session-token validation and static-image structure/dimension checks. Uploads accept PNG/JPEG/WebP up to 5 MiB and 8192 pixels per axis / 32 megapixels; animations are not supported by the new validation. Existing image data is not rewritten. Header checks are not a full decode, malware scan or metadata scrub. Public hosting still requires abuse protection, a complete security review and stronger authentication.
- **SEO:** dynamic product metadata, canonical URLs, robots.txt, sitemap and Product JSON-LD (descriptive product fields, not real offers). Indexing is disabled by default. Set `RUNWAY_PUBLIC_URL` to your exact HTTP(S) origin (no path), and only set `RUNWAY_ALLOW_INDEXING=true` for a real catalogue that you want indexed. These controls are not a privacy/security boundary. Use the canonical origin when accessing the application behind a proxy; for ordinary localhost usage leave `RUNWAY_PUBLIC_URL` unset.
- **Reliability:** dedicated loading, error, global error and not-found screens; tests and GitHub Actions workflow.

### Release checks

```bash
npm install
npm run check
npx playwright install chromium
npm run test:e2e
npm audit
```

`check` runs lint, the backend suite and the production build. The new development-only dependency is Playwright. Browser tests start a separate production server on port 3100 using a fresh temporary SQLite database and a test-only password; they do not use the existing store database. The test temporary directory can be removed after the suite. On Linux CI the workflow installs Chromium system dependencies as well. Commit the `package-lock.json` created by your local install before publishing; then change CI's `npm install` to `npm ci` for reproducibility. The included workflow has not yet run on GitHub.

Validation performed while preparing V10: 18 backend tests passed, backend TypeScript check passed, all source TS/TSX files parsed without syntax errors, and a V9-to-V10 database upgrade preserved custom products, inventory, uploaded media, accessory overlays, branding and orders. The npm registry was inaccessible in the build environment, so the full Next.js build, lint, audit and browser tests are **not yet verified for V10**. V9's prior successful checks do not certify this version. Use the commands above to verify locally before releasing.

## V9 — Branding and local security foundation

The original runway visuals, featured products, accessory overlays, and checkout remain available. Visit `/admin` → **Branding** to change the store name, SEO description, wordmark accent, editorial/modern typography, studio story, and visibility of six editorial homepage sections. Save and reload the storefront. The runway hero remains enabled. Each look retains its own scene colour. The current demo currency, logo punctuation, section order, and other section text are not editable yet.

Brand settings are persisted in the existing SQLite `settings` table. No database reset or manual migration is required. To upgrade from V8.2, stop the server, back up `data/` and `.env.local`, extract the patch into the project, and restart. Or extract the full archive and copy your data and environment into it. No new npm dependencies.

Security changes: local persistent sign-in throttle (10 incorrect passwords within 10 minutes), JSON request size limits, anti-framing and other defensive HTTP headers. The sign-in throttle is store-wide, appropriate for this local demonstration but susceptible to intentional lockout on a public site. Production needs distributed per-account/IP rate limiting, stronger authentication, security review, deployment configuration and real payment integration. Do not collect real customer information in the demo. Existing origin checks and server-side sessions remain in place.

Performance changes: async decoding for images already marked lazy. No claim of measured speed improvement; a full Lighthouse audit and image pipeline optimization remain pending. All 12 backend tests passed; TypeScript syntax parsing succeeded. Full Next.js typecheck, production build and browser integration tests require installed project dependencies.

## Start locally (Windows / macOS / Linux)

Install **Node.js 22.13+** (use a maintained Node 22 or 24 LTS release) and npm. The built-in `node:sqlite` module is used instead of an external database server or ORM. Node 22 may print an experimental SQLite warning.

Extract the ZIP into a new directory, open the actual `runway-v10` folder in VS Code, and run:

```bash
npm install
```

Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`; macOS/Linux: `cp .env.example .env.local`). Open `.env.local` in the editor and set `RUNWAY_ADMIN_PASSWORD` to a unique password of at least 12 characters. No default password is shipped. The public storefront works without this setting; admin login does not.

```bash
npm run dev
```

Visit http://localhost:3000. The database is created on the first request; no SQL migration command or external account is required. Next.js must be run as a Node server, not a static export. Keep it on a trusted local machine.

| Route | Purpose |
| --- | --- |
| `/` | Animated runway; add a complete look or individual pieces |
| `/collection` | Searchable and filterable product listing |
| `/products/01-a` | Example individual product detail (other IDs are linked from the catalog) |
| `/bag` | Edit quantities, remove pieces, review availability |
| `/checkout` | Fictional shipping details and simulated order |
| `/admin` | Password-protected studio |

## Verify the end-to-end flow

1. Go to `/admin`, sign in using your configured password, and open Products. Change the ivory blazer price and stock for M. Save.
2. Open the storefront in a new tab and refresh. The runway and product detail should display the new price. The product page disables out-of-stock sizes.
3. Create a look in Collections, upload a full-body model, and choose its order and visibility. Create a product in Products, upload its cover and optional gallery, select that collection, publish it, enable **Feature on runway**, and place its hotspot using the preview. Refresh `/` and `/collection` to see the new content. Unpublish or unfeature it and check the result.
4. Choose products from the runway and a product page. Both use the same browser shopping bag. Change quantities on `/bag` and continue to `/checkout`.
5. Use **fictional** details, for example Demo Person, demo@example.test, 123 Example Street, Test City, 12345, Testland. Place the simulated order. No card details are requested, no money is collected, and no shipment or email is sent.
6. Return to admin, refresh, and open Orders. Expand the order; confirm the lines, original prices, customer fields and total. Check that stock decreased. Cancel an order before shipping to see stock restored. Alternatively progress Placed → Processing → Shipped → Delivered.
7. Sign out and confirm the admin asks for a password again. Check mobile layout, keyboard controls and reduced-motion preferences.

Run validation from the project folder:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

`npm test` runs eight backend tests using an in-memory SQLite database. These tests passed in the authoring environment (Node 22.16); the backend also passed strict TypeScript checking. TS/TSX syntax transpilation passed. Full Next.js installation, lint, production build and browser integration tests were not run here because the npm registry was unreachable. Run the commands above locally before publishing and commit the generated `package-lock.json` after successful installation.

## Architecture

```text
src/
  app/
    page.tsx                  # Database-backed animated runway
    collection/page.tsx       # Catalog route
    products/[id]/page.tsx    # Product detail + dynamic metadata
    bag/page.tsx              # Shopping bag
    checkout/page.tsx         # Checkout
    admin/page.tsx            # Server-side session check
    api/store/[...path]/route.ts # JSON API, authorization and validation boundary
    globals.css               # V2 runway + V3–V6 commerce/studio styling
  components/
    Storefront.tsx            # Existing runway behavior, now receives live data
    Commerce.tsx              # Shared shop components, cart, checkout
    Admin.tsx                 # Private studio dashboard and forms
  data/looks.ts               # Initial seed only, not the live catalog
  lib/db.ts                   # Schema, queries, business rules, sessions
public/images/                # Local fashion assets
 tests/store.test.ts          # Backend tests
```

The database uses `collections`, `products`, `variants`, `orders`, `sessions`, `checkout_requests`, `media`, and `settings`. Prices are integer USD dollars; no floating-point currency calculations. Live product and collection data comes from SQLite on each server request. Browser bag contents are untrusted; checkout recalculates all prices and checks size inventory on the server. Inventory is decreased atomically with order creation; on failure the entire transaction rolls back. Orders retain a snapshot of name, price, size and quantity even when catalog items change. The checkout client supplies a request ID for retry deduplication within the checkout session. Cancelled orders restore stock once. The local admin password is configured through the environment, and opaque random session tokens are stored as hashes in SQLite with an eight-hour expiry. The session cookie is HttpOnly, SameSite=Strict, and Secure on HTTPS. JSON mutations require a same-host Origin header.

## API reference

All routes below begin with `/api/store/`. Admin endpoints require a valid session cookie. POST requests use JSON and a same-host Origin header. The UI is the simplest way to exercise them.

| Method | Path | Access | Behavior |
| --- | --- | --- | --- |
| GET | `catalog` | Public | Live products and collections |
| POST | `checkout` | Public | `{items, customer, requestId}`; creates simulated order |
| POST | `login` | Public | `{password}`; sets admin cookie |
| POST | `logout` | Public | Revokes admin session |
| GET | `admin` | Admin | Full catalogue, collections, orders |
| POST | `products` | Admin | Create product with optional runway placement |
| POST | `products/:id` | Admin | Edit product and size variants |
| POST | `collections` | Admin | Create a new collection and model |
| POST | `collections/:id` | Admin | Edit any collection and its model/visibility/order |
| POST | `collections/:id/delete` | Admin | Delete empty collection only |
| POST | `media` | Admin | Upload PNG/JPEG/WebP up to 5 MB (base64 JSON) |
| GET | `media/:id` | Public | Serve uploaded immutable image |
| POST | `orders/:id` | Admin | `{status}`; valid transition only |

Example checkout payload (prices are deliberately absent):

```json
{
  "items": [{"id":"01-a","size":"M","quantity":1}],
  "customer": {"name":"Demo Person","email":"demo@example.test","address":"123 Example Street","city":"Test City","postal":"12345","country":"Testland"},
  "requestId":"unique-client-request-identifier"
}
```

## Data, reset and customization

- The live SQLite file is `data/runway.sqlite`; this directory and `.env.local` are ignored by Git. Shut down the server before copying/backing up the database, or use SQLite's backup facilities.
- To reset all local orders, catalog edits and sessions, stop the server, back up anything important, then delete the **local `data` directory** and restart. Clear the browser's shopping bag separately. Editing `src/data/looks.ts` only changes the initial seed of a fresh database.
- The five original looks are initial seed content only. Admins can create any number of looks, assign any published product as a featured piece, place hotspots, upload cover/model images and galleries, create custom categories, set display order, and hide looks from the runway. Only the active model and four behind it are visible at once; navigation reaches every published runway look. The product catalogue includes all published products, regardless of runway placement. Reload the storefront to see saved changes. Collections containing products cannot be deleted until those products are reassigned. Uploaded images are stored in SQLite; they are public store assets. The basic local upload flow checks signatures and size but does not perform full image decoding, malware scanning or orphan cleanup.
- V6 upgrade: stop the server and back up `data/` (including any SQLite companion files) and `.env.local`. Extract V7 into a new folder, copy your backed-up `data/` and `.env.local` into it, then install and start. Additive schema migrations preserve catalog edits, stock, orders and sessions. Do not delete the database or copy an actively written database.
- Product hiding is intentional instead of hard deletion, preserving historical order relationships. All prices use USD. Shipping simulation is $12 for orders below $200, free at $200+. There is no tax engine or live payment processor.
- The original model imagery is still animated photographic cutouts, not real walking video. Native CSS transitions keep the project dependency-light.

## Before public release

This is a local teaching project, not a production commerce platform. Use fictional customer details. The simple single-admin authentication is not suitable for untrusted public traffic without further work (rate limiting, stronger identity and account controls, secure hosting, security testing and data-retention controls). SQLite is used for portable local setup; hosted/serverless multi-instance deployment requires a suitable persistent database/storage design. Real commerce additionally needs payments, tax, shipping, legal policies and privacy protections. A future release review must include browser, accessibility and production build verification. No GitHub repository or hosted demo was created.

The software source is released under MIT (see `LICENSE`). The bundled fashion imagery is generated for this demonstration, not photography licensed from an external fashion brand. Review image rights for your intended jurisdiction and use before commercial distribution.

## V8 — The editorial storefront

V8 preserves the interactive V7 runway and its database schema. The homepage now includes a selectable lookbook, live collection-linked product details, a scrollable and filterable wardrobe with quick shopping, database-derived category links, a studio story and a full navigable footer. Category links preselect the catalogue filter. The collection, product, bag, checkout and admin screens share the same editorial design system. All product and collection data remains database-driven; no seeded look IDs are required for the new sections. The lookbook shows runway-enabled collections, while the wardrobe and category sections show published products (including catalogue-only collections). The studio story uses existing model images. There are no decorative look or piece counters in the hero.

Upgrade from V7: stop the local server, back up the entire `data/` folder and `.env.local`, and copy both into the V8 project. No schema changes are required. Uploaded media under `data/` must be preserved with the database. Run `npm install` and `npm run dev` from V8. Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build` before release. The checkout remains simulated and this is a local alpha, not production-ready.

### V8.1 — Featured product discovery
- The wardrobe displays all published products newest first, with a Featured only filter alongside categories.
- The lookbook shows every published product marked featured for the chosen visible collection (no four-item limit).
- Runway hotspots link to products; they do not composite clothing or jewellery onto photographs. Upload a replacement model photo to update the outfit itself.
- To upgrade V8, stop the server and overwrite the supplied source files. Keep your existing `data/` directory and `.env.local`. No schema migration or additional dependency is required.

## V8.2 — Featured display and optional accessory composition

All active products marked **Feature on runway & lookbook** now appear in a dedicated wrapping grid at `/#featured`, newest first. This is independent of look selection and collection runway visibility. Existing featured flags are reused. The admin sidebar opens this section in a fresh tab.

To visibly place an accessory on a model, edit the product, enable **Feature on runway & lookbook**, then enable **Show accessory on model photograph (optional)**. Upload a transparent, tightly cropped PNG/WebP of the accessory (a plain white background will remain visible), drag it into place and tune width/rotation, then save. The overlay is separate from the clickable hotspot and is optional; existing products remain unchanged until enabled. This is a 2D manual composition, not AI try-on or automatic garment fitting. For best alignment use model photos prepared to the standard 346:864 frame.

Upgrade by stopping the server, backing up the entire `data/` directory and `.env.local`, extracting the patch into the project root and restarting. The additive SQLite migration retains all existing records and image files. Visit `/#featured` and hard-refresh if an older tab was open.

### V10.1 — Uploaded model fitting

Transparent custom model images are automatically fitted to the visible silhouette in the runway and full-size lookbook. The photo, saved hotspots and accessory layers share the same transform. Existing uploaded images and database coordinates are not changed. Seed artwork remains untouched. For best results use a full-length PNG or WebP with a transparent background and no stray opaque elements; opaque photos are not automatically cropped or background-removed, and very wide poses are width-limited. The editor continues to use the original coordinate frame. If a look has no published featured products, its shopping panel offers a collection link instead of an empty outfit purchase.

Apply the V10.1 patch to V10 (not V9); preserve `data/` and `.env.local`. No new dependencies or schema changes. Run `npm run check`, then `npm run test:e2e` after installing Chromium with Playwright.
