// src/utils/complianceDisclaimer.ts
// Single source of truth for Invariant 19 disclaimer and Bahasa Indonesia compliance labels.

export const COMPLIANCE_DISCLAIMER_TEXT =
  'Alat bantu pengecekan edukatif berbasis referensi regulasi, bukan nasihat hukum resmi maupun jaminan mutlak bebas penalti platform.'

export const COMPLIANCE_MAX_SCRIPT_CHARS = 5000
export const COMPLIANCE_MAX_INCI_CHARS = 3000
export const COMPLIANCE_MAX_REWRITE_CHARS = 3000
export const PUBLIC_TOOL_DAILY_LIMIT = 3
export const SAFE_REWRITE_MONTHLY_LIMIT = 3

export type ComplianceCategory =
  | 'bpom_overclaim'
  | 'bpom_ingredient_limit'
  | 'tiktok_ahr'
  | 'halal_claim'

export type ComplianceSeverity = 'high' | 'medium'

export const CATEGORY_LABELS: Record<ComplianceCategory, string> = {
  bpom_overclaim: 'Klaim Berlebihan (BPOM)',
  bpom_ingredient_limit: 'Batas Bahan (PerBPOM 25/2025)',
  tiktok_ahr: 'Pelanggaran TikTok & Shopee',
  halal_claim: 'Klaim Halal (BPJPH)',
}

export const SEVERITY_LABELS: Record<ComplianceSeverity, string> = {
  high: 'Risiko Tinggi (Merah)',
  medium: 'Perlu Perhatian (Kuning)',
}

export const SAMPLE_SCRIPTS: ReadonlyArray<{ label: string; text: string }> = [
  {
    label: 'Contoh Naskah Melanggar',
    text: 'Serum ini ampuh menghilangkan jerawat dan memutihkan wajah dalam 3 hari! Kandungan salicylic acid 4% dijamin halal tanpa sertifikat. Order cepat via WA 081234567890 ya kak!',
  },
  {
    label: 'Contoh Naskah Aman',
    text: 'Serum harian dengan Niacinamide 5% dan Ceramide untuk membantu merawat skin barrier serta menjaga kelembapan kulit. Terdaftar dengan Nomor Notifikasi BPOM: NA18250100001. Hasil pemakaian dapat berbeda pada setiap orang.',
  },
]

export const SAMPLE_INCI_LISTS: ReadonlyArray<{ label: string; text: string }> = [
  {
    label: 'Cek Bentrok Bahan',
    text: 'Aqua, Glycerin, Retinol, Glycolic Acid, Salicylic Acid, Niacinamide, Phenoxyethanol',
  },
  {
    label: 'Cek Batas PerBPOM',
    text: 'Aqua, Salicylic Acid 4%, Tranexamic Acid 5%, Hydroquinone, Glycerin',
  },
]
