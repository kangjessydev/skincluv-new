# Panduan Model Antigravity, Lifecycle Hooks & Orkestrasi `/swarm`

Panduan praktis untuk memaksimalkan **KruAI** pada pemilih model **Google Antigravity**, mengaktifkan **Lifecycle Hooks** (`.agents/hooks.json`) secara aman, serta mengombinasikan KruAI dengan **`/swarm`** dan **`/teamwork`**.

---

## 1. Memilih Tier Model Antigravity untuk KruAI

KruAI menggunakan rekomendasi berbasis **3 Tier Kapabilitas** agar tetap relevan di berbagai paket akun (Free, Pro, Ultra) tanpa terikat pada satu nama model saja. *(Referensi model aktif Antigravity per Desember 2026: keluarga `Gemini 4 Carbon`, `Gemini 4 Neon`, `Gemini 4 Argon`, `Gemini 4 Hydrogen`, serta partner model `Claude Opus 5.5` & `Claude Sonnet 5.5`).*

| Tier Kapabilitas | Contoh Model Antigravity | Peran KruAI yang Cocok | Kapan Dipakai? |
| :--- | :--- | :--- | :--- |
| **Penalaran Tinggi (*Deep Reasoning*)** | `Gemini 4 Carbon`, `Gemini 4 Neon`, `Claude Opus 5.5` | `role-inspektur` (pra-rilis / bug kompleks), `role-security`, `role-blueprint` (skema kompleks) | Mengunci kontrak arsitektur kritis, audit keamanan/transaksi uang, dan perburuan bug lintas modul |
| **Seimbang (*Balanced / Orchestrator*)** | `Orchestrator (Neon)`, `Gemini 4 Argon`, `Claude Sonnet 5.5` | `role-asisten`, `role-onboard`, `role-database`, `role-backend`, `role-frontend`, `role-tester`, `role-simplifier`, `role-research`, `role-copywriter`, `role-devops` | Pekerjaan harian: wawancara kebutuhan, bangun fitur *vertical slice*, Red-First TDD, refactoring, dan rilis terpandu |
| **Cepat / Hemat (*Fast*)** | `Gemini 4 Hydrogen` | *Fast-Track Hotfix* 1 file terisolasi | Edit typo dokumentasi, pembaruan ringan `CHANGELOG.md` / `README.md`, atau perbaikan kecil yang cakupannya sudah pasti |

### Praktik Terbaik di Mode Orchestrator
1. **Manfaatkan `docs/conventions.md`:** Planner cukup membaca `docs/conventions.md` dan `docs/contract/` untuk merancang rencana presisi, sehingga *Executor* dapat langsung mengeksekusi implementasi sesuai pola tanpa menebak-nebak.
2. **Jangan Mematikan *Phase-Gating*:** Jika sebuah tugas melintasi **DB + Backend + Frontend** sekaligus, tetap jalankan dalam fase terpisah per peran agar konteks Planner dan Executor tetap bersih.
3. **Audit dengan Mindset Skeptis:** Saat memakai `role-inspektur` untuk modul transaksi/pembayaran, gunakan model **Penalaran Tinggi** agar 3 Pass audit (*Concurrency/Webhook*, *User Journey/IDOR*, *Console Tampering/DB*) dan *Variant Analysis* ditelusuri hingga ke level `file:baris`.

---

## 2. Mengaktifkan Lifecycle Hooks (`.agents/hooks.json`)

Google Antigravity (serta Claude Code & Cursor melalui engine terpadu `.agents/scripts/kruai-hook.mjs`) mendukung otomasi berbasis siklus hidup agen lewat `.agents/hooks.json`. Starter template tersedia di `.agents/templates/hooks.json` dengan **2 guard keamanan inti aktif default** (`kruai-destructive-command-guard` dan `kruai-readonly-trust-boundary`) saat dipasang lewat `--with-hooks`, sedangkan 3 hook alur kerja lainnya tetap *opt-in* (`"enabled": false`).

### Cara Memasang, Mengunci Read-Only, & Reset Batch
- **Saat inisialisasi / pembaruan proyek:**
  ```bash
  npx kruai init --with-hooks
  # atau untuk proyek berjalan:
  npx kruai update --with-hooks
  ```
- **Mengunci / membuka sesi Read-Only dari terminal (agar tidak bergantung pada kepatuhan LLM):**
  ```bash
  npx kruai lock-readonly   # Buat gembok .agents/.readonly-session sebelum audit
  npx kruai unlock          # Buka gembok setelah audit selesai
  ```
- **Reset penanda *Hard Batch Cap* setelah build/tes hijau:**
  ```bash
  npx kruai verify-mark     # Perbarui .agents/.batch-anchor untuk batch <=3 file berikutnya
  ```

### Struktur Starter di `.agents/templates/hooks.json` (via `.agents/scripts/kruai-hook.mjs`)
1. **`kruai-destructive-command-guard` (`enabled: true`, `PreToolUse` pada `run_command|Bash`):**
   - Mendeteksi perintah berisiko tinggi (`git push -f/--force/--force-with-lease`, `git reset --hard`, `git clean -fd`, `DROP TABLE/DATABASE/SCHEMA/VIEW`, `TRUNCATE`, `DELETE FROM` tanpa `WHERE`, `rm -rf`/`rm -fr` pada `/`, `.`, `~`, `*`) dan mengembalikan `force_ask` (fail-closed jika payload JSON rusak).
2. **`kruai-readonly-trust-boundary` (`enabled: true`, `PreToolUse` pada `edit_file|write_file|Edit|Write|run_command|Bash`):**
   - **Anti-Self-Tampering:** Memblokir (`deny`) upaya mengubah/menghapus `.agents/.readonly-session`, `.agents/.diff-allowlist`, `.agents/.batch-anchor`, `.agents/hooks.json`, atau `.agents/scripts/kruai-hook.mjs` baik via tool file maupun via shell (`rm`, `sed -i`, `tee`, `>`).
   - Saat `KRUAI_READONLY_ROLE=1` atau `.agents/.readonly-session` aktif (diselesaikan relatif terhadap `payload.cwd` repo), memblokir penulisan kode ke luar `docs/reports/`, `docs/handoff/`, `CHANGELOG.md`, `docs/decisions.md` dan meminta izin eksplisit (`force_ask`) untuk perintah shell bermutasi.
3. **`kruai-hard-batch-cap` (`enabled: false`, `PreToolUse` pada `edit_file|write_file|Edit|Write`):**
   - Menghitung berkas kode (unstaged + staged + untracked non-dokumen) yang berubah sejak `.agents/.batch-anchor` (`npx kruai verify-mark`). Jika `>= 3` file kode berubah dan agen mencoba mengedit file ke-4, hook memicu `force_ask`.
4. **`kruai-diff-allowlist-check` (`enabled: false`, `PreToolUse` pada `run_command|Bash`):**
   - Saat menjalankan `git commit` atau `git push` dan `.agents/.diff-allowlist` tersedia, membandingkan gabungan berkas **unstaged + staged (`--cached`) + untracked** terhadap daftar allowlist dan memicu `force_ask` bila ada berkas di luar cakupan.
5. **`kruai-post-edit-lint` (`enabled: false`, `PostToolUse` pada `edit_file|write_file|Edit|Write`):**
   - Kerangka hook pasca-edit yang mencetak `{}` ke `stdout`.

### Aturan Kontrak & Keamanan Hooks
- **Kontrak `stdin` / `stdout` JSON:** `PreToolUse` membaca JSON di `stdin` dan **wajib** mencetak JSON ber-field `"decision"` (`"allow"`, `"deny"`, `"ask"`, atau `"force_ask"`) ke `stdout`. `PostToolUse` mengharapkan `{}` di `stdout`.
- **Eksekusi Sinkron:** Hook berjalan **sinkron** dan memblokir loop agen selama berjalan. Jaga perintah agar selesai dalam beberapa detik dengan `timeout` singkat (`10`–`20` detik).

---

## 3. Kombinasi KruAI × `/swarm` & `/teamwork`

`/swarm` dan `/teamwork` adalah **mesin orkestrasi multi-agen** bawaan Antigravity, sedangkan **KruAI adalah SOP & standar rekayasanya**. Keduanya dapat digabungkan untuk mencapai *Clean-Room Trust Boundary* secara fisik antar-agen:

- **Saat memakai `/swarm` (eksekusi paralel via *shared message board*):**
  1. **Coordinator** (disarankan `Gemini 4 Carbon` / `Neon`) membaca `docs/contract/` & `docs/conventions.md` lalu membagi pekerjaan ke worker dengan brief eksplisit:
     - `be-worker` (`workspace: "share"`) → mengikuti `.agents/skills/role-backend/SKILL.md`
     - `fe-worker` (`workspace: "share"`) → mengikuti `.agents/skills/role-frontend/SKILL.md`
     - `qa-verifier` (`workspace: "inherit"`, *read-only*) → mengikuti `.agents/skills/role-inspektur/SKILL.md` + `.agents/skills/role-tester/SKILL.md` untuk mengaudit diff dan membuktikan *Anti-Gaming* + *Diff Allowlist Check* sebelum Coordinator melakukan merge.
- **Saat memakai `/teamwork` (proyek jangka panjang terstruktur):**
  - Gunakan `/role-asisten` dan `/role-blueprint` pada fase awal untuk mengunci `docs/project-brief.md`, `docs/conventions.md`, dan `docs/contract/`, lalu biarkan fase implementasi dan verifikasi independen berjalan dengan pagar KruAI.
