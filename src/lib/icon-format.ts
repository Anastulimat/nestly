/**
 * Format de la valeur `icon` d'une catégorie ou d'un objectif :
 *  - clé d'une icône de base (« home », « piggy-bank »…) : voir CATEGORY_ICONS ;
 *  - `lucide:<Nom>` : une autre icône Lucide (« lucide:Dog »), chargée à la demande ;
 *  - un emoji (« 🐶 »).
 */
export const LUCIDE_PREFIX = "lucide:"

const EMOJI_RE =
  /^\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*$/u

export const isEmoji = (v: string) => v.length <= 16 && EMOJI_RE.test(v)

/** Premier emoji d'un texte saisi ou collé (« 🐶 chien » → « 🐶 »), ou chaîne vide. */
export function firstEmoji(text: string) {
  const seg = new Intl.Segmenter("fr", { granularity: "grapheme" })
  for (const { segment } of seg.segment(text)) if (isEmoji(segment)) return segment
  return ""
}
