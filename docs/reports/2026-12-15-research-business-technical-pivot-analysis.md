# Laporan Riset & Evaluasi Bisnis–Teknis (v2.0): Transformasi Skincluv & Skinsistant AI

- **Tanggal Verifikasi Riset:** 2026-12-15 *(Revisi v2.0 — Peta Gemini 4 vs Flash-Lite, Audit Burn-Rate Misi Glow, Simulasi Laba/Rugi 3 Skenario, Subdomain `admin.skincluv.com`, Skema MVP Rp 0/Bulan, & 5 Blind Spot Skeptis)*
- **Peran Penyusun:** `role-asisten` & `role-research` (*Read-Only* — `0` file kode produksi diubah)
- **Basis Kode Terverifikasi:** Commit lokal `861f78e` (`HEAD`), `48/48` unit test lulus
- **Tujuan Dokumen:** Bahan rapat resmi *Co-Founder* untuk menyelaraskan rancangan awal (Januari 2026) dengan realitas teknis, harga model AI terkini, keamanan sistem, dan hitungan bisnis pasar Indonesia per Desember 2026 sebelum memulai fase implementasi berikutnya.

---

## Ringkasan Eksekutif (Untuk Rapat Co-Founder)

1. **Jangan tulis ulang dari nol:** Pondasi autentikasi, privasi UU PDP, `99` migrasi DB + RPC atomik, serta struktur UI modular (`48/48` tes lulus) sudah matang. Mengulang dari nol hanya menunda rilis 2–4 bulan tanpa nilai tambah bagi pembeli.
2. **Wajib ubah fokus ke "Skinsistant-First":** User bisa bertanya ke ChatGPT/Gemini secara gratis kapan saja. Nilai pembeda Skincluv ada pada **1 pintu konsultasi interaktif** yang menyimpan memori kulit 28 hari, mengunci keamanan kombinasi bahan lewat DB deterministik, menampilkan jejak pencarian web nyata, dan mengeluarkan visual *Skincare Artifacts* (bukan tembok teks).
3. **Wajib tambal 3 kebocoran finansial sebelum publikasi:**
   - **Model AI usang & salah benchmark:** `gemini-2.5-flash` dan `gemini-3.5-flash` sudah *deprecated* (yang otomatis dirutekan ke `3.6-flash` berbiaya 5x lipat benchmark `aiPricing.ts` per 1 Jan 2027).
   - **Lubang kuota flat `500` panggilan:** Paket Pro Rp 49.000 flat dapat merugi hingga **-Rp 112.500 per power user**; ditambah potongan VA Bank Rp 4.250–Rp 5.500 bisa memakan **17%–22%** paket termurah.
   - **Bug "Infinite Credit Glitch" di Misi Glow:** Saat ini user gratis bisa *farming* **>300–400 Credits/bulan** bahkan menghasilkan profit kredit dari chat harian (`+2` reward untuk `1` biaya), yang sanggup menguras modal AI Rp 100.000 dalam hitungan hari jika langsung dibuka ke publik.
4. **Jalan paling sehat untuk MVP adalah Biaya Tetap Rp 0 / Bulan:** Jalankan development di **Supabase Local (Docker)**, uji beta di **1 Supabase Free Tier** + **Cloudflare Pages** + **Google AI Studio Tier 1** (*Spend Cap Rp 85.000–Rp 100.000* + *5.000 Search gratis/bulan*), dengan monetisasi **Affiliate Skincare + Top-Up AI Credits (QRIS)** sejak Hari ke-1.

---

## Bagian 1 — Realita Pasar Skincare, "Skinsistant-First", & 4 Moat Produk

### 1.1 Data Pasar Skincare Indonesia *(Diverifikasi 2026-12-15)*
*(Sumber: Cube Asia, Market Research Indonesia, Vyansa Intelligence, Statista, BPOM Tracking)*
- **Skala Pasar:** Industri *Beauty & Personal Care* Indonesia bernilai sekitar **$9,74 miliar – $10,55 miliar**, dengan **skincare** menjadi segmen terbesar (**~$3,07 miliar – $3,14 miliar**, CAGR **4,3%–5,6%**, bahkan **5,5%–7%** di kanal online).
- **Pergeseran Belanja Online:** Transaksi kecantikan di e-commerce utama (Shopee, TikTok Shop, Lazada) telah melampaui **Rp 137 triliun**, didorong kuat oleh *live/video commerce* dan gelombang brand lokal terjangkau (lebih dari 90% pendapatan berasal dari segmen *mass/masstige* dengan >1.300–1.500 industri kosmetik terdaftar di BPOM).
- **Masalah Nyata Pembeli Lokal:** Takut salah beli (*boncos*), takut kulit *breakout* akibat produk viral TikTok, takut merkuri/hidrokuinon tanpa NIE BPOM, serta bingung menggabung bahan aktif (Retinol, AHA/BHA, Niacinamide, Vitamin C).

### 1.2 Penjelasan Sederhana: Apa Maksudnya "Skinsistant-First"?
Bayangkan perbedaan desain berikut untuk non-teknis:
- **Alur Sekarang (Model Ruko 3 Pintu Terpisah):** User yang baru masuk bingung karena fitur dipecah ke 3 ruangan berbeda — mau cek wajah masuk menu *Scan Wajah*, mau cek kemasan keluar dulu masuk *Scan Komposisi*, lalu mau konsultasi pindah lagi ke *Skinsistant AI*.
- **Alur Baru "Skinsistant-First" (1 Ruang Utama ala ChatGPT / Claude versi Skincare):** Begitu login, halaman utama user adalah ruang konsultasi **Skinsistant AI**. Di satu layar yang sama:
  - User mengetik pertanyaan atau curhat masalah kulit → muncul progres nyata (*"Mencari referensi..."*, *"Mengecek profil kulitmu..."*) diikuti **kartu visual/tabel interaktif**.
  - User memotret/mengunggah **foto kemasan skincare** langsung di kotak chat → sistem mengekstrak INCI dan langsung menampilkan kartu skor keamanan formula & bentrok bahan di dalam chat.
  - User mengetuk **"Cek Kondisi Wajah"** di kotak chat → scan wajah berjalan lalu kartu ringkasan skor muncul di chat dan langsung bisa ditanya lanjutannya (*"Jadi serum mana yang perlu dihentikan dulu?"*).
- Halaman *Riwayat*, *Profil Kulit*, dan *Paket* tetap ada di sidebar sebagai arsip pribadi. Ini adalah terjemahan paling tepat dari visi rekan bisnis Anda.

### 1.3 Kritik Skeptis Industri & 4 *Moat* (Anti-*ChatGPT Wrapper*)
Aplikasi AI skincare sering gagal karena **Novelty Trap** (user hanya penasaran cek wajah di Hari ke-1, lalu pergi karena kulit baru berganti siklus tiap ~28–40 hari) dan **Subscription Remorse** (malas bayar langganan bulanan untuk fitur yang jarang dipakai). Skincluv hanya mampu bersaing dengan ChatGPT/Gemini gratis jika 4 keunggulan berikut bekerja menyatu:
1. **Memori Kulit Persisten (Siklus 28 Hari):** Menyimpan tipe kulit, alergi, daftar produk yang sedang dipakai, dan progres pemindaian lintas minggu dengan kendali izin UU PDP.
2. **Aturan Kontraindikasi Deterministik (`clinical_condition_rules` & `ingredient_interactions`):** Larangan bahan berbahaya/bentrok dikunci langsung dari database terverifikasi sebelum LLM menjawab, bukan tebakan bebas AI.
3. **Interactive Skincare Artifacts:** Mengubah data rumit menjadi komponen visual terstruktur di dalam chat (bukan dinding paragraf panjang).
4. **Katalog Lokal BPOM + Jalur Affiliate (*Mirror-to-Cart*):** Rekomendasi langsung terhubung ke produk nyata di Indonesia beserta tautan belanja resmi sehingga monetisasi berjalan meski user tidak membeli paket berbayar.

---

## Bagian 2 — Blueprint Teknis Skinsistant AI 2.0

### 2.1 Kondisi Kode Saat Ini *(Audit Faktual Repo)*
- **Live SSE Progress Sudah Nyata:** [`ChatThinkingTimeline.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatThinkingTimeline.tsx#L13-L69) + [`chatStreamExecution.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatStreamExecution.ts#L1-L80) sudah mengalirkan tahapan SSE nyata (`context` → `ingredients` → `scan_history` → `web_search` → `generating`), **tidak lagi hardcode**.
- **RAG Bahan Aktif Aktif:** [`chatbotContext.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatbotContext.ts#L42-L101) sudah mencocokkan tabel `skincare_ingredients` terverifikasi sebelum LLM menyusun jawaban.
- **Kartu Visual Chat Awal:** [`InChatFaceCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatFaceCard.tsx) dan [`InChatIngredientCard.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/InChatIngredientCard.tsx) via [`attachments.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/attachments.ts#L48-L80) sudah merender kartu ringkasan bebas foto biometrik asli.

### 2.2 Lima Celah Kritis yang Membuatnya Belum Terasa Seperti Claude/Gemini
1. **Web Search Terkunci Hanya untuk `isPro`:** Di [`promptBuilder.ts:212`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts#L212), hanya pengguna Pro yang mendapat pencarian internet dan masih bergantung pada setup provider terpisah (Tavily/Brave).
2. **`thinking_budget: 0` Mematikan Ringkasan Penalaran:** Di [`Migration 088:64`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000088_switch_all_models_to_gemini_and_clear_seed_correlations.sql#L64), parameter berpikir chatbot dipaksa nol sehingga tidak ada narasi penalaran dinamis saat pertanyaan kompleks.
3. **Kartu Visual Baru Pasif (`SHOW_LATEST_*`):** Baru memanggil ulang hasil scan terakhir, belum bisa menghasilkan tabel jadwal, perbandingan produk, atau matriks bentrok bahan dari obrolan baru.
4. **Pengalaman Masih Terpisah Menu:** Composer chat belum menerima foto wajah/kemasan secara langsung dalam satu alur.
5. **UI Menyembunyikan Detail Web Search:** Di [`ChatThinkingTimeline.tsx:60`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/chat/ChatThinkingTimeline.tsx#L60), detail kueri `web_search` sengaja disembunyikan (`stage.step !== 'web_search'`) dan belum ada tautan sumber klik-able di badan jawaban.

### 2.3 Rencana Upgrade Skinsistant 2.0 (Realistis & Aman)
1. **Gemini Native Google Search Grounding + Sanitasi PII:** Aktifkan Grounding bawaan Google (kuota **5.000 request gratis/bulan** pada Paid Tier Gemini 3+, sudah mencakup model 3.5+ dan Gemini 4) sambil tetap menyaring nama/kata ganti pribadi sesuai Invarian 5, lalu tampilkan kueri pencarian & chip sumber `url_citation` yang dapat diklik.
2. **`thinking_summaries` Selektif:** Aktifkan ringkasan berpikir hanya saat user menanyakan perbandingan produk multi-bahan atau evaluasi rutinitas kompleks (bukan untuk sapaan singkat), demi menjaga kecepatan dan biaya token.
3. **4 Interactive Skincare Artifacts (JSON Tervalidasi, Anti-XSS):** LLM hanya mengeluarkan data JSON ber-schema ketat yang dirender komponen React Cluv Framework:
   - *AM/PM Routine Card* (jadwal Pagi/Malam + tombol simpan rutinitas);
   - *Layering Conflict Matrix* (status *Aman Digabung* / *Pisahkan Jam* / *Hindari* berbasis tabel `ingredient_interactions`);
   - *Product Comparison Card* (perbandingan 2–3 produk BPOM + estimasi harga + tautan Affiliate);
   - *28-Day Skin & MCID Trend Card* (grafik tren + penjagaan ambang MCID `< 5` poin / `< 7` hari).
4. **Unified Multimodal Composer:** Tombol kamera/unggah foto di kotak chat Skinsistant langsung merutekan ke validasi wajah atau OCR komposisi dan memunculkan hasilnya sebagai Artifact di ruang chat yang sama.

---

## Bagian 3 — Peta Model AI Terkini (Desember 2026): Gemini 4 (`Hydrogen / Neon / Carbon`) vs `Flash-Lite`

### 3.1 Meluruskan Pertanyaan: *"Bukannya Flash Sudah Diganti Hydrogen, Neon, dan Carbon?"*
Berdasarkan dokumentasi resmi Google Gemini API ([`choosing-a-model.md`](https://aistudio.google.com/docs/choosing-a-model) & [`pricing.md`](https://aistudio.google.com/docs/pricing), diverifikasi **2026-12-15**):
- **Yang benar-benar *deprecated*:** **`gemini-2.5-flash`** (efektif 1 Des 2026, otomatis dialihkan Google ke `gemini-3.5-flash-lite`) dan **`gemini-3.5-flash`** (otomatis dirutekan ke `gemini-3.6-flash`).
- **Yang TIDAK pensiun:** **`gemini-3.5-flash-lite`** dan **`gemini-3.1-flash-lite`** tetap dipertahankan Google di dokumentasi resmi sebagai lini **"tercepat dan paling hemat biaya untuk volume tinggi"**, sedangkan seri **Gemini 4 (`Hydrogen`, `Neon`, `Carbon`)** hadir sebagai pengganti model *reasoning & general-purpose* kelas menengah-atas!

| Keluarga / Model ID | Tarif Resmi Paid Tier *(per 1M token, 15 Des 2026)* | Privasi Data *(Dipakai Melatih AI?)* | Karakteristik & Kecocokan untuk Skincluv |
| :--- | :--- | :--- | :--- |
| **`gemini-3.1-flash-lite`** | Input **`$0.25`** / Output **`$1.50`** | Free: Ya · **Paid: Tidak** | Termurah & super cepat. **Cocok untuk `face_validation` (0 kredit)**. |
| **`gemini-3.5-flash-lite`** | Input **`$0.30`** / Output **`$2.50`** | Free: Ya · **Paid: Tidak** | **5x lebih murah input & 3x lebih murah output** dari Hydrogen; punya 5.000 Search Grounding gratis/bln. **Mesin utama paling ideal untuk MVP (`ingredient_scan`, `chatbot`, dan `face_analysis` hemat).** |
| **`gemini-4-hydrogen`** | Input **`$1.50`** / Output **`$7.50`** *(sama dengan tarif 3.6/3.8-flash per 1 Jan 2027!)* | Free: Ya · **Paid: Tidak** | Jauh lebih akurat daripada `3.8-flash` (klaim palsu >5x lebih rendah + parallel search calls). **Pilih ini — bukan 3.6/3.8 Flash — saat butuh `face_analysis` kualitas tertinggi / pengguna Pro.** |
| **`gemini-4-neon`** | Input **`$3.00`** / Output **`$15.00`** *(Paid only)* | **Paid: Tidak** | Khusus software engineering berat & sains kompleks. **Terlalu mahal & berlebihan untuk tanya-jawab skincare.** |
| **`gemini-4-carbon`** | Input **`$4.00`** / Output **`$20.00`** *(efektif 1 Des 2026, Paid only)* | **Paid: Tidak** | Khusus agen asinkron multi-jam & pembuktian formal. **Terlalu lambat dan 13x lebih mahal untuk consumer app.** |

### 3.2 Rekomendasi Model per Fitur & Status `/admin/models`
Dengan menyatukan seluruh 4 fitur pada **1 Provider (Google Gemini Tier 1)**, Anda cukup mengelola 1 API Key dan mendapat **5.000 Google Search Grounding gratis/bulan** tanpa biaya Tavily maupun Groq:

| Fitur Skincluv | Model MVP Hemat | Estimasi Biaya / Request *(Rp 16.000/USD)* | Upgrade Nanti (Saat Ada Pemasukan Pro) |
| :--- | :--- | :--- | :--- |
| **`face_validation`** *(0 kredit)* | `gemini-3.1-flash-lite` (`thinking_budget: 0`) | **~Rp 11 – Rp 20** *(`1.5k` in / `200` out)* | Tetap `gemini-3.1-flash-lite` |
| **`ingredient_scan`** *(3 kredit)* | `gemini-3.5-flash-lite` (`thinking_budget: 0`) | **~Rp 55** *(`3k` in / `1k` out)* | Tetap `gemini-3.5-flash-lite` |
| **`chatbot`** / Skinsistant *(1 kredit)* | `gemini-3.5-flash-lite` + Google Search Grounding | **~Rp 55 – Rp 70** *(`3k` in / `1k` out)* | Hybrid: `3.5-flash-lite` rutin + `gemini-4-hydrogen` mode analisis dalam |
| **`face_analysis`** *(5 kredit)* | `gemini-3.5-flash-lite` | **~Rp 97** *(`3.5k` in / `2k` out)* | **`gemini-4-hydrogen`** (**~Rp 312** / scan untuk pengguna berbayar) |

- **Status Teknis `/admin/models` Saat Ini:** Mesin backend [`invoke-ai/index.ts:72-94`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts#L72-L94) **sudah benar-benar dinamis** membaca tabel `model_configs` per `feature_id`. Namun preset UI di [`src/components/admin/models/types.ts:65-119`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/models/types.ts#L65-L119), fallback [`geminiProvider.ts:6`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiProvider.ts#L6), [`aiPricing.ts:18-45`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/aiPricing.ts#L18-L45), dan [`Migration 088`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000088_switch_all_models_to_gemini_and_clear_seed_correlations.sql#L40-L90) masih memuat model usang (`2.5-flash`, `3.5-flash`) dan tarif keliru (`$0.30/$2.50` dilabelkan pada `3.6-flash`). Semua ini wajib dibersihkan di Fase P0.
- **Penjelasan Google AI Studio (`IDR0.00 / IDR1,818,350.00`) & Aksi Wajib Pemilik Akun:**
  - Status **`Tier 1`** berarti Paid Tier sudah aktif (**input pengguna tidak dipakai melatih model AI Google** — syarat mutlak UU PDP).
  - Angka **`IDR1,818,350.00` BUKAN saldo deposit** — itu adalah *Monthly Spend Cap* (pagu maksimal tagihan bulanan default Google ~USD $100–$110).
  - **Wajib sebelum test:** Klik **`Edit spend cap`** di AI Studio (project `Skincluv Projects`), ubah ke **`IDR 85,000` atau `IDR 100,000`** untuk melindungi dana Rp 100.000 Anda (dokumentasi resmi `billing.md` mencatat adanya jeda pemrosesan ~10 menit sebelum pemblokiran penuh bekerja).

---

## Bagian 4 — Evaluasi Model Bisnis, Audit Anti-Boncos Misi Glow, & Simulasi 3 Skenario

### 4.1 Perbandingan 5 Sumber Pendapatan *(Benchmark Indonesia 2026-12-15)*

| Sumber Pendapatan | Fakta & Angka Pasar Indonesia | Keputusan Strategis |
| :--- | :--- | :--- |
| **1. Iklan Video Misi (Rewarded Ads)** | eCPM Android Rewarded Video Indonesia hanya `~$1.41–$2.52 / 1.000 tayangan` (**≈ Rp 30 per tontonan**; sumber: `ecpmbazaar.com`). AdMob juga hanya berjalan di native app (tidak jalan di web/PWA). | **TINGGALKAN.** Biaya 1x AI (`Rp 55–Rp 312`) > pendapatan iklan (`Rp 30`), merusak persepsi premium, dan tidak layak untuk web MVP. |
| **2. Affiliate Skincare (Shopee & TikTok Shop)** | TikTok Shop kategori Beauty rata-rata **`12%–18%`** (`8%–25%`); Shopee memberi komisi dasar *(dibatasi cap Rp 10.000/pesanan untuk Affiliate reguler)* + **Komisi XTRA** tanpa batas cap (`+3%` s/d belasan % dari brand Official Store). 1 pembelian serum Rp 100rb = **~Rp 9.000–Rp 15.000 komisi**. | **UTAMA SEJAK HARI KE-1.** Tidak memberatkan user karena user memang mencari produk pengganti yang cocok. |
| **3. Top-Up AI Credits Sekali Bayar (QRIS)** | Paket eceran tanpa langganan (mis. **Paket Coba Rp 15.000 = 40 Credits**, **Paket Rutin Rp 29.000 = 90 Credits**, masa aktif 90 hari). Margin kotor **>80%** dan **0% risiko rugi**. | **UTAMA MVP.** Cocok dengan kebiasaan konsumen Indonesia yang menghindari komitmen langganan bulanan di awal. |
| **4. Langganan Pro Berbobot (Subscription)** | **Pro Pass Rp 49.000/bulan** berisi **kuota berbobot `200` Credits** (bukan `500` panggilan rata!). Menutup biaya `gemini-4-hydrogen` + Search selektif dengan margin tetap aman. | **TAHAP 2 (Growth).** Buka setelah retensi mingguan Skinsistant terbukti nyata. |
| **5. Sponsored Product Placement / Endorsement** *(istilah yang sempat terlupa)* | Brand skincare BPOM membayar sewa slot bulanan (*flat fee* Rp 2–5 jt/bulan) agar produknya tampil dengan label jujur **"Disponsori / Pilihan Partner"**. Kolom DB **`listing_type: 'endorse'`** sudah tersedia di [`products/types.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/products/types.ts#L3-L18). | **TAHAP 3 (>5.000 MAU).** Brand baru mau bayar setelah ada bukti trafik; **wajib tetap tunduk filter kontraindikasi kulit** agar kepercayaan user tidak hancur. |

### 4.2 Kebijakan Gateway Tripay *(Sudah Disepakati)*
- Estimasi tarif standar Tripay *(wajib cek ulang langsung di dashboard merchant Tripay Anda)*: **QRIS** `Rp 750 + 0,7%` (~`Rp 855–Rp 953` pada nominal Rp 15k–Rp 29k); **Virtual Account Bank** `Rp 4.250–Rp 5.500`; **Minimarket** `Rp 3.500` merchant (`+Rp 3.000` kasir).
- **Aturan Final:** Jadikan **QRIS sebagai metode pembayaran utama**, dan bebankan biaya admin **VA / Minimarket ke pembeli (`fee_customer`)** atau sembunyikan VA untuk transaksi `< Rp 50.000`.

### 4.3 Temuan Kritis: Audit Anti-Boncos "Misi Glow" *(Mengapa Rencana Gratis Lama Sangat Berbahaya)*
Audit kode terhadap [`Migration 024`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000024_tiered_pricing_and_credit_system.sql#L79-L90), [`Migration 034`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000034_ai_features_dynamic_credit_cost.sql#L12-L16), dan [`Migration 053`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/migrations/20240001000053_add_chatbot_missions.sql#L4-L27) menemukan **"Infinite Credit Glitch"** aktif di database saat ini:

1. **Bug Misi Chatbot (`Migration 053`):** `daily_chatbot` memberi hadiah **`+2 Credits`** cukup dengan 1 kali chat yang biayanya hanya **`1 Credit`** → user gratis justru **untung +1 Credit bersih per hari** tanpa henti (+ `weekly_chatbot` `+5 Credits`!).
2. **Bug Misi Scan Wajah (`Migration 024`):** `daily_face_scan` memberi `+3 Credits`/hari + `weekly_3_scans` memberi `+10 Credits`. Melakukan 3x scan wajah memotong `3 × 5 = 15 Credits`, tetapi langsung dibayar balik `(3 × 3) + 10 = 19 Credits` (**untung +4 Credits gratis**, sekaligus mendorong user scan wajah tiap hari yang melanggar prinsip klinis siklus kulit 7–28 hari!).
3. **Farming Login Pasif:** `daily_login` (`+2/hari`) + `streak_7_days` (`+25`) + `streak_30_days` (`+100`) membagikan **`185 Credits/bulan`** hanya dari membuka aplikasi, ditambah misi onboarding (`35` Cr) dan referral (`65` Cr).
4. **Total Kebocoran:** 1 user aktif gratis bisa memanen **>300–400 Credits/bulan** (beban biaya AI nyata **~Rp 15.000 – Rp 35.000+/user/bulan**). Jika 100 user gratis masuk bersamaan, **deposit Rp 100.000 Anda habis terbakar dalam beberapa hari saja!**

**Desain Ulang Misi Glow Anti-Boncos (Untuk Disetujui Co-Founder):**
- **Batas Maksimum Seumur Hidup Onboarding = `15 Credits` per Akun Baru:**
  - `complete_profile` (isi profil kulit): **`+5 Credits`**
  - `first_ingredient` (coba scan komposisi pertama): **`+5 Credits`**
  - `first_scan` (coba skin assessment pertama): **`+5 Credits`**
  - *Beban AI terburuk:* `15 Credits × Rp 55 = Rp 825 / user baru` → modal Rp 100.000 aman menampung **~120 user baru penuh** bahkan jika **0 orang pun membeli**.
- **Hadiah Viral Terverifikasi:** `referral_verified` = **`+10 Credits`** (hanya cair jika teman yang diajak memverifikasi email dan menyelesaikan profil kulit; dibatasi maks **3x/bulan** per pengajak).
- **Retensi Tanpa Membakar Token (`Streak 7/14/28 Hari`):** Hadiah berupa **Lencana / XP Rutinitas & Membuka Ringkasan Tren 28 Hari** — **bukan** tabungan kredit gratis harian.
- **Matikan Permanen:** `daily_login`, `daily_chatbot`, `weekly_chatbot`, `daily_face_scan`, `weekly_3_scans`, `weekly_ingredient`, `streak_30_days`.

### 4.4 Simulasi Untung/Rugi Keuangan 3 Skenario Nyata *(Kurs Rp 16.000/USD)*
Asumsi konservatif untuk perhitungan aman: rata-rata beban biaya **`Rp 55 / Credit`** *(memakai `gemini-3.5-flash-lite` + `3.1-flash-lite` dengan 5.000 Google Search gratis/bulan)*, nilai komisi Affiliate bersih konservatif **`Rp 9.000 / transaksi`** *(~9%–12% dari keranjang skincare Rp 75k–Rp 100k)*, dan pembayaran utama via **QRIS** (`Rp 750 + 0,7%`).

| Skenario Pertumbuhan | Rincian Pemasukan Bersih (Setelah Fee Tripay QRIS) | Rincian Biaya Operasional (AI + Infrastruktur) | Laba / Rugi Bersih & Makna Bisnis |
| :--- | :--- | :--- | :--- |
| **Skenario A: Beta Awal (100 MAU)**<br>*Infra Rp 0 (Supabase Free + Cloudflare Pages Free)* | • 4 pembeli Paket Coba Rp 15k *(bersih Rp 14.145)* = `Rp 56.580`<br>• 6 transaksi Affiliate *@Rp 9.000* = `Rp 54.000`<br>**Total Masuk: `Rp 110.580`** | • Biaya AI 100 user gratis (`15 Cr × Rp 55`) = `Rp 82.500`<br>• Biaya AI 4 pembeli (`40 Cr × Rp 55`) = `Rp 8.800`<br>• Infrastruktur & Search = `Rp 0`<br>**Total Keluar: `Rp 91.300`** | **UNTUNG +Rp 19.280** *(Sudah BEP sejak 100 user!)*.<br>Risiko terburuk bila **0 penjualan sekalipun** terkunci di **`-Rp 82.500`** (aman di dalam spend cap Rp 100rb!). |
| **Skenario B: Traction Awal (500 MAU — Terlalu Cepat Naik Supabase Pro)**<br>*Uji stress jika buru-buru bayar Supabase Pro $25/bln* | • 12 Paket Coba (`Rp 169.740`) + 8 Paket Rutin Rp 29k *(bersih Rp 28.047)* (`Rp 224.376`) = `Rp 394.116`<br>• 35 transaksi Affiliate *@Rp 9.000* = `Rp 315.000`<br>**Total Masuk: `Rp 709.116`** | • Supabase Pro ($25) = `Rp 400.000`<br>• AI 500 user memakai jatah onboarding (`15 Cr × Rp 55`) = `Rp 412.500`<br>• AI 20 pembeli Top-Up (`1.200 Cr × Rp 55`) = `Rp 66.000`<br>**Total Keluar: `Rp 878.500`** | **RUGI TIPIS -Rp 169.384 / bulan.**<br>**Pelajaran Kunci:** Jangan naik ke Supabase Pro di 500 MAU jika konversi masih standar; tahan atau baru upgrade di zona **~700–1.000 MAU** saat kas masuk sudah aman di atas `Rp 1 juta/bulan`. |
| **Skenario C: Fase Berkembang (2.000 MAU)**<br>*Supabase Pro aktif + Pro Pass Rp 49k + 5.000 Search gratis + 3.000 Search berbayar* | • 80 Paket Rutin Rp 29k = `Rp 2.243.760`<br>• 40 Pro Pass Rp 49k *(bersih Rp 47.907)* = `Rp 1.916.280`<br>• 160 transaksi Affiliate *@Rp 9.000* = `Rp 1.440.000`<br>*(Opsional: 1 Brand Sponsor Rp 2.000.000)*<br>**Total Masuk: `Rp 5.600.040`** *(atau `Rp 7.600.040` dgn sponsor)* | • Infra (Supabase Pro + cadangan domain/ops) = `Rp 450.000`<br>• AI 1.880 user gratis *(rata-rata pakai 10 Cr/bln)* = `Rp 1.034.000`<br>• AI 120 user berbayar (`15.200 Cr × Rp 55`) = `Rp 836.000`<br>• Overage `3.000` Google Search berbayar (`3 × $14`) = `Rp 672.000`<br>**Total Keluar: `Rp 2.992.000`** | **UNTUNG +Rp 2.608.040 / bulan** *(tanpa sponsor)*<br>hingga **`+Rp 4.608.040 / bulan`** *(dengan 1 sponsor brand lokal BPOM)*.<br>*(Catatan sensitivitas: jika banyak user Pro memakai `gemini-4-hydrogen`, cukup batasi pemakaian model Hydrogen hanya 5–10x/bulan di dalam paket Pro Pass).* |

---

## Bagian 5 — Arsitektur MVP Rp 0/Bulan, Keamanan Subdomain `admin.skincluv.com`, & Perombakan UX Admin

### 5.1 Skema Infrastruktur Biaya Tetap Rp 0 / Bulan (Tahap MVP → Beta Tertutup)

| Lapisan Sistem | Pilihan Gratis Optimal | Batas Teknis & Disiplin Wajib |
| :--- | :--- | :--- |
| **Development Lokal** | **Supabase Local (Docker)** | `Rp 0`, tidak pernah *auto-pause*. Pengujian di HP cukup memakai `vite --host` dalam 1 jaringan Wi-Fi (pola *Sangray App*). |
| **Database & API Beta Publik** | **1 Project Supabase Free Tier** | `Rp 0` (`500 MB` DB, `1 GB` Storage, `500k` Edge invocations/bln). **Wajib:** aktifkan [`.github/workflows/supabase-keepalive.yml`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/.github/workflows/supabase-keepalive.yml) (anti-pause 7 hari) dan dump backup SQL manual mingguan karena Free Tier tidak punya backup otomatis. |
| **Hosting Frontend Web** | **Cloudflare Pages** *(Free Plan)* | `Rp 0`, bandwidth tidak terbatas, cepat di jaringan seluler Indonesia. |
| **AI + Web Search** | **Google AI Studio Tier 1 (`Skincluv Projects`)** | Biaya tetap `Rp 0/bln` (hanya potong saldo saat ada request). Pakai modal Rp 100.000 dengan **Spend Cap Rp 85.000–Rp 100.000** + **5.000 Search Grounding gratis/bln** (hapus kebutuhan langganan Tavily). |
| **Payment Gateway** | **Tripay** | Biaya langganan `Rp 0/bln` (hanya potongan per transaksi sukses). |

### 5.2 Riset Keamanan: Memindah Admin ke Subdomain `admin.skincluv.com` (Pola *Sangray App*)
Insting Anda memindahkan Admin dari subdirectory `skincluv.com/admin` menjadi **subdomain terpisah `admin.skincluv.com` di Cloudflare Pages** adalah praktik keamanan yang **jauh lebih unggul**, karena memberi 3 lapisan pelindung gratis (`Rp 0`):
1. **Origin Isolation (*Same-Origin Policy*):** Browser memisahkan `localStorage`, *cache*, dan ruang eksekusi antara `skincluv.com` dan `admin.skincluv.com`. Jika suatu saat ada celah skrip di aplikasi user, penyerang tidak bisa mencuri sesi admin secara lintas-origin langsung.
2. **Cloudflare Zero Trust Access (`Rp 0` s/d 50 pengguna/kursi, diverifikasi `2026-12-15`):** Anda dapat memasang gerbang OTP Email / Google Workspace di edge Cloudflare untuk `admin.skincluv.com`. Pengunjung di luar daftar email Anda + rekan bisnis **ditolak di gerbang Cloudflare bahkan sebelum HTML/JS halaman Admin sempat diunduh**.
3. **Pemisahan Build Bundle:** Anda dapat membuat target build khusus admin di Cloudflare Pages sehingga kode `src/pages/admin/*` tidak pernah ikut terbawa ke bundle publik `skincluv.com`.
- *Catatan skeptis:* Subdomain + Cloudflare Access adalah pertahanan lapis luar (*Defense in Depth*). Pengamanan lapis dalam (**RLS database + validasi `assertAdminRole` di Edge Function**) wajib tetap dipertahankan karena keduanya tetap menyambung ke project Supabase yang sama.

### 5.3 Perombakan UX Admin (Kenapa Terasa Belum Siap Pakai)
Hasil audit file Admin mengonfirmasi tepat mengapa halaman Admin saat ini terasa "belum siap":
- [`src/pages/admin/AdminDashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx#L7-L36) saat ini **tidak menampilkan satu pun metrik bisnis/kesehatan**, melainkan hanya 15 kartu tautan statis yang mengulang isi sidebar.
- [`src/components/admin/AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx#L29-L58) menampilkan **15 menu sekaligus** dalam desain shell terpisah yang terasa berat bagi tim pendiri 2 orang.

**Rekomendasi UX Admin (Tetap Aman, Jauh Lebih Rapi):**
- Pisahkan origin (`admin.skincluv.com`), **samakan gaya visualnya** memakai desain kartu Bento Cluv yang bersih seperti Dashboard User.
- Ubah halaman utama Admin menjadi **Dashboard Ringkasan 1-Layar** berisi 4 KPI nyata: **Total Pengguna**, **Omzet Bulan Ini**, **Pemakaian AI vs Batas Rp 100rb**, dan **Status Kesehatan Sistem**.
- Pangkas menu sidebar menjadi **5 menu inti MVP**: (1) *Ringkasan*, (2) *Pengguna*, (3) *Transaksi & Paket*, (4) *Katalog Produk/Affiliate*, (5) *Model & Prompt AI*. Lipat 10 menu operasional berat lainnya ke kelompok **"Pengaturan Lanjutan"** tanpa menghapus tabel databasenya.

---

## Bagian 6 — Panduan Praktis Kurasi 30–50 Produk BPOM + Affiliate *(Non-Coding, 2–3 Hari)*

Pengisian katalog bisa langsung dilakukan tanpa menyentuh kode lewat [`AdminProductsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductsPage.tsx#L20-L54):
1. **Daftar Shopee Affiliate Program (Gratis):** Daftar via aplikasi Shopee → tautkan URL website/sosial media Skincluv. Saat memilih produk, **prioritaskan Shopee Mall / Official Store berlabel "Komisi XTRA"** (karena komisi Affiliate reguler dibatasi maksimal **Rp 10.000/pesanan**, sedangkan Komisi XTRA tidak dibatasi cap). *(Opsional: tambahkan tautan TikTok Shop Affiliate jika akun kreator sudah memenuhi syarat).*
2. **Mulai dari 30–50 SKU Populer Saja:** Bagi rata ke 5 kategori × 6–10 produk terlaris: **Cleanser, Toner, Serum, Moisturizer, Sunscreen**.
3. **Verifikasi Wajib ~5 Menit/Produk:** Cek nomor registrasi (`NA...`) di **`cekbpom.pom.go.id`**, catat 3–5 bahan aktif kunci, kecocokan tipe kulit, estimasi harga, dan salin **Link Affiliate resmi** (gunakan **Sub ID** seperti `skinsistant` untuk melacak klik asal aplikasi).
4. **Input di `/admin/products`:** Klik *Produk Baru* → isi data terstruktur → set `listing_type = 'affiliate'`.

---

## Bagian 7 — 5 Blind Spot Skeptis yang Wajib Dibahas Sebelum Go-Live

Audit skeptis tambahan menemukan **5 celah nyata** yang belum masuk dalam diskusi sebelumnya:

1. **Kebocoran Atribusi Link Affiliate di HP & Pajak Komisi:**
   - Shopee Affiliate memiliki *cookie window* **7 hari** dan batas komisi reguler **Rp 10.000/pesanan** (Affiliate standar) atau Rp 50.000 (Partner) di luar Komisi XTRA. Jika user mengklik link di *in-app browser* Instagram/TikTok lalu checkout di aplikasi Shopee yang berbeda akun, komisi bisa tidak tercatat, serta pencairan tetap terkena potongan pajak PPh. **Mitigasi:** selalu gunakan *deep link* resmi Shopee + targetkan produk berlabel **Komisi XTRA** + ukur rasio klik-ke-komisi nyata di 100 user pertama sebelum menjadikan Affiliate tumpuan utama.
2. **Belum Ada Anti-Bot / Anti-"Tuyul Akun" pada Pendaftaran Gratis (`RegisterPage.tsx`):**
   - Pemeriksaan langsung di [`RegisterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/RegisterPage.tsx#L1-L80) memastikan formulir daftar saat ini **belum memakai CAPTCHA/Turnstile**. Jika kita memberi `15 Credits` gratis ke akun baru tanpa pelindung, 1 orang iseng dengan *temp mail* bisa membuat 50 akun dalam 1 jam dan menguras saldo AI Rp 100rb. **Mitigasi Wajib P0:** pasang **Cloudflare Turnstile (`Rp 0`)** di form daftar, wajibkan verifikasi email / Login Google sebelum kredit cair, blokir domain *disposable email*, dan pasang batas darurat *global daily AI cap* di backend.
3. **Risiko Penyimpanan Foto Wajah Biometrik vs Kuota 1 GB Free Tier (UU PDP Pasal 4 ayat 2):**
   - Data biometrik wajah termasuk **Data Pribadi Spesifik** di UU PDP. Saat ini foto wajah disimpan ke bucket privat `face-images` (`Migration 099`). Selain risiko kebocoran hukum jika terjadi insiden, kapasitas total **1 GB di Supabase Free Tier** cepat penuh jika ratusan user mengunggah selfie berulang. **Usulan Produk Strategis:** jadikan **"Mode Hapus Otomatis (Ephemeral Photo)"** sebagai setelan default (foto dianalisis oleh Gemini lalu otomatis dihapus dalam 24 jam atau langsung setelah analisis selesai; hanya skor/ringkasan teks non-foto yang disimpan kecuali user mencentang izin penyimpanan galeri). Ini menghemat **>95% storage** sekaligus menjadi nilai jual privasi yang tidak dimiliki kompetitor!
4. **Distribusi Mengalahkan Fitur (*Dari Mana 100–500 User Pertama Datang?*):**
   - Masalah paling sering menewaskan aplikasi AI bagus bukan bug koding, melainkan **tidak ada yang tahu aplikasinya ada**. Sebelum mengutak-atik fitur baru, Co-Founder wajib menyepakati **1 mesin akuisisi organik Rp 0** (misalnya: konten TikTok/Reels membedah produk skincare viral atau kombinasi bahan aktif memakai visual *Skinsistant AI* + link ke `skincluv.com`).
5. **Legalitas Akun Perorangan (Tripay) & Kesepakatan Tertulis 2 Co-Founder:**
   - Riset ketentuan **Tripay** mengonfirmasi merchant **perorangan (tanpa PT/CV) diperbolehkan** menggunakan **KTP + rekening bank pribadi yang namanya wajib sama persis dengan KTP** *(wajib cek ketersediaan pendaftaran akun baru di `tripay.co.id` saat akan daftar karena sewaktu-waktu ada penyesuaian kuota verifikasi KYC)*. Karena sebelum berbadan hukum rekening bank, akun Tripay, domain, dan Google Billing berdiri di atas nama **salah satu pribadi**, siapkan **perjanjian Co-Founder tertulis 1 halaman** (pembagian peran, persentase bagi hasil, kepemilikan aset akun/domain/kode, serta aturan keluar-masuk dana) sebelum menerima Rupiah pertama.

---

## Bagian 8 — Matriks Keputusan Final & Agenda Kunci Rapat Co-Founder

### 8.1 Matriks Keputusan: Pertahankan vs Perbaiki vs Tinggalkan/Bekukan

| Komponen | Keputusan | Alasan Bisnis & Teknis |
| :--- | :--- | :--- |
| **React + Vite + Cluv CSS + Supabase Stack** | **PERTAHANKAN** | Stabil, biaya tetap awal Rp 0, `48/48` tes lulus. |
| **Supabase Local (Docker) + 1 Supabase Free Tier (Beta)** | **TERAPKAN** | Bebas pause saat ngoding (pola *Sangray App*), biaya cloud tetap `Rp 0` sampai 700+ MAU. |
| **Model `gemini-3.1-flash-lite` + `3.5-flash-lite` + `gemini-4-hydrogen` (Pro/Berat)** | **WAJIB UPDATE (P0)** | Buang model deprecated (`2.5-flash`, `3.5-flash`) & perbaiki tarif keliru di `aiPricing.ts`. |
| **Admin Subdomain `admin.skincluv.com` + Cloudflare Access + 5 Menu Inti** | **WAJIB PERBAIKI (P0)** | Isolasi origin lebih aman, gerbang 50 user gratis dari Cloudflare, dan UX langsung siap pakai. |
| **Misi Glow Lama + Kuota Flat `500` + Fee VA Ditanggung Merchant** | **WAJIB PEROMBAKAN (P0)** | Tutup *infinite credit glitch* menjadi **cap `15 Credits` onboarding**, pakai Top-Up QRIS + fee VA ke pembeli. |
| **Skinsistant-First (`SSE + Google Grounding + 4 Artifacts + Foto di Chat`)** | **UPGRADE PRODUK UTAMA (P1)** | Mewujudkan visi "Claude/Gemini versi skincare" dan membedakan dari ChatGPT gratis. |
| **Mode Ephemeral Photo Default (`Auto-delete face-images <= 24j`)** | **USULAN BARU (P1)** | Hemat >95% storage gratis + kepatuhan UU PDP terkuat. |
| **Anti-Bot (`Cloudflare Turnstile` + Disposable Email Block)** | **WAJIB SEBELUM BETA TERBUKA** | Mencegah penyalahgunaan kredit onboarding Rp 15k gratis. |
| **Iklan Video Misi, Tavily Berbayar, Railway, & Build APK Capacitor** | **TINGGALKAN / BEKUKAN** | Iklan Rp 30/view rugi; Search sudah gratis 5.000/bln dari Gemini; web-first lebih cepat iterasi. |

### 8.2 Checklist 7 Keputusan Rapat Co-Founder (Kunci Bersama Sebelum Eksekusi)
1. **Produk Utama:** Sepakat menjadikan **Skinsistant AI** (konsultan interaktif multimodal + Artifacts) sebagai halaman masuk utama aplikasi?
2. **Ekonomi Gratis:** Sepakat membatasi kredit gratis hanya **`15 Credits` onboarding + referral terverifikasi** (mematikan login harian & misi chatbot agar tidak bocor)?
3. **Monetisasi MVP:** Sepakat memulai v1.0 dengan **Affiliate Skincare (Komisi XTRA) + Top-Up Credits QRIS** (Rp 15rb/Rp 29rb), baru membuka Langganan Pro Berbobot & Endorsement Brand di fase berikutnya?
4. **Aturan Gateway:** Sepakat memakai **QRIS default** dan membebankan biaya **VA/Minimarket ke pembeli** (atau min. transaksi Rp 50rb)?
5. **Privasi Foto:** Sepakat menjadikan **hapus foto wajah otomatis (`<= 24 jam`)** sebagai setelan default demi menjaga storage gratis & kepercayaan UU PDP?
6. **Keamanan & Domain:** Sepakat memisah **`admin.skincluv.com`** + Cloudflare Access dan menyiapkan **15–30 produk BPOM Affiliate** awal bersama-sama?
7. **Distribusi & Legalitas:** Siapa penanggung jawab konten akuisisi organik pertama (TikTok/Reels), atas nama siapa KTP pendaftaran **Tripay**, dan sudah siapkah kesepakatan tertulis pembagian peran/hasil berdua?

---

## Bagian 9 — Batas Verifikasi Jujur (*Epistemic Honesty*) & Sumber (`2026-12-15`)

- **Fakta Terverifikasi Langsung (`2026-12-15`):**
  - Seluruh file repo yang dirujuk ([`invoke-ai/index.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/index.ts), [`promptBuilder.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/promptBuilder.ts), [`chatbotContext.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatbotContext.ts), [`chatStreamExecution.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/chatStreamExecution.ts), [`attachments.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/invoke-ai/attachments.ts), [`geminiProvider.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/geminiProvider.ts), [`aiPricing.ts`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/supabase/functions/_shared/aiPricing.ts), [`AdminDashboardPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminDashboardPage.tsx), [`AdminLayout.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/components/admin/AdminLayout.tsx), [`AdminProductsPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/admin/AdminProductsPage.tsx), [`RegisterPage.tsx`](file:///home/kangjessy/orca/workspaces/skincluv/sunstar/src/pages/auth/RegisterPage.tsx), serta `Migration 004, 024, 034, 042, 051, 053, 088, 099`) telah dibaca dan diverifikasi langsung.
  - Spesifikasi model, deprecation (`2.5-flash`, `3.5-flash`), tarif Gemini 4 (`Carbon`, `Neon`, `Hydrogen`), `3.8-flash`, `3.6-flash`, `3.5-flash-lite`, `3.1-flash-lite`, Spend Cap, dan kuota 5.000 Google Search Grounding diverifikasi langsung dari dokumentasi resmi Gemini API via MCP `gemini-api-docs`.
  - Batas 50 pengguna Cloudflare Zero Trust Access Free, aturan maksimal komisi/cookie 7 hari Shopee Affiliate Indonesia, perkiraan eCPM Rewarded Video Android Indonesia, dan syarat registrasi perorangan Tripay diverifikasi melalui penelusuran web `2026-12-15`.
- **Hal yang Masih Berupa Asumsi & Wajib Divalidasi di Dashboard / Lapangan:**
  - Tarif persis tiap kanal di dashboard merchant **Tripay** milik Anda dan status pembukaan pendaftaran KYC baru di `tripay.co.id`.
  - Komisi aktual per SKU dan *conversion rate* klik-ke-pembelian dari akun **Shopee Affiliate / TikTok Shop** Anda setelah dipasang ke 50–100 pengguna pertama.
  - Rasio konversi pengguna gratis ke pembelian Top-Up Rp 15rb/Rp 29rb — simulasi di Bagian 4.4 bersifat model konservatif sebelum ada data transaksi riil Skincluv.
