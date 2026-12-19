import { z } from "zod"
import { CATEGORY_ICONS } from "./category-icons"
import { isEmoji, LUCIDE_PREFIX } from "./icon-format"
import { LUCIDE_ICON_NAMES } from "./lucide-icon-names"

const LUCIDE_SET = new Set(LUCIDE_ICON_NAMES)

export const isValidIcon = (v: string) =>
  v in CATEGORY_ICONS ||
  (v.startsWith(LUCIDE_PREFIX) && LUCIDE_SET.has(v.slice(LUCIDE_PREFIX.length))) ||
  isEmoji(v)

/** Schéma Zod du champ `icon` : icône de base, icône Lucide (`lucide:Nom`) ou emoji. */
export const iconSchema = z.string().refine(isValidIcon, "Icône invalide")
