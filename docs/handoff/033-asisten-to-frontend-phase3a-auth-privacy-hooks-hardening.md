# Handoff: role-asisten → role-frontend & role-security (Fase 3 Batch 3A — Hardening Auth/PKCE, Privacy Cache/Logout, Build & Core Hooks)

- **Dari:** role-asisten
- **Untuk:** role-frontend, role-security
- **Tanggal:** 2026-12-12
- **Status:** done  <!-- open → accepted → done | rejected -->
- **Diselesaikan di:** [`docs/reports/2026-12-12-frontend-phase3a-auth-privacy-hooks-hardening.md`](../reports/2026-12-12-frontend-phase3a-auth-privacy-hooks-hardening.md)
- **Prioritas:** tinggi

## Masalah / kebutuhan
Menutup temuan P0 privasi/auth/fungsionalitas inti dan utang tinggi terkait pada fondasi Frontend berdasarkan laporan audit terverifikasi [`docs/reports/2026-12-12-frontend-security-phase3-infra-auth-audit.md`](../reports/2026-12-12-frontend-security-phase3-infra-auth-audit.md) (baseline `7fc18d7`).

## Bukti & Target Temuan
- **`[FE-01]` (P0):** Perbaiki urutan sanitasi URL & pemrosesan PKCE/OTP/Session (`AuthCallbackPage.tsx`), serta arahkan seluruh callback OAuth/registrasi ke endpoint tunggal `/auth/callback` (`LoginPage.tsx`, `RegisterPage.tsx`) sesuai Invarian 21.
- **`[FE-02]` & `[FE-19]` (P0/P2):** Hapus Workbox `supabase-cache` dari `vite.config.ts`, aktifkan `cleanupOutdatedCaches`, tambahkan `clearClientSessionArtifacts()` & `useAuthStore.persist.clearStorage()` di `authStore.ts`, dan bersihkan cache/storage lokal saat `handleSignOut` (`AppLayout.tsx`).
- **`[FE-14]` (P1):** Ganti `composite`/`emitDeclarationOnly` menjadi `noEmit: true` pada `tsconfig.node.json` agar `npm run build` tidak memproduksi berkas untracked `vite.config.d.ts`.
- **`[FE-06]` (P1):** Hardening `useAuthInit.ts`: hapus double hydration, jangan blok UI dengan `LoadingScreen` atau ulang `track_daily_login` pada `TOKEN_REFRESHED`, cegah *Zombie Pass* dengan filter `expires_at > now()`, pakai `Promise.allSettled`, dan jaga concurrency guard.
- **`[FE-03]` (P0) & `[FE-15]`:** Perbaiki crash `.toLowerCase()` saat `invoke-ai` mengembalikan RFC 021 object `AIErrorDTO.error` pada `useInvokeAI.ts` dan pecah helper ke `invokeAiHelpers.ts` (`≤ 300` baris).
- **`[FE-04]` (P0) & `[FE-15]`:** Hapus 100% 6 notifikasi dummy (`sampleFeedList`) dan diksi terlarang Invarian 19 dari `useNotifications.ts`, gunakan kalender WIB (`Asia/Jakarta`), dan pecah builder ke `notificationBuilders.ts` (`≤ 300` baris).

## Daftar Berkas Cakupan (*Allowlist*)
- `tsconfig.node.json`
- `vite.config.ts`
- `src/pages/auth/AuthCallbackPage.tsx`, `src/pages/auth/LoginPage.tsx`, `src/pages/auth/RegisterPage.tsx`
- `src/store/authStore.ts`
- `src/components/layout/AppLayout.tsx` (hanya `handleSignOut`)
- `src/hooks/useAuthInit.ts`
- `src/hooks/useInvokeAI.ts`, `src/hooks/invokeAiHelpers.ts`
- `src/hooks/useNotifications.ts`, `src/hooks/notificationBuilders.ts`
- `CHANGELOG.md`
- `docs/handoff/033-asisten-to-frontend-phase3a-auth-privacy-hooks-hardening.md`
- `docs/reports/2026-12-12-frontend-phase3a-auth-privacy-hooks-hardening.md`

## Di luar cakupan
- Tidak menyentuh Batch 3B (`SkinRegionCropper`, `AdminRoute`, `FormattedMarkdown`, `ResetPasswordPage`, `ForgotPasswordPage`, pemecahan penuh `AppLayout.tsx`, dan pembersihan dependensi `package.json`).

## Kriteria selesai
- Seluruh file baru maupun file yang dimodularisasi berukuran `≤ 300` baris.
- `sampleFeedList`, `notif_sample_`, dan cache runtime `supabase-cache` bersih dari aplikasi.
- `npm run lint` (0 error), `npm run build` (exit 0), dan tidak muncul `vite.config.d.ts`.
- `CHANGELOG.md` memuat sub-bagian `Dihapus & Alasan`, laporan & handoff ditutup sesuai protokol.

## Disetujui user
ya
