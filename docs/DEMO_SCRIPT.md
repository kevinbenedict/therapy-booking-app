# Demo script

Filled in during M2 (accounts and credentials) and finalized in M5. See spec section 12 for the flow.
# Demo script (v1)

Accounts only for now; the step-by-step script and recovery plan arrive in M5. All data is fictional.

Create or reset the accounts: `npm run seed` (needs `.env.local` and applied migrations).
Password for **every** account: `DemoTerapi2026!`

| Role | Email | Name | Service | Price |
| --- | --- | --- | --- | --- |
| Therapist (main demo) | terapis1@demo.test | Anindya Putri | Totok Punggung | Rp 250.000 |
| Therapist | terapis2@demo.test | Bagus Wirawan | Totok Punggung | Rp 200.000 |
| Therapist | terapis3@demo.test | Citra Maharani | Totok Punggung | Rp 350.000 |
| Therapist | terapis4@demo.test | Dimas Pratama | Totok Punggung | Rp 400.000 |
| Therapist | terapis5@demo.test | Ratna Kusuma | Totok Punggung | Rp 300.000 |
| Client | klien1@demo.test | Sari Wulandari | | |
| Client | klien2@demo.test | Budi Santoso | | |
| Client | klien3@demo.test | Rina Anggraini | | |

Seeded availability, every day (WIB): 10:00 has at least 3 therapists, 17:00 has exactly 1, 12:00 has none.