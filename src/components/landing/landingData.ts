// src/components/landing/landingData.ts
// Data konten naratif halaman depan Skincluv Sintesis (ADR 005, Invarian 19/24/25/26).

export interface LandingFaqItem {
  q: string
  a: string
}

export interface ProblemCardData {
  surfaceClass: string
  iconName: 'bag' | 'layers' | 'heart'
  iconToneClass: string
  quote: string
  description: string
}

export interface WorkflowStepData {
  num: string
  title: string
  description: string
}

export interface ScenarioCardData {
  initial: string
  title: string
  role: string
  quote: string
}

export const LANDING_FAQS: LandingFaqItem[] = [
  {
    q: 'Apakah harus login untuk memakai alat cek kepatuhan gratis?',
    a: 'Tidak wajib. Siapa pun dapat langsung memakai Tab Cek Skrip Anti-AHR/BPOM dan Tab Cek Bentrok Bahan INCI hingga 3 kali per hari tanpa login dengan perlindungan Cloudflare Turnstile.',
  },
  {
    q: 'Apa bedanya pemeriksaan Lapis 0 (gratis) dan tombol Tulis Ulang Aman (AI)?',
    a: 'Lapis 0 memakai mesin aturan deterministik PostgreSQL (116 aturan PerBPOM, TikTok Shop AHR/CHR, & BPJPH) tanpa biaya AI. Tombol Tulis Ulang Aman bersifat opsional, hanya berjalan bila Anda klik setelah masuk dengan OTP Email 6 digit, dan dibatasi 3 kali per bulan untuk akun gratis.',
  },
  {
    q: 'Apakah hasil cek Skincluv menjamin konten bebas penalti atau lolos BPOM?',
    a: 'Tidak. Alat bantu pre-check edukatif berbasis referensi regulasi (UU Kesehatan No. 17/2023, Kepmenkes No. HK.01.07/MENKES/951/2026, PerBPOM No. 3/2022, PerBPOM No. 18/2024, dan PerBPOM No. 25/2025), bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform.',
  },
  {
    q: 'Bagaimana jika link dibuka dari aplikasi TikTok atau Instagram?',
    a: 'Kami menyediakan panduan membuka tautan di Chrome/Safari, dukungan unggah foto kemasan standar (<input type="file">), serta login OTP Email 6 digit agar tidak terhalang blokir Google OAuth atau Magic Link di WebView.',
  },
]

export const PROBLEM_CARDS: ProblemCardData[] = [
  {
    surfaceClass: 'border-gold-line bg-gold-soft/55',
    iconName: 'bag',
    iconToneClass: 'text-destructive',
    quote: '“Takut kena penalti AHR saat LIVE karena salah ucap klaim?”',
    description:
      'Frasa seperti "menghilangkan jerawat", "putih dalam 3 hari", atau ajakan WA bisa menurunkan skor toko dan menghentikan sesi LIVE mendadak.',
  },
  {
    surfaceClass: 'border-brand-line bg-brand-soft/55',
    iconName: 'layers',
    iconToneClass: 'text-primary',
    quote: '“Bingung cek batas kadar PerBPOM 25/2025 & bentrok bahan INCI?”',
    description:
      'Salicylic acid di atas batas, retinoid pada klaim bumil, atau kombinasi aktif keras sering terlewat saat menyusun deskripsi produk.',
  },
  {
    surfaceClass: 'border-destructive/20 bg-danger-soft/55',
    iconName: 'heart',
    iconToneClass: 'text-destructive',
    quote: '“Ragu apakah klaim halal & BPOM di caption sudah faktual?”',
    description:
      'Klaim "halal BPOM" atau "dijamin halal" tanpa nomor sertifikat BPJPH aktif berisiko penolakan moderasi marketplace dan sanksi regulasi.',
  },
]

export const WORKFLOW_STEPS: WorkflowStepData[] = [
  {
    num: '1',
    title: 'Tempel Naskah atau Daftar INCI',
    description:
      'Masukkan skrip LIVE, deskripsi etalase, atau daftar komposisi bahan tanpa perlu login untuk pemeriksaan harian.',
  },
  {
    num: '2',
    title: 'Tinjau Sorotan Merah & Kuning',
    description:
      'Mesin deterministik 116 aturan langsung menyorot kata berisiko tinggi/menengah lengkap dengan pasal rujukan dan contoh kalimat lebih aman.',
  },
  {
    num: '3',
    title: 'Perbaiki Sendiri atau Rewrite AI',
    description:
      'Gunakan saran kalimat gratis langsung di tempat, atau masuk via OTP Email 6 digit jika ingin memakai tombol opsional Tulis Ulang Aman (AI).',
  },
]

export const SCENARIO_CARDS: ScenarioCardData[] = [
  {
    initial: '1',
    title: 'Sebelum Mulai Sesi LIVE',
    role: 'Kreator & Host Affiliate',
    quote:
      '“Tempel kerangka skrip pembuka dan hook promosi sebelum klik Go Live agar kalimat overclaim, algospeak, atau pengalihan trafik terdeteksi lebih awal.”',
  },
  {
    initial: '2',
    title: 'Saat Mengunggah Listing Produk',
    role: 'Seller Marketplace Beauty',
    quote:
      '“Periksa deskripsi produk dan daftar INCI terhadap batas bahan PerBPOM No. 25/2025 serta potensi bentrok antar bahan aktif dalam hitungan detik.”',
  },
  {
    initial: '3',
    title: 'Saat Review Brief Konten Tim',
    role: 'UMKM Skincare & Maklon',
    quote:
      '“Standarkan pengecekan klaim BPOM, TikTok Shop AHR/CHR, dan keterangan halal BPJPH agar revisi konten tim marketing jauh lebih ringkas.”',
  },
]
