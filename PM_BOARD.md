# Project Manager Board (`shop-purchase-tracker`)

> **PM Rule:** Antigravity and Codex work in **separate Git worktrees** on **non-overlapping files**. Only the PM merges verified branches into `main` (`D:\Main Project\MyProject`).

---

## 1. Workspaces & Branches

| Role | Folder Path | Git Branch | Rule |
| :--- | :--- | :--- | :--- |
| **PM / Clean Main** | `D:\Main Project\MyProject` | `main` | Verified integrated app. Do not edit directly during parallel sprints. |
| **AI #1 (Antigravity)** | `D:\Main Project\MyProject-antigravity` | `ai/antigravity` | Works only on assigned Antigravity tickets & owned files. |
| **AI #2 (Codex)** | `D:\Main Project\MyProject-codex` | `ai/codex` | Works only on assigned Codex tickets & owned files. |

---

## 2. Build Strategy (Confirmed by Owner)

1. **Phase 1 — WebApp First:** Build, style, and test the complete offline-first WebApp (`React + Vite + Tailwind + Dexie`) so the Owner can inspect the look, feel, card-style spacious layout, and English / Bol-Chaal Hindi (`en` / `hi`) experience live.
2. **Phase 2 — Native Android APK & Cloud Sync:** Once WebApp workflows & schemas are locked, build `android/` (`TKT-020`, `TKT-026`) and cloud sync (`TKT-021`).

### Non-Negotiable WebApp Design & UX Rules
- **Modern, Non-Generic, Card-Style & Spacious:** Generous desktop container (`max-w-[1440px]`), clean `rounded-2xl` elevated cards, crisp `emerald-600` + `slate-100` palette, large comfortable spacing, and effortless 1-click navigation across pages.
- **Bilingual (`en` / `hi`):** Every UI text uses `t(...)` from `src/i18n/`. Hindi must be **everyday spoken shopkeeper Hindi (*bol-chaal ki bhaasha*)**—easy and natural, never tough literary Hindi.

---

## 3. Ticket Status Board

### Sprint 1 — Foundation (Completed & Merged to `main`)
| Ticket | Title | Assigned To | Status |
| :--- | :--- | :--- | :--- |
| **TKT-001 + TKT-028 (Base)** | Project Bootstrap, Modern Card-Style App Shell, Navigation & `src/i18n/` (`en` / `hi`) | **Antigravity** | `DONE` |
| **TKT-005 + TKT-003 (Data)** | Pure Domain Services (Paise GST Math, Multi-Level Pack Breakdown, `PRD-XXXX` IDs), Seed Data & Utils | **Codex** | `DONE` |

### Sprint 2 — Database, Media Compression, UI Primitives, Lightbox & PIN Auth (Completed & Merged to `main`)
| Ticket | Title | Assigned To | Status |
| :--- | :--- | :--- | :--- |
| **TKT-002 + TKT-003 (Service) + TKT-007 (Service)** | Dexie IndexedDB (`ShopTrackerDB`), `storageService.js`, `seedService.js`, `imageService.js` | **Codex** | `DONE` |
| **TKT-010 + UI Primitives + TKT-024 (PIN Gate)** | `Modal`, `ConfirmDialog`, `Toast`, `ImageLightbox` + `zoomMath.js`, `pinAuthService.js`, `PinLockScreen`, `PinGateModal`, `src/i18n/*` | **Antigravity** | `DONE` |

### Sprint 3 — Live App Hydration, Auth/Settings Wiring, Exporters, Backup & Search (Completed & Merged to `main`)
| Ticket | Title | Assigned To | Status |
| :--- | :--- | :--- | :--- |
| **TKT-004 + TKT-018 + TKT-019 + TKT-024 (Wiring)** | `SettingsContext`, `AppDataContext`, `useNetworkSync`, `useUnits`, `UnitsManager`, `SettingsView`, Role Header/App Wiring | **Antigravity** | `DONE` |
| **TKT-015 (Service) + TKT-016 + TKT-017 (Service) + Search/Tests** | `registerService.js`, `exportExcelService.js`, `exportPdfService.js`, `backupService.js`, `searchService.js`, `src/services/__tests__/*` | **Codex** | `DONE` |

### Sprint 4 — Core Workflows & Feature Screens (Completed & Merged to `main`)
| Ticket | Title | Assigned To | Status |
| :--- | :--- | :--- | :--- |
| **TKT-006 + TKT-007 (UI) + TKT-008 + TKT-009 + TKT-013 + TKT-027** | Hooks (`useSellers`, `useProducts`, `useBills`, `useCatalogs`), full `NewBillView`, `ProductsView`, `CompaniesView`, `CategoriesView`, `en.js`/`hi.js` | **Antigravity** | `DONE` |
| **TKT-011 + TKT-012 + TKT-014 + TKT-015/016 (UI) + TKT-017 (UI)** | `BillsListView`, `SellersView`, `ReportsView`, `BackupRestoreCard`, `OmniSearch` | **Codex** | `DONE` |

### Sprint 5 — Final WebApp Integration, Schema Alignment & QA Tests (Completed & Merged to `main`)
| Ticket | Title | Assigned To | Status |
| :--- | :--- | :--- | :--- |
| **WebApp Cross-Page Wiring & Field Alignment** | Mount `BackupRestoreCard` in `SettingsView`, wire `Edit Bill` & `OmniSearch` navigation in `App.jsx`/`Header.jsx`, align `BillsListView`/`BillDetailModal`/`BillRow` fields with `useBills.js` | **Antigravity** | `DONE` |
| **TKT-022 (Expanded Service & Auth QA Tests)** | Expand Vitest suite covering GST/FinalAmount/Register/PDF/Excel roundtrips, multi-level pack chains, alias ranking, and `pinAuthService` | **Codex** | `DONE` |

### Sprint 6 — UI Redesign ("Modern Retail Command Center"), Dark Mode, Clean Seed & Cash Bill Polish (Active Parallel Split)
| Ticket | Title | Assigned To | Owned Files / Folders | Status |
| :--- | :--- | :--- | :--- | :--- |
| **UI Redesign + Dark Mode + Shop Identity + Optional Cash Bill No + Clean Sync Pill** | Update shop name to `"ShyamBihari General Store"` / `"Lohta, Varanasi, UP"`, full Light/Dark mode (`darkMode: 'class'`), sleek desktop left sidebar rail + glassmorphic header + modern elevated card UI, honest Local Ready pill (no fake `25 Pending`), optional Invoice No in `NON_GST` mode | **Antigravity** | `tailwind.config.js`, `src/index.css`, `src/App.jsx`, `src/main.jsx`, `src/context/SettingsContext.jsx`, `src/hooks/useNetworkSync.js`, `src/hooks/useBills.js`, `src/components/common/Header.jsx`, `src/components/common/Navigation.jsx`, `src/components/common/SplashScreen.jsx`, `src/components/ui/*`, `src/components/auth/*`, `src/features/billing/*`, `src/features/products/*`, `src/features/companies/*`, `src/features/categories/*`, `src/features/settings/SettingsView.jsx`, `src/features/settings/UnitsManager.jsx`, `src/i18n/*` | `READY TO START` |
| **Clean Sellers Seed + Test Fixtures + PDF Width Fix + Dark Mode/Sleek Polish on Codex Views** | Remove 12 demo sellers from `seedSellers.js` (keep only Cash default; move demo sellers to test fixtures), update `seedService.js` (`ShyamBihari General Store`, `Lohta, Varanasi, UP`, `theme: 'light'`), fix `exportPdfService.js` 22-unit width warning, polish Dark Mode & sleek cards across `BillsListView`, `SellersView`, `ReportsView`, `BackupRestoreCard`, `OmniSearch` | **Codex** | `src/data/seedSellers.js`, `src/services/seedService.js`, `src/services/exportPdfService.js`, `src/services/__tests__/*`, `src/components/common/OmniSearch.jsx`, `src/features/bills/*`, `src/features/sellers/*`, `src/features/reports/*`, `src/features/settings/BackupRestoreCard.jsx` | `READY TO START` |

### Phase 2 — Native Android APK & Cloud Sync (After WebApp Sign-off)
- `TKT-020` Native Android APK (`android/`)
- `TKT-026` Android Overview & Visual Refresh
- `TKT-021` Android + Web Record & Photo Sync
- `TKT-023` Camera Barcode Scanner *(Nice-to-Have)*

---

## 4. Open Decisions Queue (PM Will Ask At The Right Moment)
- **PD-03:** `IGST` support for out-of-state purchases, or intra-state `CGST + SGST` only? *(Needed before `TKT-015`)*
- **PD-06 / FD-01:** Exact CA Register column order (`CGST | SGST | Taxable` vs `Taxable | CGST | SGST`) — we will inspect [allGST_modified.xlsx](file:///D:/Main%20Project/MyProject/allGST_modified.xlsx) & PDFs before `TKT-015`!
- **SD-02 / PD-09:** Can Staff see `Last Khareed Rate` by default, or hidden by default? *(Needed before `TKT-024`)*
- **TD-02:** Cloud provider (`Appwrite` vs `Cloudflare`) for Phase 2 (`TKT-021`).
