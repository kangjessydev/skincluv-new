// src/components/landing/landingData.ts
// Data konten naratif halaman depan Skincluv (Invarian 13/14/19/23).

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

export interface MorningStepData {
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
    q: 'Apakah foto wajah saya aman dan bisa dihapus kapan saja?',
    a: 'Ya. Pemrosesan data mengikuti aturan privasi UU PDP No. 27/2022 dan tidak dibagikan ke pengiklan. Di menu Pusat Privasi, Anda bisa mencabut izin memori AI atau menghapus seluruh foto wajah dan riwayat scan kapan saja.',
  },
  {
    q: 'Bagaimana cara kerja Analisis Komposisi (Ingredient Scan)?',
    a: 'Anda cukup mengunggah foto label komposisi (Ingredients/INCI) pada kemasan atau menempel teks daftar bahannya. Skincluv memetakan setiap bahan berdasarkan kecocokan profil kulit, potensi komedogenik, serta interaksi antar-bahan aktif.',
  },
  {
    q: 'Apakah Skincluv bisa dipakai gratis tanpa kartu kredit?',
    a: 'Bisa. Anda dapat menggunakan pemeriksaan aturan dasar secara gratis tanpa kartu kredit. Paket berbayar prabayar Skincluv Comply dan Brand Suite tersedia melalui pendaftaran Early Bird tanpa perpanjangan otomatis.',
  },
  {
    q: 'Apakah hasil analisis Skincluv sama dengan pemeriksaan dokter atau nasihat hukum?',
    a: 'Tidak. Alat bantu pre-check edukatif berbasis referensi regulasi (UU Kesehatan No. 17/2023, Kepmenkes No. HK.01.07/MENKES/951/2026, PerBPOM No. 3/2022, PerBPOM No. 18/2024, dan PerBPOM No. 25/2025), bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform, serta bukan pengganti konsultasi dokter spesialis kulit.',
  },
]

export const PROBLEM_CARDS: ProblemCardData[] = [
  {
    surfaceClass: 'border-gold-line bg-gold-soft/55',
    iconName: 'bag',
    iconToneClass: 'text-destructive',
    quote: '“Sudah beli produk viral, hasilnya malah perih?”',
    description:
      'Terbujuk ulasan media sosial, lalu baru dipakai tiga hari kulit terasa ketarik dan muncul bruntusan baru. Produk menumpuk di meja, anggaran belanja habis.',
  },
  {
    surfaceClass: 'border-brand-line bg-brand-soft/55',
    iconName: 'layers',
    iconToneClass: 'text-primary',
    quote: '“Botol skincare lengkap, tapi takut bahannya tabrakan...”',
    description:
      'Serum, toner, dan pelembap sudah siap. Namun setiap pagi tetap ragu: apakah retinol ini aman dipakai bergantian dengan produk eksfoliasimu yang lama?',
  },
  {
    surfaceClass: 'border-destructive/20 bg-danger-soft/55',
    iconName: 'heart',
    iconToneClass: 'text-destructive',
    quote: '“Bingung membaca angka skor wajah tanpa penjelasan yang jelas?”',
    description:
      'Melihat skor berubah beberapa poin tiap minggu sering bikin panik. Padahal fluktuasi kecil bisa sekadar efek cahaya atau sudut kamera, bukan tanda rutinitasmu gagal.',
  },
]

export const MORNING_STEPS: MorningStepData[] = [
  {
    num: '1',
    title: 'Ambil Foto di Cahaya Alami',
    description:
      'Gunakan pencahayaan jendela yang merata tanpa riasan tebal agar pemetaan tekstur dan kelembapan tetap konsisten.',
  },
  {
    num: '2',
    title: 'Baca Catatan per Zona',
    description:
      'Tinjau bagian mana yang sudah cukup terjaga dan area mana yang masih membutuhkan hidrasi atau penyesuaian rutinitas.',
  },
  {
    num: '3',
    title: 'Fokus pada Kebutuhan Inti',
    description:
      'Prioritaskan pembersih lembut, pelembap pendukung skin barrier, dan sunscreen sebelum menambah bahan aktif baru.',
  },
]

export const SCENARIO_CARDS: ScenarioCardData[] = [
  {
    initial: '1',
    title: 'Sebelum Checkout Skincare Viral',
    role: 'Skenario Pembeli Cermat',
    quote:
      '“Daripada ikut tren tanpa cek daftar INCI, Anda bisa memotret komposisi produk dulu untuk melihat potensi komedogenik dan kecocokannya dengan sensitivitas kulit Anda.”',
  },
  {
    initial: '2',
    title: 'Saat Merangkai Rutinitas Pagi & Malam',
    role: 'Skenario Pengguna Bahan Aktif',
    quote:
      '“Bingung menggabungkan Vitamin C, Niacinamide, atau Retinol? Skinsistant AI membantu mengingatkan pasangan bahan yang saling melengkapi maupun yang sebaiknya dipakai terpisah.”',
  },
  {
    initial: '3',
    title: 'Saat Memantau Siklus Kulit 28 Hari',
    role: 'Skenario Pemantauan Berkala',
    quote:
      '“Foto wajah berkala dirangkum menjadi tren 28 hari dengan batas ukur yang realistis—membantu Anda membedakan kemajuan nyata dari sekadar beda cahaya ruangan.”',
  },
]
