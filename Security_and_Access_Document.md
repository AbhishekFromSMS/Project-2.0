# Security and Access Document (SAD): Shop Purchase & Invoice Tracker

> **Document Status:** Draft / Living Document (Updated iteratively after discussions)  
> **Version:** 1.0.0  
> **Last Updated:** 2026-11-25  
> **Author Role:** Senior Product Security Engineer  
> **Target Project:** `shop-purchase-tracker` (Greenfield Web App + Android `.apk`)

---

## 1. Plain-English Overview & Security Scope

Your app handles sensitive business records: **what prices you pay suppliers ("Khareed Rate")**, **supplier GST numbers**, **monthly GST totals**, and **photos of real paper invoices**. Even for a single shop, losing this data, having it overwritten, or leaking purchase prices can hurt your business.

This document defines the complete, practical security and access control plan to build directly into the application across local offline storage, multi-device cloud sync, and the Android `.apk`.

---

## 2. Recommended Authentication Method (Best Fit for an Offline-First Shop App)

### Why a Normal "Login Every Time" Approach Fails Here
Most apps check your password or send an OTP over the internet every time you open them. **That will break your app** in a basement godown or wholesale mandi where there is no signal. A shopkeeper must **never** be locked out of recording a purchase bill just because the Wi-Fi is down.

### Recommended 2-Layer Authentication Setup

| Layer | When It Runs | How It Works (Plain English) | Why It Fits Your App |
| :--- | :--- | :--- | :--- |
| **Layer 1: Local Owner PIN (Offline)** | First launch and Staff-to-Owner switching | Create separate four-digit Login and Owner PINs. A valid Login PIN grants Staff access. In Staff mode, submit the Owner PIN with **Enter** to grant temporary Owner access. | Setup and verification work offline. |
| **Layer 2: Shop Cloud Account (Online Once)** | Only once when linking a new device (Shop PC, Owner Phone, Staff Phone) to Cloud Sync | **Phone Number OTP** or **Email + Password / Magic Link** (via the selected cloud provider). Once logged in, the device saves a secure **cached login pass** that works offline for weeks. | Lets multiple devices sync to the same shop database securely. If a staff phone is lost or a worker leaves, you can **disconnect that device remotely** from your Owner account. |

### Startup Phasing Tip
- **For offline device access:** Require setup of distinct Login and Owner PINs before first entry. Store separate device-local salted verifiers outside synced settings and JSON backups. Throttle repeated incorrect attempts and keep Staff permissions active until verification succeeds.
- **For cloud sync at launch:** Turn on Layer 2 login so Phone A, Phone B, and the Shop PC know they belong to the same shop.

---

## 3. User Roles & Exact Permissions (Who Can and Cannot Do What)

As soon as more than one person uses the app (for example, you plus a shop helper, or your CA), everyone should not have the same "delete everything" power. Below are the recommended roles in plain English:

### Role Definitions
1. **Shop Owner (`owner`) — Full Control**  
   You (the business owner). You own the shop account, manage devices/staff, configure tax slabs, export CA reports, and can edit or delete any record.
2. **Shop Staff / Helper (`staff`) — Day-to-Day Entry Only**  
   A counter boy or godown assistant who enters incoming bills, snaps invoice photos, and looks up basic product info—without being able to wipe historical bills, change GST settings, or export your full financial database.
3. **CA / Accountant (`accountant`) — Report Consumer**  
   *Recommended for V1:* Your CA does **not** even need an app login—you simply send them the exported `.xlsx` / `.pdf` file. *(If you ever give them direct app access later, they should be strictly Read-Only on Reports & Bills).*

### Exact "Can vs. Cannot" Permission Matrix

| App Feature / Action | Shop Owner (`owner`) | Shop Staff (`staff`) | CA (`accountant` — if given access) |
| :--- | :--- | :--- | :--- |
| **Record a New Bill (`New Bill`) & Snap Photo** | **CAN** | **CAN** | **CANNOT** |
| **Create New Product (`PRD-XXXX`) or Seller Inline** | **CAN** | **CAN** | **CANNOT** |
| **View Bills List & Zoom Bill Photos** | **CAN** | **CAN** *(Only today's/recent, or all — TBD)* | **CAN** *(Read-only)* |
| **Edit an Already-Saved Bill** | **CAN** | **CANNOT** *(Prevents silent tampering; must ask Owner)* | **CANNOT** |
| **Delete a Bill (`isDeleted`)** | **CAN** | **CANNOT** *(Prevents hiding or accidental loss of bills)* | **CANNOT** |
| **View Product `MRP` via Omni-Search** | **CAN** | **CAN** | **CAN** |
| **View `Last Khareed Rate` (Purchase Cost)** | **CAN** | **CONFIGURABLE** *(Default: CAN; Owner can toggle OFF in Settings to hide margins)* | **CAN** |
| **Export GST Register (`.xlsx` / `.pdf`)** | **CAN** | **CANNOT** *(Protects total monthly purchase turnover data)* | **CAN** |
| **Change Settings & GST Slabs (`12%`/`28%`)** | **CAN** | **CANNOT** | **CANNOT** |
| **Add / Delete Custom Units** | **CAN** | **CANNOT** | **CANNOT** |
| **Export or Restore Full JSON Backup** | **CAN** | **CANNOT** *(Restore overwrites entire DB—Owner only!)* | **CANNOT** |
| **Add or Remove Staff / Connected Devices** | **CAN** | **CANNOT** | **CANNOT** |

---

## 4. Database Row-Level Security (RLS) Rules — Explained in Plain English

### What is Row-Level Security (RLS)?
Imagine your cloud database holds data for 100 different shops. Normally, if a clever attacker inspects your app's network traffic and guesses someone else's Bill ID, a poorly protected server might accidentally send them that bill.

**Row-Level Security (RLS)** acts like an automatic security guard built directly into **every single row** of the database. Before the database reads, saves, or deletes any row, it asks two questions:
1. *"Who is asking, and which Shop do they belong to?"*
2. *"Does their role (`owner` vs `staff`) allow this exact action?"*

If the answer is No, the database **refuses the request at the door**—even if someone bypasses your frontend UI.

### How Your Database Knows Who Owns What
When you enable cloud sync, every business table gets a `shop_id` stamp, and one membership table (`shop_members`) tracks which logged-in user belongs to which shop (`user_id`, `shop_id`, `role`, `is_active`).

### Plain-English RLS Rules for Every Table

| Table / Store | Who Can READ (View) | Who Can CREATE (Add) | Who Can UPDATE (Edit) | Who Can DELETE (Remove) |
| :--- | :--- | :--- | :--- | :--- |
| **`shop_members`** *(Who works at the shop)* | Active members of that `shop_id` (or user viewing their own membership) | **Only `owner`** of that `shop_id` | **Only `owner`** (e.g., deactivate a lost staff phone) | **Only `owner`** |
| **`purchase_bills`** *(GST & Cash Invoices)* | Active members of that `shop_id` | Active `owner` or `staff` of that `shop_id` | **Only `owner`** *(or `staff` within draft/same-day window if allowed; cannot set `is_deleted = true`)* | **No hard deletes** from client (`is_deleted = true` soft-delete allowed for **`owner` only**) |
| **`bill_items`** *(Line items on bills)* | Active members of that `shop_id` | Active `owner` or `staff` (only for bills belonging to their `shop_id`) | **Only `owner`** | **Only `owner`** (soft-delete with parent bill) |
| **`products`** & **`product_price_history`** | Active members of that `shop_id` | Active `owner` or `staff` of that `shop_id` | Active `owner` or `staff` (when saving a new bill updates `last_purchase_price`) | **Only `owner`** (soft-delete only) |
| **`sellers`** *(Suppliers)* | Active members of that `shop_id` | Active `owner` or `staff` of that `shop_id` | **Only `owner`** *(prevents staff from altering GSTINs)* | **Only `owner`** (soft-delete only) |
| **`units`** *(pcs, cs, box, custom)* | Active members of that `shop_id` | **Only `owner`** | **Only `owner`** | **Only `owner`** (after reassigning active product defaults that reference the unit; preserve historical bill snapshots) |
| **`app_settings`** *(Toggles & tax slabs)* | Active members of that `shop_id` | **Only `owner`** | **Only `owner`** | **Blocked** (singleton settings row cannot be deleted) |
| **`bill_attachments` & Cloud Photo Bucket** | Active members of that `shop_id` via **private Signed URLs** (expire automatically) | Active `owner` or `staff` uploading into their own `shop_id/` folder only | **Only `owner`** | **Only `owner`** |

> **Golden Rule for Bill Photos:** Never put uploaded invoice photos in a "Public" cloud folder where anyone with a random link can open them. Keep the storage bucket **Private**, protected by the same `shop_id` check.

---

## 5. Complete Error Handling Guide (Major Failure Points)

Good security also means **failing safely**—never losing a user's bill, never corrupting the database, and never showing scary technical code on screen.

| Failure Point | What Went Wrong | What the User Should See (Plain Message) | What Happens Behind the Scenes (Safe Recovery) | What Must NEVER Happen |
| :--- | :--- | :--- | :--- | :--- |
| **1. Internet Drops Mid-Entry or During Sync** | Wi-Fi/4G disconnected while user clicked Save or while background sync ran. | Header badge changes to `Offline` (e.g., `2 Pending Sync`). Toast: `"Saved on device. Will sync when online."` | Bill saves immediately to local IndexedDB with `synced: false`. Sync retries automatically with backoff once connection returns. | Showing a `"Network Error"` popup or losing the bill form the user just typed. |
| **2. Sync Conflict (Two Phones Edit Same Bill)** | Phone A and Phone B both edited `INV-1042` offline, then came online. | Non-blocking banner for Owner: `"Bill INV-1042 was updated on another device. Review latest version."` | Optimistic locking (`version` + `updated_at`) detects mismatch, applies conflict rule (LWW), and preserves a snapshot/log so nothing disappears silently. | Silently wiping out half the line items without telling anyone. |
| **3. Device / Browser Storage Full (`QuotaExceededError`)** | Phone storage is nearly full or browser is in Incognito/Private mode with tiny quota. | Alert: `"Device storage is full. Please export a JSON backup or remove old local photos before saving."` | Catch `QuotaExceededError` before committing; keep user's current unsaved form intact on screen so they don't lose typed items. | Crashing to a white screen or corrupting partial bill records in IndexedDB. |
| **4. Camera / Image Compression Failure** | User picks a huge 20MB photo, a corrupted image, or non-image file (e.g., `.pdf` in image picker). | Friendly message: `"Could not process this image. Please try another photo or use Photo Link."` | Validate file type & size (`max 15MB` input) before Canvas resize; wrap compression in `try/catch`; bill can still be saved without photo. | Freezing the browser tab or saving a 10MB uncompressed image into local storage. |
| **5. Unsafe or Broken `photoLink` URL** | Someone pastes `javascript:alert(1)`, plain text, or a broken link into `[ ] Photo Link`. | Inline field error: `"Please enter a valid https:// photo link (e.g. Google Photos or Drive)."` | Reject anything not starting with `https://` (or `http://` if warned); open links safely with `noopener noreferrer`. | Allowing clickable `javascript:` links (XSS attack) or crashing the Lightbox modal. |
| **6. Corrupted or Wrong JSON Backup File** | User selects the wrong `.json` file or an edited/broken backup file in Settings Restore. | Error dialog: `"This file is not a valid Shop Tracker backup. Your existing data was NOT changed."` | Validate JSON structure, version, and required tables **in memory first** before clearing or overwriting IndexedDB. Ask for final confirmation before overwrite. | Deleting the shop's real database *before* checking whether the uploaded JSON file is valid. |
| **7. Excel (`.xlsx`) or PDF Export Fails** | Selected month has 0 GST bills, or Android blocks file write permission. | Clear message: `"No GST bills found for this period"` or `"Unable to save file—please allow storage access or try again."` | Pre-check filtered bill count before generating file; catch export errors cleanly and report without leaving broken half-written downloads. | Exporting a blank corrupted `.xlsx` file or silently doing nothing when Export is clicked. |
| **8. Login Session Expired While Offline** | Staff/Owner was offline for 30+ days and their cloud token expired. | Banner: `"Saved locally. Please sign in again when online to resume cloud sync."` | Local reads/writes **continue working normally**; unsynced bills stay queued safely until the user signs back in online. | Logging the user out immediately and wiping their unsynced offline bills! |
| **9. Deleting a Unit or Seller Still in Use** | User tries to delete unit `cs` or a supplier attached to existing bills. | Friendly block: `"Cannot delete 'cs'—it is used by 14 products."` (For sellers: soft-delete keeps old bills intact). | Check references before deleting units; for sellers/products, use soft-delete (`is_deleted: true`) + frozen snapshots on old bills. | Breaking old bills or showing `"undefined"` in historical GST registers. |

---

## 6. Pre-Launch Edge Cases Checklist (Handle Before Going Live)

Before giving this app to real shopkeepers (even for a pilot), verify every single edge case below:

1. **Two Phones Creating `PRD-XXXX` Offline at the Same Time**  
   - *The Problem:* Phone A is in the godown offline and creates `"Sugar 1kg"` as `PRD-0010`. Phone B is at the counter offline and creates `"Salt 1kg"` as `PRD-0010`. When both sync, two different products share `PRD-0010`.  
   - *Fix Before Launch:* Either assign each device its own prefix (`PRD-A0010` vs `PRD-B0010`) or let the cloud assign/reconcile duplicate human-readable codes cleanly while keeping UUID `id` as the true database key.

2. **User Clears Browser Cache / Uninstalls App Before Syncing**  
   - *The Problem:* Browser `IndexedDB` lives inside browser site data. If someone runs "Clear Site Data" or uninstalls the `.apk` while `synced: false` bills exist, those bills are gone forever.  
   - *Fix Before Launch:* Request persistent browser storage (`navigator.storage.persist()`), display a clear `"X unsynced bills — Back up or connect to internet"` warning badge, and remind users to keep periodic JSON backups.

3. **Double-Tapping "Save Bill" on a Slow Phone**  
   - *The Problem:* Tapping Save twice quickly creates duplicate bills (`INV-1042` saved twice) and adds duplicate entries to `priceHistory`.  
   - *Fix Before Launch:* Immediately lock/disable the `Save` button on first tap (`isSaving` state), plus show a warning if a bill with the exact same `Seller + Invoice No + Date` already exists.

4. **Excel Formula Injection via Supplier Name or Notes**  
   - *The Problem:* If a bill note or seller name starts with `=`, `+`, `-`, or `@` (e.g. `=HYPERLINK(...)`), opening the exported `.xlsx` in Excel can trigger unexpected formulas or security warnings.  
   - *Fix Before Launch:* Escape/prefix leading formula characters (`=`, `+`, `-`, `@`) or write text cells explicitly as plain string literals in the Excel exporter.

5. **Wrong Date/Time on a Cheap Android Phone**  
   - *The Problem:* If Phone B's system clock is accidentally set to last year, Last-Write-Wins (`updated_at`) sync could think Phone B's new edit is "older" than an old record and discard it.  
   - *Fix Before Launch:* Compare against server-assigned sync timestamps when pushing updates, and warn the user if device clock differs drastically from server time when online.

6. **1-Paisa Rounding Mismatch in GST Registers**  
   - *The Problem:* Calculating `2.5% CGST` + `2.5% SGST` using JavaScript floating-point math can leave a ₹0.01 difference between line-item totals and the CA's GST Purchase Register footer.  
   - *Fix Before Launch:* Do all money calculations in **integer paise** (`Math.round(amount * 100)`) and validate multi-rate sub-rows against the invoice grand total before saving.

7. **Switching `GST Bill` <-> `Non-GST / Cash` After Adding Items**  
   - *The Problem:* User adds items with `5%` and `18%` GST, then switches the header toggle to `Non-GST / Cash`. If stale tax numbers remain in state, a cash bill gets saved with GST amounts!  
   - *Fix Before Launch:* Toggling `Non-GST / Cash` must immediately zero out tax calculations in the summary while retaining the reference slab label and inline assignment while keeping the toggle reversible before save.

8. **Android Camera Permission Denied ("Don't Ask Again")**  
   - *The Problem:* User accidentally taps "Deny" twice on Android Camera permission; tapping `Camera Shot` later appears dead/broken.  
   - *Fix Before Launch:* Detect denied permission state and show a helpful prompt: `"Camera permission is off. Enable it in App Settings, or use Gallery / Photo Link instead."`

9. **Very Long Session on Shared Shop Counter PC**  
   - *The Problem:* Shop owner logs into the browser on the counter PC, leaves it open, and anyone walking behind the counter can export reports or restore a fake backup.  
   - *Fix Before Launch:* Offer an optional quick-lock PIN button / auto-lock idle timeout in Settings for shared counter PCs.

10. **Deleted Product or Seller Still Linked to Old Bills**  
    - *The Problem:* User deletes a supplier or product today, then exports last month's GST register—and suddenly last month's invoice has a blank Seller Name or GSTIN!  
    - *Fix Before Launch:* Never hard-delete referenced masters; use soft-delete (`is_deleted: true`) and rely on `seller_snapshot` / `product_name_snapshot` stored inside every saved bill.

---

## 7. Open Security Decisions (TBD)

These security choices are intentionally open so we can finalize them based on how you plan to run the shop:

| ID | Topic | Plain-English Question for You |
| :--- | :--- | :--- |
| **SD-01** | **Owner PIN Recovery** | Define offline PIN recovery. First-run setup and Staff-to-Owner verification are required. |
| **SD-02** | **Staff Access & Hiding Purchase Rates** | When staff use the app, should they be allowed to see `Last Khareed Rate` (purchase cost), or only `MRP` and quantities? |
| **SD-03** | **Staff Editing Window** | Should staff be blocked from editing *all* saved bills, or allowed to fix a bill within e.g. 15 minutes of saving it? |
| **SD-04** | **Backup File Encryption** | Should exported JSON backups be plain readable files (easy to inspect/restore) or password-protected? |
| **SD-05** | **Single Shop vs. SaaS Launch** | Are you building this strictly for one shop first, or planning to onboard multiple independent shopkeepers onto one cloud database? |

---

### Owner Session Expiry

On Android screen-off, revoke Owner privileges immediately. Resume in Staff mode if the app login session survives. Removing the app from Android Recents ends the session. Require Login PIN again on reopen and grant Staff access. Never restore an Owner session from persistent state. Re-check permissions before committing a privileged change. Android Overview uses the same Staff visibility rules as catalogs and bill history.

### Company and Category Access

Apply the existing product catalog visibility and modification permissions to Companies, Categories and inline classification changes. In cloud sync, restrict catalog entities and assignments to the active shop.

### Android Offline Photos and Cross-Client Sync

Keep pending camera and gallery photos in app-private Android storage. Cloud attachments and sync events are scoped to the authenticated shop and role. Keep photo storage private and use authorized retrieval or short-lived links. A local PIN does not grant cloud membership. Never clear queued records or photos because connectivity or cloud sign-in is temporarily unavailable.

## 8. Revision History

| Version | Date | Author | Summary of Changes |
| :--- | :--- | :--- | :--- |
| `1.0.0` | 2026-11-25 | Product Security Engineering | Greenfield Security & Access specification covering hybrid offline-first auth, Owner/Staff/CA permissions, plain-English RLS policies, 9-point error handling guide, and 10 pre-launch edge cases. |
