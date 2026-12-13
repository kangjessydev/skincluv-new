# Handoff: role-asisten → role-backend & role-database (Fase 6 Batch 6B: Hardening Database Admin & Edge Function `admin-system-health`)

- **Dari:** role-asisten   **Untuk:** role-backend & role-database
- **Tanggal:** 2026-12-13
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-13-phase6b-admin-db-hardening-health.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6b-admin-db-hardening-health.md) (Batch 6B uncommitted untuk review)
- **Prioritas:** tinggi (P0/P1 Server-Side & Governance Blockers)

## Masalah / kebutuhan
Audit *line-by-line* Fase 6 ([`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md)) menemukan sejumlah celah kritis pada lapisan database dan Edge Function yang harus diselesaikan sebelum pemecahan & perbaikan halaman Portal Admin (`Batch 6C–6F`):
1. **`[ADM-05]` Lockout `support_agent` di `/admin/users`:** Rute mengizinkan `support_agent`, tetapi `is_admin()` mengecualikan `support_agent` sehingga kueri langsung ke `profiles`/`active_subscriptions`/`coin_balances` gagal memuat pelanggan. Diperlukan RPC server-side `cs_list_customers` bebas data biometrik (Invarian 16).
2. **`[ADM-06]` & `[ADM-16]` Kebocoran UU PDP pada `AdminLogsPage` & pembacaan kolom mati `user_feedback`:** Halaman log menarik `input_summary`, `output_summary`, dan `raw_output` mentah serta membaca kolom mati `user_feedback` alih-alih `ai_feedback`. Diperlukan RPC `admin_get_ai_request_logs` yang hanya memproyeksikan telemetri & diagnostik error aman.
3. **`[ADM-03]` Agregasi keuangan terpotong di klien:** `AdminFinancialsPage` membatasi `2.000` log dan `1.000` invoice di klien sehingga KPI, MoM, dan runway terdistorsi pada skala produksi. Diperlukan RPC server-side `get_admin_financial_summary`.
4. **`[ADM-04]`, `[ADM-07]`, `[ADM-19]`, `[ADM-20]` Constraint & Audit Trail:** Belum ada `CHECK` constraint DB untuk mencegah `credit_cost = 0` pada fitur berbayar, harga paket negatif/nol/penonaktifan tier `'free'`, aktivasi provider `'openai'` yang tidak didukung `_shared/aiProviders.ts`, serta audit log otomatis untuk mutasi 14 tabel konfigurasi/finansial/knowledge admin; `skincluv_handbook` slug `face_scan` masih mencantumkan nominal kredit hardcoded (`Migration 093`).
5. **`[ADM-08]` Kesehatan Sistem & Telemetry 24h:** `AdminSystemHealthPage` hanya mengira-ngira status Gemini/Tavily/Tripay dari tabel DB, masih mengecek `OpenRouter`, dan memanggil `storage.from('face-images').list()` dari browser. Diperlukan Edge Function `admin-system-health` + RPC `admin_get_health_telemetry_24h`.
6. **`[ADM-09]`, `[ADM-13]`, `[ADM-14]`, `[ADM-15]`, `[ADM-19]` RLS & Hardening RPC Admin:** Produk nonaktif hilang karena ketiadaan `products_admin_select_all`; `clinical_reviewer` terblokir di Knowledge Hub & `ai_request_logs`; `is_admin()` membuka aksi finansial bagi `tech_lead` (termasuk di `tripay-check-status`); manual settlement belum menolak tier `'free'` atau catatan kosong; `admin_adjust_user_coins` mencatat delta semu di `coin_transactions` saat saldo mentok `0`; `cs_get_customer_summary` memancarkan `'expired'` untuk pengguna gratis; dan `get_market_intelligence_stats` masih membaca `user_feedback` serta profil nonaktif.

## Bukti
- [`docs/reports/2026-12-13-phase6-admin-public-audit.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-13-phase6-admin-public-audit.md) bagian 4 (`[ADM-03]`–`[ADM-09]`, `[ADM-13]`–`[ADM-16]`, `[ADM-19]`, `[ADM-20]`)
- [`src/components/admin/AdminRoute.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminRoute.tsx#L15-L21)
- [`supabase/migrations/20240001000073_multi_role_rbac_and_cs_safe_rpc.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000073_multi_role_rbac_and_cs_safe_rpc.sql#L16-L60)
- [`supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L10-L97)
- [`supabase/functions/tripay-check-status/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/tripay-check-status/index.ts#L97-L103)

## Tindakan yang disarankan
1. **Migration 097 (`supabase/migrations/20240001000097_phase6b_admin_rbac_telemetry_hardening.sql`):**
   - Tambah 6 fungsi RBAC selaras `AdminRoute.tsx` (`is_super_admin`, `has_business_role`, `has_users_crm_role`, `has_tech_config_role`, `has_ai_hub_role`, `has_any_staff_role`).
   - Tambah `CHECK` constraints pada `subscription_tiers`, `ai_features`, `model_configs`, serta pembersihan teks kredit hardcoded pada `skincluv_handbook` (`face_scan`).
   - Pasang trigger audit otomatis `trg_audit_admin_table_mutation` ke 14 tabel admin (hanya aktif bila `auth.uid()` adalah staf terdaftar; aman bagi `service_role`/migrasi).
   - Selaraskan policy RLS (`products_admin_select_all`, akses `clinical_reviewer` ke Knowledge Hub & `ai_request_logs`, pembatasan `business_lead` / `tech_lead` / `super_admin` sambil menjaga transisi `AdminFinancialsPage` sebelum Batch 6D-1).
   - Perkeras RPC eksisting (`admin_manual_settle_invoice`, `admin_manual_create_and_settle_pass`, `admin_adjust_user_coins`, `cs_get_customer_summary`, `get_market_intelligence_stats`, `get_market_correlations`).
   - Tambahkan 4 RPC server-side baru (`cs_list_customers`, `admin_get_ai_request_logs`, `get_admin_financial_summary`, `admin_get_health_telemetry_24h`) dengan `SET search_path` dan `REVOKE`/`GRANT` eksplisit.
2. **Edge Functions & Gateway Config:**
   - Ubah otorisasi admin di `supabase/functions/tripay-check-status/index.ts` dari `is_admin()` ke `has_role('business_lead')`.
   - Buat `supabase/functions/admin-system-health/probes.ts` & `supabase/functions/admin-system-health/index.ts` (`<= 300` baris/berkas, `has_role('tech_lead')`, probe nyata DB, Storage `getBucket`, Gemini `v1beta/models`, Tavily `/usage`, dan Tripay `/merchant/payment-channel`, tanpa OpenRouter).
   - Daftarkan `[functions.admin-system-health]` di `supabase/config.toml`.
3. **Tipe, Kontrak & Dokumentasi:**
   - Perbarui `src/types/database.types.ts`, `docs/contract/database-schema.md`, `docs/contract/api-specs.md`, `CHANGELOG.md`, dan tulis laporan `docs/reports/2026-12-13-phase6b-admin-db-hardening-health.md`.

## Di luar cakupan
- Tidak mengubah komponen/halaman UI Portal Admin di `src/pages/admin/*` atau `src/components/admin/*` (dijadwalkan bertahap pada Batch `6C`–`6F`).
- Tidak mengubah skema `face_scans`, `ingredient_scans`, `invoke-ai`, atau `tripay-webhook`.
- Tidak men-deploy migrasi atau Edge Function secara sepihak tanpa CLI/koneksi Supabase resmi yang diverifikasi.

## Kriteria selesai
1. Seluruh berkas `.ts` baru/diubah memenuhi batas `<= 300` baris dan bebas `: any` / `as any` (sesuai lingkup berkas Batch 6B).
2. `Migration 097` lolos audit statis SQL (idempoten, dollar-quote seimbang, `SET search_path` pada semua `SECURITY DEFINER`, `REVOKE`/`GRANT` lengkap, tanpa proyeksi `input_summary`/`output_summary` di `admin_get_ai_request_logs`).
3. `npm run lint` (`oxlint`) mengembalikan `0 warnings, 0 errors` dan `npm run build` (`tsc -b && vite build`) selesai kode `0`.
4. `git status --short` hanya berisi allowlist Batch 6B dan diserahkan tidak ter-commit untuk review pengguna.

## Disetujui user
ya (persetujuan batch & eksekusi Batch 6B)
