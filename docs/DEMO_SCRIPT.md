# Demo script (final)

All data is fictional. Password for **every** account: `DemoTerapi2026!`

## Before the demo (10 minutes ahead)

1. `npm run seed` on your laptop. It resets passwords, therapist profiles, availability **and all appointments of the demo therapists**, so every run starts clean.
2. Open the deployed URL on the phone (client) and the laptop (therapist). Check `VITE_DEMO_MODE=true` on the host: the round clock button shows at the top right after login.
3. Optional safety check: put `AUDIT_URL=<deployed url>` in `.env.local`, then `npm run audit` (no secret in the bundle, email confirmation off). It leaves one throwaway user; run it before `npm run seed`, not after.
4. Do **not** run the e2e tests against the demo project right before the demo; they leave test data behind.

## Accounts

| Role | Email | Name | Price |
| --- | --- | --- | --- |
| Therapist (**main demo**) | terapis1@demo.test | Anindya Putri | Rp 250.000 |
| Therapist | terapis2@demo.test | Bagus Wirawan | Rp 200.000 |
| Therapist | terapis3@demo.test | Citra Maharani | Rp 350.000 |
| Therapist | terapis4@demo.test | Dimas Pratama | Rp 400.000 |
| Therapist | terapis5@demo.test | Ratna Kusuma | Rp 300.000 |
| Client (has history) | klien1@demo.test | Sari Wulandari | |
| Client | klien2@demo.test | Budi Santoso | |
| Client | klien3@demo.test | Rina Anggraini | |

Service for all therapists: Totok Punggung.

## Recommended slots (every day of the week)

- **Main flow: tomorrow 10:00 WIB.** At least 3 therapists are available. Pick **Anindya Putri**: her seeded bookings are later than tomorrow, so "next appointment" lands on the new booking.
- **Empty state: 12:00** (nobody is available).
- **Single result: 17:00** (only Dimas Pratama).

## Steps

1. **Phone:** open `/signup`, create a new client (any name, fake email, password of 8+ characters). You land on "Pesan sesi terapi".
2. **Laptop:** log in as `terapis1@demo.test` and leave the dashboard open ("Beranda terapis").
3. **Phone:** choose tomorrow's date and 10:00, tap "Cari terapis". See at least 3 therapists with service and price. Tap "Pilih" on Anindya Putri.
4. **Phone:** tap "Bayar" (mock payment, about 1 second). The confirmation screen appears.
5. **Laptop:** the toast "Pemesanan baru" appears and the booking is listed under "Mendatang" without a reload.
6. **Both devices:** tap the clock button (top right), then "Ke awal janji temu berikutnya". Both show **Sedang berlangsung**. (Simulated time is per browser session; do it on each device.)
7. **Laptop:** open the appointment, "Selesaikan sesi", write notes (note the text "Catatan ini dapat dibaca oleh klien."), confirm with "Ya, simpan".
8. **Phone:** the appointment turns **Selesai** by itself. Open "Janji temu saya", "Lihat catatan".
9. **Seeded history:** log out, log in as `klien1@demo.test`: two past sessions with notes and one upcoming booking.
10. **Extra checks:**
    - On the phone search 12:00: "Tidak ada terapis yang tersedia pada waktu ini. Coba pilih jam lain."
    - On the laptop: "Jadwal ketersediaan", toggle tomorrow's weekday at 12:00, "Simpan"; search 12:00 on the phone again and the therapist appears. Toggle it back, or re-seed afterwards.

Reset the clock with the clock button ("Kembali ke waktu asli") when finished.

## Recovery plan

| Problem | Fix |
| --- | --- |
| Data looks wrong or messy | `npm run seed` (resets everything above, about 20 seconds). Reload both devices. |
| Simulated time stuck or confusing | Clock button, "Kembali ke waktu asli". Or close the tab and open a new one (the offset lives in the tab's session only). |
| "Slot ini baru saja dipesan" | Someone already booked it. Press "Ubah waktu" or pick another therapist or slot. |
| Toast or live update does not show | Reload the laptop dashboard (live updates also refresh on window focus). |
| Sign-up fails | Use an already seeded client (`klien2@demo.test`) instead. |
| Login says "Email atau kata sandi salah." | Re-run the seed (it resets passwords). |
| Phone has no signal | Tether it to the laptop's hotspot, or run the demo on the laptop with two browser windows (one narrow). |
