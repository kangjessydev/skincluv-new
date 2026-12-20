# Laporan: role-frontend — Chat-First Shell (`/chatbot`) & Perbaikan `P2-07`

- **Tanggal:** 2026-12-20
- **Brief/handoff terkait:** [`docs/handoff/2026-12-20-asisten-to-frontend-chat-first-shell.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-frontend-chat-first-shell.md)
- **Mode:** Brownfield (1 vertical slice shell `/chatbot`)

## Ringkasan
Mengimplementasikan **Chat-First Shell ala Claude / ChatGPT / Gemini** untuk `/chatbot` dan `/chatbot/:sessionId` dengan memisahkan rute chat keluar dari `<AppLayout />` tanpa mengubah halaman non-chat. Menghilangkan header ganda (`AppTopbar` + `ChatHeaderBar`), memindahkan riwayat percakapan & tombol `+ Chat Baru` ke sidebar kiri persisten (desktop collapsible `272px`, mobile off-canvas drawer `<= 1024px`), serta memperbaiki `P2-07` (hitbox `ChatFeedbackBar` tanpa overlap & disclaimer non-terapeutik mobile tetap tampil).

## Yang dikerjakan
1. **Routing ([`src/routes/ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx))**:
   - Menambahkan impor `Outlet` dan memisahkan `chatbot` & `chatbot/:sessionId` ke grup route terproteksi di luar `<AppLayout />`.
   - Seluruh rute non-chat (`/dashboard`, `/face-scan`, `/ingredient-scan`, `/scan-history`, `/missions`, `/paket`, `/profile/*`, `/privacy-center`, `/notifications`, `/transactions`, `/coin-history`, `/checkout`, `/faq`, `/app -> /chatbot`) tetap utuh di dalam `<AppLayout />`.
2. **Helper bersama & pembersihan shell non-chat**:
   - [`src/components/layout/appLayoutNav.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts): mengekspor `STAFF_ROLES`, `hasStaffRole(isAdmin, userRoles)`, dan `chatWorkspaceTools` (5 alat utama Skincluv) sambil mempertahankan semua export lama.
   - [`src/components/layout/AppLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppLayout.tsx): memakai `hasStaffRole(isAdmin, userRoles)`.
   - [`src/components/layout/AppTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppTopbar.tsx) (`250L`): menghapus impor dan cabang `ChatbotMobileMenu` yang tak terpakai; cabang `isHomeRoute`, subpage, bell, `scan-history`, dan credit capsule tetap utuh.
   - Menghapus 3 berkas usang: `src/components/chat/ChatHeaderBar.tsx`, `src/components/chat/ChatHistoryModal.tsx`, dan `src/components/layout/ChatbotMobileMenu.tsx` (dicatat di [`CHANGELOG.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/CHANGELOG.md) sub-bagian `Dihapus & Alasan`).
3. **4 komponen modular baru**:
   - [`src/components/chat/ChatWorkspaceSidebar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceSidebar.tsx) (`232L`): desktop collapsible sidebar `272px`, mobile off-canvas drawer (`role="dialog"`, `aria-modal="true"`, backdrop `<button type="button">`), CTA `+ Chat Baru`, daftar `Riwayat Percakapan` dengan sibling `<button type="button">` (tanpa `<div onClick>` maupun nested button), empty state tenang, footer `"Fitur Skincluv"` + `/paket`, dan popover menu akun ke atas (`role="menu"`, tutup via `Escape` bertingkat & click-outside, `<AdminPortalLink>` bila `canAccessAdmin`).
   - [`src/components/chat/ChatWorkspaceTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceTopbar.tsx) (`154L`): satu header ramping `56px`, kontrol drawer mobile & expand desktop saat collapsed, judul sesi aktif, tombol `Memori`, `Reset Sesi` (bila `hasResettableMessages`), pill `Credits` menuju `/paket`, tombol `+ Chat Baru` mobile, serta Memory Consent Banner UU PDP (Invarian 4).
   - [`src/components/chat/ChatConfirmSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatConfirmSheet.tsx) (`48L`): `<BottomSheet>` konfirmasi `clear_memories` dan `reset_session`.
   - [`src/components/chat/ChatWorkspaceLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceLayout.tsx) (`162L`): penghubung `useAuthStore()`, `handleSignOut`, `isSidebarCollapsed`, `isMobileDrawerOpen`, `Escape` handler, dan pengembalian fokus ke tombol trigger mobile saat drawer ditutup.
4. **Hook & halaman chat**:
   - [`src/hooks/useChatbotSession.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatbotSession.ts) (`241L`): menghapus `showHistoryModal`/`setShowHistoryModal`, event bridge `window` `cluv:chatbot-*`, serta destructuring `fetchClinicalMemories` yang tak lagi dipakai di hook; mempertahankan race-guard, consent, dan listener `Escape` untuk `showMemoryModal`.
   - [`src/pages/app/ChatbotPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx) (`279L`): membungkus UI chat dengan `<ChatWorkspaceLayout>` dan `<ChatConfirmSheet>`, mempertahankan `composerFileInputRef` upload foto dan seluruh modal scan.
5. **Styling & perbaikan `P2-07`**:
   - [`src/styles/cluv/app/chat-shell.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/app/chat-shell.css) (`743L`), diimpor di [`src/styles/cluv/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/index.css): murni token `var(--cluv-*)`, backdrop `color-mix(in srgb, var(--cluv-neutral-900) 40%, transparent)`, kolom baca & composer terpusat `max-width: 820px`, off-canvas drawer `<= 1024px`, ring `:focus-visible`, dan `prefers-reduced-motion`.
   - [`src/styles/cluv/components/chat.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/chat.css): `.cluv-chat-feedback` (`gap: 10px`), `.cluv-chat-feedback-btn` (`28px × 28px`, `::after { inset: -4px }` → hitbox `36×36px` dengan jeda `2px`, 0 overlap), `scroll-margin-bottom: 120px` di `.cluv-chat-row`, dan disclaimer non-terapeutik mobile tampil ringkas (`display: flex; font-size: 0.65rem; line-height: 1.3; margin-top: 6px;`).
   - [`src/components/chat/ChatFeedbackBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatFeedbackBar.tsx) (`85L`): menambahkan `data-feedback-rating={rating}`.

## Bukti Verifikasi Nyata
- **`wc -l`:**
  - `src/routes/ConsumerSubRouter.tsx`: `111`
  - `src/components/layout/appLayoutNav.ts`: `102`
  - `src/components/layout/AppLayout.tsx`: `177`
  - `src/components/layout/AppTopbar.tsx`: `250`
  - `src/components/chat/ChatWorkspaceSidebar.tsx`: `232`
  - `src/components/chat/ChatWorkspaceTopbar.tsx`: `154`
  - `src/components/chat/ChatConfirmSheet.tsx`: `48`
  - `src/components/chat/ChatWorkspaceLayout.tsx`: `162`
  - `src/hooks/useChatbotSession.ts`: `241`
  - `src/pages/app/ChatbotPage.tsx`: `279`
  - `src/components/chat/ChatFeedbackBar.tsx`: `85`
  - `src/styles/cluv/app/chat-shell.css`: `743`
  - `src/styles/cluv/index.css`: `45`
- **Audit statis:**
  - `missing type count: 0` (seluruh `<button>` memiliki atribut `type="button"` / `type="submit"`)
  - `OK: 0 hex/rgba` pada komponen baru, `ChatFeedbackBar.tsx`, dan `chat-shell.css`
  - `OK: 0 any`, `OK: 0 style={{`, `OK: 0 div onClick`
  - `OK: 0 forbidden vocab` (Invarian 19) pada 4 komponen baru
  - `OK: 0 stale refs in src/` (`ChatHeaderBar`, `ChatHistoryModal`, `ChatbotMobileMenu`, `cluv:chatbot-`, `showHistoryModal`)
- **`npm run lint` (`oxlint`):** `Found 0 warnings and 0 errors.` (`402 files`, `93ms`).
- **`npx tsc -b && npm run build`:** exit `0`, `✓ 2206 modules transformed.`, `✓ built in 2.49s`, PWA precache `112 entries (2138.63 KiB)`.

## Checklist SOP (peran penulis kode)
- [x] Semua file `.ts`/`.tsx` diubah/baru `<= 300` baris (dan sesuai target per file).
- [x] `0` `any`, `0` `#hex`/`rgba()`, `0` inline layout/theming `style={{}}`, `0` `<div onClick>`, semua `<button>` punya `type=`.
- [x] Invarian 4 (Memory Consent banner), 11, 13, 19 (disclaimer mobile tetap tampil), 23 (kosakata kanonikal) terjaga.
- [x] Tidak menyentuh `supabase/`, `tests/`, `.env*`, dan tidak menjalankan `git commit`/`git push`.
- [x] `CHANGELOG.md` diperbarui termasuk sub-bagian `Dihapus & Alasan`.

## Perubahan (peran penulis kode)
- **Dibuat:** `src/components/chat/ChatWorkspaceSidebar.tsx`, `src/components/chat/ChatWorkspaceTopbar.tsx`, `src/components/chat/ChatConfirmSheet.tsx`, `src/components/chat/ChatWorkspaceLayout.tsx`, `src/styles/cluv/app/chat-shell.css`, `docs/reports/2026-12-20-frontend-chat-first-shell.md`.
- **Diubah:** `src/routes/ConsumerSubRouter.tsx`, `src/components/layout/appLayoutNav.ts`, `src/components/layout/AppLayout.tsx`, `src/components/layout/AppTopbar.tsx`, `src/hooks/useChatbotSession.ts`, `src/pages/app/ChatbotPage.tsx`, `src/components/chat/ChatFeedbackBar.tsx`, `src/styles/cluv/components/chat.css`, `src/styles/cluv/index.css`, `CHANGELOG.md`, `docs/handoff/2026-12-20-asisten-to-frontend-chat-first-shell.md`.
- **Dihapus:** `src/components/chat/ChatHeaderBar.tsx`, `src/components/chat/ChatHistoryModal.tsx`, `src/components/layout/ChatbotMobileMenu.tsx`.
- **Dipakai ulang:** `AdminPortalLink`, `BottomSheet`, `Button`, `Toast`, `ChatMemoryModal`, `ChatMessageList`, `ChatComposer`, `useAuthStore`, `hasStaffRole`, `isActivePremium`, kelas `.cluv-dropdown-item`/`.cluv-dropdown-sep`/`.cluv-tabular-nums`.

## Belum terverifikasi
- Uji render visual & interaksi browser nyata (desktop `> 1024px`, tablet/mobile `<= 1024px`, `375px` disclaimer wrap, transisi collapse sidebar, restore fokus drawer mobile) belum dijalankan di sesi ini.
- `tests/skinsistantFirstAndCleanRoom.test.ts` masih menguji `ChatbotMobileMenu` & `cluv:chatbot-*` — di luar cakupan `role-frontend`, ditangani terpisah lewat handoff `docs/handoff/2026-12-20-asisten-to-tester-chat-first-shell.md`.

## Log Penyimpangan
| Langkah/pertanyaan tambahan | Alasan | Disetujui user? |
|---|---|---|
| Menjalankan `npm run build` di samping `npm run lint` & `npx tsc -b` | Diwajibkan instruksi agen untuk melaporkan bukti build nyata. | ya (instruksi agen) |

## Handoff yang dibuat
- Tidak membuat handoff baru karena tiket tindak lanjut untuk `role-tester` (`2026-12-20-asisten-to-tester-chat-first-shell.md`) dan `role-inspektur` (`2026-12-20-asisten-to-inspektur-chat-first-shell.md`) sudah tersedia di `docs/handoff/`.

## Rangkuman sesi
Chat-First Shell `/chatbot` & perbaikan `P2-07` telah diimplementasikan secara modular, bersih dari referensi komponen usang, lolos `oxlint` (0 warning, 0 error), `tsc -b`, dan `vite build`. Handoff masuk telah ditandai `Status: done`.

## Perbaikan Pasca-Audit Independen (`role-inspektur`: `CHANGES REQUESTED` → P1-01, P1-02, P2)
1. **[P1-01] Konfirmasi Hapus Sesi Chat (`delete_session`):**
   - [`src/pages/app/chatbotTypes.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/chatbotTypes.ts) (`235L`): memperluas `ChatConfirmAction` menjadi `'clear_memories' | 'reset_session' | 'delete_session'`.
   - [`src/hooks/useChatbotSession.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatbotSession.ts) (`253L`): menambahkan `pendingDeleteSessionId`, `requestDeleteSession`, `cancelPendingConfirm`, dan cabang `pendingConfirm === 'delete_session'` pada `confirmPendingAction()` memakai `deleteSessionCascadeDb`.
   - [`src/components/chat/ChatConfirmSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatConfirmSheet.tsx) (`51L`): menambahkan salinan konfirmasi `"Hapus Percakapan Ini?"`.
   - [`src/pages/app/ChatbotPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx) (`279L`): mengarahkan `onDeleteSession` ke `chat.requestDeleteSession` dan `onCancel` ke `chat.cancelPendingConfirm`.
   - [`src/styles/cluv/app/chat-shell.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/app/chat-shell.css) (`756L`): memperbesar tombol hapus sesi pada `@media (max-width: 1024px)` & `@media (hover: none)` menjadi `36×36px` dengan jarak aman `gap: 6px`.
2. **[P1-02] Manajemen Fokus `aria-modal`, `inert`, & Collapse/Expand Desktop:**
   - [`src/components/chat/ChatWorkspaceSidebar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceSidebar.tsx) (`274L`): menambahkan `inert={isSidebarHidden || undefined}` pada `<aside>`, `tabIndex={-1}` pada backdrop, perbaikan reset popover `if ((isMobileViewport && !isMobileDrawerOpen) || isCollapsed)`, fokus awal ke tombol tutup drawer (`closeDrawerBtnRef`), serta *lightweight* `Tab`/`Shift+Tab` focus trap yang otomatis mengalah saat `.cluv-sheet-overlay` (`BottomSheet`) terbuka.
   - [`src/components/chat/ChatWorkspaceTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceTopbar.tsx) (`156L`) & [`src/components/chat/ChatWorkspaceLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceLayout.tsx) (`186L`): handoff fokus `requestAnimationFrame` antara `collapseButtonRef` ↔ `expandButtonRef` saat collapse/expand desktop, serta guard `Escape` agar tidak menutup drawer saat `.cluv-sheet-overlay` aktif.
3. **Perbaikan P2 Ringan:**
   - **[P2-01]** Menghapus `transition: grid-template-columns` di `chat-shell.css` untuk mencegah reflow per frame.
   - **[P2-03]** Menumpuk `.cluv-chat-banner` vertikal (`flex-direction: column; align-items: stretch; gap: 10px;`) di `@media (max-width: 768px)` (`chat.css`), menambahkan `max-height: min(360px, 60dvh); overflow-y: auto;` pada `.cluv-chat-account-popover`, dan `env(safe-area-inset-bottom, 0px)` pada padding bawah `.cluv-chat-sidebar`.
   - **[P2-04]** Menyesuaikan label `/paket` menjadi `"Paket Akses"` (Invarian 23) dengan ikon berbeda: `Crown` (`/paket`), `Lock` (`/privacy-center`), `ShieldCheck` (Admin Portal).
   - **[P2-06]** Menambahkan `aria-hidden="true"` pada `ThumbsUp`/`ThumbsDown` + guard `activeLogIdRef` & reset `isSubmitting` di [`ChatFeedbackBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatFeedbackBar.tsx) (`91L`), serta `aria-hidden="true"` pada `<ShieldAlert>` di [`ChatComposer.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatComposer.tsx) (`226L`).
4. **Verifikasi Ulang:**
   - Audit statis: `0` `any`, `0` `#hex`/`rgba()`, `0` `style={{}}`, `0` `<div onClick>`, `0` string lama `Paket & Credits`.
   - `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors.` (`402 files`, `193ms`).
   - `npx tsc -b && npm run build`: exit `0`, `✓ 2206 modules transformed.`, `✓ built in 2.07s`, PWA precache `112 entries (2140.72 KiB)`.

## Perbaikan Bedah Live Browser (`<::after>` Click Intercept & Focus Handoff)
1. **[`src/styles/cluv/components/chat.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/chat.css) (`1648L`):** Menghapus pseudo-element `.cluv-chat-feedback-btn::after` agar tidak lagi menutupi click point tombol feedback, mengubah `.cluv-chat-feedback` menjadi `gap: 8px`, ukuran asli `.cluv-chat-feedback-btn` menjadi `32×32px`, serta menambahkan `@media (max-width: 768px), (hover: none)` untuk ukuran sentuh `36×36px`.
2. **[`src/components/chat/ChatWorkspaceLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceLayout.tsx) (`184L`):** Mengekstrak helper `handleToggleDesktopSidebar` yang menetapkan `pendingDesktopFocusRef.current` **sebelum** `setIsSidebarCollapsed(nextCollapsed)` (bebas mutasi ref di dalam updater `setState`) dan memakainya pada kedua prop `onToggleCollapse` dan `onExpandDesktopSidebar`.
3. **[`src/hooks/useChatbotSession.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatbotSession.ts) (`253L`):** Menambahkan guard `&& !document.querySelector('.cluv-sheet-overlay')` pada listener `Escape` untuk `showMemoryModal` agar `ChatConfirmSheet` ditutup lebih dulu bila bertumpuk.
4. **Verifikasi Ulang:**
   - `grep -n "feedback-btn::after" src/styles/cluv/components/chat.css`: tidak ditemukan (`OK: no ::after overlay on feedback btn`).
   - `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors.` (`402 files`, `132ms`).
   - `npx tsc -b && npm run build`: exit `0`, `✓ 2206 modules transformed.`, `✓ built in 2.69s`, PWA precache `112 entries (2140.75 KiB)`.
