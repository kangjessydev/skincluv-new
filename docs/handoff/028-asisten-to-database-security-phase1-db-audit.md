# Brief: Audit Menyeluruh Fase 1 — Database, 92 Migrasi SQL, RLS, RPC & Kontrak TypeScript

- **Untuk:** `role-database` & `role-security` (Mode Audit-Only / Read-Only)   **Dari:** `role-asisten`   **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [docs/reports/2026-12-12-database-security-phase1-db-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-12-database-security-phase1-db-audit.md)
- **Disetujui user:** ya (User menyetujui seluruh 5 poin paket rekomendasi `/role-asisten`)

## Tujuan
Melakukan audit read-only menyeluruh terhadap fondasi database Skincluv (92 migrasi SQL, RLS, hak eksekusi fungsi/RPC, trigger, index, 23 invarian `AGENTS.md`, serta sinkronisasi kontrak TypeScript) sebelum perbaikan dieksekusi dalam batch terpisah.

## Konteks
- Rujukan utama: [docs/project-brief.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/project-brief.md) (profil risiko **Ketat / Strict** — data biometrik foto wajah UU PDP No. 27/2022, transaksi keuangan Tripay, saldo kredit/kuota AI), [docs/conventions.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/conventions.md), [docs/decisions.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/decisions.md), dan [AGENTS.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/AGENTS.md) (23 Invarian).
- Belum ada folder `docs/contract/`, dan terdapat dua berkas tipe TypeScript ([src/types/database.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.ts) vs [src/types/database.types.ts](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/types/database.types.ts)).

## Yang diminta
- Audit seluruh 92 berkas migrasi di `supabase/migrations/` (`001` s.d. `092`), skema tabel, view, trigger, foreign key, constraint, dan index.
- Audit seluruh kebijakan Row Level Security (RLS), `SECURITY DEFINER`, `SET search_path`, serta `REVOKE`/`GRANT EXECUTE` pada ke-44 fungsi/RPC SQL terhadap OWASP/CWE/UU PDP/IDOR/TOCTOU.
- Verifikasi kepatuhan 23 Invarian (`AGENTS.md`), khususnya `universal_ai`, `face_validation`, Right to be Forgotten (`user_clinical_memories`, `tripay_invoices ON DELETE SET NULL`, `face_scans`), MCID & anti-pencemaran `is_repeat`, serta batas klaim non-terapeutik/istilah kanonikal (Invarian 19 & 23).
- Audit sinkronisasi kontrak antara SQL schema/RPC vs `src/types/database.ts`, `src/types/database.types.ts`, dan `src/hooks/useDashboardData.ts`.
- Audit berkas SQL tambahan di `supabase/` (`all_migrations.sql`, `seed_models_prompts.sql`, `seed_products.sql`).

## Di luar cakupan
- DILARANG KERAS mengubah satu baris pun di `src/`, `supabase/migrations/`, `supabase/functions/`, atau skrip lain (sesi terkunci via `.agents/.readonly-session`).
- Tidak menjalankan migrasi atau query ke database live (tidak ada `.env*` dan `supabase` CLI di worktree).

## Kriteria selesai
- Laporan audit tersimpan di [docs/reports/2026-12-12-database-security-phase1-db-audit.md](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/reports/2026-12-12-database-security-phase1-db-audit.md) dengan ID temuan `[DB-XX]` / `[SEC-XX]`, severity `P0`–`P3`, bukti `file:baris`, skenario risiko, opsi remediasi, batasan audit AI, dan hasil *Diff Allowlist Check*.
- Paket rekomendasi perbaikan Batch 1A & 1B siap disetujui user (Setuju / Tidak setuju).
