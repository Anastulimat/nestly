"use client"

import dynamic from "next/dynamic"

/** Icône Lucide par nom, chargée à la demande (le gros module n'est téléchargé que si on en affiche une). */
export const LucideByName = dynamic(() => import("./lucide-all").then((m) => m.LucideByName), {
  ssr: false,
  loading: () => <span className="inline-block size-4" aria-hidden />,
})
