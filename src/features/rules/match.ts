/** Correspondance des règles de catégorisation automatique (fonctions pures). */

export type Rule = { keyword: string; categoryId: string; type: "EXPENSE" | "INCOME" }

/** Minuscules, sans accents, espaces et ponctuation réduits à un espace : « CARREFOUR-Market » → « carrefour market ». */
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

/**
 * Catégorie à appliquer à une description : première règle du bon type dont le mot-clé est contenu
 * dans la description. Le mot-clé le plus long l'emporte (« carrefour city » avant « carrefour »).
 * Le mot-clé doit correspondre à des mots entiers (« eau » ne matche pas « bureau »).
 */
export function matchRule(description: string, type: "EXPENSE" | "INCOME", rules: Rule[]) {
  const text = ` ${normalize(description)} `
  let best: Rule | null = null
  for (const r of rules) {
    if (r.type !== type || !r.keyword) continue
    if (!text.includes(` ${r.keyword} `)) continue
    if (!best || r.keyword.length > best.keyword.length) best = r
  }
  return best
}
