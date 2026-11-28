# Feature Ticket List (FTL): Shop Purchase & Invoice Tracker

> **Document Status:** Draft / Living Document (Updated iteratively after discussions)  
> **Version:** 1.0.0  
> **Last Updated:** 2026-11-25  
> **Author Role:** Senior Engineering Lead  
> **Source Alignment:** `Product_Requirements_Document.md` (`v1.0.0`)

---

## 1. How to Use This Ticket List

Each ticket below breaks the PRD (the feature IDs in the PRD) into a **from-scratch, buildable engineering task** with:
- **Priority Label:** `Must-Have for Launch` (P0) | `Should-Have` (P1) | `Nice-to-Have` (P2)
- **Dependencies:** Upstream tickets that must be completed first
- **Clear Description & Acceptance Criteria** (keeping files modular and as concise as possible without imposing rigid line-count limits that could restrict functionality)
- **AI Coding Prompt:** A self-contained prompt you can paste directly into an AI coding assistant in a fresh project folder to build that ticket from scratch.

---

## 2. Ticket Index & Dependency Overview

| Ticket ID | Feature Name | PRD Ref | Priority | Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **TKT-001** | Project Bootstrap, App Shell & Dual Navigation | F-01 | `Must-Have for Launch` | None |
| **TKT-002** | Offline-First IndexedDB Storage Engine (`Dexie.js`) | F-02 | `Must-Have for Launch` | TKT-001 |
| **TKT-003** | Seed Data Loader (`Cash Purchase (Default)` & 11 Units) | F-13 | `Must-Have for Launch` | TKT-002 |
| **TKT-004** | Settings Store, Feature Toggles & Live Status Hydration | F-01, F-16 | `Must-Have for Launch` | TKT-002, TKT-003 |
| **TKT-005** | Pure Domain Services: Paise-Safe GST Math, Unit Breakdown & `PRD-XXXX` IDs | F-05, F-06, F-07 | `Must-Have for Launch` | TKT-002 |
| **TKT-006** | Interactive Bill Header & Inline Quick Seller Modal | F-03, F-04 | `Must-Have for Launch` | TKT-003, TKT-004 |
| **TKT-007** | Bill Photo Capture, ~200KB Compression & `[ ] Photo Link` | F-10 | `Must-Have for Launch` | TKT-002, TKT-004 |
| **TKT-008** | Product Autocomplete, Inline `PRD-XXXX` Modal & `[📦]` Qty Breakdown | F-03, F-04, F-05, F-06 | `Must-Have for Launch` | TKT-004, TKT-005 |
| **TKT-009** | Live Bill Summary, Save Bill & Automatic Product Price History Update | F-03, F-07, F-08 | `Must-Have for Launch` | TKT-005, TKT-006, TKT-007, TKT-008 |
| **TKT-010** | In-App Zoomable Image Lightbox Viewer | F-11 | `Must-Have for Launch` | TKT-007 |
| **TKT-011** | Bills History List, Month/Search Filters, Edit & Soft-Delete | F-12 | `Must-Have for Launch` | TKT-009, TKT-010 |
| **TKT-012** | Global Quick Omni-Search (`Ctrl + K` / `/`) | F-09 | `Must-Have for Launch` | TKT-003, TKT-004, TKT-009 |
| **TKT-013** | Products Master Catalog & Price History Detail View | F-13, F-20 | `Must-Have for Launch` | TKT-009, TKT-010 |
| **TKT-014** | Sellers Master Catalog & Linked Bills View | F-13 | `Must-Have for Launch` | TKT-003, TKT-009 |
| **TKT-015** | Exact GST Purchase Register Grouping & Preview Table | F-14 | `Must-Have for Launch` | TKT-005, TKT-009 |
| **TKT-016** | Exact GST Register Excel (`.xlsx`) & PDF (`.pdf`) Exporters | F-14 | `Must-Have for Launch` | TKT-015 |
| **TKT-017** | JSON Database Backup & Validated Restore | F-15 | `Must-Have for Launch` | TKT-002 |
| **TKT-018** | Interactive Settings Screen (All Category Toggles) | F-16 | `Should-Have` | TKT-004 |
| **TKT-019** | Custom Units Manager (Add & Safe-Delete Validation) | F-17 | `Should-Have` | TKT-003, TKT-018 |
| **TKT-020** | Native Android APK and Core Workflows | F-19 | `Must-Have for Launch` | TKT-007, TKT-016, TKT-024 |
| **TKT-021** | Android and Web Record and Photo Sync | F-18 | `Must-Have for Launch` | TKT-002, TKT-009, TKT-020 |
| **TKT-022** | Automated Unit & E2E Test Suite (Vitest + Playwright) | Quality | `Should-Have` | TKT-005, TKT-009, TKT-015 |
| **TKT-023** | Camera Barcode Scanner for Product Lookup | F-21 | `Nice-to-Have` *(TBD)* | TKT-008, TKT-020 |
| **TKT-024** | First-Run Owner PIN & Local Staff Role Restrictions | F-22 | `Must-Have for Launch` | TKT-004 |

---


## 3. Detailed Buildable Feature Tickets

---

### TKT-001: Project Bootstrap, App Shell & Dual Navigation
- **PRD Ref:** `F-01`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** None
- **Description:**  
  Initialize a fresh React 18 + Vite + Tailwind CSS project (`shop-purchase-tracker`) with `lucide-react`, `clsx`, and `tailwind-merge`. Build the root application shell (`src/App.jsx`), launch `SplashScreen.jsx`, sticky `Header.jsx` (shop identity badge, `OmniSearch` slot, offline/sync status pills), responsive `Navigation.jsx` (desktop top tab bar + mobile fixed bottom bar), and clean placeholder/layout shells for the 6 feature views (`NewBillView`, `BillsListView`, `ProductsView`, `SellersView`, `ReportsView`, `SettingsView`).
- **Acceptance Criteria:**
  - `npm run dev` and `npm run build` succeed cleanly from a fresh folder.
  - Design system tokens match `Frontend_Specification_Document.md` (`slate-100` canvas, `emerald-600` primary accents, `cyan-900` report header, mobile `user-scalable=no` viewport).
  - Desktop (`md:`+) displays top horizontal tabs; mobile (`< md`) displays fixed bottom nav without overlapping page content (`pb-16`).
  - All files under `src/` are cleanly separated and as concise as possible without restricting functionality.
- **AI Coding Prompt:**
  > Initialize a fresh React 18 + Vite + Tailwind CSS project named `shop-purchase-tracker` with `lucide-react`, `clsx`, and `tailwind-merge`. Configure `vite.config.js` (port 3000), `tailwind.config.js` (with `primary` green scale `50/100/500/600/700`), and `index.html` (`user-scalable=no` mobile POS viewport, `bg-slate-100 text-slate-800`). Build `src/App.jsx` and `src/components/common/`: `SplashScreen.jsx`, `Header.jsx` (default shop `"ShyamBihari General Store"`, `"Lohta, Varanasi, UP"`, `OmniSearch` slot, and Offline/Local/Sync pills), `OmniSearch.jsx` (search input shell), and `Navigation.jsx` (desktop sidebar/tabs + mobile fixed bottom bar across `new-bill`, `bills`, `products`, `sellers`, `reports`, `settings`). Create modular initial view layouts for `NewBillView` (`BillHeaderForm`, `BillAttachmentWidget`, `BillItemsTable`, `BillItemRow`, `BillSummaryCard`), `BillsListView`, `ProductsView`, `SellersView`, `ReportsView`, and `SettingsView`. Keep files clean, modular, and concise without restricting functionality.

---

### TKT-002: Offline-First IndexedDB Storage Engine (`Dexie.js`)
- **PRD Ref:** `F-02`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-001`
- **Description:**  
  Install `dexie` and build the local-first database layer (`src/services/db.js` and `src/services/storageService.js`) with stores for `sellers`, `units`, `products`, `purchase_bills`, `bill_items`, `product_price_history`, `bill_attachments`, `app_settings`, and `sync_meta`. Ensure every syncable record includes `id` (UUIDv4), `updated_at`, `synced: false`, and `is_deleted: false`. Request persistent storage via `navigator.storage?.persist?.()`.
- **Acceptance Criteria:**
  - `Dexie` database initializes offline with indexed keys (`product_id`, `bill_date`, `seller_id`, `synced`, `is_deleted`).
  - Helper functions in `storageService.js` stamp `id` (`crypto.randomUUID()`), `updated_at` (ISO string), `synced: false`, and `is_deleted: false` on writes.
  - Soft-delete sets `is_deleted: true` and `synced: false` instead of hard-deleting records.
  - Files remain modular and concise; `npm run build` succeeds.
- **AI Coding Prompt:**
  > In the `shop-purchase-tracker` project root, install `dexie` (`npm install dexie`). Create `src/services/db.js` and `src/services/storageService.js` (keep files concise and modular without restricting functionality). In `db.js`, define a Dexie database `ShopTrackerDB` v1 with indexed tables: `sellers`, `units`, `products`, `purchase_bills`, `bill_items`, `product_price_history`, `bill_attachments`, `app_settings`, and `sync_meta`. In `storageService.js`, export clean helper functions (`createRecord`, `updateRecord`, `softDeleteRecord`, `getActiveRecords`) that automatically populate UUIDv4 `id`, ISO `updated_at`, `synced: false`, and `is_deleted: false`. Also call `navigator.storage?.persist?.()` safely on initialization. Keep zero UI code in `services/`.

---

### TKT-003: Seed Data Loader (`Cash Purchase (Default)` & 11 Default Units)
- **PRD Ref:** `F-13`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-002`
- **Description:**  
  Create `src/data/seedSellers.js`, `src/data/seedUnits.js`, and `src/services/seedService.js` to idempotently populate the local database on first launch with: (1) ONLY the `"Cash Purchase (Default)"` seller (`is_cash_default: true`) so the supplier list starts clean with zero preloaded demo vendors, and (2) 11 default units (`pcs`, `cs`, `box`, `pkt`, `kg`, `gm`, `ltr`, `ml`, `bag`, `tin`, `dz`) as removable starter units. *(Any multi-seller demo data lives strictly in `src/services/__tests__/` fixtures.)*
- **Acceptance Criteria:**
  - Running `initializeSeedData()` on an empty DB inserts ONLY 1 `"Cash Purchase (Default)"` seller and 11 removable starter units.
  - Re-running `initializeSeedData()` on subsequent app launches does NOT create duplicates (checks `sync_meta.seed_initialized`).
  - Seed data and loader stay cleanly separated (`seedSellers`, `seedUnits`, `seedService`) and concise.
- **AI Coding Prompt:**
  > In the project root, create `src/data/seedSellers.js`, `src/data/seedUnits.js`, and `src/services/seedService.js` (keep each file concise and modular). `seedSellers.js` must export ONLY 1 default `"Cash Purchase (Default)"` entry (`is_cash_default: true`)—do NOT include demo sellers in production seed data (keep demo sellers in test fixtures only). `seedUnits.js` must export the 11 removable starter units: `pcs`, `cs`, `box`, `pkt`, `kg`, `gm`, `ltr`, `ml`, `bag`, `tin`, `dz`. `seedService.js` must check `sync_meta` in Dexie (`src/services/db.js`) so seeding runs idempotently once on first launch without duplicating data on reloads.

---

### TKT-004: Settings Store, Feature Toggles & Live Status Hydration
- **PRD Ref:** `F-01`, `F-16`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-002`, `TKT-003`
- **Description:**  
  Create `src/context/SettingsContext.jsx`, `src/context/AppDataContext.jsx`, and `src/hooks/useNetworkSync.js`. Hydrate Dexie + run `initializeSeedData()` during `SplashScreen` boot, auto-dismiss `SplashScreen` once ready, persist `app_settings` defaults (`enableQuantityBreakdown: true`, `enableCustomUnits: true`, `enableBillPhoto: true`, `enableCameraCapture: true`, `enablePhotoLink: true`, `activeTaxSlabs: [0, 5, 18]`, `disabledTaxSlabs: [12, 28]`, `enableGlobalSearch: true`, `searchShowsMrp: true`, `searchShowsLastPrice: true`), and bind `Header.jsx` online/offline & unsynced count badges to live state.
- **Acceptance Criteria:**
  - Opening the app shows `SplashScreen`, initializes Dexie + seed data, and uses an approximately 600 ms exit fade (respect reduced motion). On first launch, route to mandatory PIN setup (TKT-024) before opening the app. Keep the hydration failure fallback.
  - `Header.jsx` accurately reflects `navigator.onLine` (`Online` vs `Offline`) and pending unsynced record count.
  - Toggling any setting persists immediately to IndexedDB (`app_settings`).
- **AI Coding Prompt:**
  > In the project root, create `src/context/SettingsContext.jsx`, `src/context/AppDataContext.jsx`, and `src/hooks/useNetworkSync.js` (keep each file concise and modular without restricting functionality). Wire `AppDataContext` to initialize `ShopTrackerDB` and run `initializeSeedData()` on mount, exposing `isReady` to `src/App.jsx` so `SplashScreen` uses an approximately 600 ms exit fade after local hydration and routes first launch through TKT-024. In `SettingsContext`, persist default feature toggles to `app_settings` in Dexie (`enableQuantityBreakdown: true`, `enableCustomUnits: true`, `enableBillPhoto: true`, `enableCameraCapture: true`, `enablePhotoLink: true`, `activeTaxSlabs: [0, 5, 18]`, `enableGlobalSearch: true`, `searchShowsMrp: true`, `searchShowsLastPrice: true`). Bind `src/components/common/Header.jsx` to display live online/offline state from `useNetworkSync` and pending unsynced count.

---

### TKT-005: Pure Domain Services — Paise-Safe GST Math, Unit Breakdown & `PRD-XXXX` IDs
- **PRD Ref:** `F-05`, `F-06`, `F-07`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-002`
- **Description:**  
  Build pure, DOM-free business logic modules in `src/services/`:
  1. `taxService.js`: Integer-paise (`Math.round(val * 100)`) invoice math supporting multi-slab line items (`0%`, `5%`, `12%`, `18%`, `28%`), Non-GST zero-tax mode, bill-level discount, and `taxBreakdown` grouping (`cgst = tax/2`, `sgst = tax/2`).
  2. `unitService.js`: Pack-to-piece calculation (`totalBaseQty = qty * conversionRatio`, `costPerBaseUnit`).
  3. `idService.js`: Sequential human-readable `PRD-0001`, `PRD-0002` generator from existing products (with custom SKU override support).
- **Acceptance Criteria:**
  - Resolve manual Final Amount in integer paise using its GST basis. Derive effective Net Rate from the taxable line amount and quantity. The resolved totals must reconcile to the original input without reapplying a line discount or multiplying the rounded rate back into the total.
  - All currency arithmetic runs in integer paise and returns 2-decimal INR numbers without floating-point drift (e.g., `2832.00` @ `5%` => CGST `70.80`, SGST `70.80`, Total `2973.60`).
  - `calculateQuantityBreakdown({ qty: 2, conversionRatio: 24, netRate: 1416 })` computes `totalBaseQty = 48` and `costPerBaseUnit = 59.00`.
  - `generateNextProductId(products)` inspects existing `PRD-XXXX` codes and returns the next zero-padded 4-digit ID.
- **AI Coding Prompt:**
  > Create three pure JS service modules in `src/services/` (zero React/DOM imports; keep each file concise and modular):
  > 1. `taxService.js`: Export `calculateBillTotals({ items, discount, billType })` using integer paise arithmetic (`Math.round(n * 100)`) to avoid floating-point drift. When `billType === 'NON_GST'`, exclude GST from monetary calculations while preserving the product slab as metadata. Group GST amounts by `taxRate` into `taxBreakdown: [{ taxRate, perPercent: taxRate / 2, taxableAmount, cgst, sgst }]`, and return `{ totalTaxable, totalTax, discount, totalAmount, taxBreakdown, calculatedItems }`.
  > 2. `unitService.js`: Export `calculateQuantityBreakdown({ qty, conversionRatio, netRate })` returning `{ totalBaseQty, costPerBaseUnit }`.
  > 3. `idService.js`: Export `generateNextProductId(existingProducts)` returning the next sequential `"PRD-XXXX"` string (e.g. `"PRD-0003"`).

---

### TKT-006: Interactive Bill Header & Inline Quick Seller Modal
- **PRD Ref:** `F-03`, `F-04`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-003`, `TKT-004`
- **Description:**  
  Build interactive `BillHeaderForm.jsx` with controlled draft state populated from IndexedDB `sellers` (defaulting to `"Cash Purchase (Default)"`). Build `QuickSellerModal.jsx` and `src/components/ui/Modal.jsx` so clicking `[UserPlus]` opens an inline modal to create a new Seller (`Name`, `Address`, `GSTIN`, `Phone`) and auto-selects it on the current bill draft.
- **Acceptance Criteria:**
  - Supplier `<select>` loads all active sellers from Dexie sorted cleanly with `"Cash Purchase (Default)"` selected initially.
  - Clicking `+` opens `QuickSellerModal`, validates non-empty Name (and optional 15-char GSTIN format), saves to Dexie, and auto-selects the newly created seller without clearing entered line items.
  - Toggling `GST Bill` vs `Non-GST / Cash` updates bill draft state immediately. **In `Non-GST / Cash` mode, `Invoice No` is optional (not required to save). In `GST Bill` mode, `Invoice No` remains mandatory.**
- **AI Coding Prompt:**
  > In the project root, create `src/components/ui/Modal.jsx`, `src/hooks/useSellers.js`, and `src/features/billing/QuickSellerModal.jsx` (keep each file concise and modular without restricting functionality). Build `src/features/billing/BillHeaderForm.jsx` to accept controlled props (`billHeader`, `onChange`, `sellers`, `onSellerCreated`), defaulting `sellerId` to the `"Cash Purchase (Default)"` record from Dexie, plus Invoice No, Date (default today), and `GST Bill` / `Non-GST / Cash` segmented toggle. Clicking the `UserPlus` button must open `QuickSellerModal` with Name (required), Address, GSTIN (optional, validated if provided), and Phone; saving persists the seller to IndexedDB via `storageService` and immediately selects it in `BillHeaderForm`.

---

### TKT-007: Bill Photo Capture, ~200KB Compression & `[ ] Photo Link`
- **PRD Ref:** `F-10`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-002`, `TKT-004`
- **Description:**  
  Implement `src/services/imageService.js` using HTML5 Canvas (`createImageBitmap` + `canvas.toBlob`) to resize and compress camera/gallery photos to `<= 220KB` (`maxWidth: 1400px`). Wire `BillAttachmentWidget.jsx` to support `Camera Shot` (`capture="environment"`), `Gallery` upload, thumbnail preview, remove button, and `[ ] Photo Link` URL validation (`https://` only), respecting Settings toggles (`enableBillPhoto`, `enableCameraCapture`, `enablePhotoLink`).
- **Acceptance Criteria:**
  - Selecting a multi-megabyte photo produces a compressed `Blob` (~150–250KB) and displays its size & thumbnail preview.
  - Invalid/corrupted files or non-`https://` links show a friendly inline error without crashing.
  - Disabling `enableBillPhoto` / `enableCameraCapture` / `enablePhotoLink` in Settings hides the corresponding UI cleanly.
- **AI Coding Prompt:**
  > In the project root, create `src/services/imageService.js` and `src/utils/validators.js` (keep each file concise and modular without restricting functionality). `imageService.js` must export `compressBillImage(file, { maxWidth = 1400, maxBytes = 220 * 1024 })` using `createImageBitmap` + HTML5 `<canvas>` `.toBlob('image/webp')` (with `'image/jpeg'` fallback), stepping down quality until under `maxBytes`, returning `{ blob, mimeType, sizeBytes, previewUrl }`. `validators.js` must export `isValidHttpsUrl(url)` rejecting `javascript:`/`data:` schemes. Wire `src/features/billing/BillAttachmentWidget.jsx` to handle Camera (`capture="environment"`), Gallery file input, compression loading/error states, thumbnail preview, and `[ ] Photo Link` input, honoring `SettingsContext` attachment toggles.

---

### TKT-008: Product Autocomplete, Inline `PRD-XXXX` Modal & `[📦]` Qty Breakdown
- **PRD Ref:** `F-03`, `F-04`, `F-05`, `F-06`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-004`, `TKT-005`
- **Description:**  
  Build interactive `BillItemsTable.jsx` and `BillItemRow.jsx`:
  - Search/autocomplete product selector showing matching products (`PRD-XXXX`, Name, Last Khareed Rate, MRP) plus an `"Add + New Product"` option opening `QuickProductModal.jsx` (auto-generating `PRD-XXXX`, optional SKU/Barcode override, MRP, default unit & conversion ratio, default tax slab).
  - Selecting a product auto-fills default unit, conversion ratio, tax slab, and shows a badge with **Last Khareed Rate** and **MRP**.
  - Interactive `[📦]` **Quantity Breakdown** popover letting the user edit `1 <unit> = X <baseUnit>`, showing total base pieces and live cost per piece (hidden if `enableQuantityBreakdown` is OFF).
  - `Add Line Item` and `Trash2` row removal buttons.
- **Acceptance Criteria:**
  - User can add, edit, and remove multiple line items in `BillItemsTable`.
  - Selecting or inline-creating a product immediately displays its `PRD-XXXX`, `Last Khareed`, and `MRP`.
  - **Final Amount** mode accepts the exact post-discount line amount, with a GST-included choice. Automatically calculate the effective Net Rate and preserve the entered amount through save and edit. For example, two units with a pre-GST Final Amount of ₹180 yield a Net Rate of ₹90 per unit.
  - Editing Qty, `conversionRatio`, `Net Rate`, or `Tax Slab` (GST Bill mode only) updates line amount and `[📦]` cost-per-piece live.
- **AI Coding Prompt:**
  > Support Net Rate and Final Amount entry modes per line. In Final Amount mode use the exact entered post-discount amount, selected GST basis, and quantity to derive the pre-GST Net Rate through TKT-005.
  >
  > In the project root, create `src/hooks/useProducts.js`, `src/features/billing/QuickProductModal.jsx`, `src/features/billing/BillItemsTable.jsx`, and `src/features/billing/BillItemRow.jsx` (keep each file clean, modular, and as concise as possible without restricting functionality). Add a searchable product autocomplete input per row that searches Dexie `products` by Name, `productId` (`PRD-XXXX`), or SKU, and includes a `+ Create New Product` action opening `QuickProductModal` (auto-generating `PRD-XXXX` via `idService.js`, optional SKU override, MRP, default unit from `units`, conversion ratio, and default tax slab). Wire the `[📦]` popover in `BillItemRow.jsx` (controlled by `SettingsContext.enableQuantityBreakdown`) using `unitService.calculateQuantityBreakdown` to edit pack conversion and display total pieces + cost/piece live.

---

### TKT-009: Live Bill Summary, Save Bill & Automatic Product Price History Update
- **PRD Ref:** `F-03`, `F-07`, `F-08`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-005`, `TKT-006`, `TKT-007`, `TKT-008`
- **Description:**  
  Create `src/hooks/useBills.js` and wire `NewBillView.jsx` + `BillSummaryCard.jsx` to `taxService.js`. Implement transactional **Save Bill** (`isSaving` double-tap guard, duplicate `sellerId + billNumber + billDate` warning):
  - Save `purchase_bills` with frozen `seller_snapshot` (`{ name, address, gstin }`).
  - Save `bill_items` and (if compressed photo exists) `bill_attachments`.
  - Update each referenced `products` record (`last_purchase_price`, `mrp`, `last_purchase_date`, `last_seller_name`, `last_bill_id`) and append to `product_price_history`.
  - Reset draft cleanly and show toast confirmation.
- **Acceptance Criteria:**
  - `BillSummaryCard` renders live Taxable Subtotal, editable Discount, per-slab CGST/SGST rows (or `0` when `Non-GST / Cash`), and Grand Total.
  - Clicking **Save Bill & Update Rates** persists bill, items, optional photo Blob, and product price history in one Dexie transaction.
  - Double-tapping Save cannot create duplicate bills; Reset clears the form back to defaults.
- **AI Coding Prompt:**
  > In the project root, create `src/components/ui/Toast.jsx` and `src/hooks/useBills.js`, and wire `src/features/billing/NewBillView.jsx` and `BillSummaryCard.jsx` (keep each file concise and modular without restricting functionality). Manage the complete new-bill draft state in `NewBillView` (header, attachment, line items, discount) and compute live totals via `taxService.calculateBillTotals`. On Save, lock the button (`isSaving`) to prevent double-taps, validate required fields (seller, bill number when `billType === 'GST'`—optional when `billType === 'NON_GST'`, >= 1 item), and execute a Dexie `db.transaction('rw', ...)` in `useBills.saveBill()` that saves `purchase_bills` (with `seller_snapshot`), `bill_items`, `bill_attachments` (if Blob present), updates each product's `last_purchase_price` / `mrp` / `last_bill_id` / `last_seller_name`, and inserts `product_price_history` rows. Show a success toast and reset the draft.

---

### TKT-010: In-App Zoomable Image Lightbox Viewer
- **PRD Ref:** `F-11`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-007`
- **Description:**  
  Build `src/components/ui/ImageLightbox.jsx` to display bill photos (`Blob` via `URL.createObjectURL`) or external photo link fallback. Support touch pinch-to-zoom, desktop mouse-wheel zoom, bounded drag/pan (zero jitter or off-screen jumping), `+ / - / 100%` reset toolbar, `Esc` to close, and an `"Open Original / External Gallery"` button.
- **Acceptance Criteria:**
  - Pinch zoom (2-finger touch) and wheel zoom scale smoothly between `1x` and `5x`.
  - Panning is clamped to image bounds so the image never disappears off-screen.
  - Clicking `100%` resets scale & pan cleanly; object URLs are revoked on unmount to prevent memory leaks.
- **AI Coding Prompt:**
  > Create `src/components/ui/ImageLightbox.jsx` (keep files concise and modular; extract pointer/pinch math into `src/utils/zoomMath.js` if helpful for clarity). Accept `{ isOpen, imageSrc, photoLink, title, onClose }`. Render a full-screen dark modal (`z-50 bg-slate-950/95`) with top bar (`title`, `"Open External Link"` button if `photoLink` exists, Close `X`) and bottom zoom controls (`-`, `100%`, `+`). Support desktop mouse-wheel zoom, two-finger touch pinch-to-zoom, and single-pointer drag panning clamped within container bounds. Revoke temporary `blob:` URLs cleanly on close/unmount.

---

### TKT-011: Bills History List, Month/Search Filters, Edit & Soft-Delete
- **PRD Ref:** `F-12`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-009`, `TKT-010`
- **Description:**  
  Build `BillsListView.jsx` and `BillRow.jsx` backed by IndexedDB (`useBills`). Add month & search filters (`billNumber`, `seller_snapshot.name`), create `BillDetailModal.jsx` (full line items, tax breakdown, photo preview -> opens `ImageLightbox`, option to attach/update photo later, Edit Bill button loading into `NewBillView` or edit modal, and Soft-Delete with `ConfirmDialog.jsx`).
- **Acceptance Criteria:**
  - Bills list displays real saved GST and Cash bills sorted newest-first, filtered by selected month/search query.
  - Clicking `Eye` opens `BillDetailModal` showing complete items, GST breakdown, and zoomable bill photo (or `"Add Photo"` if missing).
  - Editing updates `version`, `updated_at`, `synced: false`; Soft-delete confirms first and sets `is_deleted: true`.
- **AI Coding Prompt:**
  > In the project root, create `src/components/ui/ConfirmDialog.jsx` and `src/features/bills/BillDetailModal.jsx`, and connect `src/features/bills/BillsListView.jsx` and `BillRow.jsx` to `useBills` (keep each file concise and modular without restricting functionality). Support filtering by month (`YYYY-MM`) and search text (Invoice No or Supplier Name). Clicking `Eye` opens `BillDetailModal` showing `seller_snapshot`, all `bill_items`, tax summary, attached photo thumbnail (clicking opens `ImageLightbox`), `"Add/Replace Photo"` action, `"Edit Bill"`, and `"Delete Bill"` (soft-deletes via `ConfirmDialog`). Keep `is_deleted === true` bills hidden from the list.

---

### TKT-012: Global Quick Omni-Search (`Ctrl + K` / `/`)
- **PRD Ref:** `F-09`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-003`, `TKT-004`, `TKT-009`
- **Description:**  
  Build live filtering in `OmniSearch.jsx` over active `products` (Name, `PRD-XXXX`, SKU) and `sellers` (Name, GSTIN). Bind global `Ctrl + K` and `/` keyboard shortcuts (ignoring when typing inside another input), respect Settings toggles (`enableGlobalSearch`, `searchShowsMrp`, `searchShowsLastPrice`), and allow clicking a result to inspect Product/Seller detail.
- **Acceptance Criteria:**
  - Pressing `Ctrl + K` or `/` focuses the search input; `Esc` closes results.
  - Typing queries matches both `products` and `sellers` in real time, showing `PRD-XXXX`, **Last Khareed Rate**, and **MRP** side-by-side.
  - Clicking a product or seller navigates to its tab/detail modal cleanly.
- **AI Coding Prompt:**
  > Implement `src/components/common/OmniSearch.jsx` (keep the file concise and modular without restricting functionality) to query live `products` and `sellers` from `AppDataContext` / Dexie. Listen for global `Ctrl+K` (or `Cmd+K`) and `/` shortcuts when focus is not already in an `<input>`, `<textarea>`, or `<select>`. Render matching Products (`PRD-XXXX` badge, Name, and conditionally `Khareed: ₹...` / `MRP: ₹...` per `SettingsContext` toggles) and Sellers (`SELLER` badge, Name, GSTIN). Hide OmniSearch completely if `SettingsContext.enableGlobalSearch` is `false`. Clicking a result opens that Product's or Seller's detail view.

---

### TKT-013: Products Master Catalog & Price History Detail View
- **PRD Ref:** `F-13`, `F-20`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-009`, `TKT-010`
- **Description:**  
  Connect `ProductsView.jsx` to real `products` in IndexedDB with search/filter, `+ New Product` (`ProductFormModal.jsx`), and `ProductDetailModal.jsx` displaying unit conversion relation, full chronological `product_price_history` table, and a `"View Bill Photo"` button per history row opening `ImageLightbox` (or external `photo_link`).
- **Acceptance Criteria:**
  - Product table renders all active products (`PRD-XXXX`, Name, Unit + ratio, Last Khareed Rate, MRP, Last Supplier, History count).
  - Clicking a product or its History badge opens `ProductDetailModal` with chronological rate history and working `"View Bill Photo"` / `"Open Link"` triggers.
- **AI Coding Prompt:**
  > In the project root, create `src/features/products/ProductFormModal.jsx` and `ProductDetailModal.jsx`, and connect `src/features/products/ProductsView.jsx` to `useProducts` (keep each file concise and modular without restricting functionality). Display real products from IndexedDB with search filtering, a `+ New Product` button opening `ProductFormModal`, and clicking a row/History badge opening `ProductDetailModal`. Inside `ProductDetailModal`, show the unit conversion relation (`1 cs = 24 pcs`), current MRP/last rate, and the chronological `product_price_history` table with a `"View Bill Photo"` button that loads that bill's compressed photo into `ImageLightbox` (or opens `photo_link`).

---

### TKT-014: Sellers Master Catalog & Linked Bills View
- **PRD Ref:** `F-13`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-003`, `TKT-009`
- **Description:**  
  Connect `SellersView.jsx` to Dexie `sellers` (`"Cash Purchase (Default)"` + user-added suppliers only), add `SellerFormModal.jsx` (Create/Edit with GSTIN format check), and `SellerDetailModal.jsx` listing all non-deleted bills from that supplier with total spend summary.
- **Acceptance Criteria:**
  - Renders active sellers dynamically with zero preloaded demo suppliers.
  - Users can add or edit a seller; `"Cash Purchase (Default)"` cannot be deleted.
  - Clicking a seller opens `SellerDetailModal` showing all purchase bills linked to `seller.id`.
- **AI Coding Prompt:**
  > In the project root, create `src/features/sellers/SellerFormModal.jsx` and `SellerDetailModal.jsx`, and connect `src/features/sellers/SellersView.jsx` to `useSellers` (keep each file concise and modular without restricting functionality). Render all active sellers from Dexie, support `+ Add Supplier` and Edit via `SellerFormModal`, and open `SellerDetailModal` on card click to show supplier info and a table of all linked `purchase_bills` with total purchase amount.

---

### TKT-015: Exact GST Purchase Register Grouping & Preview Table
- **PRD Ref:** `F-14`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-005`, `TKT-009`
- **Description:**  
  Build `src/services/registerService.js` and `src/features/reports/RegisterTable.jsx` to power `ReportsView.jsx`. Filter GST bills by Month (`YYYY-MM`) or Custom Date Range, split multi-rate invoices into sub-rows (`0%`, `2.5%` for 5% GST, `9%` for 18% GST, etc.), output exact columns (`Sr.` | `Seller Name` | `GST Number` | `Date` | `Invoice No` | `CGST` | `SGST` | `Taxable` | `Disc.` | `Amount` | `Per %`), and calculate the running grand total.
- **Acceptance Criteria:**
  - Multi-rate invoices (e.g., 5% + 18% on one bill) expand into separate slab sub-rows under the same `Sr.` / invoice metadata without double-counting discount.
  - Empty date ranges show a clear empty state (`"No GST bills found for selected period"`).
  - Running grand total matches the sum of displayed invoice amounts to the exact paisa.
- **AI Coding Prompt:**
  > In the project root, create `src/services/registerService.js` and `src/features/reports/RegisterTable.jsx`, and wire `src/features/reports/ReportsView.jsx` (keep each file concise and modular without restricting functionality). `registerService.js` must take `purchase_bills` filtered by month or custom `[startDate, endDate]` (GST bills only, `is_deleted === false`), expand each bill's `tax_breakdown` into CA register rows matching columns `Sr.`, `Seller Name`, `GST Number`, `Date`, `Invoice No`, `CGST`, `SGST`, `Taxable`, `Disc.`, `Amount`, `Per %` (where `Per %` is half-rate e.g. `2.5%`, `9%` or slab rate cleanly labeled), and return `{ rows, totals }`. Render the cyan-header (`bg-cyan-900`) preview table and running `TOTAL = ₹...` footer in `ReportsView`.

---

### TKT-016: Exact GST Register Excel (`.xlsx`) & PDF (`.pdf`) Exporters
- **PRD Ref:** `F-14`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-015`
- **Description:**  
  Install `exceljs` and `jspdf` + `jspdf-autotable`. Create `src/services/exportExcelService.js` and `src/services/exportPdfService.js` to export the exact register generated by `registerService.js`. Sanitize text cells against Excel formula injection (`=`, `+`, `-`, `@`), style the PDF with the `cyan-900` (`#164e63`) header matching the reference PDF, and wire both buttons in `ReportsView.jsx`.
- **Acceptance Criteria:**
  - Clicking **Export Excel (`.xlsx`)** downloads a formatted `.xlsx` workbook with headers, borders, currency formatting, and grand total row; formula-prefix strings are safely stored as literals.
  - Clicking **Export PDF** downloads a print-ready landscape/portrait PDF with `#164e63` cyan headers, readable columns, and grand total footer.
  - Attempting export when 0 rows exist shows a friendly toast instead of an empty broken file.
- **AI Coding Prompt:**
  > Install `exceljs`, `jspdf`, and `jspdf-autotable` in the project root. Create `src/services/exportExcelService.js` and `src/services/exportPdfService.js` (keep each file concise and modular without restricting functionality), and wire the Export buttons in `src/features/reports/ReportsView.jsx`. Both exporters must consume the exact output of `registerService.js` (`Sr.`, `Seller Name`, `GST Number`, `Date`, `Invoice No`, `CGST`, `SGST`, `Taxable`, `Disc.`, `Amount`, `Per %` + `TOTAL` row). In `exportExcelService.js`, sanitize any string starting with `=`, `+`, `-`, or `@` against formula injection and apply styled header fills/borders/column widths. In `exportPdfService.js`, use `jspdf-autotable` with `#164e63` (`cyan-900`) header fill and clean right-aligned numeric columns.

---

### TKT-017: JSON Database Backup & Validated Restore
- **PRD Ref:** `F-15`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-002`
- **Description:**  
  Create `src/services/backupService.js` and `src/features/settings/BackupRestoreCard.jsx`. Export all IndexedDB tables (with base64-encoded attachments or clear metadata) into a timestamped `.json` file (`shop-tracker-backup-YYYY-MM-DD.json`). On Restore, validate JSON schema in memory first, require explicit `ConfirmDialog` confirmation, and atomically restore inside a Dexie transaction without corrupting existing data on bad files.
- **Acceptance Criteria:**
  - Export generates a valid downloadable JSON backup containing schema version, export timestamp, and all table data.
  - Uploading an invalid or corrupted JSON file aborts safely with `"Invalid backup file — your current data was NOT changed"`.
  - Confirming a valid backup restores all records cleanly and refreshes `AppDataContext`.
- **AI Coding Prompt:**
  > In the project root, create `src/services/backupService.js` and `src/features/settings/BackupRestoreCard.jsx` (keep each file concise and modular without restricting functionality). `exportBackupToJson()` must read all tables from `ShopTrackerDB` (converting any `bill_attachments` Blobs to base64 strings safely) and trigger a download of `shop-tracker-backup-YYYY-MM-DD.json`. `validateAndRestoreBackup(file)` must parse and validate the backup schema/version in memory first—rejecting invalid files without modifying IndexedDB—then atomically replace store contents inside a Dexie `rw` transaction after user confirmation via `ConfirmDialog`. Mount `BackupRestoreCard` inside `SettingsView.jsx`.

---

### TKT-018: Interactive Settings Screen (All Category Toggles)
- **PRD Ref:** `F-16`
- **Priority:** `Should-Have`
- **Dependencies:** `TKT-004`
- **Description:**  
  Build `SettingsView.jsx` with interactive toggle switches organized by category: Billing & Quantity (`enableQuantityBreakdown`), Products & Units (`enableCustomUnits`), Attachments & Media (`enableBillPhoto`, `enableCameraCapture`, `enablePhotoLink`), Display & Search (`enableGlobalSearch`, `searchShowsMrp`, `searchShowsLastPrice`), and Active GST Slabs (`0%`, `5%`, `12%`, `18%`, `28%`).
- **Acceptance Criteria:**
  - Toggling `12%` or `28%` slabs immediately makes them selectable in `BillItemRow` tax dropdowns without code changes.
  - All toggles persist across page reloads in `app_settings`.
- **AI Coding Prompt:**
  > Build `src/features/settings/SettingsView.jsx` (extract sub-cards like `TaxSlabsCard.jsx` where helpful for clarity, keeping files concise without any rigid line limit) so every toggle—Billing (`enableQuantityBreakdown`), Products (`enableCustomUnits`), Attachments (`enableBillPhoto`, `enableCameraCapture`, `enablePhotoLink`), Search (`enableGlobalSearch`, `searchShowsMrp`, `searchShowsLastPrice`), and GST Slabs (`0%`, `5%`, `12%`, `18%`, `28%`)—is interactive and bound to `SettingsContext`. Verify `BillItemRow.jsx` reads active tax slabs dynamically from `SettingsContext`.

---

### TKT-019: Custom Units Manager (Add & Safe-Delete Validation)
- **PRD Ref:** `F-17`
- **Priority:** `Should-Have`
- **Dependencies:** `TKT-003`, `TKT-018`
- **Description:**  
  Create `src/hooks/useUnits.js` and `src/features/settings/UnitsManager.jsx` (shown when `enableCustomUnits` is ON). Allow adding custom units (`name`, `symbol` with duplicate symbol check) and removing any starter or custom unit. Reassign active product purchase/base-unit defaults before removal. Preserve saved bill unit and conversion snapshots.
- **Acceptance Criteria:**
  - Adding a new unit (e.g., `Bottle` / `btl`) makes it immediately available in `QuickProductModal` and `BillItemRow`.
  - The Owner can remove a previously locked starter unit. If an active product uses it, the UI requests a replacement. Historical bills still show the original unit, and relaunch does not re-seed the removed unit.
- **AI Coding Prompt:**
  > In the project root, create `src/hooks/useUnits.js` and `src/features/settings/UnitsManager.jsx` (keep each file concise and modular without restricting functionality), mounted inside `SettingsView.jsx` when `SettingsContext.enableCustomUnits` is true. Display all active units from Dexie `units`, allow adding a new unit (`name`, unique lowercase `symbol`), and implement the same removal action for every unit. Reassign active product references before soft-deleting and preserve saved invoice snapshots.

---

### TKT-020: Native Android APK and Core Workflows
- **PRD Ref:** F-19
- **Priority:** Must-Have for Launch
- **Acceptance Criteria:** Install the native Android APK. Exercise the same core workflows as responsive web, including camera, gallery, offline billing and report sharing. Ship with the card-based Android Overview in TKT-026.

### TKT-021: Android and Web Record and Photo Sync
- **PRD Ref:** F-18
- **Priority:** Must-Have for Launch
- **Acceptance Criteria:** On Android offline, save a bill with a camera photo and another with a gallery photo. Restart the app and verify both records and files remain. Reconnect and verify the open web app receives the saved bills and actual viewable photos without refresh. Also verify changes from web reach Android. Verify retries, interrupted uploads, replacement and deletion, conflicting edits and authorized shop-only access.

---

### TKT-022: Automated Unit & E2E Test Suite (Vitest + Playwright)
- **PRD Ref:** Quality Gate
- **Priority:** `Should-Have`
- **Dependencies:** `TKT-005`, `TKT-009`, `TKT-015`
- **Description:**  
  Add `vitest` unit tests for pure services (`taxService`, `unitService`, `idService`, `registerService`, `validators`) and `playwright` smoke tests covering New Bill -> Save -> Omni-Search -> Bills History -> Reports Preview offline.
- **Acceptance Criteria:**
  - `npm test` verifies integer-paise GST math (single & multi-slab), pack-to-piece breakdowns, `PRD-XXXX` sequencing, and register sub-row grouping.
  - E2E test confirms a saved bill persists across browser reload (`IndexedDB`) with network disabled.
- **AI Coding Prompt:**
  > Install `vitest` in the project root and add a `"test": "vitest run"` script to `package.json`. Create unit tests under `src/services/__tests__/` covering `taxService.js` (GST 0/5/18%, multi-slab invoice, Non-GST zero tax, paise rounding), `unitService.js`, `idService.js`, `registerService.js` (multi-rate sub-rows & totals), and `validators.js` (safe URL & GSTIN checks). Ensure all tests pass with `npm test`.

---

### TKT-023: Camera Barcode Scanner for Product Lookup
- **PRD Ref:** `F-21`
- **Priority:** `Nice-to-Have` *(TBD)*
- **Dependencies:** `TKT-008`, `TKT-020`
- **Description:**  
  Add an optional barcode scan icon inside `OmniSearch.jsx` and `BillItemRow.jsx` that scans EAN/UPC barcodes via phone camera (native Android barcode integration or Web `BarcodeDetector`) and matches against `products.sku_barcode` or `product_id`.
- **Acceptance Criteria:**
  - Scanning a known product barcode auto-selects the product in `NewBillView` or opens its rate card in `OmniSearch`.
  - Feature can be toggled OFF in Settings and hides gracefully on unsupported browsers.
- **AI Coding Prompt:**
  > In the project root, create `src/services/barcodeService.js` (keep the file concise and modular without restricting functionality) using native barcode scanning on Android and `BarcodeDetector` (when supported) on Web. Add an optional scan button next to `OmniSearch` and `BillItemRow` product input that fills the search query with the scanned EAN/UPC code to match `products.sku_barcode` or `productId`.

---

### TKT-024: First-Run Owner PIN & Local Staff Role Restrictions
- **PRD Ref:** `F-22`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-004`
- **Description:** Require offline setup and confirmation of separate 4-digit Login and Owner PINs before first app entry. Login grants Staff access and Owner PIN grants temporary elevation. Enforce local Owner and Staff access per the Security and Access Document.
- **Acceptance Criteria:**
  - A fresh install shows setup after splash and requires matching confirmation for each of the two distinct PINs. A correct Login PIN opens Staff mode.
  - Android screen-off drops Owner to Staff. Recents removal ends the login session; reopening requests Login PIN and starts in Staff mode.
  - Switching from Staff to Owner requires entering the PIN and tapping **Enter**. Typing four digits alone does not submit. An incorrect PIN leaves Staff permissions active.
  - The verifier stays device-local and is excluded from cloud sync and JSON backups.
- **AI Coding Prompt:**
  > Implement the first-run PIN setup gate and explicit Staff-to-Owner PIN submission. Apply existing role restrictions and follow local PIN storage and retry rules in the Security and Access Document.

---

### TKT-026: Android Overview and Visual Refresh
- **PRD Ref:** `F-24`
- **Priority:** `Must-Have for Launch`
- **Dependencies:** `TKT-020`, `TKT-024`, `TKT-011`, `TKT-013`, `TKT-014`
- **Acceptance Criteria:**
  - Installed Android app opens its modern Overview after login. Cards show counts of active products and sellers and link to those catalogs.
  - Recent purchases show newest visible bills, exclude deleted bills, and follow role permissions. A New Bill shortcut is directly available.
  - Existing browser layout and landing flow are retained.

---

### Multi-Level Pack Pricing Acceptance Criteria for TKT-005 and TKT-008

- Configure multiple levels using active units, with positive counts per parent. Show quantity and effective cost per unit at every level. At ₹1,000/cs, 10 bdl/cs and 10 pcs/bdl produce ₹100/bdl and ₹10/pcs.
- Changing the line amounts or pack chain updates the breakdown live. Existing single-step data and saved historical bill snapshots remain readable.

### TKT-027: Companies and Categories
- **PRD Ref:** `F-25`
- **Dependencies:** `TKT-002`, `TKT-008`, `TKT-013`, `TKT-017`
- **Acceptance Criteria:** Separate Companies and Categories pages list linked products, with category grouping on company details and company filtering on category details. Product creation supports optionally selecting or creating either classification inline. Products save with both fields blank. Backup and restore preserve links.

---

### Product Alias Acceptance Criteria for TKT-008, TKT-012 and TKT-013

- Add and edit zero or more aliases per product. Exact aliases, partial searches and minor misspellings match the existing product in the catalog, bill picker and Omni-Search on both clients. Exact matches rank first and the canonical name stays visible. Aliases survive offline edits, sync and backup/restore.

---

### TKT-028: Bilingual English & Conversational "Bol-Chaal" Hindi (`en` / `hi`)
- **PRD Ref:** `F-26`
- **Priority:** `Must-Have for Launch` (WebApp Core)
- **Dependencies:** `TKT-001`, `TKT-004`
- **Description:**
  Build `src/i18n/en.js`, `src/i18n/hi.js`, and `src/i18n/useTranslation.js` (wired to `SettingsContext.language`) plus a 1-click `Eng / हिं` toggle in `Header.jsx` and `SettingsView.jsx`. Translate every UI label, nav tab, button, placeholder, validation error, toast, modal, and table header into natural everyday spoken Hindi (*bol-chaal ki bhaasha*, e.g., `नया बिल`, `पुराने बिल`, `सामान`, `सप्लायर`, `पिछला खरीद रेट`, `कुल रकम`, `बिल सेव करें`), avoiding stiff literary Hindi.
- **Acceptance Criteria:**
  - Clicking `Eng / हिं` in the Header or Settings switches the entire WebApp UI between English and conversational Hindi immediately without reload.
  - Selected language persists in IndexedDB (`app_settings.language`) across reloads offline.
  - Every new UI ticket (`TKT-006`–`TKT-019`, `TKT-024`, `TKT-027`) uses `t(...)` translation keys from `src/i18n/` instead of hardcoded English strings.

## 4. Revision History

| Version | Date | Author | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0` | 2026-11-25 | Engineering Lead | Complete greenfield 24-ticket backlog (`TKT-001`–`TKT-024`) mapped to PRD `F-01`–`F-22`, with priorities, dependencies, acceptance criteria, and from-scratch AI coding prompts. |
