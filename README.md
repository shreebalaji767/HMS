# HMS — Clinical Operations

A standalone, responsive hospital workflow prototype delivered as a static website, with an in-browser JavaScript Mock API.

## Run

Open `index.html` in a modern browser, or publish the repository with GitHub Pages. No build step, package installation, real backend, database, or external service is required. The browser loads `mock-api.js` and `advanced-features.js` as local JavaScript files.

## Branding and installable app

- A new transparent HMS emblem represents a protective roof, a person, a heart and open hands: safety, compassion and hospitality. The exact same transparent `hms-logo.svg` asset is used for the landing-page logo, sidebar logo, workspace header, sign-in screen, browser favicon and PWA install icon. The favicon URL is cache-versioned so browsers fetch the current artwork.
- `manifest.webmanifest` defines the installable HMS app identity and standalone display mode.
- `sw.js` caches the static app shell and provides an offline fallback after the first successful load. The app requires HTTPS (for example, GitHub Pages) or localhost for service-worker installation.
- The site always opens on the landing page, including after a browser refresh or a new visit. Refresh reloads the current document normally; it does not remember or force the workspace view.
- Choose **Open workspace** to enter the HMS modules. Clicking the HMS logo in the workspace (sidebar or top bar) returns to the landing page. The HMS logo on the landing page also links back to the landing page.
- On supported browsers, **Install HMS** appears when the browser offers installation; otherwise use the browser menu to install or add it to the home screen.

## Storage

All records are saved in this browser's `localStorage` under `hospital_hms_v1`, encrypted at rest with AES-256-GCM. A PBKDF2-SHA-256 key is derived from a passphrase on each unlock; the passphrase is never stored. Existing plaintext local records are migrated to encrypted storage when a passphrase is first created. Records do not synchronize between devices or browser profiles. Full backups and per-module CSV extracts are encrypted before download as `.hmsx` files. The passphrase is required to decrypt them and is never included in an export.

## JavaScript Mock API

- `mock-api.js` provides an in-browser REST-style API simulator. The HMS save pipeline writes the complete validated application dataset through `PUT /api/data` before the encrypted LocalStorage envelope is updated.
- Supported routes: `GET /api/health`, `GET /api/data`, `PUT /api/data`, `GET /api/:module`, `POST /api/:module`, `PUT /api/:module/:id`, and `DELETE /api/:module/:id`.
- Example from the browser console: `await HMSMockAPI.request('GET', '/api/health')` or `await HMSMockAPI.request('GET', '/api/patients')`. API calls return JSON-shaped responses and HTTP-like status codes. The API holds a cloned dataset in JavaScript memory for the current page session; after reload, HMS unlocks the existing encrypted LocalStorage data and rehydrates the mock API.
- This is a development/testing adapter only. It is not a network server, has no real HTTP listener, authentication, authorization, database or multi-device synchronization. Browser storage remains the persistent encrypted store.

## Modules
- Supplier registry, purchase records, batch-level stock receiving and six-month financial analytics
- Laboratory sample and result tracking, batch-level inventory, operating expenses and daily cash closing

- Patient registry with generated UHIDs and a unified patient chart
- Appointments, OPD encounters and IPD admissions
- Doctors and staff directory
- Prescriptions, laboratory and radiology orders
- Pharmacy dispensing and inventory tracking
- Billing, payments and insurance / TPA claims
- Reports, settings, JSON backup import/export and CSV exports

## Connected workflow features

- The patient chart brings appointments, encounters, admissions, prescriptions, lab, imaging, pharmacy, billing and insurance records together under one UHID.
- Create appointments, OPD encounters, admissions, prescriptions, lab orders, imaging orders and bills directly from a patient's chart.
- Encounter and prescription references are checked against the selected patient.
- Occupied ward/bed combinations are checked before an admission is saved.
- Bill payment status is calculated from billed and paid amounts.
- Pharmacy dispensing checks matching inventory stock and reduces available quantity when a matching item exists.


## Advanced static modules (schema version 5)

The optional `advanced-features.js` bundle adds these browser-local modules without a build step or external dependency:

- Nursing management, emergency triage, OT scheduling, maternity and delivery, vaccination, and birth/death register.
- Housekeeping, maintenance, ambulance, diet and meals, staff attendance, and equipment asset register.
- Local role profiles, audit history, reminders, and medical certificate records.
- Global search across modules, advanced operational analytics, and a date-filtered custom report builder.
- Print-ready medical certificates and reports using the browser print dialog (choose Save as PDF).

Older encrypted datasets are normalized with empty arrays for new modules on unlock/import. The Mock API validates and exposes the expanded module list. The service-worker cache is versioned to v15.

### Local role controls, audit and recovery limitations

- Role selection applies client-side navigation and workflow restrictions. It is a convenience control, **not authentication or a security boundary**; a person with browser access can bypass it.
- Audit entries record local create, update, delete and restore events. They are stored in the same encrypted editable dataset and are **not tamper-evident**.
- An automatic daily AES-GCM encrypted snapshot with a SHA-256 integrity digest is stored in a separate LocalStorage key. Settings supports integrity verification and recovery from that latest snapshot.
- A browser-local security self-test checks Web Crypto availability, AES-GCM round-trip and tamper rejection, Mock API health, dataset validation and LocalStorage read/write.
- Automatic snapshots remain on the same device/browser profile. They do not protect against device loss, browser profile deletion, storage corruption or ransomware. Download encrypted backups and store copies separately.
- In-app reminders are evaluated while HMS is open. Browser notifications require permission and may not run while the app is closed or suspended.
- Custom reports and certificates use browser printing; choose **Save as PDF**. No PDF service or paid library is used.
- The static app has no server-enforced roles, independent user accounts, central audit trail, background scheduler or multi-device synchronization.

Do not treat these additions as production clinical security controls. Do not enter real patient-identifiable or sensitive clinical information until a properly secured, independently reviewed and legally compliant clinical system is in place.


## Data integrity and safer recovery

- The administrator-only Data integrity workspace scans module records for missing or duplicate record IDs, broken relation references, and suspicious negative or non-numeric values. Findings are shown as errors or warnings; the scanner never silently edits or deletes records.
- Encrypted backup imports reject unsupported encryption metadata, files larger than 50 MB, malformed records, missing/duplicate record IDs, and modules exceeding 100,000 records. Exports above the same 50 MB plaintext safety threshold are stopped with guidance to export a smaller module.
- Clearing local records retains a local audit entry describing the reset. Local role changes are also recorded in the encrypted audit history.
- These checks improve local consistency and recovery hygiene; they are not a tamper-proof audit system, clinical validation, or a security boundary.

## Automated browser verification

The `.github/workflows/browser-tests.yml` workflow runs a headless Chromium smoke suite on pushes and pull requests targeting `main`. Playwright is installed temporarily inside the GitHub Actions runner for testing only; it is not a runtime dependency and does not change the static deployment.

The browser suite covers landing-page and logo navigation, encrypted LocalStorage and automatic backup envelopes, Mock API resource CRUD, legacy schema normalization, all 17 patient/staff/advanced record workflows, global search, analytics, custom reports, reminders, audit history, local role restrictions, certificate and report print templates, the six browser security self-checks, backup integrity/tamper rejection/recovery, encrypted backup export/import, passphrase unlock after reload, responsive mobile navigation and offline PWA reload.

The suite is a functional smoke test, not clinical validation, penetration testing, an independent cryptographic audit or proof of regulatory compliance. It uses synthetic test records only.

## Important safety notice

This is a local static prototype with an in-browser Mock API, not a production clinical information system. Although local records are encrypted at rest, this static prototype does not provide secure multi-user permissions, tamper-evident centralized audit controls, off-device disaster recovery or server-side access control. Decrypted records exist in browser memory while unlocked. A lost passphrase cannot be recovered. Do not enter real patient-identifiable or sensitive clinical information. Production hospital use requires a secure backend, authentication and authorization, encryption, audit logging, tested backups, and legal/compliance review.

## Design

The interface uses a responsive layout and a 60-30-10 palette: light neutral surfaces, deep navy structure, and teal accents. No external images or runtime dependencies are used.


## Data reliability improvements

- Dates are generated in the device's local timezone to avoid UTC date shifts.
- Saves report browser storage failures instead of silently appearing successful.
- JSON backups include a version and timezone marker; imports validate module arrays, record shapes and duplicate IDs before replacing local data.
- CSV exports neutralize spreadsheet formula prefixes in exported values.
- HMS remains a static, browser-local prototype. Do not enter real patient-identifiable or sensitive clinical data.


## Local encryption

- Browser storage uses Web Crypto AES-256-GCM with a fresh 96-bit IV for each save.
- A 256-bit key is derived from the user's passphrase using PBKDF2-SHA-256 and a per-installation random salt (310,000 iterations).
- The passphrase is not written to LocalStorage. The app asks for it again on each page load and can be locked from the workspace.
- Existing unencrypted local data is read only for the one-time migration and is encrypted when the user creates a passphrase.
- Use a strong, unique passphrase and keep it safe. HMS cannot recover it. Full backups and module data exports are separately encrypted as `.hmsx` files.
- Web Crypto requires HTTPS or localhost. This is still a local static prototype, not a production-ready clinical system.


## Encrypted downloads

- Full backups and per-module CSV data exports are encrypted before download using AES-256-GCM.
- Downloads use the `.hmsx` extension and require the HMS passphrase to decrypt.
- Import accepts encrypted full-backup `.hmsx` files and prompts for the export passphrase. It replaces the current local dataset after validation and confirmation.
- A per-module encrypted CSV export is a protected extract, not a full restorable backup.
- Never share the passphrase with the backup file.


## Phase 1 workflow features

- **Patient clinical timeline:** the patient chart combines dated appointments, OPD encounters, admissions, vitals, discharge summaries, prescriptions, laboratory, radiology, pharmacy and billing entries.
- **Vitals registry:** record blood pressure, pulse, temperature, SpO₂, respiratory rate, weight, height and observation notes against a patient UHID.
- **Patient queue:** today's appointment queue supports status progression through Scheduled, Arrived, Waiting, Called, In consultation and Completed.
- **Appointment calendar:** monthly calendar view shows daily appointment counts; selecting a date starts a new appointment with that date prefilled.
- **Discharge summaries:** structured diagnosis, treatment, discharge condition, medications, advice, follow-up and consultant fields, linked to a patient and optional admission reference.
- **Print documents:** print-friendly patient chart and discharge summary layouts with signature areas.

Older encrypted local datasets and older encrypted full backups are normalized with empty arrays for the newly added modules during unlock/import. The application remains static and browser-local; these additions do not provide multi-user synchronization or production clinical access controls.


## Phase 2 operations

- **Laboratory workflow:** capture priority, specimen type, sample/accession ID, collection date, assigned technician, result flag and processing status.
- **Inventory batches:** track SKU, batch/lot number, supplier, purchase date, unit purchase cost, quantity, reorder level and expiry per stock record.
- **Expiry awareness:** the overview counts stock batches expiring within the next 30 days. Inventory records retain their own batch and expiry details.
- **Operating expenses:** record dated expenses by category, payee, amount, payment method and receipt/reference.
- **Daily cash closing:** review recorded bill collections by payment method, cash expenses, opening float, expected drawer balance and physical cash count. The app calculates the variance and supports a print-friendly closing sheet.
- **Backup compatibility:** older encrypted datasets and backups are normalized with empty arrays for new operational modules.

Cash reconciliation is based on payment amounts recorded against the bill date and expenses recorded against their expense date. It is a local operational aid, not a bank integration or accounting ledger. The app remains static and browser-local.


## Phase 3 finance and procurement

- **Supplier registry:** supplier contact details, GSTIN/tax ID, address and payment terms.
- **Purchase records:** capture supplier invoice, item, SKU, batch, quantity, unit cost, line total and expiry.
- **Stock receiving:** pending purchase lines can be received once. Receiving creates or increments the matching inventory item/SKU/batch record and marks the purchase as received.
- **Financial analytics:** six-month month-by-month billed, collected, expense, received-purchase and net-recorded summaries; expense-category totals; operational record counts.
- **Backup compatibility:** supplier and purchase modules are initialized as empty arrays when opening older encrypted backups.

Financial summaries are based only on entries recorded in this browser. “Net recorded” is collections less recorded expenses and received purchases; it is not audited profit, cash flow accounting, or a tax statement. Purchase receiving updates stock in the local inventory register; it does not create a supplier payment or bank transaction.


## Phase 4 security and data integrity

- **Automatic idle lock:** the unlocked workspace locks after 10 minutes without pointer, keyboard, touch or scroll activity. Interacting with the page resets the inactivity timer.
- **Passphrase rotation:** Settings supports changing the encryption passphrase after verifying the current passphrase against the stored AES-GCM envelope. Existing records are re-encrypted with a fresh random salt; failed saves retain the previous active key and salt.
- **Encrypted-storage integrity check:** Settings can derive a verification key from the entered passphrase, authenticate/decrypt the stored envelope and validate module arrays and record identifiers without changing the dataset.
- **Cache refresh:** the service-worker static cache is versioned to v15 so installed clients fetch the updated application shell.

The integrity check validates encryption authentication and basic dataset structure; it is not a complete restore drill or an independent backup. Test restores in a separate browser profile using a copied backup before relying on it. A browser-local static app cannot provide reliable multi-user identity, server-enforced permissions, tamper-evident audit logging, remote revocation or centralized disaster recovery. Keep backups in a separate secure location and never lose the passphrase.
