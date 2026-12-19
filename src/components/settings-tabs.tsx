import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type SettingsTab = {
  value: string
  label: string
  icon: LucideIcon
  /** titre et phrase d'introduction affichés en tête du panneau */
  title: string
  description: ReactNode
  content: ReactNode
}

/**
 * Mise en page commune des pages de réglages : onglets verticaux à gauche (en ligne sur mobile),
 * contenu dans un grand cadre à droite.
 */
export function SettingsTabs({ tabs, defaultTab }: { tabs: SettingsTab[]; defaultTab?: string }) {
  const first = tabs.find((t) => t.value === defaultTab)?.value ?? tabs[0].value
  return (
    <Tabs
      defaultValue={first}
      orientation="vertical"
      className="flex-col gap-8 md:flex-row md:items-start"
    >
      <div className="md:w-52 md:shrink-0">
        <TabsList
          variant="line"
          className="w-full gap-1 p-0 max-md:flex-row! md:flex-col md:items-stretch"
        >
          {tabs.map(({ value, label, icon: Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="data-active:bg-muted! h-9 justify-start gap-2 rounded-lg px-3 after:hidden"
            >
              <Icon /> {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <div className="bg-card min-w-0 flex-1 rounded-2xl border p-6 md:p-8">
        {tabs.map((t) => (
          <TabsContent key={t.value} value={t.value}>
            <div className="mb-6 grid gap-1">
              <h3 className="text-lg font-semibold tracking-tight">{t.title}</h3>
              <p className="text-muted-foreground text-sm">{t.description}</p>
            </div>
            {t.content}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  )
}
