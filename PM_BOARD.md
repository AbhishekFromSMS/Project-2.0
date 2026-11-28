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

### Phase 1 WebApp Status: `COMPLETE — READY FOR OWNER LIVE REVIEW`
- All WebApp tickets (`TKT-001`–`TKT-019`, `TKT-022` unit suite, `TKT-024`, `TKT-027`, `TKT-028`) are built, integrated, and passing on `main`.
- **Next Phase (Phase 2 — On Owner Approval After WebApp Review):** Native Android APK (`TKT-020`, `TKT-026`) + Cloud Sync (`TKT-021`) + optional Barcode Scanner (`TKT-023`).
| **TKT-007** | Bill Photo Compression (`imageService.js`) & `BillAttachmentWidget` | TKT-002, TKT-004 | Codex / Antigravity | `QUEUED` |
| **TKT-006** | `BillHeaderForm` & `QuickSellerModal` | TKT-003, TKT-004 | Antigravity | `QUEUED` |
| **TKT-008** | Product Autocomplete, Aliases, `QuickProductModal`, `[📦]` Multi-Level Breakdown | TKT-004, TKT-005 | Antigravity | `QUEUED` |
| **TKT-009** | `BillSummaryCard`, `useBills`, Transactional Save & Price History | TKT-005..008 | Antigravity | `QUEUED` |
| **TKT-010** | Zoomable `ImageLightbox` & `zoomMath.js` | TKT-007 | Codex | `QUEUED` |
| **TKT-011** | `BillsListView`, `BillRow`, `BillDetailModal` | TKT-009, TKT-010 | Antigravity | `QUEUED` |
| **TKT-012** | Global `OmniSearch` (`Ctrl+K` / `/`) with Alias & Typo Match | TKT-003, TKT-004, TKT-009 | Codex | `QUEUED` |
| **TKT-013** | `ProductsView`, `ProductFormModal`, `ProductDetailModal` | TKT-009, TKT-010 | Antigravity | `QUEUED` |
| **TKT-014** | `SellersView`, `SellerFormModal`, `SellerDetailModal` | TKT-003, TKT-009 | Codex | `QUEUED` |
| **TKT-027** | Companies & Categories Pages + Inline Pickers | TKT-002, TKT-008, TKT-013, TKT-017 | Antigravity | `QUEUED` |
| **TKT-015** | `registerService.js` & `RegisterTable.jsx` (CA GST Register) | TKT-005, TKT-009 | Codex | `QUEUED` |
| **TKT-016** | `exportExcelService.js` & `exportPdfService.js` | TKT-015 | Codex | `QUEUED` |
| **TKT-017** | `backupService.js` & `BackupRestoreCard.jsx` | TKT-002 | Codex | `QUEUED` |
| **TKT-018** | Interactive `SettingsView` (All Toggles + Language) | TKT-004 | Antigravity | `QUEUED` |
| **TKT-019** | `useUnits` & `UnitsManager` (Add & Safe-Delete) | TKT-003, TKT-018 | Antigravity | `QUEUED` |
| **TKT-022** | Vitest + Playwright Automated Test Suite | TKT-005, TKT-009, TKT-015 | Codex | `QUEUED` |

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
