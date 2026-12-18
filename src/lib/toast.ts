import { sileo } from "sileo"

/** Petite phrase qui s'ouvre sous le titre (animation Sileo) pour expliquer ce qui s'est passé. */
function explain(message: string) {
  const m = message.toLowerCase()
  if (/supprim|retir/.test(m)) return "L'élément a été retiré définitivement de votre foyer."
  if (/import/.test(m))
    return "Les données ont été ajoutées. Vous les retrouvez dans vos transactions."
  if (/mis à jour|mise à jour|modifi/.test(m)) return "Vos changements ont bien été enregistrés."
  if (/cré|ajout|enregistr|versement|rembours/.test(m))
    return "C'est enregistré : vos soldes et vos totaux sont à jour."
  return "L'opération s'est déroulée correctement."
}

type Kind = "success" | "error" | "warning" | "info"

/** Affiche une notification avec un bouton « Fermer » dans la partie dépliée. */
function show(kind: Kind, title: string, description?: string) {
  const id: string = sileo[kind]({
    title,
    description,
    button: { title: "Fermer", onClick: () => sileo.dismiss(id) },
  })
  return id
}

/** Notifications (Sileo) : même usage simple que l'ancien `toast.success(message)`. */
export const toast = {
  success: (message: string, description?: string) =>
    show("success", message, description ?? explain(message)),
  error: (message: string) =>
    show(
      "error",
      "Une erreur est survenue",
      `${message} Rien n'a été modifié : vous pouvez corriger et réessayer.`,
    ),
  warning: (message: string, description?: string) => show("warning", message, description),
  info: (message: string, description?: string) => show("info", message, description),
}
