# Laporan Audit Read-Only Fase 4A: Skinsistant Chatbot, Detail Modals & Cetak Biru Live SSE Stage Progress + Token Streaming

- **Tanggal:** 2026-12-12
- **Peran Pelaksana:** `role-asisten` bersama lintas sudut pandang `role-frontend`, `role-backend`, `role-security` (Mode **Audit-Only / Read-Only**)
- **Handoff Acuan:** [`docs/handoff/036-asisten-to-frontend-backend-phase4a-chatbot-audit-and-sse-design.md`](../handoff/036-asisten-to-frontend-backend-phase4a-chatbot-audit-and-sse-design.md)
- **Baseline Commit:** `44d2e3c` (`feat(frontend): phase 3 batch 3b-2 app layout split, cluv primitives, seo/cors & dep cleanup`)
- **Status Lock Read-Only:** `.agents/.readonly-session` aktif sejak sebelum audit dimulai (`0` perubahan kode pada `src/` dan `supabase/`).
- **Profil Risiko Modul:** **Tinggi / Ketat** (melibatkan pemotongan Credit/Kuota, data sensitif kesehatan/kebiasaan kulit di bawah **UU PDP No. 27 Tahun 2022**, serta batas klaim produk kosmetik di bawah **PerBPOM No. 3/2022 & Invarian 13/19**).

---

## 1. Ringkasan Eksekutif & Inventaris Ukuran Berkas

Audit statis menyeluruh dilakukan pada seluruh modul Chatbot frontend (`src/pages/app/`, `src/components/chat/`, `src/components/scans/`), manajemen state terkait (`src/store/authStore.ts`, `src/hooks/useInvokeAI.ts`, `src/utils/subscriptionHelpers.ts`), serta seluruh pipeline Edge Function `invoke-ai` dan `_shared/` (`aiProviders.ts`, `geminiProvider.ts`, `searchProvider.ts`, `searchQuery.ts`, `cors.ts`).

Hasil audit menemukan **10 temuan terverifikasi (`4 P0 Blocker`, `6 P1 High`)**:
- **4 P0 Blocker** mencakup *race condition* navigasi sesi baru yang berpotensi menimpa pesan pertama pengguna, celah penghapusan *Right to be Forgotten* (UU PDP / Invarian 4) & kegagalan DB diam-diam, kebocoran cache memori lintas penghapusan scan / sesi akun (Invarian 12), serta pengecekan tier PRO yang salah (`slug === 'premium'` tanpa cek expiry).
- **6 P1 High** mencakup pelanggaran **Invarian 13 / PerBPOM No. 3/2022** (*`"Formula Terverifikasi Aman"`*), puluhan class Tailwind non-eksisten yang membuat UI modal/empty-state `ChatbotPage` rusak secara visual, pelanggaran *Cluv Framework* & inline styles, tautan eksternal search tanpa validasi protokol `https:`, file gemuk hingga **`1,332` baris**, serta indikator progress AI statis `"Sedang menganalisis..."` yang belum terhubung ke streaming nyata.

### Inventaris Berkas Diperiksa (Target Modular `≤ 300` Baris)

| Berkas | Baris Aktual | Status Ukuran | Status Audit |
| :--- | :---: | :---: | :--- |
| `src/pages/app/ChatbotPage.tsx` | **1,332** | **`4.4×` Melebihi batas** (`> 300`) | P0 + P1 (Wajib split Batch 4A-1) |
| `src/components/chat/ChatAttachmentSlot.tsx` | **411** | **Melebihi batas** (`> 300`) | P0 + P1 (Wajib split Batch 4A-1) |
| `src/components/scans/IngredientScanDetailModal.tsx` | **336** | **Melebihi batas** (`> 300`) | P1 (Wajib split Batch 4A-1) |
| `src/components/scans/FaceScanDetailModal.tsx` | **263** | Lulus (`≤ 300`) | P1 (Cleanup Cluv CSS) |
| `supabase/functions/invoke-ai/index.ts` | **205** | Lulus (`≤ 300`) | P0 sibling tier check + target SSE |
| `supabase/functions/invoke-ai/execution.ts` | **296** | Lulus (`≤ 300`) | Target SSE Stage + Rollback |
| `supabase/functions/invoke-ai/chatbotContext.ts` | **290** | Lulus (`≤ 300`) | Target SSE Stage hook |
| `supabase/functions/invoke-ai/promptBuilder.ts` | **201** | Lulus (`≤ 300`) | Target SSE Stage hook (`web_search`) |
| `supabase/functions/invoke-ai/attachments.ts` | **104** | Lulus (`≤ 300`) | Aman (`done` event attachments) |
| `supabase/functions/_shared/aiProviders.ts` | **240** | Lulus (`≤ 300`) | Target stream adapter (Groq & Claude) |
| `supabase/functions/_shared/geminiProvider.ts` | **232** | Lulus (`≤ 300`) | Target stream adapter (`:streamGenerateContent`) |
| `supabase/functions/_shared/searchProvider.ts` | **237** | Lulus (`≤ 300`) | Aman (dipakai `promptBuilder.ts`) |

---

## 2. Daftar Temuan Terverifikasi (`[CHAT-01]` – `[CHAT-10]`)

### 🔴 P0 — Blocker (Bug Data/State, Privasi UU PDP, Otorisasi Cache & Logika Tier)

#### `[CHAT-01]` Navigation-Induced Race Menimpa Pesan Pertama + Stale Session Switch Race
- **Bukti:** [`src/pages/app/ChatbotPage.tsx:395-404`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L395-L404), [`L413-454`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L413-L454), [`L553-559`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L553-L559), [`L591-619`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L591-L619).
- **Akar Masalah:**
  1. Saat pengguna berada di `/chatbot` (tanpa parameter `sessionId`) dan mengirim pesan pertama (baik melalui jalur sapaan instan `L553-559` maupun jalur AI utama `L591-619`), fungsi `handleSendMessage` memanggil `createNewSession()` lalu langsung menjalankan `navigate(\`/chatbot/${newSid}\`, { replace: true })` (`L558`, `L596`).
  2. Perubahan parameter rute `sessionId` segera memicu `useEffect` (`L395-404`) yang memanggil `fetchMessages(newSid)` (`L403`), **bersamaan** dengan `setMessages((prev) => [...prev, tempUserMsg])` (`L606`) dan `supabase.from('chat_messages').insert(...)` (`L615`) yang masih berlangsung.
  3. Di dalam `fetchMessages(sid)` (`L413-454`), `setIsLoadingMessages(true)` dan `setMessages(data)` (`L439`) tidak mengecek apakah `sid` baru saja dibuat secara lokal atau apakah request DB masih berlangsung — sehingga respons `SELECT` kosong menimpa pesan pertama di UI (*race condition*).
  4. Selain itu, `fetchMessages` tidak memiliki guard urutan (*request sequence counter* / `AbortController`): jika pengguna berpindah cepat dari Sesi A ke Sesi B di laci Riwayat, respons Sesi A yang lebih lambat dapat menimpa layar Sesi B.
- **Rekomendasi Perbaikan:** Gunakan `skipNextFetchSessionRef` untuk `sessionId` yang baru dibuat oleh `handleSendMessage`, serta pasang *monotonic request counter* pada `fetchMessages` agar respons basi dibuang.

#### `[CHAT-02]` Penghapusan UU PDP Tidak Lengkap (Invarian 4), Silent DB Failures & Sources Hilang Saat Reload
- **Bukti:** [`src/pages/app/ChatbotPage.tsx:287-293`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L287-L293), [`L337-360`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L337-L360), [`L532-544`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L532-L544), [`L577-580`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L577-L580), [`L615-619`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L615-L619), [`L676-690`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L676-L690).
- **Akar Masalah:**
  1. `handleSetMemoryConsent(false)` (`L287-293`) menghapus `user_clinical_memories` **dan** `chat_session_summaries`, namun `handleClearAllMemories` (`L337-346`) **hanya** menghapus `user_clinical_memories` sehingga ringkasan sesi lama tertinggal di database (*partial Right to be Forgotten*, melanggar semangat Invarian 4 / UU PDP).
  2. `handleClearAllMemories` (`L339`) dan `handleResetCurrentSession` (`L351`) memakai dialog native `window.confirm(...)` yang memblokir thread UI serta tampil buruk di WebView Capacitor Android.
  3. `handleResetCurrentSession` (`L353`), `handleDeleteSession` (`L535-536`), serta seluruh query `insert` `chat_messages` (`L577`, `L615`, `L685`) **tidak memeriksa `{ error }`** dari Supabase PostgREST. `handleDeleteSession` dan `handleResetCurrentSession` juga tidak membersihkan baris `chat_session_summaries` milik sesi tersebut dan tidak menyertakan `.eq('user_id', user.id)` sebagai *defense-in-depth*.
  4. `lastSources` (`L141`, `L676-682`) disimpan hanya di state komponen halaman, bukan di dalam `chat_messages.metadata` atau terikat per pesan, sehingga daftar referensi web hilang total saat halaman di-refresh atau pindah sesi.
- **Rekomendasi Perbaikan:** Samakan pembersihan `user_clinical_memories` + `chat_session_summaries` (untuk semua atau sesi spesifik) beserta verifikasi `{ error }` + UI toast/error banner, ganti `window.confirm` dengan modal konfirmasi berbasis `<BottomSheet />`, dan simpan `sources` (tervalidasi URL) ke `metadata.sources` pesan asisten agar persisten lintas sesi.

#### `[CHAT-03]` Kebocoran Cache In-Memory Pasca Hapus Scan & Pergantian Akun (Melanggar Invarian 12)
- **Bukti:** [`src/components/chat/ChatAttachmentSlot.tsx:33-34`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatAttachmentSlot.tsx#L33-L34), [`L48-89`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatAttachmentSlot.tsx#L48-L89), [`L197-238`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatAttachmentSlot.tsx#L197-L238) vs [`src/store/authStore.ts:10-41`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/store/authStore.ts#L10-L41).
- **Akar Masalah:**
  1. `faceScanCache` (`L33`) dan `ingredientScanCache` (`L34`) berbentuk singleton `Map<string, ...>` di level modul JavaScript yang **tidak pernah dibersihkan** oleh [`clearClientSessionArtifacts()`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/store/authStore.ts#L10-L41) saat pengguna logout / berpindah akun.
  2. Cache tersebut juga **tidak diinvalidasi** ketika pengguna menghapus suatu *face scan* atau *ingredient scan* di halaman Riwayat Scan / Privacy Center dalam sesi browser yang sama — akibatnya kartu chat di `/chatbot` masih memunculkan data scan yang sudah dihapus alih-alih berubah menjadi fallback *unavailable* (`"Data Tidak Tersedia"`), melanggar **Invarian 12**.
- **Rekomendasi Perbaikan:** Ekstrak ke `src/lib/chatAttachmentCache.ts` dengan API `invalidateFaceScanCache(id?)`, `invalidateIngredientScanCache(id?)`, dan `clearAllChatAttachmentCaches()`; panggil `clearAllChatAttachmentCaches()` dari `clearClientSessionArtifacts()` saat logout dan panggil invalidasi spesifik saat penghapusan scan (juga dapat disinkronkan saat halaman/tab fokus).

#### `[CHAT-04]` Pengecekan Tier PRO Salah (`slug === 'premium'` Saja Tanpa Cek Expiry)
- **Bukti:** [`src/pages/app/ChatbotPage.tsx:647`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L647) & temuan sibling [`supabase/functions/invoke-ai/index.ts:64`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts#L64) vs sumber kebenaran [`src/utils/subscriptionHelpers.ts:20-32`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/utils/subscriptionHelpers.ts#L20-L32).
- **Akar Masalah:**
  - `ChatbotPage.tsx:647` menulis `const isProUser = (subscription as any)?.subscription_tiers?.slug === 'premium'`. Pengecekan ini mengabaikan field datar `subscription.tier_slug`, mengabaikan slug `'pro'`, dan **tidak mengecek apakah langganan masih aktif / belum kedaluwarsa** (`isSubscriptionExpired`), padahal `isActivePremium(subscription)` sudah tersedia di `src/utils/subscriptionHelpers.ts:20-32`.
  - Di backend (`supabase/functions/invoke-ai/index.ts:64`), pengecekan serupa (`subscription?.tier_slug === 'premium' || (subscription as any)?.subscription_tiers?.slug === 'premium'`) juga belum mencakup `'pro'`.
- **Rekomendasi Perbaikan:** Gunakan `isActivePremium(subscription)` di frontend (`Batch 4A-1`) dan perluas pengecekan `['premium', 'pro']` (case-insensitive) di `invoke-ai/index.ts:64` (`Batch 4A-2`).

---

### 🟠 P1 — High Priority (Kepatuhan Regulasi, Visual CSS, A11y, Keamanan Link & Streaming)

#### `[CHAT-05]` Klaim Mutlak Terlarang Melanggar Invarian 13 / PerBPOM No. 3/2022 (`IngredientScanDetailModal`)
- **Bukti:** [`src/components/scans/IngredientScanDetailModal.tsx:140-142`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientScanDetailModal.tsx#L140-L142), [`L18`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientScanDetailModal.tsx#L18), [`L262`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/IngredientScanDetailModal.tsx#L262).
- **Detail:**
  - Baris `L140-142` menampilkan string **`'Formula Terverifikasi Aman & Minim Risiko Iritasi'`** saat `isSafe === true`. Ini secara langsung melanggar **Invarian 13** (*Dilarang mencantumkan klaim mutlak seperti `"Formula Aman"` berdasarkan PerBPOM No. 3/2022; gunakan band kualitatif yang defensible*).
  - Sekaligus terdapat unused import `Badge` (`L18` — menyumbang warning lint), fallback warna hex `#64748b` (`L262`), serta `11` atribut `style={{ ... }}` statis (`L129, 139, 145, 176, 185, 236, 262, 266, 286, 311, 328`).
- **Perbaikan:** Ubah label menjadi `'Skor Keamanan Formula: Sangat Baik — Profil Risiko Rendah'` (atau selaraskan dengan `isVerySafe`), hapus unused `Badge`, pindahkan gaya inline ke `.cluv-*`, dan pecah modul breakdown agar `≤ 300` baris.

#### `[CHAT-06]` Class Tailwind Non-Eksisten di `ChatbotPage.tsx`, Pelanggaran Cluv Doctrine #4 & Dead Attach Button
- **Bukti:** [`package.json:19-40`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/package.json#L19-L40), [`ChatbotPage.tsx:778, 853-1075, 902, 1063, 1182, 1280, 1305`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L853-L980), [`FaceScanDetailModal.tsx:92, 129-255`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/scans/FaceScanDetailModal.tsx#L92).
- **Detail:**
  1. Proyek ini **tidak menginstal `tailwindcss`** (`package.json:19-40`), namun `ChatbotPage.tsx` memakai puluhan utilitas Tailwind mati (`flex`, `items-center`, `gap-2`, `gap-2.5`, `justify-between`, `text-teal-600`, `text-slate-600`, `text-slate-400`, `text-rose-600`, `text-xs`, `text-sm`, `p-6`, `py-8`, `mb-2`, `mb-3`, `my-6`, `mx-auto`, `border-dashed`, `rounded-xl`, `bg-slate-50`, `w-4 h-4`, `animate-spin`, `shrink-0`, `inline`, `mr-1`, `accent-teal-600`) sehingga modal Memori/Riwayat, spinner loading, dan empty state tidak ter-styling semestinya!
  2. Terdapat 4 inline style di `ChatbotPage.tsx:778, 902, 1063, 1182`.
  3. Di `ChatbotPage.tsx:1280`, `<button type="button" className="cluv-chat-attach-btn" title="Lampirkan foto (segera hadir)">` aktif secara interaktif tanpa `onClick` maupun `disabled` (tombol mati).
  4. `FaceScanDetailModal.tsx:92` memakai `cluv-card cluv-p-4` (melanggar *Cluv Doctrine #4*: dilarang menimpa padding `.cluv-card` dengan `cluv-p-*`) dan menyisakan 9 inline `style={{ ... }}` (`L129-255`).

#### `[CHAT-07]` Unvalidated External URL di Sources, Stale Closure Listener, Timer Tanpa Cleanup & Celah A11y
- **Bukti:** [`ChatbotPage.tsx:496-515`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L496-L515), [`L693-695`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L693-L695), [`L754, 763, 944, 974, 1019-1036`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L1019-L1036), [`L1199-1205`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L1199-L1205).
- **Detail:**
  1. **Keamanan URL:** `<a href={src.url}>` (`L1199-1205`) tidak memvalidasi protokol URL menggunakan `new URL(...)` — jika API search mengembalikan skema berbahaya (`javascript:` / `data:`), tautan tetap dapat diklik. Wajib allowlist `https:` / `http:` saja (serupa pola `FormattedMarkdown.tsx` di Batch 3B-1).
  2. **Stale Closure:** `useEffect` (`L496-515`) memanggil `handleCreateNewChat()` pada event `'cluv:chatbot-new'`, namun array dependensi hanya `[fetchClinicalMemories]` (`L515`), berisiko menangkap closure `user` atau `sessions` lama.
  3. **Timer Leak:** `setTimeout(() => fetchClinicalMemories(), 1500)` (`L693-695`) tidak dibersihkan pada unmount.
  4. **Aksesibilitas (Vercel Web Interface Guidelines / WCAG):** Item sesi `<div onClick={...}>` (`L1019-1036`) tidak mendukung navigasi keyboard (`role="button"`, `tabIndex={0}`, `onKeyDown` `Enter`/`Space`), dan tombol di `L754, 763, 944, 974, 1029` belum menyertakan `type="button"`.

#### `[CHAT-08]` God-Files Melebihi Batas Modular `≤ 300` Baris
- **Bukti:** `ChatbotPage.tsx` (**1,332 baris**), `ChatAttachmentSlot.tsx` (**411 baris**), `IngredientScanDetailModal.tsx` (**336 baris**).
- **Peta Pemecahan Modular yang Diusulkan (Batch 4A-1, seluruh file target `≤ 250` baris):**
  - `ChatbotPage.tsx` (`~200` baris) → komposer utama tipis.
  - `src/pages/app/chatbotTypes.ts` (`~90` baris) → interface `Message`, `Session`, `ClinicalMemory`, `ChatSource`, `parseMessageAction`, `getTrivialGreetingReply`, `toSafeExternalHref`.
  - `src/hooks/useChatbotSession.ts` (`~250` baris) → state sesi, stale-safe `fetchMessages`, `createNewSession`, memory & scan consent handlers, UU PDP full delete, cleanup timer & event listener.
  - `src/components/chat/ChatMessageList.tsx` (`~230` baris) → welcome screen, bubble loop (`FormattedMarkdown`), CTA, attachments, paywall card, per-message `sources` accordion, dan thinking slot.
  - `src/components/chat/ChatModals.tsx` (`~240` baris) → Memory & Privacy Drawer (Cluv murni), History Drawer (a11y penuh), dan `<BottomSheet />` ConfirmModal (pengganti `window.confirm`).
  - `src/lib/chatAttachmentCache.ts` (`~45` baris) + `src/components/chat/InChatFaceCard.tsx` (`~145` baris) + `src/components/chat/InChatIngredientCard.tsx` (`~155` baris) + `src/components/chat/ChatAttachmentSlot.tsx` (`~45` baris).
  - `src/components/scans/IngredientBreakdownPanel.tsx` (`~155` baris) + `src/components/scans/IngredientScanDetailModal.tsx` (`~195` baris).

#### `[CHAT-09]` Indikator Progress AI Statis Hardcode & Non-Streaming `invoke-ai`
- **Bukti:** [`ChatbotPage.tsx:1221-1239`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L1221-L1239), [`useInvokeAI.ts:110-137`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/hooks/useInvokeAI.ts#L110-L137), [`invoke-ai/index.ts:134-200`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts#L134-L200).
- **Detail:** UI saat ini hanya menampilkan animasi 3 titik + teks statis `"Sedang menganalisis..."` selama menunggu respons JSON monolitik dari `invoke-ai`. Padahal backend sudah menjalankan serangkaian tahap nyata secara berurutan (`promptBuilder.ts`, `chatbotContext.ts`, `clinicalRules.ts`, `searchProvider.ts`, dan pemanggilan provider LLM). Lihat **Bagian 3** di bawah untuk cetak biru lengkap arsitektur **Live SSE Stage Progress & Token Streaming**.

#### `[CHAT-10]` Tautan Legacy `/pricing`, Cast `any` Berlebih & Suppressor ESLint
- **Bukti:** [`ChatbotPage.tsx:141, 291, 700, 1115, 1265`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/app/ChatbotPage.tsx#L700).
- **Detail:** Baris `L700`, `L1115`, dan `L1265` masih mengarah ke `/pricing` (kanonikal: `/paket`), `L291` menggunakan `(supabase.from as any)('chat_session_summaries')` yang tidak lagi diperlukan karena tabel sudah masuk tipe skema, dan `L141` menyembunyikan lint dengan `// eslint-disable-line`.

---

## 3. Cetak Biru Arsitektur: Live SSE Stage Progress & Token Streaming (`[CHAT-09]`)

Desain ini menggantikan `"Sedang menganalisis..."` hardcode dengan dua lapisan *real-time* yang bekerja di atas **satu koneksi Server-Sent Events (SSE)** dari Supabase Edge Function `invoke-ai`:

1. **Lapisan 1 — Live Backend Stage Events (`$0` biaya token tambahan):** Pancaran status nyata dari orkestrator server (`invoke-ai`) saat menyusun konteks, mengecek bahan & aturan klinis, melakukan pencarian web ter-sanitasi, hingga memanggil model AI. Ini adalah mekanisme standar industri (serupa ChatGPT/Gemini/Perplexity — **bukan** menyiarkan teks *Chain-of-Thought* mentah internal model demi menjaga kepatuhan Invarian 19 & prompt security).
2. **Lapisan 2 — Live Token Streaming (`delta`):** Menyalurkan token teks jawaban secara bertahap langsung ke bubble chatbot saat model mengetik, disertai tombol **Hentikan / Stop** (`AbortController`).

### 3.1 Referensi Resmi Terverifikasi
- **Supabase Edge Functions SSE:** Mendukung `new Response(stream, { headers })` berbasis Web Streams API `ReadableStream` dengan `'Content-Type': 'text/event-stream; charset=utf-8'`, `'Cache-Control': 'no-cache, no-transform'`, `'Connection': 'keep-alive'`, `'X-Accel-Buffering': 'no'`, plus header CORS dinamis `getCorsHeaders(req)` (terverifikasi via Context7 `/supabase/supabase`).
- **Google Gemini REST Streaming:** `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse` menggunakan header autentikasi `'x-goog-api-key': apiKey` — tidak menaruh API key di URL query string (terverifikasi via `gemini-api-reference/generate-content/stream-generate-content.md`). Payload SSE mengembalikan frame `data: { ...candidates...usageMetadata... }` berturut-turut.
- **Groq & Anthropic Claude Streaming:**
  - Groq: `POST https://api.groq.com/openai/v1/chat/completions` dengan `{ stream: true, stream_options: { include_usage: true } }`.
  - Anthropic Claude: `POST https://api.anthropic.com/v1/messages` dengan `{ stream: true }`; **hanya** memancarkan delta blok tipe `text_delta` dan menyaring blok `thinking_delta` agar internal reasoning tidak bocor ke pengguna.

### 3.2 Kontrak Dual-Mode & Backward Compatibility (`HTTP 402 / 409`)

Agar `face_validation`, `face_analysis`, `ingredient_scan`, serta klien lama **100% tidak terganggu**:
- Mode SSE **hanya aktif** jika `feature_slug === 'chatbot'` **DAN** payload request menyertakan `stream: true` (ditambah `VALIDATED` di `validation.ts`).
- **Pra-Kondisi Pre-Stream (Tetap JSON HTTP Biasa):**
  Seluruh gerbang sebelum stream — Auth (`401`), Validasi Payload (`400`), Rate Limit (`429`), **Pemotongan Kuota/Kredit (`deductUsage` → `402 INSUFFICIENT_CREDITS` / `409 DUPLICATE`)**, dan Vault API Key (`503`) — dieksekusi **SEBELUM** `ReadableStream` dibuka.
  - Konsekuensi kritis: Ketika pengguna Free kehabisan Credit dan `use_coins === false`, `invoke-ai` tetap mengembalikan JSON HTTP `402` biasa sehingga alur `CoinConfirmModal` di frontend bekerja identik tanpa harus membongkar stream!

### 3.3 Protokol Event SSE & Pemetaan Tahap Nyata

```
[Client POST invoke-ai { feature_slug: "chatbot", stream: true }]
   │
   ├── Pre-Stream Gates: Auth (401) -> Validate (400) -> RateLimit (429) -> Deduct (402/409) -> Vault Key (503)
   │
   ▼ HTTP 200 OK (Content-Type: text/event-stream; charset=utf-8)
   ├── event: stage  data: {"step":"context","status":"running","label":"Membaca profil kulit & memori sesi..."}
   ├── event: stage  data: {"step":"ingredients","status":"running","label":"Mencocokkan database bahan aktif Skincluv..."}
   ├── event: stage  data: {"step":"scan_history","status":"running","label":"Memeriksa riwayat pemetaan wajah & produk..."}
   ├── event: stage  data: {"step":"clinical_rules","status":"running","label":"Memvalidasi aturan interaksi bahan & kondisi kulit..."}
   ├── event: stage  data: {"step":"web_search","status":"running","label":"Mencari referensi skincare: \"<sanitizedQuery>\"..."}   <-- HANYA jika PRO + needsWebSearch()!
   ├── event: stage  data: {"step":"web_search","status":"done","label":"Menemukan 3 referensi tepercaya","detail":{"count":3}}
   ├── event: stage  data: {"step":"generating","status":"running","label":"Menyusun jawaban untukmu..."}
   ├── event: delta  data: {"text":"Halo! Untuk kulit kombinasi..."}   (berulang tiap token chunk, melewati tail-filter tag kontrol)
   ├── event: done   data: {"content":"...","action":null,"actions":[...],"metadata":{...},"sources":[...],"deduct_mode":"quota","tokens_used":412}
   └── (atau jika gagal) event: error data: AIErrorDTO   <-- setelah rollbackDeduction() & insert ai_request_logs(status:'error')
```

**Penjagaan Invarian Wajib di Alur SSE:**
1. **Privasi Query Web Search (Invarian 5):** Label/detail tahap `web_search` wajib memakai hasil `buildSearchQuery()` yang **sudah dibersihkan** dari kata ganti orang pertama/nama pribadi — dilarang keras menampilkan teks mentah chat user pada indikator progres.
2. **Stream-Safe Control-Tag Filter (`[ACTION:...]` & `[INTENT:...]`):** Karena `invoke-ai` memakai tag penutup seperti `[ACTION:FACE_SCAN]` atau `[INTENT:SHOW_LATEST_FACE_SCAN]` di akhir teks AI untuk memicu tombol CTA & kartu scan, parser streaming server menahan sementara buffer ekor sepanjang maksimal ~48 karakter whenever menemui `[` yang belum berpasangan `]`. Saat ketemu `[` ... `]` teridentifikasi sebagai `[ACTION:` atau `[INTENT:`, tag ditahan agar tidak pernah berkedip di layar pengguna dan diserahkan sepenuhnya ke `resolveChatbotAttachments()` pada event `done`. Jika bukan tag kontrol, buffer segera dilepas.
3. **Resilience Failover Pra-Token Pertama:** Pada `callGeminiStream`, jika model pertama (`gemini-3.5-flash`) mengembalikan `429`/`503` **sebelum** satu pun chunk `delta` dikirim ke client, server otomatis failover ke `FLASH_FALLBACKS` secara transparan (identik dengan `callGemini`). Setelah token pertama dikirim ke pengguna, kegagalan tengah-jalan langsung memicu handler error.
4. **Kebijakan Rollback & Anti-Abuse Tombol Stop (`AbortController`):**
   - Jika provider gagal/timeout (belum selesai menghasilkan jawaban yang sah), backend wajib mengeksekusi `rollbackDeduction(...)` dan mencatat `ai_request_logs (status: 'error')` lalu mengirim `event: error`.
   - Jika pengguna mengklik **Batalkan / Stop** secara manual dari UI (`req.signal` abort): backend segera memutuskan `fetch` upstream ke Gemini/Groq/Claude agar tidak memboroskan biaya token output, **namun jika token `delta` sudah mulai terkirim (`hasEmittedDelta === true`)**, kredit/kuota **tidak di-rollback** (mencegah eksploitasi membaca 95% jawaban lalu membatalkan agar kredit utuh).

### 3.4 Antarmuka Frontend (`useChatStream` + `ChatThinkingTimeline`)
- **Hook baru `src/hooks/useChatStream.ts` (`≤ 220` baris):** Mengirim `fetch(\`${VITE_SUPABASE_URL}/functions/v1/invoke-ai\`)` dengan header `Authorization` + `apikey`, menangani HTTP non-OK JSON (`402` → buka `CoinConfirmModal` lalu retry `use_coins: true`), membaca `response.body.getReader()` + `TextDecoder` dengan parser frame SSE `event:` / `data:`, memperbarui state `activeStages[]` & `streamingText`, serta mengekspos `abortStream()`.
- **Komponen baru `src/components/chat/ChatThinkingTimeline.tsx` (`≤ 130` baris):** Dibangun murni dengan `.cluv-chat-thinking-*` CSS tokens (`var(--cluv-teal)`, spinner halus, check icon) yang tampil di atas bubble bot saat berlangsung, dan dapat di-collapse otomatis menjadi ringkasan singkat (mis. *"Selesai memeriksa 3 sumber & profil kulit · 4 langkah"*) setelah jawaban tuntas.
- **Sinkronisasi Kontrak API:** Menambahkan dokumentasi mode streaming SSE ke `docs/contract/api-specs.md` pada Batch 4A-2.

---

## 4. Rencana Eksekusi Bertahap (*Phase-Gating* — Rekomendasi `/role-asisten`)

Agar setiap perubahan kecil, aman, mudah diuji, dan tidak melampaui batas konteks, eksekusi dipecah menjadi **2 Batch Terpisah**:

| Batch | Peran Pelaksana | Cakupan Temuan & Target File Utama | Kriteria Lulus (`DoD`) |
| :--- | :--- | :--- | :--- |
| **Batch 4A-1** *(Frontend Hardening & Modular Split)* | `role-frontend` | **9 Temuan:** `[CHAT-01]` s/d `[CHAT-08]` & `[CHAT-10]`. Pecah `ChatbotPage.tsx`, `ChatAttachmentSlot.tsx`, `IngredientScanDetailModal.tsx` ke modul `≤ 300` baris; perbaiki navigation race, UU PDP full delete, cache invalidation (Invarian 12), cek `isActivePremium`, PerBPOM Invarian 13, hapus Tailwind mati ke Cluv CSS, validasi `https:` URL, a11y & `/paket`. | Seluruh berkas `≤ 300` baris; `npm run lint` (`0` error, `0` warning baru); `npm run build` (`tsc -b && vite build`) Exit `0`; diff allowlist bersih + `CHANGELOG.md` terupdate. |
| **Batch 4A-2** *(Live SSE Progress & Token Streaming)* | `role-backend` + `role-frontend` | **1 Temuan + Sibling Tier:** `[CHAT-09]` end-to-end (`_shared/geminiStream.ts`, `_shared/aiStreamProviders.ts`, `invoke-ai/chatStreamExecution.ts`, `invoke-ai/index.ts` termasuk fix `['premium','pro']`, `docs/contract/api-specs.md`, `src/hooks/useChatStream.ts`, `src/components/chat/ChatThinkingTimeline.tsx`, `ChatComposer.tsx` Stop button). | Seluruh berkas `≤ 300` baris; dual-mode JSON vs SSE terverifikasi statis; `npm run lint && npm run build` Exit `0`; `docs/contract/api-specs.md` & `CHANGELOG.md` terupdate. |

---

## 5. Batas Verifikasi Jujur (*Epistemic Honesty*)

1. **Verifikasi Statis:** Seluruh temuan baris, simbol, serta kesenjangan dependensi (`package.json` tanpa Tailwind) diperoleh langsung dari pembacaan berkas sumber pada sesi ini, dan protokol SSE diverifikasi terhadap dokumentasi resmi Context7 (`/supabase/supabase`) serta Gemini REST API Docs (`streamGenerateContent?alt=sse`).
2. **Belum Terverifikasi di Runtime:** Worktree ini tidak memiliki `.env.local` maupun CLI lokal `deno` / `supabase`. Oleh karena itu eksekusi runtime *end-to-end* (streaming token SSE melalui gateway Supabase produksi, penanganan UI `CoinConfirmModal` setelah `402` → `stream: true`, serta pengukuran latensi jaringan aktual) bersifat **belum terverifikasi di runtime** sampai kode Batch 4A-2 di-deploy dan diuji secara langsung pada lingkungan Supabase dev/staging.
