# Kerangka Kerja Anti-AI Slop UI (Quality & Design Guidelines)

> **Atribusi Sumber Referensi:**  
> Standar dasar dalam dokumen ini diadopsi dan diselaraskan dari **Vercel Web Interface Guidelines** (v1.0.0, open-source via Vercel Labs), serta prinsip web accessibility W3C WCAG 2.1.  
> *Status:* Terbuka untuk diadopsi, disempurnakan, atau diganti dengan standar desain internal tim jika sudah dirumuskan.

Dokumen ini menjadi acuan mutlak bagi `role-frontend` saat menulis antarmuka, dan `role-inspektur` saat mengaudit kualitas UI.

---

## 1. Semantik HTML & Aksesibilitas (Bukan Sekadar Div)
- **Tombol vs Navigasi:**
  - Gunakan elemen `<button>` untuk aksi/mutasi state (buka modal, submit, toggle).
  - Gunakan elemen `<a>` atau `<Link>` untuk perpindahan URL navigasi.
  - **DILARANG KERAS:** `<div onClick>` atau `<span onClick>` tanpa keyboard support.
- **Aria Label pada Tombol Ikon:**
  - Setiap tombol yang HANYA berisi icon SVG (misal icon X untuk close, icon sampah untuk delete) **WAJIB** memiliki atribut `aria-label="Tutup modal"` atau `aria-label="Hapus data"`.
  - Icon SVG dekoratif wajib memiliki `aria-hidden="true"`.
- **Label Form:**
  - Semua input form wajib terhubung dengan elemen `<label htmlFor="...">` yang dapat diklik.

---

## 2. Status Fokus & Navigasi Keyboard (Focus States)
- **Aturan Outline:**
  - **DILARANG KERAS** menggunakan `outline-none` atau `outline: none` tanpa menyediakan pengganti focus indicator yang jelas.
  - Gunakan `:focus-visible` (misal: `focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500`) agar lingkaran fokus muncul saat navigasi keyboard, namun tidak mengganggu saat klik mouse biasa.
- **Tumpukan Overlay:**
  - Sticky header, modal backdrop, atau fixed toolbar tidak boleh menutupi elemen yang sedang menerima fokus tab keyboard.

---

## 3. Stabilitas Tata Letak & Anti-Layout Shift (CLS Prevention)
- **Dimensi Gambar & Video:**
  - Semua tag `<img>`, `<video>`, atau container media wajib menyertakan rasio aspek eksplisit (`width` dan `height` atau class CSS `aspect-video`, `aspect-square`). Hal ini mencegah layout melompat mendadak saat gambar selesai diunduh.
- **Optimasi Pemuatan:**
  - Gambar di atas lipatan layar (*above-the-fold*): gunakan atribut `fetchpriority="high"` atau Next.js `priority`.
  - Gambar di bawah lipatan (*below-the-fold*): gunakan `loading="lazy"`.

---

## 4. Tipografi Presisi & Keterbacaan (Anti-Typographic Slop)
- **Penanganan Kata Menggantung (Widow Prevention):**
  - Pada elemen heading (H1, H2, H3), gunakan class `text-wrap: balance` atau `text-pretty` agar baris terakhir tidak menyisakan satu kata sendirian yang canggung.
- **Simbol Karakter Tipografi Baku *(KHUSUS copy/teks UI yang dibaca pengguna — JANGAN diterapkan ke kode sumber, atribut HTML/JSX, JSON, SQL, atau string teknis)*:**
  - Gunakan simbol elipsis resmi `…` (bukan tiga titik biasa `...`) pada teks antarmuka pengguna (misal: *"Memuat data…"*).
  - Gunakan tanda petik kurva tipografi `“` dan `”` (bukan petik lurus ganda `"`) pada kutipan teks editorial/copy antarmuka.
- **Tabular Numbers:**
  - Angka harga, stok, waktu countdown, dan data tabel **WAJIB** memiliki class `font-variant-numeric: tabular-nums` agar tidak bergoyang saat nilainya berganti.
- **Pencegahan Teks Meluap (Overflow):**
  - Flexbox children yang memuat teks dinamis wajib diberi class `min-w-0` agar utilitas `truncate` atau `line-clamp` dapat berfungsi dan tidak merusak layout grid.

---

## 5. Animasi Hemat Kompositor (Zero Lag & Hardware Friendly)
- **Properti yang Boleh Dianimasikan:**
  - **HANYA** animasikan `transform` (scale, translate, rotate) dan `opacity`.
  - **DILARANG KERAS** menganimasikan properti layout: `width`, `height`, `top`, `left`, `margin`, `padding` karena memicu CPU layout reflow.
- **Hindari Blanket Transition:**
  - **DILARANG KERAS** menggunakan `transition: all`. Sebutkan properti secara eksplisit, misal: `transition-colors duration-150` atau `transition-transform duration-200`.
- **Kepatuhan Reduced Motion:**
  - Semua animasi pergerakan wajib dinonaktifkan atau disederhanakan jika user mengaktifkan pengaturan OS `prefers-reduced-motion: reduce`.

---

## 6. Formulir Siap Produksi (Anti-Fast Working)
- **Status Submit:**
  - Tombol submit tetap aktif hingga request mulai dikirim.
  - Saat request asinkronus berjalan: tombol submit wajib `disabled` dan menampilkan ikon loading spinner.
- **Pencegahan Kehilangan Data:**
  - Tampilkan dialog peringatan konfirmasi jika user mencoba menutup tab browser saat formulir input belum selesai disimpan (*unsaved changes guard*).
- **Validasi Inline:**
  - Tampilkan pesan error tepat di bawah field yang bermasalah, dan otomatis fokuskan kursor ke field error pertama saat user menekan submit.

---

## 7. Prinsip Arsitektur Informasi & Hierarki Visual (Universal UI/UX)
> **Atribusi Sumber Referensi (`2026-12-08`):** Diadopsi dan diselaraskan secara generik dari `pbakaus/impeccable` (*Critique / Distill / Quieter*, Apache-2.0), `jakubkrehel/skills` (*Interface Craft*, MIT), 10 Heuristik Usabilitas Nielsen (NN/g), Material Design 3, Apple HIG, dan *Refactoring UI*.

- **Critique (`P0`–`P3`) & Distill Before Styling:**
  - Sebelum memoles warna atau layout, pilah seluruh elemen layar ke dalam 4 keputusan: **Tampilkan** (wajib terbaca dalam 2 detik), **Ringkas**, **Kelompokkan**, atau **Sembunyikan** (*Progressive Disclosure* ke layar detail/drawer).
- **One Primary Rule & Grayscale Test:**
  - Gunakan warna solid primary **hanya untuk 1 CTA utama/mendesak per viewport** (bukan untuk semua tab, filter chip, atau tombol daftar).
  - Uji tampilan dalam mode hitam-putih (*Grayscale Test*): hierarki dan aksi terpenting harus tetap langsung dikenali lewat ukuran, bobot tipografi, dan tata letak meski warna dihilangkan.
- **Flat Surface Rhythm (Anti *Box Soup*):**
  - Hindari menumpuk kotak ber-border di dalam kotak (>2 lapis); gunakan perbedaan permukaan lembut dan garis pemisah tipis `1px`.
  - Jangan memasang utility pembagi garis (`divide-y`) pada kontainer jika elemen anaknya sudah memiliki `border` atau `rounded-*` sendiri (memicu border ganda/melengkung).
  - Hindari `ring-1` luar untuk menandai item aktif jika menyebabkan efek *zoom* terpotong di dalam kontainer `overflow`; gunakan `ring-inset`, `border` tunggal, atau kontras permukaan.
- **Anti *Middot Soup* & Tinggi Visual vs Hit Area:**
  - Jangan menggabungkan 2–3 informasi memakai pemisah `•` pada judul atau teks yang memakai `truncate` (rawan terpotong menjadi `• ...`). Gunakan baris *key-value* kiri–kanan, tumpukan 2 baris, atau spasi + kontras tipografi.
  - Pertahankan tinggi visual chip/pill sekunder inline tetap ramping (`28–32px`), sementara area sentuhnya dapat diperluas secara transparan (`>= 44px` via pseudo-element) tanpa menggelembungkan tampilan visual.
- **Live-First & Single Close Control:**
  - Jika data sudah tersinkronisasi otomatis (*live stream* / auto-sync), jangan menaruh tombol `Refresh` permanen di header; tampilkan tombol `Coba Lagi` hanya saat koneksi gagal.
  - Modal preview/lightbox cukup memakai **1 tombol tutup `×` (`>= 44×44px`) di sudut kanan atas** (+ tap backdrop & `Esc`), tanpa tombol `Tutup` duplikat di bawah modal.

---

## 8. Standar Mobile Web & PWA Transaksional (`v0.4.0`)
- **BottomSheet 3-Zona & Tombol Back HP:**
  - Pisahkan *BottomSheet* menjadi 3 zona jelas: header tetap (judul + tombol tutup `×`), body *scrollable* dengan `overscroll-behavior: contain` (agar geser peta/konten tidak ikut menyeret sheet), dan footer CTA sticky dengan `env(safe-area-inset-bottom)`.
  - Integrasikan navigasi tombol Back perangkat (`history.pushState` / `popstate`) sehingga menekan Back menutup *BottomSheet*/modal aktif lebih dulu alih-alih langsung keluar dari halaman atau aplikasi.
- **Metadata & Manifest PWA Sisi Server/Edge (Android & iOS Safari):**
  - Pada PWA multi-portal/subdomain, `<title>`, `<meta name="theme-color">`, `apple-mobile-web-app-title`, dan `<link rel="manifest">` **wajib ditulis di HTML awal dari server/edge** (mis. `HTMLRewriter` / SSR), bukan diubah lewat JavaScript client pasca-load.
- **Gangguan Jaringan & Mode Offline Non-Destruktif:**
  - Saat koneksi terputus, tampilkan banner status non-blocking di bagian atas layar sembari tetap mempertahankan data terakhir di memori/cache (jangan mengganti seluruh layar dengan halaman error putih).
