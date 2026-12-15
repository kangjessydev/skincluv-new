# Project Overlays (Kustomisasi Lokal Aman Update)

Letakkan aturan, konvensi, atau `## Mode / Topik Khusus` spesifik proyek Anda di folder ini agar **tidak pernah tertimpa** saat menjalankan `npx kruai update` (bahkan dengan `--force`).

## Cara Pakai
1. Buat berkas dengan nama peran terkait, misalnya:
   - `.agents/project-overlays/global.md` — berlaku untuk semua peran
   - `.agents/project-overlays/role-frontend.md` — tambahan aturan/topik khusus `role-frontend`
   - `.agents/project-overlays/role-backend.md` — tambahan aturan/topik khusus `role-backend`
   - `.agents/project-overlays/role-devops.md` — konfigurasi/runbook deploy spesifik proyek
2. Setiap `SKILL.md` inti KruAI akan otomatis membaca berkas overlay yang cocok (jika ada) dan menerapkannya di atas instruksi dasar.

## Rekomendasi `.gitignore`
Commit seluruh folder `.agents/` (termasuk `project-overlays/`) ke Git agar riwayat kustomisasi tim peran terlacak. Cukup ignore file runtime sementara saja:
```gitignore
.agents/.readonly-session
.agents/.diff-allowlist
.agents/.batch-anchor
.agents/.backup/
```
