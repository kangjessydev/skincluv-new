# Laporan: `role-database` & `role-frontend` — Eksekusi Hardening Database & Kontrak Tipe Fase 1 (Batch 1A + 1B)

- **Tanggal:** 2026-12-12   **Brief/handoff terkait:** [028-asisten-to-database-security-phase1-db-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/028-asisten-to-database-security-phase1-db-audit.md) · [2026-12-12-database-security-phase1-db-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-12-database-security-phase1-db-audit.md)
- **Mode:** normal (Batch 1A + Batch 1B disetujui user)

---

## Ringkasan
Menindaklanjuti seluruh temuan P0, P1, dan P2 dari audit Fase 1 melalui dua batch terpadu:
1. **Batch 1A:** Membuat migrasi idempoten [`supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql) yang menutup seluruh 6 temuan P0, 7 temuan P1 SQL, serta 3 temuan P2 (trigger duplikat `002`, 11 indeks FK prioritas, dan penyelarasan copy non-terapeutik/AI Credits di `skincluv_handbook`).
2. **Batch 1B:** Menerbitkan dokumen kontrak sumber kebenaran tunggal [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md), menyinkronkan [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts) dan [`src/types/database.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts) dengan skema `001..093`, mengarsipkan catatan historis `kerja hari ini/` ke [`docs/archive/legacy-notes/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/archive/legacy-notes), menghapus arsip usang `dashboard-asisten-perawatan-kulit.zip`, dan memperbarui [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md).

---

## Yang Dikerjakan (dengan Bukti `file:baris` & Output Perintah)

### 1. Batch 1A — `supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql` (1.537 baris)
- **`[DB-01]` [`093:8-100`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L8-L100):** Memperbaiki `admin_adjust_user_coins` agar membaca kolom aktual `coin_transactions(user_id, amount, type, notes, created_at)` (`'admin_adjustment'`), memulihkan validasi eksistensi user di `public.profiles`, mengunci baris `coin_balances FOR UPDATE`, serta merekam `record_admin_audit_log`.
- **`[DB-02]` [`093:103-157`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L103-L157):** Memperbaiki `track_profile_completion()` agar mengambil `skin_type` dari `public.skin_profiles` aktif (bukan `public.profiles`).
- **`[SEC-01 & DB-07]` [`093:160-174`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L160-L174):** Menambahkan policy RLS `DELETE` pemilik pada `user_clinical_memories` dan `ingredient_scans`.
- **`[SEC-03]` [`093:177-181`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L177-L181):** Menghapus policy `"ai_logs_update_feedback"` dan mencabut hak `UPDATE` pada `ai_request_logs` dari `anon, authenticated`.
- **`[DB-03]` [`093:183-239`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L183-L239):** Memastikan kolom `updated_at` & `last_activity` pada `chat_sessions`, `user_id DEFAULT auth.uid()` pada `chat_messages`, backfill `user_id` NULL, serta membatasi RLS `chat_messages` (`SELECT`, `INSERT`, `DELETE`) pada kepemilikan `chat_sessions`.
- **`[SEC-02]` [`093:242-472`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L242-L472):** Memperluas `CHECK` status `tripay_invoices` (`UNPAID|PAID|FAILED|REFUND|EXPIRED`), mewajibkan `v_invoice.status = 'UNPAID'` + cek `IF NOT FOUND`, menangani `v_user_id IS NULL` (Invarian 20), membaca harga tier dinamis dari `subscription_tiers` tanpa angka hardcoded `25000`/`49000`, serta guard pembagian nol pada `process_tripay_payment`.
- **`[SEC-04]` [`093:475-556`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L475-L556):** Mencegah caller non-`super_admin` menetapkan/mencabut role `super_admin` atau mengubah role dirinya sendiri di `admin_set_user_role`.
- **`[SEC-05]` [`093:559-577`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L559-L577):** Menutup policy baca terbuka `market_corr_select`, `prompt_versions_select_all`, dan `model_configs_select_all` menjadi khusus `public.is_admin()`.
- **`[SEC-06]` [`093:580-654`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L580-L654):** Menambahkan `SET search_path = public, pg_temp`, validasi `user_id = p_user_id` & `expires_at > now()`, serta blokir `monthly_limit = 0` di `deduct_quota`.
- **`[SEC-07]` [`093:657-716`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L657-L716):** Menyelaraskan `get_face_scan_chat_context` ke mode fail-closed UU PDP (`chatbot_scan_master_consent IS TRUE AND COALESCE(chatbot_face_scan_consent, true) IS TRUE`).
- **`[DB-04]` [`093:719-931`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L719-L931):** Memperbaiki FK `tripay_invoices.settled_by` ke `ON DELETE SET NULL` serta menambahkan pencatatan `record_admin_audit_log` pada `admin_manual_settle_invoice` dan `admin_manual_create_and_settle_pass`.
- **`[DB-05 & DB-06]` [`093:934-1477`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L934-L1477):** Menghapus overload lama `record_mission_progress(uuid, text, integer)`, menormalkan perhitungan tanggal harian/mingguan ke WIB (`Asia/Jakarta`) pada `record_mission_progress`, `claim_mission`, dan `track_daily_login`, menyelaraskan pesan Invarian 19/23 (`AI Credits`, `pemetaan kulit`), memperbaiki counter `missions.completed` serta eksklusi `is_repeat` pada `get_user_dashboard_summary` sambil menjaga seluruh 9 key kanonikal `useDashboardData.ts`.
- **`[DB-09..11]` [`093:1480-1537`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql#L1480-L1537):** Menghapus trigger duplikat pra-`090`, menambah 11 indeks B-Tree FK prioritas, dan menyelaraskan copy `skincluv_handbook` terhadap Invarian 19/23.

### 2. Batch 1B — Kontrak Skema, Tipe TypeScript & Hygiene
- Kontrak skema diterbitkan di [`docs/contract/database-schema.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/contract/database-schema.md).
- Tipe TypeScript disinkronkan pada [`src/types/database.types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts) (`+311/-...` baris di diff: 6 tabel baru, 6 RPC baru, 8 kolom drift, `tripay_invoices.user_id` nullable, `record_mission_progress` 4-argumen) dan [`src/types/database.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts) (`+146` baris di diff: `AiProvider`, `FeatureSlug`, 7 interface terdampak, & 8 interface baru).
- Catatan historis `kerja hari ini/` dipindahkan ke [`docs/archive/legacy-notes/`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/archive/legacy-notes) (`git mv`), `dashboard-asisten-perawatan-kulit.zip` dihapus (`git rm`), dan [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md) diperbarui.

### 3. Hasil Verifikasi Teknis
- **Validasi Statis Migrasi 093 (Python):** `28` penanda `$$` seimbang (`OK`), seluruh `12` fungsi `CREATE OR REPLACE FUNCTION` memiliki `SECURITY DEFINER` + `SET search_path`, dan `9/9` key kanonikal Dashboard (`AGENTS.md §5.2`) terverifikasi hadir.
- **`npm run lint` (`oxlint`):** `LINT_EXIT=0` — **0 error, 20 warning** (seluruh 20 warning merupakan warning baseline eksisting sebelum Batch 1B; **0 warning baru**).
- **`npm run build` (`tsc -b && vite build`):** `BUILD_EXIT=0` — **0 error TypeScript**, bundle selesai `2.26s`, PWA precache `96 entries`.

---

## Checklist SOP (`AGENTS.md §5.4` & `role-database`)
- [x] Membaca interface TypeScript consumer (`src/hooks/useDashboardData.ts`) sebelum menulis ulang `get_user_dashboard_summary`
- [x] Semua field `jsonb_build_object` dan kolom `face_trend` cocok 1:1 dengan `DashboardSummaryData`
- [x] `tsc -b` (`npm run build`) dan `oxlint` (`npm run lint`) lulus 0 error
- [x] Tidak membuat nama field baru untuk konsep kanonikal yang sudah ada
- [x] `docs/contract/database-schema.md` dibuat dan disinkronkan

---

## Belum Terverifikasi
- **Eksekusi `supabase db push` ke database DEV (`gapctakvmorjafqxaqjk`) & PROD (`vxyyediuoyxbozbizswi`)** belum dijalankan karena `supabase` CLI dan `.env*` belum tersedia di worktree ini. Wajib dieksekusi oleh user / environment terautentikasi sebelum uji runtime live.

---

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| *(tidak ada penyimpangan dari rencana Batch 1A + 1B)* | — | — |

---

## Handoff yang dibuat
- Tidak ada handoff baru; tiket lanjutan menuju Fase 2 (Audit Read-Only Edge Functions) siap diterbitkan setelah user menyetujui commit Batch 1A + 1B.

---

## Rangkuman Sesi & Diff Allowlist Check
- Seluruh perubahan berada ketat dalam daftar cakupan Batch 1A + 1B (`CHANGELOG.md`, penghapusan `dashboard-asisten-perawatan-kulit.zip`, pemindahan `kerja hari ini/*` → `docs/archive/legacy-notes/*`, `src/types/database.ts`, `src/types/database.types.ts`, `docs/contract/database-schema.md`, `docs/handoff/028-...md`, `docs/reports/2026-12-12-...md`, `supabase/migrations/20240001000093_phase1_security_and_integrity_hardening.sql`).
- `vite.config.d.ts` yang ter-generate oleh `tsc -b` telah dibersihkan.
