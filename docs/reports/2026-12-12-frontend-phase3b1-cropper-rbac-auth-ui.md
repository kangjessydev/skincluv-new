# Laporan Penyelesaian Fase 3 Batch 3B-1: Cropper P0, RBAC Admin Granular, Hardening Halaman Auth, Markdown & Vision Utils

- **Tanggal:** 2026-12-12
- **Peran:** `role-frontend` + `role-security` (orkestrasi `/role-asisten`)
- **Handoff Terkait:** [`docs/handoff/034-asisten-to-frontend-security-phase3b1-cropper-rbac-auth-ui.md`](../handoff/034-asisten-to-frontend-security-phase3b1-cropper-rbac-auth-ui.md)
- **Baseline Commit:** `8ca5f42` (Fase 3 Batch 3A committed)
- **Status:** Selesai & terverifikasi statis di working tree sebelum commit.

---

## 1. Ringkasan Perbaikan yang Diterapkan

| Kode Audit | Berkas Terdampak | Ringkasan Perubahan |
| :--- | :--- | :--- |
| **`[FE-05]` (P0)** | [`SkinRegionCropper.tsx`](../../src/components/ui/SkinRegionCropper.tsx), [`ui-components.css`](../../src/styles/ui-components.css) | Menghilangkan ref deadlock `<canvas ref={canvasRef}>` dengan me-mount canvas setiap `sanitized` valid memakai `.crop-canvas.is-hidden`, mereset `cropSuccess` sebelum memuat gambar baru, serta menambah `role="button"`, `tabIndex`, dan `onKeyDown` saat `onClick` ada. |
| **`[FE-11]` & `[FE-20]` (P1/P2)** | [`ErrorBoundary.tsx`](../../src/components/ui/ErrorBoundary.tsx), [`CoinConfirmModal.tsx`](../../src/components/ui/CoinConfirmModal.tsx), [`scan-modals.css`](../../src/styles/scan-modals.css) | Membatasi tampilan `<pre className="error-details">` pada `import.meta.env.DEV`, mengganti seluruh `.btn*` ke `.cluv-btn`, dan mengalihkan navigasi upgrade dari `/pricing` ke rute kanonikal `/paket`. |
| **`[FE-12]` (Toast) (P1)** | [`Toast.tsx`](../../src/components/ui/Toast.tsx) | Memindahkan mekanisme auto-dismiss ke `setTimeout` dalam `useEffect` (menghapus `onAnimationEnd={onClose}`) agar toast tetap menutup otomatis meski `prefers-reduced-motion: reduce` aktif. |
| **`[FE-07]` (P1)** | [`AdminRoute.tsx`](../../src/components/admin/AdminRoute.tsx), [`App.tsx`](../../src/App.tsx) | Menambah props `roleGroup` & `allowedRoles` pada `AdminRoute` dengan pemetaan granular per sub-rute `/admin/*` serta mengunci `/design-system` dan `/docs` di build produksi (`!import.meta.env.DEV`) ke role `config`. |
| **`[FE-16]` (AdminLayout) (P1)** | [`AdminLayout.tsx`](../../src/components/admin/AdminLayout.tsx), [`admin-responsive.css`](../../src/components/admin/admin-responsive.css) | Mengarahkan tautan kembali ke `/dashboard`, mengganti tipe `icon: any` menjadi `LucideIcon`, dan memindahkan 3 inline styles ke CSS classes resmi. |
| **`[FE-08]` (P1)** | [`ResetPasswordPage.tsx`](../../src/pages/auth/ResetPasswordPage.tsx), [`ForgotPasswordPage.tsx`](../../src/pages/auth/ForgotPasswordPage.tsx), [`RegisterPage.tsx`](../../src/pages/auth/RegisterPage.tsx), [`LoginPage.tsx`](../../src/pages/auth/LoginPage.tsx) | Mengunci form `ResetPasswordPage` saat sesi recovery invalid, membersihkan timer saat unmount, mengarahkan CTA sukses ke `/dashboard`, menormalkan countdown & cleanup `ForgotPasswordPage`, mencegah *user enumeration* pada pendaftaran duplikat `RegisterPage`, dan menambah atribut `htmlFor`/`id`/`autoComplete`. |
| **`[FE-09]` (P1)** | [`FormattedMarkdown.tsx`](../../src/components/ui/FormattedMarkdown.tsx) | Mendukung tautan `[label](url)` aman (allowlist path internal aman dan `https://`, menolak `javascript:`/`data:` dan karakter kontrol), mencegah nested link (`insideLink`), serta mengekstrak `renderHeadingOrRule` agar ukuran file tetap `269` baris (`≤ 300`). |
| **`[FE-10]` (P1)** | [`imageQualityValidator.ts`](../../src/utils/imageQualityValidator.ts), [`faceLandmarkDetector.ts`](../../src/utils/faceLandmarkDetector.ts) | Memastikan `URL.revokeObjectURL` selalu dipanggil di `finally`/`onerror`, mengekstrak `readFileAsBase64`, dan mereset `initPromise = null` saat delegate GPU & CPU MediaPipe gagal. |

---

## 2. Matriks Pembagian Otorisasi `AdminRoute` (Selaras `AdminLayout`)

| Role Group | Role Diizinkan (`super_admin` & `admin` selalu diizinkan) | Rute `/admin/*` Terlindung |
| :--- | :--- | :--- |
| Default Admin Shell | Semua 6 staf (`tech_lead`, `business_lead`, `support_agent`, `clinical_reviewer`) | `/admin` (Overview) |
| `business` | `business_lead` | `/admin/market-intelligence`, `/admin/transactions`, `/admin/financials`, `/admin/pricing` |
| `users` | `business_lead`, `support_agent` | `/admin/users` |
| `config` | `tech_lead` | `/admin/prompts`, `/admin/models`, `/admin/missions`, `/admin/products`, `/admin/training/datasets`, serta `/design-system` & `/docs` saat `!import.meta.env.DEV` |
| `ai_hub` | `tech_lead`, `clinical_reviewer` | `/admin/knowledge/*`, `/admin/handbook`, `/admin/knowledge-base`, `/admin/product-formulas`, `/admin/logs` |
| `governance` | Hanya `super_admin`, `admin` | `/admin/audit-logs`, `/admin/system-health` |

---

## 3. Bukti Verifikasi & Batasan Kejujuran

Verifikasi dilaksanakan sesudah suntingan terakhir pada kode maupun dokumen Batch 3B-1:
- **`npm run lint` (`oxlint`):** **0 error** (`20` pre-existing warnings pra-Batch 3B pada berkas lain di luar Batch 3B-1; warning `no-control-regex` di `FormattedMarkdown.tsx` & `only-export-components` di `AdminRoute.tsx` sudah nol).
- **`npm run build` (`tsc -b && vite build`):** **Exit 0**, PWA precache ter-generate bersih, dan `test ! -f vite.config.d.ts` lulus (`NO_DECLARATION_ARTIFACT_OK`).
- **`wc -l`:** Seluruh berkas `.tsx`/`.ts` yang diubah di Batch 3B-1 berukuran `≤ 300` baris (`FormattedMarkdown.tsx` `269` baris, `imageQualityValidator.ts` `291` baris).
- **Diff Allowlist Check (`git diff --name-only` & `git status --short`):** Seluruh perubahan 100% berada pada Allowlist Handoff 034.

### Belum Terverifikasi (Wajib Diuji Setelah `.env.local` & Browser Runtime Tersedia):
- Pengujian UI interaktif pada browser nyata untuk render `SkinRegionCropper`, pengalihan rute RBAC lintas role admin, alur Reset Password / Forgot Password / Register, klik tautan `FormattedMarkdown` di Chatbot, maupun pelepasan `ObjectURL` & retry WASM MediaPipe.
