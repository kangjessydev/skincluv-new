# Roster Peran

Ketik `/role` di chat untuk melihat peran yang sudah ada. Mulai hampir selalu dari `/role-asisten`.
- Spesifikasi detail peran yang direncanakan: [planned-roles.md](./planned-roles.md)
- Kerangka Kerja Anti-AI Slop UI (Vercel Guidelines): [references/anti-ai-slop-ui.md](./references/anti-ai-slop-ui.md)
- Praktik Terbaik Backend & Database (Layered & Postgres): [references/backend-architecture-best-practices.md](./references/backend-architecture-best-practices.md)
- Panduan Keamanan Transaksi, Concurrency & State (Zero-Trust & Webhook): [references/transaction-and-state-security.md](./references/transaction-and-state-security.md)
- Panduan Model Orchestrator & Lifecycle Hooks: [references/orchestrator-and-hooks-guide.md](./references/orchestrator-and-hooks-guide.md)
- Kerangka Copywriting & Anti-AI Text Slop: [references/copywriting-frameworks.md](./references/copywriting-frameworks.md)
- Katalog acuan jenis website: [references/website-archetypes.md](./references/website-archetypes.md)
- Katalog gaya desain: [references/design-styles.md](./references/design-styles.md)
- Katalog jenis aset visual: [references/asset-types.md](./references/asset-types.md)
- Katalog gaya tipografi: [references/typography-styles.md](./references/typography-styles.md)
- Panduan standar animasi/motion: [references/motion-guidelines.md](./references/motion-guidelines.md)
- Matriks spesifikasi fitur & Production DoD: [references/feature-matrix.md](./references/feature-matrix.md)

Status: ✅ ada · 📝 direncanakan

| Shortcut | Status | Fungsi satu baris | Boleh ubah kode? |
|---|---|---|---|
| `/role-asisten` | ✅ | Single Router & Pintu masuk (Greenfield/Brownfield/Hotfix/MVP): pilih peran otomatis, gali kebutuhan, tulis brief | Tidak |
| `/role-onboard` | ✅ | Proyek lanjutan: baca kode, pahami stack/alasan, buat brief, `conventions.md`, peta, glossary, baseline | Tidak |
| `/role-research` | ✅ | Riset eksternal berbasis bukti nyata (docs resmi, Context7, web search, live registry ping) | Tidak |
| `/role-blueprint` | ✅ | Arsitek kontrak: kunci skema DB dan spesifikasi API di `docs/contract/` | Tidak |
| `/role-frontend` | ✅ | UI dan frontend (anti-slop, schema mirroring, micro-interactions 120–250ms) | Ya |
| `/role-backend` | ✅ | Backend/API stack-agnostic (arsitektur adaptif, validasi zero-trust, anti-race condition, live registry ping) | Ya |
| `/role-database` | ✅ | Skema, migrasi aman, relasi, indexing, RLS, zero data loss | Ya |
| `/role-tester` | ✅ | Penguji Red-First TDD, 8 dimensi inversi, & adversarial testing (anti-tautologis) | Hanya file tes |
| `/role-inspektur` | ✅ | Multi-Pass Skeptical Audit, 5-Dimensi Bug & Variant Analysis, Anti-Gaming, Diff Allowlist, & anti-slop | Tidak |
| `/role-security` | ✅ | Audit keamanan berlapis sesuai profil risiko (OWASP, CWE, RBAC/IDOR, PII, defense-in-depth) | Tidak |
| `/role-devops` | ✅ | Build, tes, audit server read-only, release gate, backup, deploy terkendali & smoke check | Terbatas (config/CI/tests) |
| `/role-simplifier` | ✅ | Pecah file gemuk, hapus duplikasi (DRY), & bersihkan kode mati (tes harus tetap hijau) | Ya (refactor) |
| `/role-retro` | ✅ | Retrospektif berbasis 4 bukti nyata (temuan inspektur, stale tests, hotspot CHANGELOG, drift) | Tidak |
| `/role-uiux` | ✅ | Arsitek UX, hierarki informasi (*One Primary Rule*), audit heuristik P0–P3, & standar Mobile Web/PWA | Tidak |
| `/role-copywriter` | ✅ | Teks produk, microcopy UI, landing page, anti-AI text slop, 6 opsi gaya | Terbatas (docs/teks; kode UI via handoff/izin) |
| `/role-marketer` | 📝 | Strategi pemasaran | Tidak |

Peran baru diusulkan lewat handoff `...-to-NEW-ROLE`, lalu ditambahkan ke sini setelah disetujui user.

---

## Custom Project Tools (Bawaan Proyek Eksisting)
Jika proyek lanjutan ini memiliki skill/tools lokal bawaan (tidak berawalan `role-`), daftarkan di sini agar diakui dan dapat dipanggil oleh tim peran tanpa tertimpa atau campur aduk:

| Shortcut / Skill Name | Fungsi | Sumber File / Path |
|---|---|---|
| `diskusikan` | Penyusunan RFC Arsitektur Multi-AI Council (Claude, GPT, DeepSeek, Kimi) | [.agents/skills/diskusikan/SKILL.md](./skills/diskusikan/SKILL.md) |
| `skincluv-frontend` | Panduan Resmi & Memori Permanen Arsitektur Frontend Skincluv | [.agents/skills/skincluv-frontend/SKILL.md](./skills/skincluv-frontend/SKILL.md) |
| `role-mobile` | Hybrid Mobile Capacitor Android, native permissions (UU PDP), & Cloud APK CI (ADR 001) | [.agents/skills/role-mobile/SKILL.md](./skills/role-mobile/SKILL.md) |
