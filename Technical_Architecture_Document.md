# Technical Architecture Document (TAD): Shop Purchase & Invoice Tracker

> **Document Status:** Draft / Living Document (Updated iteratively after discussions)  
> **Version:** 1.0.0  
> **Last Updated:** 2026-11-25  
> **Author Role:** Senior Software Architect  
> **Target Project:** `shop-purchase-tracker` (Greenfield Web App + Android `.apk`)

---

## 1. Architecture Overview & Design Philosophy

**Shop Purchase & Invoice Tracker** is designed as a **Local-First, Offline-Capable Cross-Platform Application** serving both **Shop Counter PCs (Web)** and **Android Phones (`.apk`)** from a **single shared codebase**.

In retail/wholesale environments (basements, godowns, mandis), internet connectivity cannot be assumed. Therefore, the architecture treats **local device storage as the primary source of truth for reads and writes**, while cloud synchronization acts as an **asynchronous background replication layer**.

### Core Architectural Principles
1. **Workflow parity:** Native Android and responsive React web share the data contract and calculation test cases. Each uses a platform-appropriate UI.
2. **Offline-First Reliability:** Every create/update/delete commits locally first; zero UI blocking on network requests.
3. **Pragmatic Modularity:** Keep each source file clean, single-purpose, and as concise as possible, **without** enforcing a strict line limit—never sacrifice functionality, completeness, or readability just to shrink line count.
4. **Feature-Toggle Resilience:** Settings toggles hide/disable UI capabilities cleanly without deleting underlying code.

---

## 2. Recommended Tech Stack (With Architectural Reasoning)

### 2.1 Core Frontend Stack

| Layer | Technology | Recommended Version | Architectural Reasoning |
| :--- | :--- | :--- | :--- |
| **UI Framework** | `react` + `react-dom` | `^18.3.1` | Mature component model, huge ecosystem, predictable state hooks. |
| **Build Tool** | `vite` + `@vitejs/plugin-react` | `^6.1.0` / `^4.3.4` | Instant cold starts and HMR in dev, compact tree-shaken `dist/` bundles critical for fast `.apk` load times and low-end Android devices. |
| **Styling** | `tailwindcss` + `postcss` + `autoprefixer` | `^3.4.17` / `^8.5.2` / `^10.4.20` | Utility-first styling eliminates dead CSS, keeps component files concise and readable, and guarantees consistent spacing across POS desktop and mobile screens. |
| **Icons** | `lucide-react` | `^0.475.0` | Crisp tree-shakeable SVG icons—only imported icons enter the final bundle, keeping offline assets tiny. |
| **Class Utilities** | `clsx` + `tailwind-merge` | `^2.1.1` / `^2.6.0` | Clean conditional class composition for reusable UI primitives (`Button`, `Badge`, `Modal`). |

---

### 2.2 Mobile, Local Storage, Export & Cloud Sync Stack

| Layer | Recommended Choice | Alternatives Considered | Why This Choice Fits Best |
| :--- | :--- | :--- | :--- |
| **Native Android** | Kotlin and Jetpack Compose | Native installable APK | Native card-based UI, Android camera/gallery and background jobs. |
| **Local Offline Database** | IndexedDB via Dexie on web; Room and app-private photo files on Android | Platform-local storage | Both clients support offline records and durable pending sync. |
| **Cloud Sync** | Authenticated synchronization and private object storage | Appwrite and Cloudflare preferred for evaluation | Required for launch. Provider and free-tier capacity to be verified before deployment. |
| **State Management** | **React Context + Custom Hooks** *(or `zustand` if draft state grows)* | Redux Toolkit | Zero extra boilerplate, minimal bundle size, clean separation (`src/context/`, `src/hooks/`). `Dexie`'s `useLiveQuery` (or custom subscribers) keeps UI reactive when local DB changes. |
| **Image Compression** | **HTML5 Canvas (`createImageBitmap` + `canvas.toBlob`)** | `browser-image-compression`, server-side resize | Zero external dependency, works offline on Web and Android WebView, deterministically resizes bills to max `1400px` and compresses to **~150–250KB** (`image/webp` or `image/jpeg`) before saving to IndexedDB. |
| **Excel Export (`.xlsx`)** | **`exceljs`** | `xlsx` (SheetJS CE), CSV | `exceljs` supports styled headers (cyan fills), cell borders, exact column widths, INR number formatting, and multi-row GST breakdowns—SheetJS free edition lacks reliable cell styling. |
| **PDF Export (`.pdf`)** | **`jspdf` + `jspdf-autotable`** | `pdfmake`, browser `window.print()` | `window.print()` is inconsistent inside Android `.apk` WebViews. `jspdf-autotable` produces deterministic, print-ready tables with exact `cyan-900` (`#164e63`) headers, multi-slab sub-rows, and running totals on both Web and Android. |
| **Testing** | **Vitest** (unit) + **Playwright** (E2E) | Jest, Cypress | Native Vite integration (`vitest` shares `vite.config.js`), fast execution for pure GST math, unit breakdown, and sync conflict tests. |

---

## 3. High-Level System Architecture

```text
+-----------------------------------------------------------------------------+
|                     UI LAYER (React + Tailwind CSS)                         |
|   src/components/common/*   |   src/components/ui/*   |   src/features/*    |
+-----------------------------------------------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
|                  REACTIVE STATE LAYER (Hooks & Context)                     |
|     useBills() | useProducts() | useSellers() | useUnits() | useSettings()  |
+-----------------------------------------------------------------------------+
                                      |
          +---------------------------+---------------------------+
          v                                                       v
+-----------------------------------+   +-------------------------------------+
|     PURE DOMAIN SERVICES          |   |      STORAGE & PLATFORM LAYER       |
|  - taxService.js (GST/paise math) |   |  - db.js (Dexie IndexedDB schema)   |
|  - unitService.js (pack->piece)   |   |  - storageService.js (CRUD + soft   |
|  - idService.js (UUID + PRD-XXXX) |   |    deletes + sellerSnapshot)        |
|  - exportExcelService.js          |   |  - imageService.js (Canvas compress)|
|  - exportPdfService.js            |   |  - backupService.js (JSON export/in)|
+-----------------------------------+   +-------------------------------------+
                                                          |
                                            +-------------+-------------+
                                            v                           v
                              +------------------------+   +------------------------+
                              |  Local IndexedDB Store |   |  Async Cloud Sync      |
                              |  (Primary Source of    |<->|  (syncService.js)      |
                              |   Truth — 100% Offline)|   |  Cloud data store +   |
                              +------------------------+   |  Object Storage (TBD)  |
                                                           +------------------------+
```

---

## 4. Complete Project File & Folder Structure (From Scratch)

The folder structure enforces clean single-responsibility separation, keeping files as concise as practical without artificial line-count limits.

```text
shop-purchase-tracker/
├── DOCUMENTS/                                  # Product, Architecture, Security, Frontend & Ticket docs
├── android/                                    # Native Kotlin/Compose Android project
├── public/                                     # Static app icons & manifest assets
├── src/
│   ├── main.jsx                                # React entry mount
│   ├── index.css                               # Tailwind directives & base typography styles
│   ├── App.jsx                                 # Root shell, Splash & 6-tab routing
│   ├── data/
│   │   ├── seedSellers.js                      # 1 Cash default ("Cash Purchase (Default)") seed only
│   │   └── seedUnits.js                        # 11 default measurement units seed data
│   ├── components/
│   │   ├── common/
│   │   │   ├── SplashScreen.jsx                # App opening splash screen
│   │   │   ├── Header.jsx                      # Brand header, OmniSearch & live offline/sync badges
│   │   │   ├── OmniSearch.jsx                  # Global quick search (Ctrl+K / `/`)
│   │   │   └── Navigation.jsx                  # Desktop top tabs & mobile bottom bar
│   │   └── ui/                                 # Reusable dumb UI primitives (concise & focused)
│   │       ├── Modal.jsx                       # Accessible dialog wrapper
│   │       ├── ImageLightbox.jsx               # Pinch/wheel zoom + bounded pan viewer
│   │       ├── ConfirmDialog.jsx               # Safe delete/restore confirmation
│   │       └── Toast.jsx                       # Non-blocking status notifications
│   ├── context/                                # Global reactive providers
│   │   ├── AppDataContext.jsx                  # Hydrates DB, seeds first run, exposes state
│   │   └── SettingsContext.jsx                 # Reactive feature toggles & tax slab flags
│   ├── hooks/                                  # Domain state hooks
│   │   ├── useBills.js                         # Bill CRUD, filtering, and save side-effects
│   │   ├── useProducts.js                      # Product CRUD, PRD-XXXX gen, priceHistory
│   │   ├── useSellers.js                       # Seller CRUD & Varanasi lookup
│   │   ├── useUnits.js                         # Units master & safe delete checks
│   │   └── useNetworkSync.js                   # Online/offline listener & sync trigger
│   ├── features/
│   │   ├── billing/
│   │   │   ├── NewBillView.jsx                 # New purchase invoice screen
│   │   │   ├── BillHeaderForm.jsx              # Seller, Bill No, Date, GST/Non-GST toggle
│   │   │   ├── BillAttachmentWidget.jsx        # Camera, Gallery & [ ] Photo Link widget
│   │   │   ├── BillItemsTable.jsx              # Line items container table
│   │   │   ├── BillItemRow.jsx                 # Item row + [📦] Qty Breakdown popover
│   │   │   ├── BillSummaryCard.jsx             # Taxable, CGST/SGST, discount & save
│   │   │   ├── QuickSellerModal.jsx            # Inline seller creation modal
│   │   │   └── QuickProductModal.jsx           # Inline product creation (PRD-XXXX) modal
│   │   ├── bills/
│   │   │   ├── BillsListView.jsx               # Purchase bills history table
│   │   │   ├── BillRow.jsx                     # Single bill row with photo/link badge
│   │   │   └── BillDetailModal.jsx             # View/edit bill, attach photo later, delete
│   │   ├── products/
│   │   │   ├── ProductsView.jsx                # Product master catalog table
│   │   │   ├── ProductFormModal.jsx            # Create/edit product & default unit ratio
│   │   │   └── ProductDetailModal.jsx          # Price history list + "View Bill Photo"
│   │   ├── sellers/
│   │   │   ├── SellersView.jsx                 # Suppliers card grid
│   │   │   ├── SellerFormModal.jsx             # Create/edit supplier with GSTIN validation
│   │   │   └── SellerDetailModal.jsx           # Supplier profile & all linked bills
│   │   ├── reports/
│   │   │   ├── ReportsView.jsx                 # GST Purchase Register preview & export
│   │   │   └── RegisterTable.jsx               # Multi-rate sub-row preview renderer
│   │   └── settings/
│   │       ├── SettingsView.jsx                # Category toggles & active tax slabs
│   │       ├── UnitsManager.jsx                # Add/delete custom units UI
│   │       └── BackupRestoreCard.jsx           # JSON database export & restore UI
│   ├── services/                               # Pure JS business logic & IO layers
│   │   ├── db.js                               # Dexie IndexedDB stores & schema versions
│   │   ├── storageService.js                   # Transactional local persistence & soft-deletes
│   │   ├── seedService.js                      # Idempotent initial seed loader
│   │   ├── taxService.js                       # Paise-safe GST math & multi-slab grouping
│   │   ├── unitService.js                      # Pack-to-piece & cost/piece calculations
│   │   ├── idService.js                        # UUIDv4 & sequential PRD-XXXX generator
│   │   ├── imageService.js                     # Camera/file compression (~150-250KB Blob)
│   │   ├── registerService.js                  # CA Purchase Register grouping & totals
│   │   ├── exportExcelService.js               # Exact CA-format .xlsx generator
│   │   ├── exportPdfService.js                 # Cyan-styled CA-format .pdf generator
│   │   ├── backupService.js                    # JSON schema validation, export & restore
│   │   ├── platformService.js                  # Web platform utilities
│   │   └── syncService.js                      # LWW + Optimistic Locking cloud sync engine
│   └── utils/                                  # Pure formatting & validation helpers
│       ├── formatters.js                       # INR ₹ currency, DD-MM-YYYY date helpers
│       ├── validators.js                       # GSTIN format, safe https:// URL checks
│       └── zoomMath.js                         # Bounded pinch/wheel zoom calculations
├── .env.example                                # Template for Vite environment variables
├── .gitignore                                  # Exclude node_modules, dist, .env.local, android/build
├── index.html                                  # HTML root & mobile viewport config
├── package.json                                # Dependencies & npm scripts
├── postcss.config.js                           # PostCSS plugins
├── tailwind.config.js                          # Tailwind theme & content paths
└── vite.config.js                              # Vite dev server & build configuration
```

---

## 5. Full Database Schema & Plain-English Relationships

Because the app is **offline-first with planned multi-device sync**, the schema is designed identically across **Local web IndexedDB and Android Room** and the **cloud data contract**.

Every syncable table carries **4 standard replication fields**:
- `id` (`UUIDv4` string, Primary Key) — Generated client-side so records can be created offline with zero server coordination.
- `updated_at` (`ISO-8601 timestamp` / epoch ms) — Used by Last-Write-Wins (LWW) sync to decide which edit is newer.
- `synced` (`boolean`, local-only index) — `false` whenever created/edited offline; flipped to `true` once acknowledged by cloud sync.
- `is_deleted` (`boolean`, default `false`) — Soft-delete flag so offline devices reliably propagate deletions instead of resurrecting deleted rows.

---

### 5.1 Entity-Relationship Overview

```text
  [sellers] 1 ──────────< * [purchase_bills] 1 ──────────< * [bill_items] >────────── * 1 [products]
                                  │                                                            │
                                  │ 0..1                                                       │ 1
                                  v                                                            v
                          [bill_attachments]                                       * [product_price_history]
                                                                                   (also references bill_id & seller_id)

  [units] 1 ──────────< * [products] & [bill_items] (referenced by symbol/id; safe-delete guarded)
  [app_settings] (singleton configuration record per shop/device)
  [sync_meta]    (local-only sync cursor & device prefix state)
```

---

### 5.2 Table-by-Table Schema Definitions

#### Table 1: `sellers` (Suppliers / Vendors)
Stores distributors and wholesale suppliers (seeded cleanly with ONLY the system `"Cash Purchase (Default)"` entry; demo vendors live only in test fixtures).

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Unique seller identifier |
| `name` | `TEXT` | NOT NULL, Indexed | Supplier business name (e.g., `"Gupta Kirana Agency"`) |
| `address` | `TEXT` | Nullable | Shop/mandi address |
| `gstin` | `TEXT` | Nullable, Indexed | 15-character GSTIN (empty for Cash/unregistered) |
| `phone` | `TEXT` | Nullable | Contact phone number |
| `is_cash_default` | `BOOLEAN` | Default `false` | Marks the built-in `"Cash Purchase (Default)"` option |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | Creation time |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, Indexed | Sync & conflict timestamp |
| `synced` | `BOOLEAN` | Local only, Default `false` | Pending cloud upload flag |
| `is_deleted` | `BOOLEAN` | Default `false` | Soft delete flag |

#### Table 2: `units` (Measurement & Packaging Units)
Stores packaging units (`pcs`, `cs`, `box`, `pkt`, `kg`, `gm`, `ltr`, `ml`, `bag`, `tin`, `dz`) plus user-created custom units.

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Unique unit identifier |
| `name` | `TEXT` | NOT NULL | Full unit name (e.g., `"Case"`, `"Pieces"`) |
| `symbol` | `TEXT` | NOT NULL, UNIQUE | Short symbol used on bills (e.g., `"cs"`, `"pcs"`) |
| `is_system` | `BOOLEAN` | Default `false` | Records starter-unit origin only. Existing values do not lock units. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Sync timestamp |
| `synced` | `BOOLEAN` | Local only, Default `false` | Pending cloud upload flag |
| `is_deleted` | `BOOLEAN` | Default `false` | Soft delete flag |

#### Table 3: `products` (Product Master Catalog)
Master catalog for quick Omni-Search lookup and auto-filling `New Bill` defaults.

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Internal stable identifier |
| `product_id` | `TEXT` | NOT NULL, UNIQUE, Indexed | Human-readable `PRD-0001` (or manufacturer SKU/Barcode override) |
| `name` | `TEXT` | NOT NULL, Indexed | Product display name (e.g., `"Tata Tea Gold 250g"`) |
| `mrp` | `NUMERIC(12,2)` | Default `0` | Current Maximum Retail Price |
| `last_purchase_price` | `NUMERIC(12,2)` | Default `0` | Most recent net khareed rate |
| `default_tax_rate` | `NUMERIC(5,2)` | Nullable, default `NULL` | Default GST slab (`0`, `5`, `12`, `18`, `28`) |
| `unit` | `TEXT` | NOT NULL | Default purchase unit symbol (e.g., `"cs"`) |
| `conversion_ratio` | `NUMERIC(10,3)` | Default `1` | Pieces per purchase unit (e.g., `24` for `1 cs = 24 pcs`) |
| `base_unit` | `TEXT` | Default `'pcs'` | Base retail unit symbol |
| `last_purchase_date` | `DATE` | Nullable | Date of most recent bill for this product |
| `last_seller_name` | `TEXT` | Nullable | Cached supplier name for instant display |
| `last_bill_id` | `UUID` | FK -> `purchase_bills.id` (nullable) | Quick link to the latest purchase invoice |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | Creation time |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, Indexed | Sync timestamp |
| `synced` | `BOOLEAN` | Local only, Default `false` | Pending cloud upload flag |
| `is_deleted` | `BOOLEAN` | Default `false` | Soft delete flag |

#### Table 4: `purchase_bills` (Invoice Headers)
Stores every recorded GST or Non-GST purchase bill, totals, tax breakdown summary, and attachment reference.

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Unique bill identifier |
| `bill_type` | `TEXT` | CHECK (`'GST'`, `'NON_GST'`) | Distinguishes tax invoices from cash bills |
| `bill_number` | `TEXT` | Indexed (Required for `GST`, Optional for `NON_GST`) | Supplier invoice number (e.g., `"INV-1042"`; may be blank on Cash / Non-GST bills) |
| `bill_date` | `DATE` | NOT NULL, Indexed | Invoice date (`YYYY-MM-DD`) for monthly reports |
| `seller_id` | `UUID` | FK -> `sellers.id`, Indexed | Reference to supplier record |
| `seller_snapshot` | `JSONB` | NOT NULL | `{ name, address, gstin }` frozen at save time |
| `discount` | `NUMERIC(12,2)` | Default `0` | Bill-level discount in INR |
| `tax_breakdown` | `JSONB` | NOT NULL | Array of `{ taxRate, perPercent, taxableAmount, cgst, sgst }` |
| `total_taxable` | `NUMERIC(12,2)` | NOT NULL | Sum of taxable amounts before GST |
| `total_tax` | `NUMERIC(12,2)` | NOT NULL | Total CGST + SGST |
| `total_amount` | `NUMERIC(12,2)` | NOT NULL | Final invoice net payable amount |
| `has_photo` | `BOOLEAN` | Default `false` | True if local/cloud photo exists |
| `photo_attachment_id` | `UUID` | FK -> `bill_attachments.id` (nullable) | Points to compressed binary photo record |
| `photo_link` | `TEXT` | Nullable | External Google Photos / Drive `https://` URL |
| `notes` | `TEXT` | Nullable | Optional remarks |
| `version` | `INTEGER` | Default `1` | Optimistic locking counter incremented on each edit |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | Creation time |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, Indexed | Sync timestamp |
| `synced` | `BOOLEAN` | Local only, Default `false` | Pending cloud upload flag |
| `is_deleted` | `BOOLEAN` | Default `false` | Soft delete flag |

#### Table 5: `bill_items` (Invoice Line Items)
Stores individual product lines inside a purchase bill, supporting fast product-wise history queries and multi-slab GST aggregation.

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Line item identifier |
| `bill_id` | `UUID` | FK -> `purchase_bills.id` ON DELETE CASCADE, Indexed | Parent invoice |
| `product_id` | `UUID` | FK -> `products.id`, Indexed | Linked catalog product |
| `product_code_snapshot` | `TEXT` | NOT NULL | `PRD-XXXX` at time of purchase |
| `product_name_snapshot` | `TEXT` | NOT NULL | Product name at time of purchase |
| `qty` | `NUMERIC(12,3)` | NOT NULL | Purchased quantity (e.g., `2`) |
| `unit_symbol` | `TEXT` | NOT NULL | Unit billed (e.g., `"cs"`) |
| `conversion_ratio` | `NUMERIC(10,3)` | Default `1` | Pack conversion used on this bill (e.g., `24`) |
| `base_unit` | `TEXT` | Default `'pcs'` | Base unit symbol |
| `total_base_qty` | `NUMERIC(12,3)` | NOT NULL | Computed `qty * conversion_ratio` (e.g., `48`) |
| `net_rate` | `NUMERIC(12,2)` | NOT NULL | Effective post-line-discount, pre-GST rate per purchase unit, entered directly or derived from the resolved taxable line amount divided by quantity. |
| `cost_per_base_unit` | `NUMERIC(12,2)` | NOT NULL | Computed cost per piece (`₹59.00 / pc`) |
| `tax_rate` | `NUMERIC(5,2)` | NOT NULL | Slab applied (`0`, `5`, `12`, `18`, `28`) |
| `taxable_amount` | `NUMERIC(12,2)` | NOT NULL | Pre-tax line total |
| `cgst_amount` | `NUMERIC(12,2)` | NOT NULL | Half of GST (`tax_rate / 2`) |
| `sgst_amount` | `NUMERIC(12,2)` | NOT NULL | Half of GST (`tax_rate / 2`) |
| `line_total` | `NUMERIC(12,2)` | NOT NULL | `taxable_amount + cgst_amount + sgst_amount` |
| `sort_order` | `INTEGER` | Default `0` | Preserves row order on invoice |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Sync timestamp |
| `synced` | `BOOLEAN` | Local only, Default `false` | Pending cloud upload flag |
| `is_deleted` | `BOOLEAN` | Default `false` | Soft delete flag |

For manual Final Amount entry, persist the input mode, entered line amount, and GST inclusion choice alongside resolved line totals. For GST-inclusive entry, derive the taxable amount and tax components from the selected slab so they add up exactly to the entered paise. For pre-GST entry, use the entered paise as the taxable amount. Non-GST lines use zero tax. Use the exact line amount for totals and exports rather than multiplying the rounded displayed rate back by quantity. Do not reapply a supplier line discount already included in the entered amount.

#### Table 6: `product_price_history` (Audit Trail of Rates Over Time)
Tracks every historical purchase rate and MRP change per product, linked to the exact bill and photo proof.

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | History entry identifier |
| `product_id` | `UUID` | FK -> `products.id`, Indexed | Product tracked |
| `bill_id` | `UUID` | FK -> `purchase_bills.id`, Indexed | Source invoice |
| `bill_date` | `DATE` | NOT NULL, Indexed | Purchase date |
| `purchase_price` | `NUMERIC(12,2)` | NOT NULL | Net rate recorded |
| `mrp` | `NUMERIC(12,2)` | NOT NULL | MRP on that invoice |
| `seller_id` | `UUID` | FK -> `sellers.id` | Supplier who gave this rate |
| `seller_name` | `TEXT` | NOT NULL | Cached supplier name for fast rendering |
| `has_photo` | `BOOLEAN` | Default `false` | Enables `"View Bill Photo"` button directly in history |
| `photo_link` | `TEXT` | Nullable | External photo URL if used |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Sync timestamp |
| `synced` | `BOOLEAN` | Local only, Default `false` | Pending cloud upload flag |
| `is_deleted` | `BOOLEAN` | Default `false` | Soft delete flag |

> **Architectural Note:** Modeling `product_price_history` as its own table (instead of an embedded array on `products`) prevents two offline devices adding bills for the same product from overwriting each other's price history during Last-Write-Wins sync, while still querying sorted history in milliseconds.

#### Table 7: `bill_attachments` (Compressed Binary Photo Store)
Isolates ~150–250KB binary image blobs from `purchase_bills` metadata so listing 1,000+ bills stays instant without loading megabytes of images into memory.

| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Attachment identifier |
| `bill_id` | `UUID` | FK -> `purchase_bills.id`, Indexed | Owning invoice |
| `blob` | `BLOB` *(IndexedDB only)* | Nullable | Compressed WebP/JPEG binary (~150–250KB) |
| `mime_type` | `TEXT` | Default `'image/webp'` | Image format |
| `size_bytes` | `INTEGER` | NOT NULL | Compressed size for storage telemetry |
| `remote_storage_path` | `TEXT` | Nullable | Cloud bucket path once uploaded (when connected) |
| `upload_status` | `TEXT` | `'LOCAL_ONLY' \| 'UPLOADED' \| 'FAILED'` | Tracks media sync independently from JSON sync |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Sync timestamp |

#### Table 8: `app_settings` & `sync_meta` (Configuration & Local Sync State)
- **`app_settings`:** Single settings document (`id: 'default'`) storing `shopName` (`"ShyamBihari General Store"`), `shopLocation` (`"Lohta, Varanasi, UP"`), `theme` (`'light'` | `'dark'`), `language` (`'en'` | `'hi'`), `staffCanViewKhareedRate` (`true` default), `enableQuantityBreakdown`, `enableCustomUnits`, `enableBillPhoto`, `enableCameraCapture`, `enablePhotoLink`, `activeTaxSlabs` (`[0, 5, 18]`, with `12`/`28` toggleable), `enableGlobalSearch`, `searchShowsMrp`, `searchShowsLastPrice`, `updated_at`.
- **`sync_meta` (Local Only):** Stores `device_id`, `device_prefix` (for offline `PRD-XXXX` uniqueness if needed), `last_pulled_at`, `seed_initialized` (`boolean`).

---

### 5.3 Plain-English Explanation of Relationships

1. **One Seller has Many Purchase Bills (`sellers` -> `purchase_bills`):**  
   A supplier like *Gupta Kirana Agency* can issue hundreds of bills over time. However, each `purchase_bills` row also saves a **`seller_snapshot`** (`name`, `address`, `gstin`) at the moment the bill is saved. *Why?* If a vendor changes their address or GSTIN next year, old GST invoices printed for your CA must still reflect the exact details printed on that original bill.
2. **One Purchase Bill has Many Line Items (`purchase_bills` -> `bill_items`):**  
   Each invoice contains 1 or more products, each with its own quantity, pack conversion (`1 cs = 24 pcs`), rate, and GST slab (`0%`, `5%`, `18%`). This allows **multi-rate invoices** where tea (`5%`) and detergent (`18%`) appear on the same supplier bill, and later split cleanly into sub-rows in the GST Purchase Register export.
3. **One Purchase Bill has Zero or One Compressed Attachment (`purchase_bills` -> `bill_attachments`):**  
   Keeping the binary image in a separate table means scrolling through `BillsListView` loads lightweight text rows fast, and only fetches the ~200KB photo blob when the user opens a bill or taps the zoom lightbox.
4. **One Product appears in Many Bill Items & Many Price History Entries (`products` -> `bill_items` & `product_price_history`):**  
   Every time a bill is saved, the app appends a snapshot to `product_price_history` and updates the parent `products` row (`last_purchase_price`, `mrp`, `last_seller_name`, `last_bill_id`). That makes Omni-Search instant (reads 1 `products` row) while still keeping a full chronological audit trail with `"View Bill Photo"` links.
5. **Units are Referenced by Products and Bill Items (`units` -> `products`, `bill_items`):**  
   Starter and custom units use the same removal flow. Reassign active product purchase/base-unit defaults before soft-deleting the unit from active pickers. Saved bill items keep their unit labels and conversion snapshots. First-run seeding must not recreate deleted starter units.

---

## 6. Environment Variables & Configuration Notes

### 6.1 Required `.env.example` (Vite Client Configuration)

In Vite, **only variables prefixed with `VITE_`** are exposed to client code via `import.meta.env`.

```ini
# Application Identity & Defaults
VITE_APP_NAME="Shop Purchase Tracker"
VITE_DEFAULT_SHOP_NAME="ShyamBihari General Store"
VITE_DEFAULT_SHOP_LOCATION="Lohta, Varanasi, UP"
VITE_APP_ENV="development"                 # development | staging | production

# Storage & Sync Feature Flags
VITE_STORAGE_DRIVER="indexeddb"            # indexeddb | sqlite (future)
VITE_SYNC_ENABLED="false"                  # enable in the launched Android and web environments

# Image Compression Guardrails
VITE_PHOTO_MAX_KB="220"                    # Target compressed ceiling (~150-250KB)
VITE_PHOTO_MAX_WIDTH="1400"                # Max pixel dimension before compression

# Cloud Sync Backend (required for connected launch)
VITE_SYNC_ENDPOINT=""                       # Public sync endpoint
VITE_SYNC_PUBLIC_PROJECT_ID=""                  # Public project identifier if required
```

> **CRITICAL SECURITY RULE:** Never put private keys (`provider service keys`, database passwords, or admin secrets) in any `VITE_*` variable—Vite bundles all `VITE_*` values directly into client JavaScript visible in browsers. Keep all Android build configuration secrets out of the APK as well.

---

### 6.2 Essential Configuration Guidelines for Building From Scratch

After local hydration, use an approximately 600 ms splash exit fade (respect reduced motion). First launch routes to mandatory offline setup of distinct Login and Owner PINs. Verify them independently with device-local salted verifiers outside cloud sync and JSON backups. Login grants Staff access. Staff-to-Owner elevation requires explicit submission with **Enter**. Hold Owner authorization in memory only and revoke it on Android screen-off. Reopen from Recents removal with no login session and require Login PIN. Never restore privileged screens or actions after revocation.

1. **Vite Dev Server & Mobile Testing (`vite.config.js`):**
   - Configure `server: { port: 3000, host: 'localhost' }` for local desktop POS development.
   - Vite builds the responsive web app into `dist/`.
2. **Tailwind Configuration (`tailwind.config.js`):**
   - Set `content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"]` and include the `primary` green color scale (`50`, `100`, `500`, `600`, `700`) alongside default Emerald/Slate palettes.
4. **Browser Storage Eviction Protection:**
   - On desktop/Android browsers, IndexedDB can be evicted if device storage runs critically low unless marked persistent. Call `navigator.storage?.persist?.()` silently on startup to protect offline bills.
5. **Currency & GST Floating-Point Precision:**
   - JavaScript floats produce rounding errors (`70.8 + 70.8` or `0.1 + 0.2 = 0.30000000000000004`). Always perform GST and invoice total math in **integer paise** (multiply INR by 100, compute, round half-up, divide by 100 for display/export) so exported `.xlsx` and `.pdf` registers match CA calculators to the exact paisa.
6. **Offline `PRD-XXXX` Collision Strategy (Multi-Device Caveat):**
   - Sequential counters (`PRD-0001`, `PRD-0002`) work cleanly on a single device. Once two phones work offline simultaneously, either assign a per-device prefix (e.g., `PRD-A001` / `PRD-B001`) or reconcile/re-number temporary local codes when syncing to the cloud.
7. **Viewport & Zoom Interaction (`index.html`):**
   - Configure `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />` to keep mobile POS forms snappy without accidental double-tap zoom. Consequently, the **In-App Image Lightbox (`ImageLightbox.jsx`)** must implement its own CSS transform pinch-zoom/wheel-zoom handlers using pointer/touch events rather than relying on browser page zoom.

---

## 7. Open Technical Decisions (TBD)

| ID | Topic | Candidate Options | Current Status |
| :--- | :--- | :--- | :--- |
| **TD-01** | **Local databases** | Dexie for web and Room for native Android | Planned |
| **TD-02** | **Cloud provider** | Evaluate Appwrite and Cloudflare with existing accounts and free-tier preference | Pending verification |
| **TD-03** | **Offline `PRD-XXXX` Multi-Device** | Device-prefixed IDs vs server-assigned display IDs on sync | Undecided |
| **TD-04** | **State Layer** | React Context + Hooks vs `zustand` | Recommended: Context + Hooks (TBD) |
| **TD-05** | **Excel & PDF Libraries** | `exceljs` + `jspdf-autotable` vs `xlsx` + `pdfmake` | Recommended: `exceljs` + `jspdf-autotable` (TBD) |
| **TD-06** | **Attachment Sync Policy** | Auto-upload ~200KB photos over cellular & Wi-Fi, or Wi-Fi only? | Undecided |

---

### Android App Shell

Select the Android shell only in the installed Android app. The web shell retains its existing layout. Share routing targets, repositories, domain services, and access rules. Derive Overview counts from active local catalog records and recent purchases from permission-filtered, non-deleted local bills, sorted newest first. Refresh after saved changes and restore.

### Pack Hierarchy and Product Classification

Persist an ordered pack chain of unit labels and positive conversion factors per parent. Allow reusable product defaults and save a line snapshot so historical breakdowns survive later catalog edits or unit removal. Interpret existing one-step conversions as a single child level. Compute cumulative conversion, quantity and cost for every level. Use the effective post-discount net purchase rate per purchase unit as the basis, including when derived from Final Amount. Divide by cumulative conversion at each level and round only for display. Preserve the exact invoice totals.

Add Companies and Categories as separate catalog entities. Products have nullable links to each, allowing the same category across companies. Derive a company-to-category listing from its active products. Existing products start unassigned. Preserve assignments in local backups and include the entities in shop-scoped sync when enabled.

### Launch Sync and Product Aliases

Use durable local-first mutations and retain Android camera/gallery files in app-private storage until acknowledged. Queue uploads and record changes with stable IDs, independent status, retries and idempotency. Trigger Android background work when connectivity returns within OS scheduling limits; retry on resume as well. An online peer receives live change notifications and fetches records and authorized photo files. Catch up from a durable cursor after reconnect or a missed notification. Handle replacement and deletion versions so an old upload cannot overwrite a newer photo. Recheck tenant permissions on every sync and attachment request.

Store optional per-product aliases as normalized, deduplicated searchable strings and sync them with the product. Search locally using canonical names and aliases with exact, partial and bounded typo matching. Rank exact matches first. Apply the same matching behavior in both clients.

### Internationalization (`src/i18n/`) & WebApp-First Phasing

- **Bilingual Layer (`en` / `hi`):** Add `src/i18n/en.js`, `src/i18n/hi.js` (everyday conversational *bol-chaal* Hindi), and `src/i18n/useTranslation.js`. Persist `language` (`'en'` | `'hi'`, default `'en'`) inside `app_settings` (`SettingsContext`) so language preference survives reloads offline.
- **Delivery Order:** Complete and verify the WebApp (`src/` React + Vite + Dexie) first before implementing `android/` (Kotlin/Compose) and cloud sync (`syncService.js`).

## 8. Revision History

| Version | Date | Author | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0` | 2026-11-25 | Software Architecture | Complete greenfield Technical Architecture Document prepared for from-scratch build: stack reasoning, full folder structure, 8-table database schema with plain-English relationships, `.env.example`, and configuration notes. |
