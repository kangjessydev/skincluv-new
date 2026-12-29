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
    q: 'Apakah harus daftar dulu untuk memakai alat cek gratis?',
    a: 'Tidak perlu. Kamu bisa langsung cek skrip aman tayang dan cek bahan skincare hingga 3 kali per hari tanpa login.',
  },
  {
    q: 'Apa bedanya cek gratis biasa dan tombol Tulis Ulang Aman (AI)?',
    a: 'Cek gratis langsung menyorot kata yang rawan pelanggaran aturan BPOM, TikTok Shop, Shopee, dan klaim halal lengkap dengan saran perbaikannya. Kalau mau naskah dirapikan otomatis, tinggal masuk cepat pakai kode email untuk memakai Tulis Ulang Aman (gratis 3x/bulan).',
  },
  {
    q: 'Apakah hasil cek Skincluv menjamin konten bebas penalti atau lolos BPOM?',
    a: 'Tidak. Skincluv adalah alat bantu pengecekan edukatif berbasis referensi regulasi (UU Kesehatan No. 17/2023, Kepmenkes No. HK.01.07/MENKES/951/2026, PerBPOM No. 3/2022, PerBPOM No. 18/2024, dan PerBPOM No. 25/2025), bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform.',
  },
  {
    q: 'Bagaimana kalau buka link ini dari aplikasi TikTok atau Instagram?',
    a: 'Tetap bisa dipakai langsung dari HP! Kamu bisa masuk cepat pakai kode email tanpa ribet, atau pilih "Buka di Chrome/Safari" dari menu pojok kanan atas biar makin nyaman.',
  },
]

export const PROBLEM_CARDS: ProblemCardData[] = [
  {
    surfaceClass: 'border-gold-line bg-gold-soft/55',
    iconName: 'bag',
    iconToneClass: 'text-destructive',
    quote: '“Takut kena pelanggaran saat LIVE TikTok atau Shopee karena salah ucap klaim?”',
    description:
      'Frasa seperti "menghilangkan jerawat", "putih dalam 3 hari", atau ajakan order ke WhatsApp bisa menurunkan skor toko dan bikin sesi LIVE berhenti mendadak.',
  },
  {
    surfaceClass: 'border-brand-line bg-brand-soft/55',
    iconName: 'layers',
    iconToneClass: 'text-primary',
    quote: '“Bingung cek batas kadar BPOM terbaru & bahan skincare yang bentrok?”',
    description:
      'Kadar salicylic acid berlebihan, retinoid untuk ibu hamil, atau campuran bahan aktif yang terlalu keras sering terlewat saat menyusun deskripsi produk.',
  },
  {
    surfaceClass: 'border-destructive/20 bg-danger-soft/55',
    iconName: 'heart',
    iconToneClass: 'text-destructive',
    quote: '“Ragu apakah klaim halal & BPOM di caption sudah aman?”',
    description:
      'Klaim "halal BPOM" atau "dijamin halal" tanpa nomor sertifikat BPJPH aktif berisiko membuat produk ditolak moderasi marketplace.',
  },
]

export const WORKFLOW_STEPS: WorkflowStepData[] = [
  {
    num: '1',
    title: 'Tempel Skrip atau Daftar Bahan',
    description:
      'Masukkan skrip LIVE, caption, deskripsi etalase, atau daftar komposisi bahan skincare langsung tanpa perlu login.',
  },
  {
    num: '2',
    title: 'Lihat Sorotan Merah & Kuning',
    description:
      'Bagian yang berisiko langsung ditandai Merah (Risiko Tinggi) atau Kuning (Perlu Perhatian) lengkap dengan alasan dan contoh kalimat lebih aman.',
  },
  {
    num: '3',
    title: 'Edit Langsung atau Tulis Ulang Otomatis',
    description:
      'Salin saran kalimat gratis di tempat, atau masuk cepat pakai kode email untuk merapikan seluruh naskah sekali klik lewat Tulis Ulang Aman (AI).',
  },
]

export const SCENARIO_CARDS: ScenarioCardData[] = [
  {
    initial: '1',
    title: 'Sebelum Mulai Sesi LIVE',
    role: 'Kreator & Host Affiliate',
    quote:
      '“Tempel skrip pembuka dan hook jualan sebelum klik Go Live supaya kalimat berlebihan, kata plesetan terlarang, atau ajakan transaksi luar aplikasi ketahuan lebih awal.”',
  },
  {
    initial: '2',
    title: 'Saat Mengunggah Produk di Etalase',
    role: 'Seller Marketplace Beauty',
    quote:
      '“Periksa deskripsi produk dan daftar bahan kemasan terhadap batas aman PerBPOM No. 25/2025 serta kombinasi bahan yang rawan iritasi dalam hitungan detik.”',
  },
  {
    initial: '3',
    title: 'Saat Review Brief Konten Tim',
    role: 'Owner Brand Skincare & Maklon',
    quote:
      '“Samakan standar cek klaim BPOM, aturan jualan TikTok & Shopee, dan keterangan halal BPJPH supaya revisi konten tim marketing jauh lebih cepat.”',
  },
]
