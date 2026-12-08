# Laporan: `/role-frontend` — Fase B: Pembersihan Istilah `"koin"` Publik & `Escape` Drawer `ChatbotPage`

- **Tanggal:** 2026-12-07   **Brief/handoff terkait:** [022-asisten-to-frontend-phase-b-public-koin-and-chatbot-escape.md](../handoff/022-asisten-to-frontend-phase-b-public-koin-and-chatbot-escape.md) (rujukan induk: [019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md))
- **Mode:** normal

## Ringkasan
Menuntaskan cakupan Fase B (`Brief 022`) pada tepat 3 berkas: membersihkan 2 sisa istilah legacy `"koin"` di halaman publik (`DownloadPage.tsx` dan `TermsPage.tsx`) agar sesuai Invarian 23, serta menambahkan penutupan tombol keyboard `Escape` dan semantik dialog aksesibel pada kedua drawer di `ChatbotPage.tsx`.

## Yang dikerjakan
1. **[`src/pages/public/DownloadPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/DownloadPage.tsx#L21)**:
   - Mengubah teks pertanyaan FAQ menjadi `'Apakah semua data profil dan AI Credits saya tetap tersinkronisasi?'`.
2. **[`src/pages/public/TermsPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/public/TermsPage.tsx#L240)**:
   - Mengubah frase `manipulasi kuota dan saldo koin secara tidak sah.` menjadi `manipulasi kuota dan saldo AI Credits secara tidak sah.`.
3. **[`src/pages/app/ChatbotPage.tsx`](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L517-L530)**:
   - Menambahkan listener keyboard `Escape` (`useEffect`, [baris 517–530](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L517-L530)) untuk menutup `showMemoryModal` maupun `showHistoryModal`.
   - Menambahkan atribut `role="dialog"`, `aria-modal="true"`, dan `aria-label` pada kedua `.cluv-chat-drawer` ([baris 845–851](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L845-L851) & [baris 996–1002](file:///home/antigravity/kangjessydev/skincluv-new/src/pages/app/ChatbotPage.tsx#L996-L1002)).

## Hasil Verifikasi Grep, Build, & Lint
- **`grep -rni "koin" src/pages/public/`**: **0 hasil** (`0 matches`).
- **`npm run build` (`tsc -b && vite build`)**: Lolos bersih **0 error** (`2005` modul, `✓ built in 2.67s`).
- **`npm run lint` (`oxlint`)**:
  - Keseluruhan proyek (102 file): **0 error**, 20 warning bawaan pra-sesi (`64ms`).
  - Pada 3 file target: `DownloadPage.tsx` & `TermsPage.tsx` **0 warning, 0 error**; `ChatbotPage.tsx` hanya menyisakan 1 warning bawaan pra-sesi di baris 515 (`exhaustive-deps`) di luar kode yang diubah.
- **Invarian Cluv**: **0** warna hex hardcoded baru & **0** inline style baru.

## Checklist SOP (`role-frontend`)
- [x] **Context Guard & Phase-Gating**: Patuh (tepat 3 file di cakupan Brief `022`; tidak menyentuh `LandingPage.tsx`, `ContactPage.tsx`, maupun halaman Admin).
- [x] **Invarian 23 (Canonical Vocabulary)**: Patuh (`src/pages/public/` bersih 100% dari kata `"koin"`).
- [x] **Aksesibilitas Modal/Drawer (`Escape` & ARIA)**: Patuh (`ChatbotPage` drawer memiliki listener `Escape`, `role="dialog"`, `aria-modal="true"`, dan `aria-label`).
- [x] **Sinkronisasi `docs/project-map.md`**: Tidak diperlukan perubahan karena tidak ada rute atau komponen baru.

## Perubahan
- File kode diubah (3 file):
  - `src/pages/app/ChatbotPage.tsx`: +29 / -2 baris
  - `src/pages/public/DownloadPage.tsx`: +1 / -1 baris
  - `src/pages/public/TermsPage.tsx`: +1 / -1 baris
- File dokumentasi diperbarui: `docs/handoff/022-asisten-to-frontend-phase-b-public-koin-and-chatbot-escape.md` (`Status: done`), `CHANGELOG.md`.
- Dipakai ulang: komponen drawer Cluv `.cluv-chat-drawer` eksisting.

## Belum terverifikasi
- Uji klik/keyboard interaktif langsung pada browser terhadap aplikasi live belum dijalankan di VM sandbox (`.env.local` tidak tersedia).

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menambahkan `aria-label` selain `role="dialog"` & `aria-modal="true"` | Melengkapi nama aksesibel dialog bagi screen reader | Ya (selaras Brief `022`) |

## Handoff yang dibuat
- Tidak ada handoff baru; Brief [022](../handoff/022-asisten-to-frontend-phase-b-public-koin-and-chatbot-escape.md) ditutup ke `done`. Induk [Handoff 019](../handoff/019-inspektur-to-frontend-public-koin-kpi-count-and-remaining-escape.md) tetap `open` sampai Brief `023`–`026` selesai.

## Rangkuman sesi
Fase B (`Brief 022`) selesai dan di-push ke `origin/main`. Langkah berikutnya: panggil **`/role-frontend`** untuk mengeksekusi **Fase C — [Brief 023](file:///home/antigravity/kangjessydev/skincluv-new/docs/handoff/023-asisten-to-frontend-phase-c-admin-kpi-exact-counts.md)**.
