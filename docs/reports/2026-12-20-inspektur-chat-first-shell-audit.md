# Laporan Audit Independen — Chat-First Shell & Dual-Intent Routine Artifact

- **Peran:** `role-inspektur` (Mode Audit-Only, READ-ONLY)
- **Tanggal:** 2026-12-20
- **Handoff:** [`docs/handoff/2026-12-20-asisten-to-inspektur-chat-first-shell.md`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/docs/handoff/2026-12-20-asisten-to-inspektur-chat-first-shell.md)
- **Profil Risiko Proyek:** **Ketat (Strict)** (`docs/project-brief.md`)
- **Verdict:** **`CHANGES REQUESTED`**
  - **0 temuan P0** (tidak ada kebocoran rahasia, XSS, pelanggaran UU PDP pada consent/erasure, double header, atau regresi routing `AppLayout`).
  - **2 temuan P1** (penghapusan permanen sesi chat satu-ketukan tanpa konfirmasi pada tombol `28×28px`, serta celah manajemen fokus `aria-modal="true"` mobile drawer & desktop collapse/expand) dan beberapa temuan **P2** terukur.
  - **Catatan Batas Audit:** `git status --short` (Diff Allowlist Check) dan `git diff 7f85952` diverifikasi terpisah oleh parent di bawah.

---

## 1. Ringkasan Cakupan & Batas Verifikasi

### Berkas yang Diinspeksi Langsung (Read-Only)
- **Komponen baru:** [`ChatWorkspaceSidebar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceSidebar.tsx) (`232L`), [`ChatWorkspaceTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceTopbar.tsx) (`154L`), [`ChatWorkspaceLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWorkspaceLayout.tsx) (`162L`), [`ChatConfirmSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatConfirmSheet.tsx) (`48L`).
- **Styling:** [`src/styles/cluv/app/chat-shell.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/app/chat-shell.css) (`743L`), [`src/styles/cluv/components/chat.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/chat.css) (`1642L`), [`src/styles/cluv/app/shell.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/app/shell.css), [`src/styles/cluv/index.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/index.css), [`src/styles/cluv/tokens.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/tokens.css), [`src/styles/cluv/surfaces.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/surfaces.css), [`src/styles/cluv/components/chat-artifacts.css`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/styles/cluv/components/chat-artifacts.css).
- **Routing, Shell & Chat:** [`ConsumerSubRouter.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/routes/ConsumerSubRouter.tsx), [`AppLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppLayout.tsx), [`AppTopbar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/AppTopbar.tsx), [`appLayoutNav.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/layout/appLayoutNav.ts), [`ChatbotPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx), [`useChatbotSession.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatbotSession.ts), [`useChatbotConsent.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useChatbotConsent.ts), [`chatbotPersistence.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/chatbotPersistence.ts), [`chatbotTypes.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/chatbotTypes.ts), [`ChatFeedbackBar.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatFeedbackBar.tsx), [`ChatComposer.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatComposer.tsx), [`ChatMessageList.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatMessageList.tsx), [`ChatWelcomeHero.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatWelcomeHero.tsx), [`ChatMemoryModal.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatMemoryModal.tsx), [`ChatAttachmentSlot.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatAttachmentSlot.tsx), [`InChatRoutineCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatRoutineCard.tsx), [`InChatConflictMatrixCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatConflictMatrixCard.tsx), [`InChatProductComparisonCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatProductComparisonCard.tsx), [`InChatFaceCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatFaceCard.tsx), [`InChatIngredientCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatIngredientCard.tsx), [`BottomSheet.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/BottomSheet.tsx), [`FormattedMarkdown.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/ui/FormattedMarkdown.tsx), [`authStore.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/store/authStore.ts), [`chatAttachmentCache.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/lib/chatAttachmentCache.ts), [`package.json`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/package.json).
- **Edge Functions & DB:** [`chatbotGuidelines.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatbotGuidelines.ts), [`skincareArtifacts.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/skincareArtifacts.ts), [`attachments.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/attachments.ts), [`index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts), [`chatStreamExecution.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatStreamExecution.ts), [`promptBuilder.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts), [`20240001000081_db_invariant_hardening_and_ai_feedback.sql`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000081_db_invariant_hardening_and_ai_feedback.sql).
- **Konfirmasi Penghapusan File Legacy:** `ChatHeaderBar.tsx`, `ChatHistoryModal.tsx`, dan `ChatbotMobileMenu.tsx` terverifikasi tidak ada.

---

## 2. Kepatuhan Invarian Kritis (Invarian 1–23)

| Invarian | Status | Bukti & Catatan |
| :--- | :--- | :--- |
| **Invarian 1 & 2** | **PASS** | Dikunci `CHECK` constraint di `Migration 081:10-25`. |
| **Invarian 4** (UU PDP) | **PASS** | `useChatbotConsent.ts:116-135`, `ChatConfirmSheet.tsx:18-45`, `ChatWorkspaceLayout.tsx:111-114` (`clearClientSessionArtifacts`). |
| **Invarian 6** | **PASS** | `buildConflictMatrixArtifact` deterministik; `face_scan_summary` tetap terblokir saat `master_consented === false`. |
| **Invarian 11** | **PASS DENGAN CATATAN (P2)** | `face_scan_summary`/`ingredient_scan_summary`/`log_id` reference-only; `routine_plan`/`product_comparison` menyimpan `payload` (lihat **P2-05**). |
| **Invarian 13** | **PASS** | `InChatFaceCard.tsx` & `InChatIngredientCard.tsx` bebas foto biometrik & klaim mutlak. |
| **Invarian 19** | **PASS DENGAN CATATAN (P2)** | 4 komponen baru bersih; disclaimer mobile tampil (`display: flex`). Catatan hardening NFKC/imbuhan di `skincareArtifacts.ts` (**P2-05**). |
| **Invarian 23** | **MINOR NOTE (P2)** | `ChatWorkspaceSidebar.tsx:175` menulis `"Paket & Credits"` dibanding kanonikal `"Paket Akses"` (**P2-04**). |

---

## 3. Temuan Audit Berbobot (P0 / P1 / P2)

> *Atribusi Terbuka:* **Vercel Web Interface Guidelines v1.0.0**, **W3C WCAG 2.1 / 2.2** (SC 2.4.3, 2.4.7, 2.5.8), **WAI-ARIA APG**.

### P0
*Tidak ditemukan temuan P0.*

### P1
1. **[P1-01] Penghapusan Sesi Permanen Tanpa Konfirmasi pada Tombol `28×28px`** (`ChatWorkspaceSidebar.tsx:139-147`, `useChatbotSession.ts:174-184`, `chat-shell.css:279-280, 680-682, 721-724`).
   - Rekomendasi: Arahkan hapus sesi ke `ChatConfirmSheet` (`delete_session` + `pendingDeleteSessionId`) dan jaga jarak/hit area tombol hapus.
2. **[P1-02] Celah Manajemen Fokus `aria-modal="true"` Mobile Drawer, `inert`, & Desktop Collapse/Expand** (`ChatWorkspaceSidebar.tsx:74-104`, `ChatWorkspaceTopbar.tsx:49-60`, `ChatWorkspaceLayout.tsx:71-88`).
   - Rekomendasi: Tambahkan `inert={isSidebarHidden || undefined}` pada `<aside>`, `tabIndex={-1}` pada backdrop, initial focus + lightweight Tab-cycle trap pada mobile drawer, dan `ref` handoff collapse ↔ expand di desktop.

### P2
3. **[P2-01]** `transition: grid-template-columns` layout reflow animation (`chat-shell.css:20`).
4. **[P2-02]** Touch target mobile `< 44×44px` (`ChatFeedbackBar` 36×36px gap 2px aman dari overlap, masih di bawah ideal 44×44px).
5. **[P2-03]** `.cluv-chat-banner` stack vertikal di `@media (max-width: 768px)`, `max-height`/`overflow-y: auto` pada `.cluv-chat-account-popover`, `env(safe-area-inset-bottom, 0px)` pada `.cluv-chat-sidebar`.
6. **[P2-04]** Label kanonikal `"Paket Akses"` (Invarian 23), ikon distinct (tidak 3x `ShieldCheck`), paritas tautan `/faq` & `/notifications`.
7. **[P2-05]** Hardening NFKC + strip zero-width + imbuhan Indonesia pada `sanitizeNonTherapeuticText` (`skincareArtifacts.ts:15-25, 46-52`); catatan `skin_type` snapshot di `chat_messages.metadata`.
8. **[P2-06]** Guard `Escape` popover desktop (`ChatWorkspaceSidebar.tsx:41-43`), `aria-hidden="true"` ikon dekoratif (`ChatFeedbackBar.tsx`, `ChatComposer.tsx`), guard async rollback `activeLogIdRef` (`ChatFeedbackBar.tsx`).
9. **[P2-07]** Dead rules tersisa di `chat.css` (`.cluv-chat-util-*`, `.cluv-chat-session-item*`, `.cluv-chat-history-empty`).

---

## 4. Verdict
**`CHANGES REQUESTED`** *(diperbarui di Re-Audit di bawah menjadi `APPROVED WITH MINOR NOTES`)* — perbaiki **P1-01** dan **P1-02** (serta P2 ringan di berkas yang sama) melalui `role-frontend`, jalankan ulang `role-tester` & verifikasi live browser, lalu simpan status final.

---

## 5. Re-Audit Final (`role-inspektur`, `pro`, Read-Only) — `2026-12-20`

- **Verdict Final:** **`APPROVED WITH MINOR NOTES`** (`0 P0 · 0 P1 · P2 non-blocking tersisa`)
- **P1-01 (`delete_session` konfirmasi + touch target `36×36px`):** **CLOSED** (`chatbotTypes.ts:49`, `useChatbotSession.ts:52, 166-192`, `ChatConfirmSheet.tsx:14-49`, `ChatbotPage.tsx:194, 229-233`, `chat-shell.css:681-690, 728-736`).
- **P1-02 (`inert`, backdrop `tabIndex={-1}`, mobile focus trap & initial focus, desktop collapse/expand focus handoff):** **CLOSED** (`ChatWorkspaceSidebar.tsx:51-80, 114, 128-129`, `ChatWorkspaceLayout.tsx:57-59, 86-94, 146-151, 171-174`, `ChatWorkspaceTopbar.tsx:53`). Interaksi `Escape` dan `Tab` trap saat `ChatConfirmSheet` terbuka di atas mobile drawer aman (`!document.querySelector('.cluv-sheet-overlay')`).
- **P2 Ditutup:** `P2-01` (hapus `transition: grid-template-columns`), `P2-03` (`.cluv-chat-banner` stack mobile, popover `max-height`, `env(safe-area-inset-bottom)`), `P2-04` parsial (`"Paket Akses"` + ikon distinct `Crown`/`Lock`/`ShieldCheck`), `P2-06` parsial (guard popover, `activeLogIdRef`, `aria-hidden="true"`).
- **Catatan P2 Tersisa (Non-Blocking / Backlog):** `Escape` bertumpuk pada `ChatMemoryModal` + `ChatConfirmSheet` (`useChatbotSession.ts:141-150`), paritas tautan `/faq` & `/notifications` di sidebar chat, hardening NFKC/imbuhan `sanitizeNonTherapeuticText` (`P2-05`), arrow-key navigation pada `role="menu"`, ideal touch target `44px`, dead rules legacy di `chat.css`, dan kompatibilitas `color-mix()` Capacitor WebView lama.
