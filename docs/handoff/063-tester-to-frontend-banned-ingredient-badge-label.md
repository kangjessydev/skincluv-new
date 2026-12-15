# Handoff 063: role-tester → role-frontend (Override `badgeLabel` Bahan Berbahaya/Ilegal pada `normalizeIngredientBreakdown`)

- **Dari:** role-tester   **Untuk:** role-frontend
- **Tanggal:** 2026-12-15
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`src/utils/ingredientScanHelpers.ts:124`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L124) & [`docs/reports/2026-12-15-tester-vitest-invariant-suite.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-15-tester-vitest-invariant-suite.md) (`46/46` GREEN)
- **Prioritas:** tinggi (Temuan RED Nyata — Kegagalan Guardrail Keamanan Bahan Berbahaya Invarian 6 & 13)

## Masalah / kebutuhan
Pengujian adversarial Mode B (`tests/scansAndBenchmark.test.ts`) mengungkap bug label pada fungsi [`normalizeIngredientBreakdown`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L116-L151): ketika AI atau payload backend mengembalikan bahan yang ditandai `is_drug_or_banned: true` namun secara bersamaan mengirim `badgeLabel: 'Aman'` (misal akibat halusinasi/kontradiksi respons mentah), [`normalizeBadgeType`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L97-L103) sudah memaksa `badge` menjadi `'hindari'`, tetapi `badgeLabel` pada baris 124–125 masih mempertahankan string `'Aman'` karena logika `badgeLabel = badgeLabel || 'Bahaya/Ilegal'`.

Akibatnya, pengguna bisa melihat pil berwarna merah (`hindari`) bertuliskan teks `"Aman"` pada rincian bahan berbahaya/ilegal (melanggar PerBPOM & Invarian 6/13).

## Bukti
- **Lokasi kode produksi:** [`src/utils/ingredientScanHelpers.ts:123-128`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L123-L128):
  ```ts
    let badgeLabel = item.badgeLabel
    if (item.is_drug_or_banned) {
      badgeLabel = badgeLabel || 'Bahaya/Ilegal'
    } else if (!badgeLabel || badgeLabel.toLowerCase().trim() === 'aman') {
      badgeLabel = getDefaultBadgeLabel(badge, item.is_drug_or_banned)
    }
  ```
- **Output Vitest RED (`npm test` pada 2026-12-15):**
  ```text
  FAIL  tests/scansAndBenchmark.test.ts > ingredientScanHelpers & scanHistoryHelpers — Invarian 6, 13 & Adversarial Guard > memaksa badge=hindari dan menolak label Aman pada item berbahaya/ilegal (Adversarial Guard)
  AssertionError: expected 'Aman' to be 'Bahaya/Ilegal' // Object.is equality
  Expected: "Bahaya/Ilegal"
  Received: "Aman"
   ❯ tests/scansAndBenchmark.test.ts:145:38
  ```

## Tindakan yang disarankan
Pada [`src/utils/ingredientScanHelpers.ts:124-125`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/ingredientScanHelpers.ts#L124-L125):
1. Jika `item.is_drug_or_banned === true`, wajib menimpa `badgeLabel = 'Bahaya/Ilegal'` tanpa syarat (atau menolak nilai `'aman'`/`'safe'` dan menggantinya menjadi `'Bahaya/Ilegal'`), yakni:
   ```ts
    if (item.is_drug_or_banned) {
      badgeLabel = 'Bahaya/Ilegal'
    }
   ```
2. Verifikasi ulang `npm test`, `npm run lint`, dan `npm run build` hingga tes adversarial menjadi **GREEN** (`46/46 passed`).

## Di luar cakupan
- Dilarang mengubah atau melonggarkan assertion pada [`tests/scansAndBenchmark.test.ts:141-146`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/tests/scansAndBenchmark.test.ts#L141-L146).
- Tidak mengubah fungsi atau UI komponen lain di luar `src/utils/ingredientScanHelpers.ts`.

## Kriteria selesai
1. Item `is_drug_or_banned: true` selalu menghasilkan `badge: 'hindari'` dan `badgeLabel: 'Bahaya/Ilegal'` meski input mentah mengirim `badge: 'aman'` atau `badgeLabel: 'Aman'`.
2. `npm test` lulus `6/6` test files (`46/46` tests passed, exit code `0`).
3. `npm run lint` (`0 warnings, 0 errors`) dan `npm run build` lulus bersih.

## Disetujui user
ya (disetujui user 2026-12-15)
