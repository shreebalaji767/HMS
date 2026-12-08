# Hospital Management System

A standalone, responsive Hospital Management System prototype built as a static website.

## Run

Open `index.html` in a modern browser, or publish the repository with GitHub Pages. No build step, package installation, backend, database, or external service is required.

## Storage model

All records are stored in the browser's `localStorage` under `hospital_hms_v1`. Data is local to the browser profile and device. It does not synchronize across users or computers. Use **Settings & Backup** to export or import a JSON backup.

## Included modules

- Patient registry with generated UHIDs
- Appointments and OPD encounters
- IPD admissions and discharge tracking
- Doctors and staff directory
- Prescriptions
- Laboratory and radiology orders
- Pharmacy dispensing records
- Billing and payments
- Inventory and reorder-level tracking
- Insurance / TPA claims
- Reports, settings, and backup import/export

Patient and staff references are shared across modules through local record IDs.

## Important safety notice

This is a static prototype, not a production clinical information system. LocalStorage is not encrypted by default, is not a secure multi-user database, and can be cleared by the browser or device. Do not enter real patient-identifiable or sensitive clinical information. Production hospital use requires a secure backend, authentication and authorization, encryption, audit logging, tested backups, and legal/compliance review.

## Design

The interface uses a fresh responsive layout and a 60-30-10 palette: light neutral surfaces, deep navy structure, and teal accents. No external images or runtime dependencies are used.
