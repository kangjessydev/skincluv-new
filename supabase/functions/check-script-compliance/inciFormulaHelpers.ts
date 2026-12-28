// check-script-compliance/inciFormulaHelpers.ts
// Pure Deno-free INCI tokenizer & canonical formula hash generator (relocated from invoke-ai).

const UNSAFE_INGREDIENT_TOKEN_RE =
  /[<>@{}]|(?:https?|javascript|data|vbscript):|--|['"`]|\b(?:drop|delete|insert|update|select|union)\s+(?:table|from|into|all)\b/i

export function parseIngredientNamesFromText(rawText: string): string[] {
  const cleaned = rawText
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .replace(/^(ingredients?|komposisi(?:\s+bahan)?)\s*[:-]\s*/i, '')

  if (!cleaned) return []

  const seen = new Set<string>()
  const names: string[] = []
  for (const rawPart of cleaned.split(/[,;\n•]+/)) {
    const token = rawPart.replace(/\s+/g, ' ').replace(/[.:]+$/, '').trim()
    if (token.length < 2 || token.length > 80) continue
    if (UNSAFE_INGREDIENT_TOKEN_RE.test(token)) continue
    const key = token.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(token)
  }

  return names.length >= 2 ? names : []
}

export function computeFormulaHash(ingredientNames: string[]): string | null {
  const normalized = ingredientNames
    .map((n) => n.toLowerCase().trim())
    .filter(Boolean)
    .sort()
    .slice(0, 30)
  return normalized.length > 0 ? normalized.join('|') : null
}
