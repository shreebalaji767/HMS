# Hospital Management System

A standalone, responsive hospital workflow prototype delivered as a static website.

## Run

Open `index.html` in a modern browser, or publish the repository with GitHub Pages. No build step, package installation, backend, database, or external service is required.

## Storage

All records are saved in this browser's `localStorage` under `hospital_hms_v1`. Records do not synchronize between devices or browser profiles. Use Settings & Backup to export or import a JSON backup. Each department also supports CSV export.

## Modules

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

## Important safety notice

This is a local static prototype, not a production clinical information system. LocalStorage is not encrypted by default, does not provide secure multi-user permissions, and can be cleared by the browser or device. Do not enter real patient-identifiable or sensitive clinical information. Production hospital use requires a secure backend, authentication and authorization, encryption, audit logging, tested backups, and legal/compliance review.

## Design

The interface uses a responsive layout and a 60-30-10 palette: light neutral surfaces, deep navy structure, and teal accents. No external images or runtime dependencies are used.
