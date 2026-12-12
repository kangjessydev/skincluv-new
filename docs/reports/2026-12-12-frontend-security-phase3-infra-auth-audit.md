# Laporan Audit Fase 3 (Mode Audit-Only): Frontend Infra, Store, Core Hooks, Utils, Layouts, Core UI Primitives & Halaman Auth

- **Tanggal:** 2026-12-12
- **Peran Auditor:** `role-frontend` + `role-security` (Mode Audit-Only / Read-Only)
- **Handoff Terkait:** [`docs/handoff/032-asisten-to-frontend-security-phase3-infra-auth-audit.md`](../handoff/032-asisten-to-frontend-security-phase3-infra-auth-audit.md)
- **Baseline Commit:** `98afb74` (Fase 2 Batch 2B committed, working tree bersih sebelum lock)
- **Profil Risiko:** `ketat` (otorisasi JWT/PKCE, penyimpanan cache biometrik/sesi lokal UU PDP No. 27/2022, kontrak error billing AI, serta integritas tampilan publik/admin)
- **Kunci Read-Only:** `.agents/.readonly-session` **AKTIF** sepanjang audit (`0` baris kode aplikasi/konfigurasi diubah)

---

## 1. Ringkasan Eksekutif & Inventaris Cakupan

Audit baris-demi-baris dilakukan pada **34 berkas inti Fase 3** yang dibaca penuh, ditambah pemeriksaan kontekstual pada caller di [`src/pages/app/ChatbotPage.tsx`](../../src/pages/app/ChatbotPage.tsx#L645-L710) (`L645–710` & `L1140–1270`), serta pemindaian statis/`grep` terhadap komponen tampilan UI murni berukuran kecil dan manifest TypeScript:

| Lapisan | Berkas yang Diinspeksi Penuh | Catatan Ukuran & Status Awal |
| :--- | :--- | :--- |
| **Infra & Entry Point** | `package.json` (`45`), `vite.config.ts` (`93`), `tsconfig.node.json` (`23`), `index.html` (`43`), `src/main.tsx` (`28`), `src/App.tsx` (`193`) | **Kritis** (`vite.config.ts` cache Supabase terautentikasi; dead dependencies & `13` vulnerability `npm audit`; emit `vite.config.d.ts`) |
| **Store & Lib** | `src/store/authStore.ts` (`73`), `src/lib/supabase.ts` (`21`), `src/lib/faceScanBenchmarkValidator.ts` (`167`) | **Perlu Perbaikan** (persist logout hygiene, diksi dev validator) |
| **Utils** | `src/utils/subscriptionHelpers.ts` (`88`), `src/utils/imageQualityValidator.ts` (`270`), `src/utils/faceLandmarkDetector.ts` (`223`) | **Perlu Perbaikan** (memory leak `ObjectURL`, sticky failure MediaPipe) |
| **Core Hooks** | `src/hooks/useAuthInit.ts` (`155`), `src/hooks/useDashboardData.ts` (`129`), `src/hooks/useInvokeAI.ts` (`339`), `src/hooks/useNotifications.ts` (`415`), `src/hooks/useScrollReveal.ts` (`43`) | **Kritis** (crash DTO object error, 6 notifikasi dummy + istilah klinis terlarang, zombie pass & double hydration, 2 berkas `> 300` baris) |
| **Layouts & Admin Guard** | `src/components/layout/AppLayout.tsx` (`589`), `AuthLayout.tsx` (`93`), `PublicLayout.tsx` (`259`), `ScrollToTop.tsx` (`20`), `src/components/admin/AdminLayout.tsx` (`273`), `AdminRoute.tsx` (`38`) | **Kritis / Tinggi** (God-Layout `589` baris, RBAC admin terlalu lebar, Invarian 19 tooltip, aksesibilitas keyboard) |
| **Core UI Primitives** | `src/components/ui/FormattedMarkdown.tsx` (`244`), `ErrorBoundary.tsx` (`78`), `CoinConfirmModal.tsx` (`189`), `BottomSheet.tsx` (`183`), `SkinRegionCropper.tsx` (`140`), `Toast.tsx` (`97`) | **Kritis / Tinggi** (`SkinRegionCropper` ref deadlock permanen, markdown link tidak ter-render, `.btn` non-Cluv, reduced-motion toast) |
| **5 Halaman Auth** | `src/pages/auth/LoginPage.tsx` (`213`), `RegisterPage.tsx` (`231`), `ForgotPasswordPage.tsx` (`158`), `ResetPasswordPage.tsx` (`180`), `AuthCallbackPage.tsx` (`106`) | **Kritis** (`history.replaceState` hapus token/code PKCE sebelum session diproses; bypass `/auth/callback`) |
| **Pemindaian Statis/Grep Tambahan** | `src/components/ui/{Alert,Badge,Button,Card,EmptyState,LoadingScreen,PageLoader,SkeletonLoader,index}.ts*`, `tsconfig.app.json`, `tsconfig.json` | *Hanya dipindai statis (`wc -l` & `grep`), tidak dibaca baris-demi-baris.* Ditemukan inline style & hex `#ffffff` terverifikasi di `EmptyState.tsx` serta pola inline flex di beberapa primitif UI. |

**Rekap Temuan:** **20 Temuan Terverifikasi — 5 P0 (Blocker MVP / Privasi / Fungsional Kritis), 11 P1 (Tinggi), 4 P2 (Sedang / Hygiene & Kepatuhan Cluv).**

---

## 2. Bukti Verifikasi Statis & Batasan Kejujuran (*Epistemic Discipline*)

### Hasil Pemeriksaan Baseline (`98afb74`):
1. **`npm run lint` (`oxlint`):** Lulus `0` error (`20` warning pra-eksis pada `121` berkas).
2. **`npm run build` (`tsc -b && vite build`):** Exit `0` (PWA precache `96` entri), namun memicu pembentukan berkas untracked `vite.config.d.ts` karena setelan `tsconfig.node.json`.
3. **`npm audit --omit=dev`:** Melaporkan **`13 vulnerabilities (1 low, 7 moderate, 4 high, 1 critical)`** pada dependensi produksi.
4. **Pemindaian Dependensi & Gaya Cluv (`grep`):**
   - `@picocss/pico` (`^2.1.1`), `@tabler/core` (`^1.7.3`), dan `workbox-window` (`^7.4.1`) tercatat di `package.json` tanpa pemakaian di `src/`.
   - `@tanstack/react-query` (`^5.101.4`) di-mount di `src/main.tsx` (`QueryClientProvider`), namun `0` pemanggilan `useQuery` / `useMutation` di seluruh `src/`.

### Belum Terverifikasi (Wajib Diuji Setelah `.env.local` & Browser Runtime Tersedia):
- Eksekusi aktual OAuth redirect, Magic Link, PKCE `?code=` exchange, dan pemulihan kata sandi pada browser nyata (karena worktree ini tidak memiliki `.env*` maupun kredensial Supabase Cloud hidup).
- Perilaku aktual Service Worker PWA (`vite-plugin-pwa` / `supabase-cache`) di HTTPS produksi atau Chrome DevTools Application Cache.
- Perilaku pemuatan WASM MediaPipe (`faceLandmarkDetector.ts`) pada koneksi jaringan seluler/offline nyata.

---

## 3. Katalog Temuan Terperinci

### A. Temuan Prioritas P0 (5 Blocker MVP, Privasi & Fungsional Kritis)

#### `[FE-01]` P0 — Race/Destruksi Parameter Auth di `AuthCallbackPage` & Bypass Invarian 21
- **Lokasi:** [`src/pages/auth/AuthCallbackPage.tsx#L31-L57`](../../src/pages/auth/AuthCallbackPage.tsx#L31-L57), [`src/pages/auth/RegisterPage.tsx#L36`](../../src/pages/auth/RegisterPage.tsx#L36), [`src/pages/auth/RegisterPage.tsx#L60`](../../src/pages/auth/RegisterPage.tsx#L60), [`src/pages/auth/LoginPage.tsx#L35`](../../src/pages/auth/LoginPage.tsx#L35) *(Kontrol positif: [`src/pages/auth/ForgotPasswordPage.tsx#L29`](../../src/pages/auth/ForgotPasswordPage.tsx#L29))*
- **Bukti & Masalah:**
  1. Di `AuthCallbackPage.tsx:33`, `window.history.replaceState({}, document.title, window.location.pathname)` dipanggil **SEBELUM** `const { error: sessionError } = await supabase.auth.getSession()` (`L40`). Query string `?code=...` / parameter token dihapus dari URL lebih dulu sebelum sesi diverifikasi, dan fungsi `exchangeCodeForSession(code)` PKCE tidak dipanggil sama sekali.
  2. Di `L40-46`, kode hanya mengecek `sessionError` tanpa memverifikasi `data.session !== null` sebelum memanggil `setStatus('success')` (`L46`) — callback kosong atau gagal tetap menampilkan status sukses palsu.
  3. Di `RegisterPage.tsx:36` (`emailRedirectTo: `${window.location.origin}/``), `RegisterPage.tsx:60` (`redirectTo: `${origin}/``), dan `LoginPage.tsx:35` (`redirectTarget` langsung ke `/dashboard` atau `from`), alur verifikasi/OAuth membypass endpoint tunggal `/auth/callback` — melanggar **Invarian 21 (Zero-Leakage Auth Callback & Token Sanitization)**.
- **Dampak:** Login OAuth PKCE / konfirmasi email / reset password berisiko gagal diam-diam atau membiarkan parameter sensitif mendarat di rute publik/app selain `/auth/callback`.
- **Rekomendasi (Batch 3A):** Arahkan seluruh `redirectTo` / `emailRedirectTo` (`RegisterPage`, `LoginPage`, `ForgotPasswordPage`) ke `/auth/callback`; di `AuthCallbackPage.tsx`, baca `code` & token/hash lebih dulu, jalankan `exchangeCodeForSession(code)` bila ada `?code=`, verifikasi `data.session` non-null, BARU bersihkan URL dengan `window.history.replaceState`.

#### `[FE-02]` P0 — Workbox PWA Men-cache Respons Supabase Terautentikasi (Kebocoran Data Perangkat)
- **Lokasi:** [`vite.config.ts#L45-L56`](../../vite.config.ts#L45-L56), [`src/components/layout/AppLayout.tsx#L140-L148`](../../src/components/layout/AppLayout.tsx#L140-L148)
- **Bukti & Masalah:**
  - `vite.config.ts:45-56` mendefinisikan Workbox `runtimeCaching` dengan `urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i`, `handler: 'NetworkFirst'`, `cacheName: 'supabase-cache'`, `maxEntries: 10`, `maxAgeSeconds: 60 * 60` (1 jam). Aturan ini menangkap traffic Supabase terautentikasi (REST profile, scan, riwayat transaksi, RPC, bahkan endpoint auth/token).
  - Saat pengguna logout di `AppLayout.tsx:140-148` (`handleSignOut`), kode hanya memanggil `supabase.auth.signOut()`, `reset()`, dan `navigate('/login')` tanpa menghapus Cache Storage `supabase-cache` maupun key notifikasi lokal.
- **Dampak:** Pelanggaran privasi **UU PDP No. 27/2022** pada perangkat bersama/staging (sisa respons user A bisa tersaji/tersimpan di Cache Storage browser setelah logout) dan berisiko mengembalikan data basi saat status langganan/kredit berubah.
- **Rekomendasi (Batch 3A):** Hapus total aturan cache `supabase-cache` dari `vite.config.ts` (jangan pernah cache API terautentikasi/RPC/Storage signed URL di Service Worker), dan tambahkan pembersihan `caches.delete('supabase-cache')` + local storage bersih saat `signOut`.

#### `[FE-03]` P0 — `useInvokeAI` Crash `TypeError` saat Menerima RFC 021 Structured `AIErrorDTO`
- **Lokasi:** [`src/hooks/useInvokeAI.ts#L138-L142`](../../src/hooks/useInvokeAI.ts#L138-L142), [`src/hooks/useInvokeAI.ts#L186-L231`](../../src/hooks/useInvokeAI.ts#L186-L231), [`src/hooks/useInvokeAI.ts#L312`](../../src/hooks/useInvokeAI.ts#L312)
- **Bukti & Masalah:**
  - Di `useInvokeAI.ts:138-142` (berada **di luar** blok `try/catch`), kode menulis:
    ```ts
    const isQuotaMsg =
      errBody?.error?.toLowerCase().includes('quota') ||
      errBody?.error?.toLowerCase().includes('credits') ||
    ```
  - Edge Function `invoke-ai` (kontrak RFC 021 di `docs/contract/api-specs.md`) mengembalikan `AIErrorDTO` pada HTTP 429/502/503/504 dengan bentuk `{ ok: false, success: false, error: { error_code, message, credit_status, ... } }` — properti `error` bertipe **object**, bukan `string`.
  - Pemanggilan `.toLowerCase()` pada object melempar `TypeError: errBody.error.toLowerCase is not a function`, sehingga eksekusi langsung meloncat melewati blok parser DTO (`L186-231`) menuju catch terluar `L312` yang hanya menampilkan pesan generik `"Koneksi ke server terputus..."`.
- **Dampak:** Seluruh error terstruktur AI (`AI_PROVIDER_TIMEOUT`, `RATE_LIMIT_EXCEEDED`, `AI_OPERATION_DUPLICATE`, status refund kredit `credit_status`) tidak pernah sampai ke UI pengguna!
- **Rekomendasi (Batch 3A):** Ekstrak pesan error secara type-safe (`typeof errBody?.error === 'string' ? errBody.error : errBody?.error?.message ?? ''`) sebelum memanggil `.toLowerCase()`, dan lindungi parsing body JSON di dalam `try/catch` yang tepat.

#### `[FE-04]` P0 — 6 Notifikasi Dummy Hardcoded + Klaim Palsu & Istilah Medis Terlarang di Produksi
- **Lokasi:** [`src/hooks/useNotifications.ts#L257-L344`](../../src/hooks/useNotifications.ts#L257-L344) (spesifik `L258`, `L287`, `L288`, `L314`)
- **Bukti & Masalah:**
  - Setiap kali jumlah notifikasi riil `notifs.length < 10`, hook menyuntikkan array hardcoded `sampleFeedList` (`6` item fiktif: `notif_sample_mission_explorer`, `notif_sample_ingredient_scan`, `notif_sample_knowledge_update`, `notif_sample_skin_barrier_trend`, `notif_sample_promo_renewal`, `notif_sample_weekly_recap`).
  - Item-item fiktif ini mengandung klaim produk palsu di `L314` (`"...untuk kuota scan tak terbatas dan model analisis klinis."`) padahal seluruh paket menggunakan kuota/kredit terukur (`universal_ai`), serta mengandung diksi medis tereservasi yang dilarang keras **Invarian 19**: `L287` (`'Update Literatur Dermatologi'`) dan `L288` (`'Basis pengetahuan klinis'`).
- **Dampak:** Melanggar **Standar Produksi #7 (FE ↔ BE Parity / Zero Dummy Mock)**, **Invarian 19 (Non-Therapeutic Product Claim Boundary)**, dan berisiko menyesatkan pengguna dengan klaim fitur "tak terbatas" serta notifikasi rekap mingguan palsu.
- **Rekomendasi (Batch 3A):** Hapus 100% `sampleFeedList` dari `useNotifications.ts`; tampilkan hanya notifikasi berbasis state/database nyata (atau empty state yang jujur jika memang belum ada notifikasi).

#### `[FE-05]` P0 — `SkinRegionCropper` Mengalami Ref Deadlock Permanen (`canvasRef.current` Selalu `null`)
- **Lokasi:** [`src/components/ui/SkinRegionCropper.tsx#L53`](../../src/components/ui/SkinRegionCropper.tsx#L53), [`L68`](../../src/components/ui/SkinRegionCropper.tsx#L68), [`L88`](../../src/components/ui/SkinRegionCropper.tsx#L88), [`L116-L122`](../../src/components/ui/SkinRegionCropper.tsx#L116-L122)
- **Bukti & Masalah:**
  - State `cropSuccess` diinisialisasi `useState(false)` (`L53`).
  - JSX pada `L116-122` me-render `{sanitized && cropSuccess ? (<canvas ref={canvasRef} ... />) : (<div className="crop-fallback-icon">...)}` — elemen `<canvas>` **tidak di-mount ke DOM** selama `cropSuccess === false`.
  - Di sisi lain, handler `img.onload` pada `L68` melakukan early return `if (!isMounted || !canvasRef.current) return;` **sebelum** baris `setCropSuccess(true)` (`L88`).
- **Dampak:** `<canvas>` menunggu `cropSuccess === true` untuk mount, sedangkan `cropSuccess` menunggu `canvasRef.current` ada untuk bisa bernilai `true`. Efeknya **seluruh crop area wajah di aplikasi selalu jatuh ke fallback icon dan tidak pernah menampilkan gambar terpotong**.
- **Rekomendasi (Batch 3B):** Selalu mount `<canvas ref={canvasRef}>` saat `sanitized` valid (sembunyikan via CSS `.is-hidden` atau overlay fallback di atasnya sampai rendering selesai) agar `canvasRef.current` tersedia saat `img.onload` berjalan.

---

### B. Temuan Prioritas P1 (11 Masalah Tinggi: Keamanan, Konkurensi Sesi, Aksesibilitas & Arsitektur)

#### `[FE-06]` P1 — `useAuthInit` Mengizinkan "Zombie Pass", Double Hydration, Loading Flash saat Refresh Token & Unhandled Rejection
- **Lokasi:** [`src/hooks/useAuthInit.ts#L44-L49`](../../src/hooks/useAuthInit.ts#L44-L49), [`L110`](../../src/hooks/useAuthInit.ts#L110), [`L125-L149`](../../src/hooks/useAuthInit.ts#L125-L149), [`src/App.tsx#L76`](../../src/App.tsx#L76)
- **Bukti & Masalah:**
  1. `L44-49` mengecek langganan lewat `.from('subscriptions')...eq('status', 'active')` tanpa memeriksa `expires_at > now()` (berbeda dengan view `active_subscriptions`), sehingga langganan yang sudah kedaluwarsa tapi statusnya belum disapu scheduler tetap dianggap aktif di client store ("Zombie Pass").
  2. `L125-149` memanggil `supabase.auth.getSession().then(...)` (tanpa `.catch()`) **sekaligus** mendaftarkan `onAuthStateChange` yang juga memicu `hydrateUserData` + `L110` (`track_daily_login`) pada event `INITIAL_SESSION` dan `TOKEN_REFRESHED`.
  3. Setiap pemanggilan `hydrateUserData` menyetel `setLoading(true)`, yang langsung memblok seluruh aplikasi dengan `<LoadingScreen />` di `App.tsx:76` — bahkan saat background `TOKEN_REFRESHED` terjadi ketika user sedang mengisi form atau mengetik chat.
- **Rekomendasi (Batch 3A):** Gunakan satu jalur inisialisasi sesi yang terdeduplikasi + `.catch()` + `Promise.allSettled` yang tangguh, jangan tampilkan blocking `LoadingScreen` saat `TOKEN_REFRESHED` (cukup perbarui token/profil diam-diam), batasi `track_daily_login` pada event login/inisialisasi awal, dan filter langganan dengan `expires_at > new Date().toISOString()` (atau `active_subscriptions`).

#### `[FE-07]` P1 — `AdminRoute` Over-Permissive Lintas Role & Rute `/design-system` Terbuka Publik
- **Lokasi:** [`src/components/admin/AdminRoute.tsx#L20-L25`](../../src/components/admin/AdminRoute.tsx#L20-L25), [`src/App.tsx#L115-L116`](../../src/App.tsx#L115-L116), [`src/App.tsx#L146-L182`](../../src/App.tsx#L146-L182)
- **Bukti & Masalah:**
  - `AdminRoute.tsx:20-25` memberi akses seragam kepada 6 role (`'super_admin'`, `'tech_lead'`, `'business_lead'`, `'support_agent'`, `'clinical_reviewer'`, `'admin'`) ke seluruh sub-rute `/admin/*` di `App.tsx:146-182`, termasuk rute sensitif seperti `/admin/models`, `/admin/financials`, dan `/admin/audit-logs`. Hal ini bertentangan dengan **Invarian 16** (isolasi ketat data sensitif dari peran seperti `support_agent`) secara UX/pertahanan berlapis di sisi route guard.
  - `App.tsx:115-116` mengekspos `<Route path="/design-system" element={<DesignSystemPage />} />` dan `/docs` secara publik tanpa proteksi dev-only maupun admin guard.
- **Rekomendasi (Batch 3B):** Tambahkan prop `allowedRoles` per sub-rute di `AdminRoute` sesuai matriks kewenangan masing-masing role (mis. `support_agent` hanya rute CS yang relevan), dan batasi `/design-system` + `/docs` hanya di `import.meta.env.DEV` atau di balik admin auth.

#### `[FE-08]` P1 — Cacat Keamanan, Siklus Timer & Aksesibilitas pada 5 Halaman Auth
- **Lokasi:** [`src/pages/auth/ResetPasswordPage.tsx#L20-L36`](../../src/pages/auth/ResetPasswordPage.tsx#L20-L36), [`L64-L66`](../../src/pages/auth/ResetPasswordPage.tsx#L64-L66), [`L114`](../../src/pages/auth/ResetPasswordPage.tsx#L114), [`L120-L176`](../../src/pages/auth/ResetPasswordPage.tsx#L120-L176); [`src/pages/auth/ForgotPasswordPage.tsx#L44-L52`](../../src/pages/auth/ForgotPasswordPage.tsx#L44-L52); [`src/pages/auth/RegisterPage.tsx#L41`](../../src/pages/auth/RegisterPage.tsx#L41), [`L147-L198`](../../src/pages/auth/RegisterPage.tsx#L147-L198); [`src/pages/auth/LoginPage.tsx#L139-L179`](../../src/pages/auth/LoginPage.tsx#L139-L179)
- **Bukti & Masalah:**
  1. `ResetPasswordPage.tsx:20-36` menyetel pesan error saat `!user`, namun `L120-176` tetap me-render form input kata sandi baru yang aktif alih-alih menghentikan form saat tautan pemulihan tidak valid/kedaluwarsa; `L64-66` memanggil `setTimeout` tanpa cleanup unmount; tombol CTA sukses `L114` mengarah `to="/"` alih-alih `/dashboard`.
  2. `ForgotPasswordPage.tsx:44-52` membuat `setInterval` untuk cooldown tanpa cleanup `clearInterval` saat unmount.
  3. `RegisterPage.tsx:41` menampilkan pesan raw `error.message` dari Supabase saat pendaftaran duplikat sehingga memungkinkan *user enumeration*.
  4. `LoginPage.tsx:139-179` dan `RegisterPage.tsx:147-198` kekurangan atribut pasangan `htmlFor`/`id` dan `autoComplete` yang konsisten untuk screen reader & password manager.
- **Rekomendasi (Batch 3B):** Nonaktifkan form reset saat sesi recovery invalid, bersihkan seluruh timer di `useEffect`, normalkan pesan error registrasi duplikat agar tidak membocorkan eksistensi email, arahkan CTA sukses ke `/dashboard`, dan lengkapi atribut `htmlFor`/`id`/`autoComplete`.

#### `[FE-09]` P1 — `FormattedMarkdown` Tidak Mem-parsing Tautan Markdown `[label](url)`
- **Lokasi:** [`src/components/ui/FormattedMarkdown.tsx#L42`](../../src/components/ui/FormattedMarkdown.tsx#L42), caller [`src/pages/app/ChatbotPage.tsx#L700`](../../src/pages/app/ChatbotPage.tsx#L700)
- **Bukti & Masalah:**
  - `tokenRegex` pada `FormattedMarkdown.tsx:42` hanya mencocokkan `**bold**`, `__bold__`, `` `code` ``, dan `*italic*` — tidak mengenali sintaks `[label](url)`.
  - Akibatnya CTA markdown di `ChatbotPage.tsx:700` seperti `[Misi Harian](/missions)` dan `[Tingkatkan Akun](/pricing)` tercetak mentah sebagai teks kurung siku yang tidak bisa diklik pengguna.
- **Rekomendasi (Batch 3B):** Tambahkan parser tautan `[label](url)` di `FormattedMarkdown.tsx` dengan validasi allowlist protokol/path ketat (hanya path internal diawali `/` yang aman atau `https://`, tolak `javascript:`/`data:`) dan pakai `<Link>` internal atau `<a rel="noopener noreferrer">`.

#### `[FE-10]` P1 — Kebocoran Memori `URL.createObjectURL` & Kegagalan MediaPipe Lengket (*Sticky Failure*)
- **Lokasi:** [`src/utils/imageQualityValidator.ts#L198`](../../src/utils/imageQualityValidator.ts#L198), [`L268`](../../src/utils/imageQualityValidator.ts#L268); [`src/utils/faceLandmarkDetector.ts#L15-L64`](../../src/utils/faceLandmarkDetector.ts#L15-L64)
- **Bukti & Masalah:**
  - `imageQualityValidator.ts:198` dan `L268` memanggil `URL.createObjectURL(...)` untuk memuat gambar ke canvas validator tanpa pernah memanggil `URL.revokeObjectURL(...)` di `onload`/`onerror`/`finally` -> memicu kebocoran memori tiap kali user mengambil ulang foto.
  - `faceLandmarkDetector.ts:15-64` menyimpan singleton `initPromise` yang tidak pernah di-reset ke `null` bila inisialisasi MediaPipe gagal (mis. jaringan tersendat sesaat). Akibatnya fitur landmark tetap rusak permanen sampai tab browser di-refresh penuh.
- **Rekomendasi (Batch 3B):** Bungkus siklus hidup Object URL dengan `try/finally { URL.revokeObjectURL(url); }` di `imageQualityValidator.ts`, dan reset `initPromise = null` di blok `catch` pada `faceLandmarkDetector.ts`.

#### `[FE-11]` P1 — Eksposur Detail Error Mentah di `ErrorBoundary` & Pemakaian Class Non-Cluv `.btn`
- **Lokasi:** [`src/components/ui/ErrorBoundary.tsx#L48-L64`](../../src/components/ui/ErrorBoundary.tsx#L48-L64), [`src/components/ui/CoinConfirmModal.tsx#L174`](../../src/components/ui/CoinConfirmModal.tsx#L174), [`L178`](../../src/components/ui/CoinConfirmModal.tsx#L178)
- **Bukti & Masalah:**
  - `ErrorBoundary.tsx:48-64` merender `{this.state.error.toString()}` tanpa pembatas environment (`import.meta.env.DEV`) dan masih memakai `.btn .btn-outline .btn-primary .btn-sm`.
  - `CoinConfirmModal.tsx:174, 178` masih memakai `.btn .btn-outline` dan `.btn .btn-primary` alih-alih komponen/class kanonikal `.cluv-btn` (`AGENTS.md` Tabel 5.6).
- **Rekomendasi (Batch 3B):** Tampilkan pesan teknis `error.toString()` hanya pada `import.meta.env.DEV`, dan migrasikan `.btn*` ke `.cluv-btn` + modifier resmi Cluv Framework.

#### `[FE-12]` P1 — Cacat Aksesibilitas Keyboard & `Toast` Deadlock pada `prefers-reduced-motion`
- **Lokasi:** [`src/components/layout/AppLayout.tsx#L115-L131`](../../src/components/layout/AppLayout.tsx#L115-L131), [`L291-L297`](../../src/components/layout/AppLayout.tsx#L291-L297), [`L417-L427`](../../src/components/layout/AppLayout.tsx#L417-L427); [`src/components/layout/PublicLayout.tsx#L27-L45`](../../src/components/layout/PublicLayout.tsx#L27-L45); [`src/components/ui/Toast.tsx#L84-L92`](../../src/components/ui/Toast.tsx#L84-L92)
- **Bukti & Masalah:**
  - `AppLayout.tsx:291-297` & `L417-427` menggunakan `<div role="button" tabIndex={0} onClick={...}>` tanpa handler `onKeyDown` (`Enter`/`Space`), sehingga pengguna keyboard tidak dapat mengaktifkannya.
  - Dropdown di `AppLayout.tsx:115-131` dan mobile drawer di `PublicLayout.tsx:27-45` tidak memiliki listener tombol `Escape` untuk menutup menu.
  - `Toast.tsx:84-92` menggantungkan auto-dismiss **sepenuhnya** pada event `onAnimationEnd={onClose}` di elemen `.cluv-toast-progress-bar`. Jika OS/browser mengaktifkan `prefers-reduced-motion: reduce` (atau animasi dimatikan), `onAnimationEnd` tidak pernah terpicu dan toast menggantung permanen sampai diklik manual.
- **Rekomendasi (Batch 3B):** Gunakan elemen `<button type="button">` semantik atau tambahkan `onKeyDown` (`Enter`/`Space`), tambahkan handler `Escape` pada dropdown & drawer, dan pasang `useEffect` `setTimeout(onClose, duration)` di `Toast.tsx` sebagai pengaman independen dari animasi CSS.

#### `[FE-13]` P1 — 4 Dependensi Berat Tak Terpakai & 13 Vulnerability Produksi (`npm audit`)
- **Lokasi:** [`package.json`](../../package.json), [`src/main.tsx#L4`](../../src/main.tsx#L4), [`src/main.tsx#L9-L25`](../../src/main.tsx#L9-L25)
- **Bukti & Masalah:**
  - `@picocss/pico` (`^2.1.1`), `@tabler/core` (`^1.7.3`), dan `workbox-window` (`^7.4.1`) ada di `dependencies` `package.json` dengan `0` impor/pemakaian di `src/`.
  - `@tanstack/react-query` (`^5.101.4`) diinisialisasi via `QueryClient` & `QueryClientProvider` di `src/main.tsx:4, 9-25` namun tidak pernah dipakai (`0` hook pemanggil di `src/`).
  - `npm audit --omit=dev` pada snapshot terkini melaporkan **`13 vulnerabilities (1 low, 7 moderate, 4 high, 1 critical)`**.
- **Rekomendasi (Batch 3B):** Hapus dependensi mati yang tidak dipakai agar bundle dan permukaan serangan menyusut, dan jadwalkan audit/upgrade paket rentan secara terukur dengan verifikasi live registry terlebih dahulu.

#### `[FE-14]` P1 — `tsconfig.node.json` Menghasilkan Berkas Sampah `vite.config.d.ts` Setiap `npm run build`
- **Lokasi:** [`tsconfig.node.json#L7`](../../tsconfig.node.json#L7), [`L15`](../../tsconfig.node.json#L15)
- **Bukti & Masalah:** Setelan `"composite": true` (`L7`) dan `"emitDeclarationOnly": true` (`L15`) membuat `tsc -b` di dalam `npm run build` selalu menuliskan `vite.config.d.ts` ke root repo sebagai untracked file.
- **Rekomendasi (Batch 3A):** Ganti menjadi `"noEmit": true` (serta hapus `"composite"`/`"emitDeclarationOnly"` jika tidak dibutuhkan project references) agar `npm run build` bersih 100% dari side-effect berkas baru.

#### `[FE-15]` P1 — Berkas `> 300` Baris & Evaluasi Misi Harian Mengikuti Timezone Browser (`toDateString()`)
- **Lokasi:** [`src/components/layout/AppLayout.tsx`](../../src/components/layout/AppLayout.tsx) (`589` baris), [`src/hooks/useNotifications.ts#L122-L125`](../../src/hooks/useNotifications.ts#L122-L125) (`415` baris), serta [`src/hooks/useInvokeAI.ts`](../../src/hooks/useInvokeAI.ts) (`339` baris)
- **Bukti & Masalah:**
  - Ketiga berkas di atas melampaui batas modularitas proyek `≤ 300` baris (`AppLayout.tsx` `589`, `useNotifications.ts` `415`, `useInvokeAI.ts` `339`).
  - `useNotifications.ts:122-125` membandingkan reset misi harian memakai `new Date(dateStr).toDateString() === new Date().toDateString()`, yang bergantung pada zona waktu lokal perangkat user alih-alih acuan server WIB (`Asia/Jakarta`, UTC+7) — berbeda dengan kontrak waktu harian backend/DB.
- **Rekomendasi (Batch 3A & 3B):** Samakan kalkulasi hari kalender pada helper WIB (`Asia/Jakarta` UTC+7) saat menghapus dummy feed di Batch 3A, serta pecah `useNotifications.ts`, `AppLayout.tsx`, dan `useInvokeAI.ts` menjadi sub-modul fokus `≤ 300` baris.

#### `[FE-16]` P1 — Pelanggaran Diksi Invarian 19, Tautan Back Admin & Inline Style Layout
- **Lokasi:** [`src/components/layout/AppLayout.tsx#L207`](../../src/components/layout/AppLayout.tsx#L207), [`src/components/admin/AdminLayout.tsx#L162`](../../src/components/admin/AdminLayout.tsx#L162), [`L203`](../../src/components/admin/AdminLayout.tsx#L203), [`L206`](../../src/components/admin/AdminLayout.tsx#L206), [`L212`](../../src/components/admin/AdminLayout.tsx#L212), [`L218`](../../src/components/admin/AdminLayout.tsx#L218), [`src/lib/faceScanBenchmarkValidator.ts#L121`](../../src/lib/faceScanBenchmarkValidator.ts#L121)
- **Bukti & Masalah:**
  - `AppLayout.tsx:207` masih memakai string tooltip `"Privasi biometrik & data klinis terlindungi sesuai UU PDP No. 27/2022"` — kata **`klinis`** pada UI pengguna aktif melanggar **Invarian 19**.
  - `faceScanBenchmarkValidator.ts:121` memuat string `'toleransi klinis'` (alat validasi internal/admin, perlu diperiksa penyelarasan terminologi agar konsisten).
  - `AdminLayout.tsx:162, 203` mengarahkan tautan kembali ke `/` alih-alih `/dashboard`, dan `L206, L212, L218` memakai inline layout styles.
- **Rekomendasi (Batch 3B):** Ubah string UI pengguna di `AppLayout.tsx:207` menjadi non-terapeutik (mis. `"Privasi biometrik & data kulit terlindungi sesuai UU PDP No. 27/2022"`), perbarui tautan kembali Admin ke `/dashboard`, dan pindahkan inline styles ke Cluv CSS classes.

---

### C. Temuan Prioritas P2 (4 Masalah Kepatuhan Styling Cluv, Meta SEO & Konsistensi Rute)

#### `[FE-17]` P2 — Pelanggaran Strict Cluv Styling: Hex `#ffffff` & Inline Styles di Primitif UI
- **Lokasi:** `EmptyState.tsx:47, 58, 75, 77, 89, 104, 108, 113 ('#ffffff'), 131` (terverifikasi via `grep`/`wc`), [`src/components/ui/BottomSheet.tsx#L158`](../../src/components/ui/BottomSheet.tsx#L158), serta temuan grep inline flex styles pada `LoadingScreen.tsx`, `PageLoader.tsx`, `SkeletonLoader.tsx`, dan `Card.tsx`.
- **Bukti & Masalah:** Melanggar aturan **5.7 AGENTS.md** (*Zero Hardcoded Colors* & *Zero Layout/Theming Inline Styles*).
- **Rekomendasi (Batch 3B):** Baca baris lengkap komponen primitif tersebut saat Batch 3B dan pindahkan seluruh inline styles + hex `#ffffff` ke `var(--cluv-*)` / class Cluv kanonikal.

#### `[FE-18]` P2 — Tag OG/Twitter Memakai Path Relatif & Header CORS Dev Wildcard di `vite.config.ts`
- **Lokasi:** [`index.html#L19`](../../index.html#L19), [`L26`](../../index.html#L26), [`vite.config.ts#L64-L66`](../../vite.config.ts#L64-L66)
- **Bukti & Masalah:**
  - `index.html:19, 26` mengisi `og:image` & `twitter:image` dengan path relatif `/favicon.svg` (berisiko gagal dirender crawler media sosial yang mewajibkan URL absolut dan raster PNG/JPG).
  - `vite.config.ts:64-66` menyetel `headers: { 'Access-Control-Allow-Origin': '*' }` di server dev Vite.
- **Rekomendasi (Batch 3B):** Perketat header dev server ke origin lokal atau hapus bila tak diperlukan, dan lengkapi URL kanonikal untuk meta preview.

#### `[FE-19]` P2 — Storage Persisten Zustand `authStore` Tidak Dibersihkan saat Logout
- **Lokasi:** [`src/components/layout/AppLayout.tsx#L140-L148`](../../src/components/layout/AppLayout.tsx#L140-L148), [`src/store/authStore.ts#L60-L71`](../../src/store/authStore.ts#L60-L71)
- **Bukti & Masalah:** `reset()` hanya mereset state memori tanpa memanggil `useAuthStore.persist.clearStorage()` (digabung dengan pembersihan `[FE-02]` pada Batch 3A).

#### `[FE-20]` P2 — Tautan Legacy `/pricing` Masih Dipakai sebagai Rute Utama
- **Lokasi:** [`src/components/layout/AppLayout.tsx#L255`](../../src/components/layout/AppLayout.tsx#L255), [`L293`](../../src/components/layout/AppLayout.tsx#L293), [`src/components/ui/CoinConfirmModal.tsx#L117`](../../src/components/ui/CoinConfirmModal.tsx#L117)
- **Bukti & Masalah:** Masih menautkan `/pricing` alih-alih rute kanonikal aktif `/paket`.
- **Rekomendasi (Batch 3B):** Alihkan tautan di UI ke `/paket` sambil tetap mempertahankan kompatibilitas redirect jika perlu.

---

## 4. Rencana Tindak Lanjut Disarankan (`/role-asisten`)

Agar eksekusi perbaikan tetap patuh pada *Phase-Gating* dan batas modul `≤ 300` baris:
1. **Batch 3A (Prioritas P0 Privasi, Auth/PKCE, Billing Crash & Notifikasi — ~8 berkas fokus):**
   - `[FE-01]` Perbaiki PKCE/Recovery + Invarian 21 di `AuthCallbackPage.tsx`, `RegisterPage.tsx`, `LoginPage.tsx`.
   - `[FE-02]` + `[FE-19]` Cabut Workbox cache Supabase di `vite.config.ts`, bersihkan Cache Storage & `useAuthStore.persist.clearStorage()` saat logout.
   - `[FE-14]` Perbaiki `tsconfig.node.json` (`noEmit: true`) agar tidak mencetak `vite.config.d.ts`.
   - `[FE-03]` Perbaiki parsing `AIErrorDTO` (object `error`) di `useInvokeAI.ts`.
   - `[FE-06]` Hardening `useAuthInit.ts` (`expires_at` filter / `active_subscriptions`, cegah double hydration & `TOKEN_REFRESHED` loading flash, tambah `.catch()`).
   - `[FE-04]` + `[FE-15]` Hapus total 6 notifikasi dummy + istilah klinis terlarang di `useNotifications.ts`, samakan WIB (`Asia/Jakarta`), dan pecah `useNotifications.ts` (`415` baris) agar `≤ 300` baris.
2. **Batch 3B (Core UI, Cropper Deadlock, RBAC Admin, Aksesibilitas, Cluv Hygiene & Bundle):**
   - `[FE-05]`, `[FE-07]`, `[FE-08]`, `[FE-09]`, `[FE-10]`, `[FE-11]`, `[FE-12]`, `[FE-13]`, `[FE-15]` (pecah `AppLayout.tsx` `589` & `useInvokeAI.ts` `339`), `[FE-16]`, `[FE-17]`, `[FE-18]`, `[FE-20]`.
3. **Setelah Fase 3 (Fase 4A — ChatbotPage & Real-Time SSE Progress):**
   - Audit penuh `src/pages/app/ChatbotPage.tsx`, dan bila disetujui user, tingkatkan progres jawaban AI dari hardcoded `"Sedang menganalisis..."` (`ChatbotPage.tsx:1234`) ke **Real Backend SSE Stage Events + Token Streaming** dari Edge Function `invoke-ai`.
