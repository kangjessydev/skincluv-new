# Handoff: role-asisten → role-frontend (Fase 4B Batch 4B-4: Hardening & Modularisasi `ScanHistoryPage` & `FaceScanDetailModal`)

- **Dari:** role-asisten   **Untuk:** role-frontend (moderator eksekusi Fase 4B Batch 4B-4)
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-phase4b4-scan-history-and-face-modal.md`](../reports/2026-12-12-phase4b4-scan-history-and-face-modal.md)
- **Prioritas:** tinggi (P0/P1: Invarian 9 `is_repeat` pollution, Invarian 13/19 `"Formula terverifikasi aman"` & `"diagnosis medis/terapi dermatologi/Non-Klinis"`, skor `0`/`null` tertimpa `80`/`85`, kelas CSS mati & aksesibilitas WCAG, god-file `767` baris → `≤ 300` baris/berkas)

## Masalah / kebutuhan
Menutup temuan `[CORE-07]`, `[CORE-13]`, `[CORE-16]`, `[CORE-17]`, `[CORE-18]`, `[CORE-20]`, dan `[CORE-22]` pada:
- `src/components/scans/FaceScanDetailModal.tsx` (`263` baris)
- `src/pages/app/ScanHistoryPage.tsx` (`767` baris → modul `≤ 300` baris/berkas)

## Bukti
- `src/pages/app/ScanHistoryPage.tsx:6, 27, 96-226, 295-547, 551-753`
- `src/components/scans/FaceScanDetailModal.tsx:45-62, 125-133, 147, 183-258`

## Tindakan yang disarankan (Diff Allowlist Batch 4B-4)
1. **CSS Cluv Minimal:** `src/styles/cluv/components/cards.css` (menggunakan nama kelas aman `.cluv-filter-icon-btn` + `.cluv-filter-active-dot` agar tidak bentrok dengan `.cluv-filter-trigger-btn` eksisting), `src/styles/cluv/utilities.css` (`.cluv-chip-dismiss-btn`).
2. **Modal Detail Wajah:** `src/components/scans/FaceScanDetailModal.tsx`.
3. **Hardening & Split `ScanHistoryPage` (`≤ 300` baris/berkas):** `src/utils/scanHistoryHelpers.ts`, `src/hooks/useScanHistory.ts`, `src/components/scans/ScanHistoryFilterBar.tsx`, `src/components/scans/ScanHistoryCardsGrid.tsx`, `src/pages/app/ScanHistoryPage.tsx`.
4. **Dokumentasi & Laporan:** `CHANGELOG.md`, `docs/reports/2026-12-12-phase4b4-scan-history-and-face-modal.md`.

## Di luar cakupan
- Tidak mengubah fungsi `Edge Functions` atau berkas lain di luar `ScanHistory` & `FaceScanDetailModal`.

## Kriteria selesai
- Semua berkas `.ts`/`.tsx` yang disentuh/dibuat berada di batas ketat `≤ 300` baris (`wc -l`).
- `npm run lint` `0 errors` dan warning turun dari `13` menjadi `10` (hapus `navigate` & `2× idx` di `ScanHistoryPage`).
- `npm run build` (`tsc -b && vite build`) keluar kode `0` tanpa `vite.config.d.ts`.
- Lolos grep statis: bebas `style={{`, hex hardcoded, `safety_score ?? 80`, `overall_score || 80`, `Formula terverifikasi aman`, `Non-Klinis`, `diagnosis medis`, `terapi dermatologi`, serta kelas CSS mati.

## Disetujui user
ya (User menjawab "setuju" untuk commit Batch 4B-3 dan lanjut Batch 4B-4)
