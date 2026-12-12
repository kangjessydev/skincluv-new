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

Google Antigravity mendukung otomasi berbasis siklus hidup agen lewat berkas `.agents/hooks.json`. Starter template tersedia di `.agents/templates/hooks.json` dengan seluruh hook berstatus `"enabled": false` agar tidak mengganggu proyek sebelum Anda sesuaikan.

### Cara Memasang & Mengunci Mode Read-Only
- **Saat inisialisasi proyek baru:**
  ```bash
  npx kruai init --with-hooks
  ```
- **Mengunci / membuka sesi Read-Only dari terminal (agar tidak bergantung pada kepatuhan LLM):**
  ```bash
  npx kruai lock-readonly   # Buat gembok .agents/.readonly-session sebelum audit
  npx kruai unlock          # Buka gembok setelah audit selesai
  ```

### Struktur Starter di `.agents/templates/hooks.json`
1. **`kruai-destructive-command-guard` (`PreToolUse` pada `run_command`):**
   - Membaca payload JSON dari `stdin` (`toolCall.args.CommandLine`) dan mengembalikan `{"decision":"force_ask","reason":"..."}` apabila mendeteksi perintah berisiko tinggi (`git push --force`, `DROP TABLE`, `TRUNCATE`, `rm -rf /`), atau `{"decision":"allow"}` selainnya.
2. **`kruai-readonly-trust-boundary` (`PreToolUse` pada `edit_file|write_file`):**
   - **Anti-Self-Tampering:** Selalu memblokir (`"decision":"deny"`) upaya agen mengedit/menghapus `.agents/.readonly-session`, `.agents/.diff-allowlist`, atau `.agents/hooks.json` sendiri.
   - Saat `KRUAI_READONLY_ROLE=1` disetel atau `.agents/.readonly-session` aktif, hook memblokir penulisan ke luar `docs/reports/`, `docs/handoff/`, `CHANGELOG.md`, atau `docs/decisions.md`.
3. **`kruai-hard-batch-cap` (`PreToolUse` pada `edit_file|write_file`):**
   - Menghitung jumlah berkas kode (non-dokumen) yang sudah berubah di `git diff --name-only`. Jika sudah `>= 3` file kode berubah dan agen mencoba mengedit file kode ke-4, hook memicu `"decision":"force_ask"` agar agen berhenti sejenak untuk menjalankan build/tes sebelum lanjut.
4. **`kruai-diff-allowlist-check` (`PreToolUse` pada `run_command`):**
   - Saat menjalankan `git commit` atau `git push` dan berkas `.agents/.diff-allowlist` tersedia, hook membandingkan `git diff --name-only` terhadap daftar tersebut dan memicu `"decision":"force_ask"` bila ada berkas di luar *allowlist*.
5. **`kruai-post-edit-lint` (`PostToolUse` pada `edit_file|write_file`):**
   - Kerangka hook pasca-edit. Ganti `command` dengan skrip lint cepat proyek Anda (misal `eslint --quiet` atau `pint --test`) yang tetap mencetak `{}` ke `stdout` di akhir eksekusi sesuai kontrak `PostToolUse`.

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
