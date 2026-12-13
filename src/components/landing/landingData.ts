// src/components/landing/landingData.ts
// Data konten naratif halaman depan Skincluv (Invarian 13/19/23).

export interface LandingFaqItem {
  q: string
  a: string
}

export interface ProblemCardData {
  tintClass: string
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

export interface TestimonialData {
  initial: string
  name: string
  role: string
  quote: string
}

export const LANDING_FAQS: LandingFaqItem[] = [
  {
    q: 'Apakah Skincluv beneran aman untuk privasi foto wajahku?',
    a: 'Aman banget! Foto wajahmu diproses dengan standar privasi ketat (UU PDP No. 27/2022). Kami tidak pernah menjual atau membagikan fotomu ke pihak pengiklan mana pun. Kamu juga punya kendali penuh untuk menghapus seluruh riwayat fotomu kapan saja sekali klik.',
  },
  {
    q: 'Gimana cara kerja Cek Kandungan Skincare (Ingredient Check)?',
    a: 'Gampang banget, tinggal foto label komposisi (INCI) di belakang kemasan atau kardus skincare-mu. AI Skincluv bakal membaca dan memberi tahu apakah bahannya cocok untuk jenis kulitmu, ada potensi memicu komedo, atau ada bahan aktif yang rawan tabrakan dengan produkmu yang di rumah.',
  },
  {
    q: 'Bisa dipakai gratis tanpa langganan kartu kredit?',
    a: 'Tentu saja! Pas daftar pertama kali kamu langsung dapat AI Credits gratis. Setiap hari kamu juga bisa mengumpulkan AI Credits tambahan dengan menyelesaikan misi harian santai seperti check-in pagi dan malam.',
  },
  {
    q: 'Apakah Skincluv sama dengan resep dokter spesialis dermatologi?',
    a: 'Skincluv adalah asisten pintar untuk edukasi dan observasi perawatan kulit mandiri, bukan pengganti diagnosis medis klinik dokter spesialis (Sp.DVE/Sp.KK). Tujuannya membantumu mengenali kondisi kulit harian dan memilih skincare yang tepat tanpa salah beli.',
  },
]

export const PROBLEM_CARDS: ProblemCardData[] = [
  {
    tintClass: 'tint-peach',
    iconName: 'bag',
    iconToneClass: 'cluv-text-rose',
    quote: '“Udah checkout racun FYP, kok malah perih?”',
    description:
      'Beli produk mahal yang lagi viral di TikTok karena katanya bikin glowing instan. Baru 3 hari pakai, kulit malah ngambek, bruntusan, dan uang tabungan terkuras sia-sia.',
  },
  {
    tintClass: 'tint-mint',
    iconName: 'layers',
    iconToneClass: 'cluv-text-teal',
    quote: '“Meja rias penuh, tapi bingung mana yang cocok digabung...”',
    description:
      'Serum, toner, dan pelembap berjejer rapi. Tapi tiap pagi bingung: bahan aktif ini boleh digabung gak ya? Takut kandungannya tabrakan dan bikin iritasi parah.',
  },
  {
    tintClass: 'tint-pink',
    iconName: 'heart',
    iconToneClass: 'cluv-text-rose',
    quote: '“Capek dikasih skor merah jelek sama aplikasi scanner...”',
    description:
      'Bosan dengan aplikasi yang memberi vonis nilai 50/100 seolah wajahmu kertas ujian. Kulitmu adalah organ hidup yang butuh dirawat dengan sabar, bukan dihukum.',
  },
]

export const MORNING_STEPS: MorningStepData[] = [
  {
    num: '1',
    title: 'Jepret Santai di Dekat Jendela',
    description:
      'Tanpa perlu dandan atau ditutupi bedak. Cukup satu foto apa adanya di pencahayaan alami kamarmu.',
  },
  {
    num: '2',
    title: 'Dengar Cerita Kulitmu Hari Ini',
    description:
      'Bukan vonis menakutkan, melainkan rangkuman lembut: bagian mana yang lagi haus hidrasi dan bagian mana yang lagi butuh istirahat.',
  },
  {
    num: '3',
    title: 'Pakai yang Memang Dibutuhkan',
    description:
      'Cukup pelembap lembut dan sunscreen. Gak perlu coba-coba produk eksfoliasi keras waktu skin barrier-mu lagi memberi sinyal lelah.',
  },
]

export const TESTIMONIALS: TestimonialData[] = [
  {
    initial: 'N',
    name: 'Nadia Amanda',
    role: '24 tahun • Mahasiswi',
    quote:
      '“Dompet dan muka beneran terselamatkan! Dulu gampang banget kalap checkout karena racun TikTok, ujungnya bruntusan parah. Sekarang tiap mau beli di toko atau olshop, aku selalu scan kardus belakangnya dulu. Kulit tenang, uang jajan aman.”',
  },
  {
    initial: 'T',
    name: 'Tara Clarissa',
    role: '27 tahun • Product Designer',
    quote:
      '“Paling suka waktu malam sebelum tidur. Skinsistant kayak bestie yang ngingetin: ‘Kemerahan ini wajar kok karena semalam kurang tidur, malam ini pakai pelembap tebal dan istirahat ya’. Bikin rutinitas skincare jadi momen me-time yang rileks tanpa overthinking.”',
  },
  {
    initial: 'R',
    name: 'Rania Putri',
    role: '29 tahun • Ibu Muda & Pekerja',
    quote:
      '“Rutinitas pagi jadi super simpel. Gak ada lagi drama tumpuk 10 tahap skincare waktu skin barrier lagi ngambek. Fitur Cek Bahan Aktif ngebantu banget biar kandungan serum gak tabrakan. Meja rias rapi, pikiran tenang!”',
  },
]
