import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  computeFormulaHash,
  parseIngredientNamesFromText,
} from '../supabase/functions/check-script-compliance/inciFormulaHelpers'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

describe('INCI Formula Helpers (Relocated for Skincluv Sintesis)', () => {
  it('mem-parsing teks komposisi dan menghasilkan hash formula deterministik', () => {
    const parsedA = parseIngredientNamesFromText(
      'Komposisi: Aqua, Niacinamide; Glycerin\nNiacinamide • Zinc PCA.'
    )
    const parsedB = parseIngredientNamesFromText(
      'Ingredients: Zinc PCA, Glycerin, Niacinamide, Aqua'
    )

    expect(parsedA).toEqual(['Aqua', 'Niacinamide', 'Glycerin', 'Zinc PCA'])
    expect(computeFormulaHash(parsedA)).toBe(computeFormulaHash(parsedB))
    expect(computeFormulaHash(parsedA)).toBe('aqua|glycerin|niacinamide|zinc pca')

    expect(parseIngredientNamesFromText('Aqua')).toEqual([])
    expect(parseIngredientNamesFromText('https://evil.test, user@mail.com, {bad}, Aqua')).toEqual([])
    expect(parseIngredientNamesFromText('')).toEqual([])
    expect(parseIngredientNamesFromText('   \u200B\uFEFF  ')).toEqual([])
  })

  it('menjaga batas panjang token (2..80) dan menolak SQLi/XSS/URL', () => {
    expect(parseIngredientNamesFromText(`A, ${'b'.repeat(81)}, Zn, ${'c'.repeat(80)}`)).toEqual([
      'Zn',
      'c'.repeat(80),
    ])
    expect(
      parseIngredientNamesFromText(
        "Aqua, '; DROP TABLE users; --, <script>alert(1)</script>, javascript:alert(1), Glycerin"
      )
    ).toEqual(['Aqua', 'Glycerin'])
  })

  it('membatasi hash maksimal 30 bahan dan memastikan invoke-ai sudah dihapus permanen', () => {
    const thirtyFive = Array.from({ length: 35 }, (_, i) => `Ing${String(i + 1).padStart(2, '0')}`)
    const hash = computeFormulaHash(thirtyFive)
    expect(hash?.split('|')).toHaveLength(30)
    expect(computeFormulaHash([])).toBeNull()
    expect(fs.existsSync(path.join(ROOT_DIR, 'supabase/functions/invoke-ai'))).toBe(false)
  })
})
