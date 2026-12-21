import { ViewTransition } from "react"

// Un template est recréé à chaque navigation : c'est ce qui déclenche l'animation de sortie
// de l'ancienne page et d'entrée de la nouvelle. La sidebar, la topbar et la barre d'onglets
// (dans le layout) restent immobiles.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  )
}
