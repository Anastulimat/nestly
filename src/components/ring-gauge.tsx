import { cn } from "@/lib/utils"

/** Jauge circulaire (SVG serveur) : `ratio` de 0 à 1, texte au centre. */
export function RingGauge({
  ratio,
  label,
  strokeClass = "stroke-primary",
  textClass = "text-primary",
  ariaLabel,
}: {
  ratio: number
  label: string
  strokeClass?: string
  textClass?: string
  ariaLabel: string
}) {
  const R = 62
  const C = 2 * Math.PI * R
  const pct = Math.round(ratio * 100)
  return (
    <div className="relative mx-auto size-40">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label={ariaLabel}>
        <circle cx="80" cy="80" r={R} fill="none" strokeWidth="14" className="stroke-muted" />
        <circle
          cx="80"
          cy="80"
          r={R}
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${Math.min(1, ratio) * C} ${C}`}
          className={cn("transition-all", strokeClass)}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center leading-tight">
        <span className={cn("text-3xl font-semibold tabular-nums", textClass)}>{pct} %</span>
        <span className="text-muted-foreground text-xs">{label}</span>
      </div>
    </div>
  )
}
