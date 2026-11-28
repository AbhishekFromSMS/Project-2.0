# Frontend Specification Document (FSD): Shop Purchase & Invoice Tracker

> **Document Status:** Draft / Living Document (Updated iteratively after discussions)  
> **Version:** 1.0.0  
> **Last Updated:** 2026-11-25  
> **Author Role:** Senior UI/UX Designer & Frontend Architect  
> **Target Project:** `shop-purchase-tracker` (Greenfield Web App + Android `.apk`)

---

## 1. Purpose & UX Philosophy

**Shop Purchase & Invoice Tracker** is a high-speed, thumb-friendly mobile POS & desktop web tool for recording purchase bills and checking supplier rates in seconds.

### Core UI/UX Principles
1. **Speed Over Decoration:** Shopkeepers enter bills while standing at a counter or in a busy mandi. Forms favor high-contrast inputs, tabular numbers, keyboard shortcuts (`Ctrl + K` / `/`), and minimal modal hops.
2. **Clarity Under Glare:** Bright `Slate-100` surfaces with crisp `White` cards and `Emerald-600` primary actions ensure readability on budget Android screens in bright daylight or dim godowns.
3. **One Codebase, Two Ergonomics:**
   - **Desktop (`md:` >= 768px):** Top tab bar + multi-column invoice workspace (`2/3` items table + `1/3` summary card).
   - **Mobile (`< 768px`):** Fixed bottom navigation bar + single-column stacked cards + touch-friendly `[📦]` popovers and pinch-zoom lightbox.
4. **Pragmatic Code Organization:** Keep components and service modules clean and as concise as possible without imposing any rigid line-count cap that could limit functionality.

---

## 2. Complete Design System

### 2.1 Color Palette (Exact Hex Codes)

#### Brand & Primary Accents
| Token | Tailwind Class | Hex Code | Usage |
| :--- | :--- | :--- | :--- |
| **Brand Emerald (Primary)** | `emerald-600` | `#059669` | Primary CTAs (`Save Bill`, `New Product`, `Add Supplier`), active nav indicator, brand Store badge |
| **Brand Hover / Focus** | `emerald-500` | `#10b981` | Button hover states, active input focus rings, live synced status dot, text selection |
| **Brand Deep Text** | `emerald-700` | `#047857` | Active nav label, Grand Total figure, `PRD-XXXX` mono IDs, dashed CTA labels |
| **Brand Tint Surface** | `emerald-50` | `#ecfdf5` | Active tab background (`emerald-50/50`), `Offline-Ready` badge, active GST slab tiles |
| **Brand Badge Fill** | `emerald-100` | `#d1fae5` | `POS` badge, `GST` pill, `Active` seller badge, `PRD-XXXX` search pill |
| **Brand Badge Text** | `emerald-800` | `#065f46` | Text inside `emerald-100` pills and active slab labels |
| **Config Primary Scale** | `primary-50` .. `primary-700` | `#f0fdf4` `#dcfce7` `#22c55e` `#16a34a` `#15803d` | Custom `primary` theme scale in `tailwind.config.js` (`50/100/500/600/700`) |

#### Neutral Surfaces & Borders
| Token | Tailwind Class | Hex Code | Usage |
| :--- | :--- | :--- | :--- |
| **App Canvas** | `slate-100` | `#f1f5f9` | Root viewport background (`body`), segmented toggle track, subtle table headers |
| **Card Surface** | `white` | `#ffffff` | Main form cards, tables, dropdowns, modals, sticky header (`bg-white/95`) |
| **Input / Subtle Well** | `slate-50` | `#f8fafc` | Default input backgrounds, table header strips, disabled GST slab cards |
| **Card & Divider Border** | `slate-200` | `#e2e8f0` | Card borders, sticky header/nav borders, table header bottom border |
| **Input Border** | `slate-300` | `#cbd5e1` | Text inputs, selects, checkboxes, search bar border |
| **Splash Dark Surface** | `slate-900` | `#0f172a` | Full-screen launch splash background (`SplashScreen.jsx`) |

#### Typography Ink & Semantic Status Colors
| Token | Tailwind Class | Hex Code | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Ink** | `slate-900` | `#0f172a` | Page headings, product names, invoice numbers, grand total label |
| **Body Ink** | `slate-800` | `#1e293b` | Default `body` text, supplier names, calculated row amounts |
| **Secondary Ink** | `slate-600` / `slate-500` | `#475569` / `#64748b` | Field labels, inactive nav tabs, subtitles, dates, MRP hints |
| **Muted / Placeholder** | `slate-400` | `#94a3b8` | Icons inside inputs, placeholders, `PID` micro-metadata |
| **Non-GST / Cash Badge** | `amber-100` / `amber-800` | `#fef3c7` / `#92400e` | `CASH` bill classification tag (`BillRow.jsx`) |
| **Info / Photo Link** | `blue-100` / `blue-800` / `blue-600` | `#dbeafe` / `#1e40af` / `#2563eb` | `SELLER` search badge & `Photo Link` indicator |
| **Report PDF/Table Header** | `cyan-900` | `#164e63` | GST Purchase Register preview & PDF table header (`ReportsView.jsx`) |
| **Danger / Required** | `red-500` / `red-600` | `#ef4444` / `#dc2626` | Required `*` asterisks, delete trash hover, validation errors |

---

### 2.2 Typography System

- **Primary UI Font Stack (`src/index.css`):**  
  `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif`  
  *(Zero external webfont downloads—instant cold boot offline on Windows PC and Android WebView.)*
- **Monospace Font (`font-mono`):** System monospace (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`) used for `PRD-XXXX`, `GSTIN`, `Invoice No`, and `Ctrl K` keycap badges.

| Element | Tailwind Classes | Size / Weight | Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Splash Title** | `text-2xl sm:text-3xl font-bold tracking-tight` | `24px / 30px` · `700` | `1.2` | Launch screen title |
| **Page Title (`h2`)** | `text-lg font-bold text-slate-900` | `18px` · `700` | `1.35` | Screen headers (`New Purchase Invoice`, `Product Master Catalog`) |
| **Header Brand (`h1`)** | `text-base font-bold leading-tight` | `16px` · `700` | `1.25` | Shop name in sticky header |
| **Grand Total Value** | `text-base font-bold text-emerald-700` | `16px` · `700` | `1.25` | Invoice net payable total |
| **Section Header (`h3`)** | `text-xs font-bold uppercase tracking-wider` | `12px` · `700` | `1.33` | Card headers (`Line Items`, `Bill Attachment`) |
| **Form Controls & Tables** | `text-xs sm:text-sm` / `text-xs` | `12px–14px` · `400–600` | `1.4` | Dense POS table cells, inputs, buttons |
| **Micro Metadata & Badges** | `text-[11px]` / `text-[10px]` | `11px` / `10px` · `500–700` | `1.2` | `PID: PRD-0001 \| MRP: ₹140`, mobile bottom nav labels, GST/CASH tags |

> **Numeric Alignment Rule:** All currency (`₹`), quantity, and tax columns inside tables and `BillSummaryCard` must use right-alignment (`text-right`) and `tabular-nums` so decimal points line up vertically.

---

### 2.3 Component Style Specifications

#### A. Buttons
| Variant | Exact Style Specification | Usage |
| :--- | :--- | :--- |
| **Primary Solid** | `rounded-lg bg-emerald-600 px-3 py-1.5` (or `py-2.5` full-width CTAs) `text-xs font-bold text-white hover:bg-emerald-500 shadow-sm` (or `shadow-md shadow-emerald-600/20`) `transition disabled:opacity-50` | `Save Bill & Update Rates`, `New Product`, `Add Supplier`, `Export PDF` |
| **Secondary Outline** | `rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition` | `Reset`, `Cancel` in modals |
| **Tinted Brand Outline** | `rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition` | `Export Excel (.xlsx)` |
| **Dashed Action Trigger** | `rounded-lg border border-dashed border-emerald-400 (or emerald-300) bg-emerald-50/50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition` | `Add Line Item`, `Camera Shot` |
| **Icon Action Button** | `rounded p-1 text-slate-400 hover:text-emerald-600 hover:bg-slate-100` (or `hover:text-red-500` for delete) | Row `Eye` preview, `Trash2` remove, `[📦]` breakdown trigger |

#### B. Form Inputs & Selects
- **Standard Input / Select:**  
  `w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500`
- **With Leading Icon:** Add `pl-8` (or `pl-9` for search) with icon positioned at `absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400`.
- **Compact Table Cell Input:** `rounded border border-slate-200 p-1 text-xs` (`w-12` for Qty, `w-20` for Rate/Discount).
- **Segmented Classification Toggle (`GST Bill` vs `Non-GST / Cash`):**  
  Container `flex rounded-lg border border-slate-200 p-0.5 bg-slate-100`; Active pill `bg-white text-emerald-700 font-bold shadow-xs rounded-md py-1 text-xs`; Inactive `text-slate-500 font-medium`.
- **Validation Error State:** Border shifts to `border-red-500 focus:ring-red-500` with `mt-1 text-[11px] text-red-600` inline message directly below the field.

#### C. Cards & Data Tables
- **Standard Surface Card:** `rounded-xl border border-slate-200 bg-white p-4 shadow-xs` (`p-3.5` for compact Seller grid cards).
- **Table Container:** `rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden` wrapping `<div className="overflow-x-auto"><table className="w-full text-left text-xs">`.
- **Table Header:** Standard views use `bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold`; Reports register uses `bg-cyan-900 text-white font-semibold`.
- **Table Body:** `divide-y divide-slate-100`, row hover `hover:bg-slate-50`.

#### D. Modals, Popovers & Lightbox
- **Standard Form Modal (`QuickSellerModal`, `QuickProductModal`, `BillDetailModal`):**  
  Backdrop `fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4`; Panel `w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden` with sticky header, scrollable body (`max-h-[80vh] overflow-y-auto`), and footer action bar.
- **Inline `[📦]` Quantity Breakdown Popover:**  
  `absolute left-0 top-full z-20 mt-1 w-48 rounded-lg border border-slate-200 bg-white p-2.5 shadow-lg text-[11px]` — closes on outside click or `Esc`.
- **Zoomable Image Lightbox (`ImageLightbox.jsx`):**  
  Full-screen dark canvas (`fixed inset-0 z-50 bg-slate-950/95 text-white`), top toolbar (`Close X`, `Open External Link`), bottom floating zoom controls (`-`, `100% Reset`, `+`), CSS `transform: translate3d(x, y, 0) scale(z)` with clamped pan bounds and touch pinch-to-zoom (`pointer-events` / two-finger touch distance).

---

### 2.4 Spacing, Breakpoints & Layout Rules

- **Container Width:** Centered `max-w-7xl mx-auto w-full px-4 py-4 sm:py-6`.
- **Vertical Rhythm:** Page views use `space-y-4` (`16px` gap between sections); form field grids use `gap-3.5` (`14px`) or `gap-3` (`12px`).
- **Responsive Breakpoints (Tailwind Defaults):**
  - `< 640px` (`default`): Mobile — Omni-Search moves to second row inside `Header`; 1-column forms; bottom fixed nav (`pb-16` on root container clears the bottom bar).
  - `640px+` (`sm:`): Omni-Search moves inline into `Header` top row; 2-column form grids.
  - `768px+` (`md:`): Mobile bottom nav hides (`md:hidden`), Desktop top tab bar appears (`hidden md:flex`), root bottom padding drops to `md:pb-6`; Sellers grid becomes 2 columns.
  - `1024px+` (`lg:`): `BillHeaderForm` expands to 4 columns (`lg:grid-cols-4`); `NewBillView` splits `BillItemsTable` (`lg:col-span-2`) and `BillSummaryCard` (`1` col); Sellers grid expands to 3 columns.
- **Touch & Viewport Rule:** `index.html` sets `maximum-scale=1.0, user-scalable=no` to eliminate 300ms double-tap delay on POS controls; interactive buttons/tabs maintain >= `36px–44px` tap targets on mobile.

---

## 3. Complete API & Third-Party Integration Specification

All local data services and cloud endpoints are encapsulated inside `src/services/` so UI components remain clean and platform-agnostic.

### Overview of Integrations

| # | Service / Layer | Role in App | Phase | Network Required? |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Dexie.js (IndexedDB)** | Local-first offline database & ~200KB photo Blob store | V1 launch (P0) | No (100% Offline) |
| **2** | **Native Android APIs** | Camera, Photo Picker, connectivity and sharing | V1 launch (P0) | Local actions work offline |
| **3** | **Google Photos / Drive Links** | External photo URL attachment & browser launch | V1 launch (P0) | Only when opening link |
| **4** | **ExcelJS & jsPDF-AutoTable** | Client-side `.xlsx` & `.pdf` GST Register generation | V1 launch (P0) | No (100% Offline) |
| **5** | **Authenticated cloud sync** | Live updates, reconnect catch-up and private bill photo storage | V1 launch (P0) | Background when online |

---

### 3.1 Android and Web Sync

Both clients show **Offline**, **Syncing**, **Pending**, or an actionable sync error. An online peer refreshes saved records and attachments without manual reload. When a photo is still uploading, show a pending indicator in bill details and keep the local preview available. Camera and gallery both attach actual files. Retry failed transfers without resetting the bill draft.

### 3.2 Integration 2: Google Photos / Google Drive External Link Flow

- **What It Does:** Supports `[ ] Photo Link` mode in `BillAttachmentWidget.jsx` so shopkeepers who already back up bill photos to Google Photos can paste a share link instead of duplicating binary images.
- **Endpoints / APIs Called:** **None (Zero OAuth API calls in V1).** Direct link storage + safe browser launch avoids Google OAuth verification delays and works seamlessly with share URLs.
- **Data Sent / Stored:** Validated `https://` URL string stored in `purchase_bills.photo_link` (and `product_price_history.photo_link`).
- **Launch Contract:**
  - **Web:** `window.open(sanitizedUrl, '_blank', 'noopener,noreferrer')`
  - **Android:** Open the validated HTTPS URL with the system browser.
- **Expected Result:** Opens the photo in Google Photos app or system browser; if device is offline, UI displays `"Internet needed to open external photo link"`.

---

### 3.3 Native Android and Responsive Web

The installed Android app uses native screens, card-based Overview, touch-friendly navigation, system camera and Photo Picker, and the Android share sheet. Web uses responsive browser screens and browser file inputs and downloads. Both support the same purchase, catalog, photo, search and reporting workflows.

### 3.4 Integration 4: Client-Side Processing Engines (Offline)

1. **Local IndexedDB (`Dexie.js`):**
   - Stores & queries `sellers`, `units`, `products`, `purchase_bills`, `bill_items`, `product_price_history`, `bill_attachments`, `app_settings`, `sync_meta`.
   - Returns Promises / reactive `useLiveQuery` snapshots (`< 10ms` typical read).
2. **HTML5 Canvas Compressor (`imageService.js`):**
   - **Input:** Raw Camera/Gallery `File` or `Blob`.
   - **Process:** Decode via `createImageBitmap`, scale longest edge <= `1400px`, iteratively encode `canvas.toBlob(..., 'image/webp', quality)` (fallback `'image/jpeg'`) until size `<= 220KB`.
   - **Output:** `{ blob, mimeType, sizeBytes, width, height }`.
3. **Excel & PDF Exporters (`exceljs` & `jspdf-autotable`):**
   - **Input:** Filtered bills transformed into flat CA register rows (`Sr.`, `Seller Name`, `GST Number`, `Date`, `Invoice No`, `CGST`, `SGST`, `Taxable`, `Disc.`, `Amount`, `Per %`) with multi-slab sub-rows and running grand total.
   - **Output:** Binary `Blob` (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` or `application/pdf`).

---

### 3.6 Cash GST Labels and Inline Assignment

Show `5% incl.`, `18% incl.` or `0% incl.` for a saved Cash product slab. Show `N/A` and **Assign GST rate** when blank. In GST Bill mode prefill the saved slab, or ask for an explicit slab if missing. Let the user save it as the product default directly from the row. A bill-only change stays on the bill. Quick Product allows blank GST.

## 4. Frontend Decisions & Open Questions

In **Custom Unit Manager**, show the same Delete action for starter and custom units, including previously locked units. If a unit is used by an active product, guide the Owner to choose a replacement. Saved bill lines keep their original unit labels.

| ID | Topic | Open Question |
| :--- | :--- | :--- |
| **FD-01** | **Report Column Order** | Confirm exact CA register column order: `CGST \| SGST \| Taxable \| Disc. \| Amount \| Per %` vs placing `Taxable` before `CGST`/`SGST`. |
| **FD-02** | **Line Amount Entry** | Provide **Net Rate** and **Final Amount** entry modes on each bill line. In Final Amount mode, accept the post-discount line amount, with a **GST included** control for GST bills. Show the calculated pre-GST Net Rate and preserve the entered amount to the paisa. |
| **FD-03** | **Splash & Local PIN Flow** | Use a smooth splash exit fade of about 600 ms after local data is ready, with reduced-motion support. On first launch, show setup and confirmation for distinct masked 4-digit **Login PIN** and **Owner PIN** values. On regular launch, show **Login PIN** to open Staff mode. For Owner access, show a separate **Owner PIN** prompt and **Enter** button. Verify only on submission. On an incorrect PIN, show an inline error and keep Staff mode. |
| **FD-04** | **Deployment Preference** | Evaluate Appwrite and Cloudflare using the existing accounts and preferred free tiers. |
| **FD-05** | **Keyboard POS Navigation** | Enable rapid `Enter`-to-next-field / auto-add-row flow on desktop `NewBillView`? |

---

### Android Shell and Overview

Use a native Android layout with a compact top bar, clear active-mode indicator, bottom navigation, rounded cards, and touch-friendly spacing. Land on **Overview** after login. Display **Products** and **Sellers** count cards that open their catalogs, a **Recent Purchases** list with supplier, invoice date and allowed amounts, and a prominent **New Bill** action. Recent rows open bill details where permitted. Show an empty state for a fresh install. Keep the desktop and mobile browser layout as specified.

On Android screen-off, immediately drop Owner privileges and show Staff mode when the app is visible again if the login session remains active. After removal from Recents, reopen at the Login PIN screen and enter Staff mode after login. Closing the Owner prompt or entering a wrong PIN keeps Staff mode.

### Pack Pricing, Companies and Categories

Keep the quantity breakdown icon beside the bill line rate. Its popover starts with the purchase unit, then lets the user add or remove levels with any active unit and a quantity per parent unit. Show the total quantity and the price per unit at each level. For one case costing ₹1,000 with 10 bundles per case and 10 pieces per bundle, show **₹1,000/cs**, **₹100/bdl**, and **₹10/pcs**. Update the display when quantity, pack ratios, Net Rate, or Final Amount changes.

Expose **Companies** and **Categories** as separate catalog pages on web and Android. Show linked products on both and category groupings on company details. Add optional Company and Category pickers with inline creation in the product form without losing the current draft.

### Product Aliases and Search

Provide optional, editable alias names in product creation and edit forms, including inline creation. Rank exact matches first, followed by partial and typo-tolerant matches against the product name and aliases. Show the canonical product name in results and let the user choose among matches.

### Modern Retail Command-Center Layout, Light/Dark Theme & Simple Navigation (WebApp Standard)

- **Crafted, Non-Generic Layout ("Surprise Me" Standard):**
  - Replace plain generic boxes with a **sleek Desktop Left Sidebar Rail (`md:`+) + Glassmorphic Top Command Header** (and floating mobile bottom dock `< md`), with generous `max-w-[1440px]` workspace, crisp micro-borders, subtle ambient gradient header accents, tactile segmented controls, and high-contrast tabular numbers (`tabular-nums`).
  - Keep **Header Status Honest:** When Cloud Sync (`VITE_SYNC_ENABLED`) is `false`, display a calm `"Saved Locally"` / `"Local Ready"` indicator instead of a misleading `"25 Pending"` badge from initial seed rows.
- **Full Light & Dark Mode (`theme: 'light' | 'dark'`):**
  - Enable Tailwind `darkMode: 'class'` and persist `theme` in `app_settings` (+ instant `localStorage` cache to prevent flash).
  - Expose a 1-click **Sun / Moon** theme toggle in the top `Header` and in `SettingsView`.
  - **Light Mode:** Warm crisp surfaces (`slate-50`/`white`) with deep `slate-900` ink and `emerald-600` accents.
  - **Dark Mode:** Deep obsidian canvas (`slate-950` `#020617` / `#090d16`), elevated `slate-900` cards (`border-slate-800`), crisp `slate-100` ink, and glowing `emerald-500` / `teal-400` accents.
- **Effortless Page Switching:** Keep navigation simple and obvious across pages (`New Bill`, `Bills`, `Products`, `Companies`, `Categories`, `Sellers`, `Reports`, `Settings`) with clear icons + text labels and active highlight pills.
- **Cash / Non-GST Bill Form Rule:** When `Non-GST / Cash` is selected in `BillHeaderForm`, `Invoice No` is **optional** (hide required `*` indicator and allow saving blank).
- **Default Store Identity:** `"ShyamBihari General Store"`, `"Lohta, Varanasi, UP"`.

### Bilingual UI: English & Everyday "Bol-Chaal" Hindi (`en` / `hi`)

- Provide a 1-click **`Eng / हिं`** pill toggle in the sticky `Header` (and in `SettingsView`) backed by a clean `src/i18n/` translation dictionary + `useTranslation()` hook.
- **Language Tone Rule:** All Hindi copy MUST be natural, everyday spoken shopkeeper Hindi (*bol-chaal ki bhaasha*), mixing common familiar terms in Devanagari where natural—never tough literary Hindi. Examples:
  - `New Bill` -> `नया बिल` | `Bills` -> `पुराने बिल` | `Products` -> `सामान` | `Sellers` -> `सप्लायर`
  - `Companies` -> `कंपनियां` | `Categories` -> `कैटेगरी` | `Reports` -> `रिपोर्ट` | `Settings` -> `सेटिंग्स`
  - `Last Khareed Rate` -> `पिछला खरीद रेट` | `Net Rate` -> `नेट रेट (बिना GST)` | `Final Amount` -> `कुल रकम`
  - `Save Bill & Update Rates` -> `बिल सेव करें और रेट अपडेट करें` | `Cash / Non-GST` -> `कैश / बिना GST बिल`
  - `Quantity Breakdown` -> `पैक-पीस हिसाब` | `Photo Link` -> `फोटो लिंक`

## 5. Revision History

| Version | Date | Author | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0` | 2026-11-25 | UI/UX Design & Frontend Architecture | Complete greenfield Frontend Specification Document covering exact hex color palette, typography scale, component styles, responsive rules, and full API & integration contracts. |
