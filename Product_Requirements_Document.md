# Product Requirements Document (PRD): Shop Purchase & Invoice Tracker

> **Document Status:** Draft / Living Document (Updated iteratively after discussions)  
> **Version:** 1.0.0  
> **Last Updated:** 2026-11-25  
> **Owner:** Product Management  
> **Target Project:** `shop-purchase-tracker` (Greenfield Web App + Android `.apk`)

---

## 1. Executive Summary — What the App Does

**Shop Purchase & Invoice Tracker** is a fast, lightweight, **offline-first Web & Android (`.apk`) application** built for retail and wholesale shopkeepers to record incoming **GST purchase invoices** and **Non-GST cash bills**, track product purchase prices (**"Khareed Rate"**) and **MRP**, calculate **pack-to-piece quantity breakdowns** (e.g., `1 Case = 24 Pcs`), attach **compressed bill photos or Google Photos/Drive links**, and export an accountant-ready **GST Purchase Register** in exact **Excel (`.xlsx`)** and **PDF** formats.

The responsive web app and installable native Android APK support the same core shop workflows, including offline purchase entry.

---

## 2. Target Users — Who It Is For

### 2.1 Primary Persona: Shop Owner / Chief Buyer (Decision Maker)
- **Profile:** Owner of a kirana, FMCG, general merchandise, or wholesale/semi-wholesale store (modeled on Indian local trade; default store profile `"ShyamBihari General Store"`, `"Lohta, Varanasi, UP"`).
- **Environment:** Switches between shop counter PC and Android phone while visiting mandis or checking stock in low-network godowns.
- **Core Job-to-be-Done:** Know the exact last purchase rate and MRP of any item within 3 seconds while negotiating with suppliers, keep digital proof of every incoming bill, and hand a clean monthly GST Purchase Register to their CA without manual re-entry.

### 2.2 Secondary Persona: Shop Staff / Billing Operator
- **Profile:** Counter assistant or godown receiver logging incoming stock invoices on a phone or shop laptop.
- **Core Job-to-be-Done:** Enter incoming bills quickly without making unit-conversion mistakes (cases vs. pieces) and snap a clear photo of the paper invoice before it gets misplaced.

### 2.3 Downstream Consumer: Chartered Accountant (CA) / Tax Consultant
- **Profile:** External accountant preparing monthly GSTR filings.
- **Core Job-to-be-Done:** Receive a standardized, error-free `.xlsx` or `.pdf` GST Purchase Register grouped by invoice and tax slab (`0%`, `5%`, `18%`), with accurate Seller GSTIN, Taxable value, CGST, SGST, Discount, and Grand Total.

---

## 3. Problem Statement — What Problem It Solves

Small and mid-sized shopkeepers currently manage incoming purchases using paper registers, WhatsApp photo dumps, or bloated desktop accounting software. This breaks down in 5 critical ways:

1. **Connectivity Failures in Godowns & Mandis:** Cloud-first apps stall or fail when recording bills in basements, warehouses, or crowded markets with poor cellular data.
2. **Margin Blindness During Buying:** Without instant access to the **Last Khareed Rate** and **MRP**, buyers rely on memory when wholesalers quote new rates—leading to silent margin erosion.
3. **Pack vs. Piece Math Friction:** Distributors bill in Cases, Boxes, Bags, or Tins (`2 cs`), while shopkeepers think in unit/piece cost (`₹59.00 / Pc`). Manual mental math slows down entry and causes pricing errors.
4. **Lost Paper Bills & Unorganized Photos:** Paper invoices fade or get lost; raw 5MB phone camera photos fill up storage and aren't linked to specific products or invoices when disputes happen.
5. **Month-End CA Reconciliation Tax:** Manually transcribing dozens of multi-rate GST paper bills into Excel every month wastes hours and introduces GST slab calculation mistakes.

---

## 4. Core Features & Prioritization (Must-Have vs. Nice-to-Have)

Features are classified using early-stage startup discipline:
- **Must-Have (P0):** Required for the app to deliver its core promise and launch as a usable V1 MVP.
- **Should-Have (P1):** High-value capabilities planned right after core local flow or alongside V1 polish.
- **Nice-to-Have (P2):** Valuable enhancements that must not block initial validation.

### 4.1 Feature Classification Matrix

| ID | Feature | Priority | Notes / Scope Summary |
| :--- | :--- | :--- | :--- |
| **F-01** | **Responsive App Shell & Dual Navigation** | **Must-Have (P0)** | Splash Screen, glassmorphic header (shop badge, Omni-Search, Local/Sync status pills, Light/Dark theme & `Eng/हिं` toggles), modern desktop sidebar rail + mobile dock across 8 views (`New Bill`, `Bills`, `Products`, `Companies`, `Categories`, `Sellers`, `Reports`, `Settings`). |
| **F-02** | **Offline-First Local Storage Engine** | **Must-Have (P0)** | Instant local writes (`IndexedDB`) with `id` (UUIDv4), `updatedAt`, `synced`, and `isDeleted` so 100% of CRUD works offline. |
| **F-03** | **New Purchase Bill Entry (GST & Non-GST)** | **Must-Have (P0)** | Seller dropdown (default `"Cash Purchase (Default)"`), Invoice No (**mandatory for GST bills; optional in Non-GST / Cash mode**), Date, GST vs. Non-GST toggle, multi-line items, dynamic Taxable/CGST/SGST/Discount/Grand Total, Save & Reset. |
| **F-04** | **Inline Seller & Product Creation** | **Must-Have (P0)** | Create a new Seller (Name, Address, GSTIN, Phone) or Product (`PRD-XXXX`, Name, MRP, Default Tax Rate, Unit) directly inside `New Bill` without losing draft state. |
| **F-05** | **Unique Product ID (`PRD-XXXX`) Engine** | **Must-Have (P0)** | Auto-generated human-readable IDs (`PRD-0001`, `PRD-0002`...) with optional override for manufacturer SKU/Barcode. |
| **F-06** | **Quantity Breakdown Popover (`[📦]`)** | **Must-Have (P0)** | Inline popover per line item to configure conversion (e.g., `1 Case = 24 Pcs`), displaying total quantity and unit cost at every level of a configurable pack chain. |
| **F-07** | **Multi-Slab Tax Engine (`0%`, `5%`, `18%`)** | **Must-Have (P0)** | Support multiple tax rates on one invoice; `0%`, `5%` (`2.5%+2.5%`), `18%` (`9%+9%`) enabled by default; `12%` & `28%` disabled by default in Settings. |
| **F-08** | **Automatic Price History & Rate Updates** | **Must-Have (P0)** | Saving a bill updates each item's `lastPurchasePrice`, `mrp`, `lastPurchaseDate`, `lastSellerName`, `lastBillId`, and appends to `priceHistory`. |
| **F-09** | **Global Quick Omni-Search (`Ctrl+K` / `/`)** | **Must-Have (P0)** | Instant header search across Products (`PRD-XXXX`, Name, SKU) and Sellers (Name, GSTIN), displaying **Last Khareed Rate** and **MRP** side-by-side. |
| **F-10** | **Bill Photo Capture, Compression & Link** | **Must-Have (P0)** | Camera shot / Gallery upload auto-compressed to ~150–250KB in local storage, OR `[ ] Photo Link` checkbox for Google Photos/Drive share URLs. |
| **F-11** | **In-App Zoomable Image Lightbox** | **Must-Have (P0)** | Modal viewer with smooth touch pinch-zoom, desktop scroll zoom, bounded pan, `+ / - / 100%` reset, and external gallery/link fallback. |
| **F-12** | **Bills History (Search, Filter, View, Edit, Delete)** | **Must-Have (P0)** | Filter by month/date range, photo/link indicator badges, view full bill detail, add photo later, edit bill, soft-delete (`isDeleted`) with confirmation. |
| **F-13** | **Products & Sellers Master Catalogs + Seed Data** | **Must-Have (P0)** | Product list + detail (`priceHistory` + `"View Bill Photo"`), Seller list + linked bills; clean first-run seed with `"Cash Purchase (Default)"` seller & 11 default units (`pcs`, `cs`, `box`, `pkt`, `kg`, `gm`, `ltr`, `ml`, `bag`, `tin`, `dz`). *(Demo sellers belong in test fixtures only.)* |
| **F-14** | **Exact GST Purchase Register Export (`.xlsx` & `.pdf`)** | **Must-Have (P0)** | Month/date filter, multi-rate invoice sub-rows (`0%`, `2.5%`, `9%`), exact column schema (`Sr.` | `Seller Name` | `GST Number` | `Date` | `Invoice No` | `CGST` | `SGST` | `Taxable` | `Disc.` | `Amount` | `Per %`), running `TOTAL`, cyan-styled PDF & Excel. |
| **F-15** | **JSON Database Backup & Restore** | **Must-Have (P0)** | One-click full local DB JSON export and validated restore in Settings (critical safety net for offline-first users). |
| **F-16** | **Modular Feature Toggles in Settings** | **Should-Have (P1)** | Live ON/OFF toggles for Quantity Breakdown, Custom Units, Bill Photos/Camera/Links, Search display fields, and `12%`/`28%` slabs without deleting code. |
| **F-17** | **Custom Units Manager (Add & Safe Delete)** | **Should-Have (P1)** | Add units and remove any starter or custom unit. Reassign active product defaults that use it before removal. Saved bill lines retain their original units. |
| **F-18** | **Android and Web Sync** | **Must-Have (P0)** | Sync saved shop records and camera/gallery photo files both ways when online. Persist changes and photos locally while offline and retry automatically on reconnect. |
| **F-19** | **Native Android APK** | **Must-Have (P0)** | Installable native Android app with a modern card-based Overview, camera and gallery support, and workflow parity with responsive web. |
| **F-20** | **Product Cross-Linked Photo Audit from History** | **Nice-to-Have (P2)** | Jump directly from any row in a Product's `priceHistory` to the original zoomed bill photo/link. *(Can ship in P1 once F-11 & F-13 are built.)* |
| **F-21** | **Camera Barcode Scanner for Product Lookup** | **Nice-to-Have (P2)** | Scan EAN/UPC barcodes via phone camera to populate Omni-Search or New Bill line items. |
| **F-22** | **First-Run Owner PIN & Local Staff Mode** | **Must-Have (P0)** | Set and confirm two distinct 4-digit PINs. The Login PIN opens Staff mode; the Owner PIN and **Enter** unlock Owner privileges. Screen-off and removal from Android Recents end Owner access. |

---

## 5. End-to-End User Flows (Start to Finish)

### Flow 1: First-Time Launch & Setup
1. User opens the Web App or Android `.apk`.
2. **Splash Screen** displays shop branding while initializing local storage (`IndexedDB`) and loading initial **Seed Data** (`"Cash Purchase (Default)"` + 11 Default Units) if first run.
3. After local data is ready, a gently paced splash fade (about 600 ms) leads to setup for two distinct 4-digit PINs on first launch. Confirm the Login PIN and Owner PIN offline. A valid Login PIN opens the app in Staff mode. Owner mode requires a separate Owner PIN submission.

### Flow 2: Recording a New Purchase Invoice (Core Daily Flow)
1. **Header Entry:** User stays on `New Bill`. Supplier defaults to `"Cash Purchase (Default)"`, Date defaults to today. User selects a Supplier (or clicks `[+]` to add a new Seller inline), toggles `GST Bill` vs. `Non-GST / Cash`, and enters `Bill / Invoice No` (**required for GST bills; optional for Non-GST / Cash bills**).
2. **Bill Proof Attachment:**
   - User taps `Camera Shot` (or `Gallery`) to snap the paper bill; app compresses it client-side to ~150–250KB and shows a thumbnail preview.
   - *Alternative:* User checks `[ ] Photo Link` and pastes a Google Photos / Drive URL.
3. **Adding Line Items:**
   - User searches/selects a Product (e.g., `Tata Tea Gold 250g` / `PRD-0001`) or creates a new Product inline (auto-assigned next `PRD-XXXX`).
   - Upon selection, a badge immediately surfaces **Last Khareed Rate** and **MRP** so the user can spot supplier price hikes instantly.
   - User enters Qty & Unit. If bought in bulk, user taps `[📦]` **Quantity Breakdown** popover (e.g., `1 cs = 24 pcs`), enters `2 cs`, and sees `Total: 48 Pcs` and `Cost: ₹59.00 / Pc`.
   - For each line, enter the **Net Rate** per purchase unit or manually enter the post-discount **Final Amount** from the invoice. Choose whether the entered line amount includes GST. The app fills the effective pre-GST Net Rate using the quantity and selected tax slab.
4. **Summary & Save:**
   - User reviews Taxable Subtotal, optional Discount (`₹`), CGST/SGST breakdown, and Grand Total in the Summary Card.
   - User taps **Save Bill & Update Rates**.
   - System saves the bill locally (`synced: false`, immutable `sellerSnapshot`), updates each product's `lastPurchasePrice`, `mrp`, and `priceHistory`, shows confirmation feedback, and resets the form for the next bill.

### Flow 3: Instant Price & MRP Check (Omni-Search Flow)
1. While on the phone with a distributor or customer, user presses `Ctrl + K` / `/` (PC) or taps the top **Omni-Search** bar (Mobile).
2. User types `"Tata Tea"` or `"PRD-0001"` or `"Gupta"`.
3. Dropdown immediately displays matching Products (`PRD-0001` | `Khareed: ₹118` | `MRP: ₹140`) and Sellers (`GSTIN`).
4. Tapping a result opens the Product Detail (full purchase history + `"View Bill Photo"`) or Seller Detail (all past bills from that supplier).

### Flow 4: Auditing Bills & Viewing Zoomed Photos
1. User navigates to **Bills** and filters by month or search query.
2. Each row shows Date, Invoice No, Supplier, `GST`/`CASH` tag, Photo/Link badge, and Amount.
3. User taps the View (`Eye`) icon to open Bill Detail, taps the thumbnail to open the **Zoomable Lightbox** (pinch/scroll zoom, drag pan, `+`/`-`/`100%` reset, or `"Open External Link"`), or edits/soft-deletes the bill if a correction is needed.

### Flow 5: Month-End CA Export (GST Purchase Register)
1. User navigates to **Reports** and selects the target month or date range.
2. App aggregates all non-deleted GST bills, splitting multi-slab invoices into sub-rows (`0%`, `2.5%`, `9%`, etc.) and rendering a live preview matching the CA's exact format (`Sr. | Seller Name | GST Number | Date | Invoice No | CGST | SGST | Taxable | Disc. | Amount | Per %`) with running `TOTAL`.
3. User clicks **Export Excel (`.xlsx`)** or **Export PDF** and shares the generated file directly with their CA.

### Flow 6: Offline Resilience & Backup / Sync
1. If internet drops (e.g., godown entry), the Header updates its status badge to `Offline` (`Pending Sync` count), while all workflows continue uninterrupted.
2. Saved changes and photo files upload automatically when connection returns. The online peer updates without a manual refresh. JSON backup remains available.

---

### Cash GST and Product Defaults

Cash mode shows the product slab as `X% incl.` or `N/A` if unassigned. New products may leave GST blank. Use **Assign GST rate** on the bill line in either mode to save a known rate to the product. Cash Net Rate and Final Amount are unaffected. GST Bill mode prefills the saved slab next time.

## 6. MVP Definition — What Version 1 Looks Like

### V1 Launch — Native Android, Responsive Web and Offline Sync

Core workflows ship on both clients:
- Complete **App Shell** (`SplashScreen`, `Header`, `Navigation`, `OmniSearch`).
- **Local-First Persistence** (`IndexedDB`) + **`"Cash Purchase (Default)"` & 11 Default Units** seed data (clean supplier list with zero preloaded demo vendors).
- **Full New Bill Workflow**: GST/Non-GST, inline Seller & Product (`PRD-XXXX`) creation, `[📦]` Quantity Breakdown, multi-slab `0%/5%/18%` GST math, `lastPurchasePrice` / `MRP` / `priceHistory` updates.
- **Bill Photo Compression (~150–250KB) + `[ ] Photo Link` + Zoomable Lightbox**.
- **Bills History** (filter, view, edit, soft-delete) & **Products/Sellers Catalogs**.
- **Exact `.xlsx` and `.pdf` GST Purchase Register Export**.
- **Settings Toggles + JSON Export/Restore**.

- Installable native Android APK and responsive web. Both show the same saved shop data and attached photos. Online updates arrive in near real time; offline Android entries and photos survive restart and sync on reconnect.
- Optional product aliases and typo-tolerant lookup across names and aliases in the catalog, bill picker and Omni-Search. Match and select the existing product without changing its display name.

---

## 7. Success Metrics — How Success Will Be Measured

*(Proposed startup KPIs — measurement mechanism / lightweight local telemetry or manual user-pilot tracking is TBD.)*

### 7.1 Activation & Adoption
- **Time-to-First-Bill:** New shop setup to first saved purchase bill in **< 3 minutes** (aided by seeded sellers/units).
- **Week-1 Activation:** **>= 70%** of pilot shops record at least **5 real purchase bills** within their first 7 days.

### 7.2 Workflow Speed & Value Delivery
- **Bill Entry Speed:** Median time to record a 5-item purchase invoice (with photo) in **< 90 seconds**.
- **Rate Lookup Speed:** Omni-Search returns Last Khareed Rate & MRP in **< 200ms** locally (total user lookup **< 3 seconds**).
- **CA Reconciliation Time Saved:** Month-end GST Purchase Register preparation reduced from manual hours to **< 2 minutes** (filter + export).

### 7.3 Engagement & Retention
- **Core Weekly Retention:** Active shops log bills on **>= 3 days/week** by Week 4.
- **Attachment Rate:** **>= 60%** of saved bills include either a compressed photo or a Google Photos link.
- **Search Utility:** Average **>= 5 Omni-Search rate checks** per active shop per day.

### 7.4 Reliability & Performance Guardrails
- **Offline Data Loss:** **0%** lost records during offline-to-online transitions or browser restarts.
- **Media Footprint:** Average compressed bill photo size **<= 250KB**.
- **Cold Boot Speed:** Splash-to-interactive `New Bill` screen in **< 1.5 seconds**.
- **Code Maintainability Guardrail:** Keep source files modular and as concise as possible without imposing a rigid line-count cap (never restrict below 80 lines at the cost of functionality).

---

## 8. Non-Goals — What We Are Deliberately NOT Building in V1

To keep V1 focused, fast, and shippable without bloating the UI or data model, the following are **explicitly out of scope for Version 1**:

1. **Customer Sales Billing / B2C POS Checkout & Thermal Printing:** This app tracks *incoming supplier purchases*, not outbound customer sales invoices or barcode cash-register checkout.
2. **Real-Time Inventory Stock Ledger (Stock-In / Stock-Out):** We calculate pack quantities (`1 cs = 24 pcs`) for purchase costing, but we are NOT building live stock-on-hand depletion, low-stock alerts, or stock audits in V1.
3. **Supplier Payment Ledger, Credit/Udhar Tracking & UPI Gateways:** Recording Paid/Partial/Due balances, party ledgers, bank reconciliation, or payment links is out of scope for V1.
5. **Direct Government GST Portal Integration (GSTR-2A / 2B / E-Way Bill APIs):** V1 stops at exporting an exact, CA-ready `.xlsx` and `.pdf` register.
6. **Multi-Store Franchise Management & Complex Enterprise RBAC:** V1 is designed around a single shop database (even if accessed from 2–3 devices), not multi-branch consolidated accounting.
7. **Cloud-Mandatory Login Wall:** Users must never be blocked from entering a purchase bill because they don't have internet or forgot a password.

---

## 9. Non-Functional Requirements

- **NFR-01 (100% Offline Capability):** All P0 features (except cloud sync & external URL viewing) must function with zero network access.
- **NFR-02 (Modularity Rule):** Enforce clean separation (`components/`, `features/`, `services/`, `hooks/`) and keep files as concise as possible without any hard line-count restriction—prioritize complete functionality and clarity over arbitrary splitting.
- **NFR-03 (Cross-Platform Parity):** Web and native Android implement the same billing, catalog, search and reporting rules using shared acceptance cases.
- **NFR-04 (Storage & Image Hygiene):** Client-side compression keeps bill images around **150–250KB** to prevent mobile memory pressure and slow syncs.

---

## 10. Open Product Decisions (TBD)

These items remain intentionally open for upcoming product discussions:

| ID | Topic | Open Question / Options | Impact |
| :--- | :--- | :--- | :--- |
| **PD-01** | **Launch platforms** | Native Android APK, responsive web, and sync are required for launch. | Confirmed |
| **PD-02** | **Shop Profile Configurability** | Default shop profile confirmed as `"ShyamBihari General Store"`, `"Lohta, Varanasi, UP"`; Settings can also allow future customization. | Confirmed |
| **PD-03** | **Inter-State GST (`IGST`)** | Are all shop purchases intra-state (`CGST + SGST`), or do we need an `IGST` toggle for out-of-state UP purchases? | Tax engine & Reports schema |
| **PD-04** | **Invoice Discount Entry** | Manual line amounts support post-discount subtotals and GST-inclusive totals. Confirm whether a separate line discount field is also needed. | Invoice math accuracy |
| **PD-05** | **Non-GST Bills in Reports** | Should `Reports` strictly export GST bills only, or offer a toggle/tab for Cash/Non-GST expense summaries? | CA export workflow |
| **PD-06** | **Report Column Order** | Confirm exact CA register column sequence: `Sr. | Seller Name | GST Number | Date | Invoice No | CGST | SGST | Taxable | Disc. | Amount | Per %` vs placing `Taxable` before `CGST`/`SGST`. | Excel/PDF template |
| **PD-07** | **Offline `PRD-XXXX` Uniqueness** | If Phone A and Phone B create new products offline simultaneously, how should `PRD-XXXX` collisions be prevented (device prefix vs. server reassignment)? | Multi-device sync |
| **PD-08** | **Seed Data Lifecycle** | **Confirmed:** Do NOT preload 12 demo sellers in production—seed only `"Cash Purchase (Default)"` + 11 default units; keep demo sellers strictly in automated test fixtures. | Confirmed |
| **PD-09** | **Staff Permissions** | **Confirmed (Option A):** Staff may view `Last Khareed Rate` by default; Owner can toggle it OFF in Settings. First-run Owner PIN setup and PIN-protected Owner switching are required. | Confirmed |

---

### Android Overview (F-24)

The installed Android app opens to **Overview** after login. Use touch-friendly cards for total active products and total active sellers, with a recent purchases list and a **New Bill** shortcut. Recent purchases follow role visibility and omit deleted bills. The website keeps its existing layout and landing flow.

### Companies and Categories (F-25)

Add separate **Companies** and **Categories** pages. A company can have products in multiple categories, such as Anmol products in Biscuit and Oil. Categories can be reused across companies. A company detail shows its categories and products; a category detail shows its products and supports filtering by company. When adding a product, including inline from a bill, optionally select or create a Company and a Category (group). Either field may be left blank.

### Bilingual English & Conversational Hindi ("Bol-Chaal" Hindi) (F-26)

- **Scope:** WebApp first (and carried forward to Android). Every visible UI label, navigation tab, button, form placeholder, validation message, toast, empty state, and settings label must support switching between **English (`en`)** and **Everyday Conversational Hindi (`hi`)** (*bol-chaal ki bhaasha*—simple, natural shopkeeper Hindi like `नया बिल`, `पुराने बिल`, `सामान लिस्ट`, `सप्लायर`, `पिछला खरीद रेट`, `कुल रकम`, `बिल सेव करें`, **not** stiff/difficult literary Sanskritized Hindi).
- **Quick Toggle:** Expose an instant `Eng / हिं` language switcher in the top header and in Settings, persisted locally in `app_settings.language` (default `'en'`).

### WebApp Build Priority & Visual Standard

- Build and polish the **WebApp first** so all screens, workflows, and styling can be reviewed live before starting the Android APK and Cloud Sync phase.
- The WebApp must look **modern, crisp, and non-generic**—spacious card-based layout where the screen feels large and uncluttered, with effortless one-click navigation between pages.

## 11. Revision History

| Version | Date | Author | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0` | 2026-11-25 | Product Management | Greenfield PRD prepared for from-scratch implementation covering problem statement, personas, P0/P1/P2 features, user flows, phased MVP, KPIs, V1 Non-Goals, and Open Decisions. |
