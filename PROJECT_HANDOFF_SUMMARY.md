# Project Handoff & Session Summary — `shop-purchase-tracker` (`Project-2.0`)

> **Use this file to resume in a new chat session without losing any context.**  
> **PM Instruction for Next AI Session:** Read `PROJECT_HANDOFF_SUMMARY.md` and `PM_BOARD.md` first, then act as the **Project Manager** coordinating **Antigravity** (`D:\Main Project\MyProject-antigravity`) and **Codex** (`D:\Main Project\MyProject-codex`) without overlapping files.

---

## 1. Project & Owner Preferences (Confirmed Decisions)

- **Project Name:** `shop-purchase-tracker` (**Shop Purchase & Invoice Tracker**) — Offline-First WebApp + Native Android `.apk` for retail/wholesale shopkeepers (`ShyamBihari General Store`, `Lohta, Varanasi, UP` default).
- **GitHub Repository:** `https://github.com/AbhishekFromSMS/Project-2.0`
- **Role of Assistant:** **Project Manager (PM)** — the user does not want to track tickets, dependencies, or file conflicts manually. The PM decides what comes next, enforces strict non-overlapping file ownership, gives copy-paste prompts for **Antigravity** and **Codex**, reviews/merges their branches into `main`, updates `PM_BOARD.md`, and syncs both worktrees.
- **Build Strategy:** **WebApp first** (so the user can review the live UI, flow, and language in browser before Phase 2 Android APK + Cloud Sync).
- **WebApp UI/UX Standard (Updated After User Review):**
  - Elevated, non-generic **"Modern Retail Command Center"** aesthetic (`max-w-[1440px]`, sleek desktop left sidebar rail + glassmorphic top command header + floating mobile bottom dock, crisp micro-borders, subtle ambient accents, `tabular-nums`, effortless 1-click navigation across 8 tabs: `New Bill`, `Bills`, `Products`, `Companies`, `Categories`, `Sellers`, `Reports`, `Settings`).
  - **Full Light & Dark Mode (`theme: 'light' | 'dark'`):** Toggleable in Header & Settings (`darkMode: 'class'`).
  - **Clean Production Seed:** Seed ONLY `"Cash Purchase (Default)"` + 11 default units (NO 12 demo sellers in prod; keep demo sellers strictly in test fixtures).
  - **Honest Local Status Pill:** Do NOT display `"25 Pending"` from initial seed rows when Cloud Sync (`VITE_SYNC_ENABLED`) is `false` — show `"Saved Locally"` / `"Local Mode"`.
  - **Cash / Non-GST Rule:** Invoice Number is **optional** in `NON_GST` mode (required only in `GST` mode).
- **Bilingual English + Everyday Conversational Hindi ("Bol-Chaal" Hindi):**
  - 1-click **`Eng / हिं`** toggle in `Header.jsx` and `SettingsView.jsx` backed by `src/i18n/en.js`, `src/i18n/hi.js`, and `src/i18n/useTranslation.js` (persisted in `app_settings.language`).
  - Hindi copy MUST stay simple, everyday shopkeeper Hindi (*bol-chaal ki bhaasha*, e.g., `नया बिल`, `पुराने बिल`, `सामान`, `सप्लायर`, `कंपनियां`, `कैटेगरी`, `पिछला खरीद रेट`, `कुल रकम`, `बिल सेव करें और रेट अपडेट करें`) — never stiff/difficult literary Sanskritized Hindi.
- **Confirmed Open Decision (`SD-02` / `PD-09`):** **Option A** — Staff (`Login PIN`) **can** see `Last Khareed Rate` by default, and Owner (`Owner PIN`) can toggle `staffCanViewKhareedRate` OFF anytime in `Settings`.

---

## 2. Two-AI Parallel Workflow (`git worktree` Setup)

| Workspace Path | Git Branch | Role / Owner |
| :--- | :--- | :--- |
| `D:\Main Project\MyProject` | `main` | Clean integrated app & PM workspace (run `npm run dev` / `npm test` / `npm run build` here). |
| `D:\Main Project\MyProject-antigravity` | `ai/antigravity` | Isolated workspace for **Antigravity** (UI, Contexts, Hooks, Wiring). |
| `D:\Main Project\MyProject-codex` | `ai/codex` | Isolated workspace for **Codex** (Pure Services, Data, Exporters, Tests, Isolated Views). |

### Important Environment Notes
- **Codex Sandbox Limitation:** Codex's environment does NOT have outbound DNS/internet for `npm install` (`ENOTFOUND registry.npmjs.org`). Whenever new npm packages are needed, install them in `D:\Main Project\MyProject`, commit `package.json` + `package-lock.json`, merge `main` into both worktrees, and run `npm ci` from the host shell in `MyProject-codex` and `MyProject-antigravity`.
- **PowerShell 5.1:** On this Windows machine, PowerShell does not support `&&` — chain commands with `; if ($?) { ... }`.
- **Sync Loop After Every Sprint:**
  1. Commit `ai/antigravity` and `ai/codex` separately.
  2. Merge both into `main` in `D:\Main Project\MyProject`.
  3. Run `npm test` and `npm run build` on `main`.
  4. Update `PM_BOARD.md` on `main`, commit, and fast-forward merge `main` back into both worktrees.

---

## 3. What Has Been Built (Phase 1 — WebApp Complete on `main`)

### Sprint 1 — Bootstrap, Card Shell, i18n & Pure Domain Math
- **Antigravity (`TKT-001`, `TKT-028` base):** React 18 + Vite 6 + Tailwind CSS v3, `SplashScreen` (~600ms exit fade + reduced motion), `Header` (`Eng / हिं` toggle, network/pending badges), `Navigation` (desktop top bar + mobile bottom bar across 8 views), `src/i18n/en.js` & `hi.js`.
- **Codex (`TKT-003` data, `TKT-005`, `utils`):** `taxService.js` (integer-paise GST math, `NET_RATE` & `FINAL_AMOUNT` inclusive/exclusive modes, `NON_GST` mode, multi-slab `taxBreakdown`), `unitService.js` (single-step + multi-level pack chains), `idService.js` (`PRD-XXXX` + UUIDv4), `seedSellers.js` (`Cash Purchase (Default)` + 12 Varanasi suppliers), `seedUnits.js` (11 starter units), `formatters.js`, `validators.js` (GSTIN + `https://` URL validation).

### Sprint 2 — IndexedDB, Image Compression, UI Primitives, Lightbox & Local PIN Auth
- **Codex (`TKT-002`, `TKT-003` service, `TKT-007` service):** `db.js` (Dexie `ShopTrackerDB` v1 with 11 stores: `sellers`, `units`, `products`, `companies`, `categories`, `purchase_bills`, `bill_items`, `product_price_history`, `bill_attachments`, `app_settings`, `sync_meta`), `storageService.js` (UUID, ISO `updated_at`, `synced: false`, soft-deletes, `StorageQuotaError`), `seedService.js` (idempotent first-run seed), `imageService.js` (Canvas resize <= `1400px`, WebP/JPEG compression <= `220KB`).
- **Antigravity (`TKT-010`, `TKT-024` base, UI primitives):** `Modal.jsx`, `ConfirmDialog.jsx`, `Toast.jsx`, `ImageLightbox.jsx` + `zoomMath.js` (1x–5x wheel/pinch zoom, clamped pan, blob URL cleanup), `pinAuthService.js` (device-local salted PBKDF2-SHA256 in `localStorage`, excluded from sync/backup, distinct 4-digit Login & Owner PINs, attempt throttling), `PinLockScreen.jsx`, `PinGateModal.jsx` (requires explicit **Enter** submit, keeps Staff active on wrong PIN).

### Sprint 3 — Live Contexts, Settings, Custom Units, Exporters, Backup & Search
- **Antigravity (`TKT-004`, `TKT-018`, `TKT-019`, `TKT-024` wiring):** `SettingsContext.jsx` (memory-only `role` `'staff' | 'owner'`, Dexie `app_settings` persistence), `AppDataContext.jsx` (Dexie `liveQuery` + seed hydration), `useNetworkSync.js`, `useUnits.js` + `UnitsManager.jsx` (add + safe-delete any starter/custom unit with active-product reassignment & soft-deleted symbol reactivation), `SettingsView.jsx`, Header/App PIN & role wiring.
- **Codex (`TKT-015`, `TKT-016`, `TKT-017`, `TKT-022`, `searchService`):** `registerService.js` (GST register multi-slab sub-rows matching `07-_JULY_2026_GST.pdf`), `exportExcelService.js` (`exceljs`, `#164e63` header, alternating band fills, formula-injection sanitization), `exportPdfService.js` (`jspdf` + `jspdf-autotable`), `backupService.js` (all 11 Dexie tables, Blob->base64, memory-first validation, atomic restore), `searchService.js` (exact-first, partial, alias, and bounded typo matching).

### Sprint 4 — Complete Core Workflows & Catalogs
- **Antigravity (`TKT-006`, `TKT-007` UI, `TKT-008`, `TKT-009`, `TKT-013`, `TKT-027`):** `useSellers.js`, `useProducts.js`, `useBills.js` (atomic save, `seller_snapshot`, `version++`, `priceHistory` + product rate updates, double-tap lock, duplicate bill detection), `useCatalogs.js`, full `NewBillView` (`BillHeaderForm`, `QuickSellerModal`, `BillAttachmentWidget`, `BillItemsTable`, `BillItemRow` with Net Rate/Final Amount + Cash `"X% incl."`/`N/A` + inline GST assign + `[📦]` multi-level pack popover, `QuickProductModal`, `BillSummaryCard`), `ProductsView`, `ProductFormModal`, `ProductDetailModal`, `CompaniesView`, `CategoriesView`.
- **Codex (`TKT-011`, `TKT-012`, `TKT-014`, `TKT-015/016/017` UI):** `BillsListView`, `BillRow`, `BillDetailModal`, `SellersView`, `SellerFormModal`, `SellerDetailModal`, `ReportsView`, `RegisterTable`, `BackupRestoreCard`, `OmniSearch` (`Ctrl+K` / `/`).

### Sprint 5 — Cross-Page Integration, Schema Alignment & Expanded QA
- **Antigravity:** Mounted `BackupRestoreCard` in `SettingsView.jsx`, wired `Edit Bill` flow (`BillsListView` -> `App.jsx` -> `NewBillView`), aligned `NON_GST` vs `CASH` filter and `bill_items`/`photo_attachment_id` field names in `BillsListView`/`BillDetailModal`/`BillRow`, wired `OmniSearch` result clicks directly to `ProductDetailModal` and `SellerDetailModal`.
- **Codex:** Expanded Vitest suite (`servicePipeline.test.js`, `unitPackChainGuards.test.js`, `pinAuthService.test.js`) alongside existing test files.

---

## 4. Verification Snapshot (Latest `main` State)

- **`npm test` (`vitest run`):** **6 test files, 25/25 tests passed** (`registerAndSearch`, `domainServices`, `backupAndExcel`, `servicePipeline`, `unitPackChainGuards`, `pinAuthService`).
- **`npm run build` (`vite build`):** **Passed** cleanly (`dist/` generated in `6.62s`).
- **i18n Key Parity (`en.js` vs `hi.js`):** **476 keys** matched (`0` missing).
- **Sprint 6.1 & 6.2 Polish (Live Review + Scanned Bills Importer):**
  - Fixed remaining missing Dark Mode styles (`BillsListView` month/All Months controls, `ReportsView` header/filter card, `OmniSearch`, `BillDetailModal`, `SellerDetailModal`, `SellerFormModal`) — audited zero missing `dark:` surfaces across views.
  - Expanded `BillItemsTable` (`min-h-[420px]`, `lg:overflow-visible`) and converted `[📦] Multi-Level Pack Breakdown` in `BillItemRow` to an unclipped inline expandable drawer row so no scrolling is needed inside the box.
  - Added **1-Click Scanned Bills JSON Merge-Import** (`src/services/scannedBillsImportService.js` + `BackupRestoreCard.jsx`) accepting `ShopTracker-ScannedBills` v1 JSON from any AI bill scanner, safely merging new bills/sellers/products/price history without wiping existing data and skipping duplicates.

---

## 5. Key Files & Reference Specs in Repo

- **Specs:** `Product_Requirements_Document.md`, `Technical_Architecture_Document.md`, `Frontend_Specification_Document.md`, `Security_and_Access_Document.md`, `Feature_Ticket_List.md`
- **PM Tracking:** `PM_BOARD.md`, `PROJECT_HANDOFF_SUMMARY.md`
- **CA Reference Samples:** `07-_JULY_2026_GST.pdf`, `08-_AUGUST_2026_GST.pdf`, `09-_SEPTEMBER_2026_GST.pdf`, `allGST_modified.xlsx`

---

## 6. Current Status & Pending Next Phases

1. **Sprint 6 (Completed & Merged to `main` + Pushed to GitHub):**
   - Updated store identity to **`ShyamBihari General Store`** / **`Lohta, Varanasi, UP`** (including automatic IndexedDB migration from `"Shree Balaji Traders"`).
   - Removed the 12 demo Varanasi sellers from production `seedSellers.js` (only `"Cash Purchase (Default)"` remains; demo sellers moved to `src/services/__tests__/fixtures/testSellers.js`).
   - Replaced the `"25 Pending"` header badge (when `VITE_SYNC_ENABLED !== 'true'`) with an honest **`Local Ready` (`लोकल मोड तैयार`)** badge.
   - Made `Invoice No` **optional** in `NON_GST` (Cash) mode (mandatory only in `GST` mode) and handled blank bill numbers gracefully in `BillsListView`/`BillRow`/`BillDetailModal`.
   - Added full **Light / Dark Mode** (`darkMode: 'class'`, Header Sun/Moon toggle + Settings Appearance card) and upgraded the WebApp to the **"Modern Retail Command Center"** layout (collapsible desktop left sidebar rail + glassmorphic top command header + floating mobile dock + dark mode styling across all views).
2. **Next Step — Owner Live Review (`npm run dev` -> `http://localhost:3000`):**
   - Check the new UI, Dark Mode, Cash Bill flow, and clean Sellers list.
   - Ask remaining open decisions right before Phase 2:
     - `PD-03`: Intra-state `CGST + SGST` only, or `IGST` toggle for out-of-state purchases?
     - `TD-02`: Cloud provider choice for Phase 2 (`Appwrite` vs `Cloudflare`) using existing accounts/free tiers.
     - `TD-06`: Attachment sync policy (Wi-Fi + cellular vs Wi-Fi only).
     - `SD-01` / `SD-03` / `SD-05`: Offline PIN recovery rule, Staff bill edit window (currently Owner-only), Single-shop vs Multi-shop cloud launch.
3. **Phase 2 — Native Android APK & Cloud Sync:**
   - `TKT-020`: Native Kotlin + Jetpack Compose Android APK (`android/`, Room DB, app-private photos, Camera/Photo Picker, Android screen-off -> drop Owner to Staff, Recents removal -> require Login PIN).
   - `TKT-026`: Card-based native Android Overview landing screen.
   - `TKT-021`: Two-way Web <-> Android record & photo cloud sync (`syncService.js` + Android WorkManager/resume sync).
   - `TKT-023` *(Nice-to-Have)*: Camera barcode scanner (`BarcodeDetector` / Android scanner).
