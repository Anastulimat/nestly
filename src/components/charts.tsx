/**
 * Graphiques SVG rendus côté serveur : aucune dépendance, aucun JavaScript client,
 * couleurs héritées du thème (clair / sombre). Chaque graphique expose une alternative
 * textuelle (`aria-label` + tableau masqué) et des infobulles natives (<title>).
 */
import { cn } from "@/lib/utils"

const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 })
const full = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 })

/** Pas « agréable » (1, 2, 5 × 10^n) pour des graduations lisibles. */
function niceStep(range: number, ticks: number) {
  const raw = range / ticks
  const pow = Math.pow(10, Math.floor(Math.log10(raw || 1)))
  const n = raw / pow
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow
}

function niceScale(min: number, max: number, ticks = 4) {
  if (max === min) max = min + 1
  const step = niceStep(max - min, ticks)
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const values: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) values.push(Math.round(v * 1e6) / 1e6)
  return { lo, hi, values }
}

/** Largeur du `viewBox` par défaut : à ajuster à la largeur réelle d'affichage pour garder des textes lisibles. */
const DEFAULT_WIDTH = 560
const H = 240
const PAD = { top: 12, right: 12, bottom: 28, left: 48 }
const PLOT_H = H - PAD.top - PAD.bottom

type Frame = { lo: number; hi: number; values: number[] }
const yOf = (f: Frame, v: number) => PAD.top + PLOT_H - ((v - f.lo) / (f.hi - f.lo)) * PLOT_H

function Grid({ frame, width }: { frame: Frame; width: number }) {
  return (
    <g>
      {frame.values.map((v) => (
        <g key={v}>
          <line
            x1={PAD.left}
            x2={width - PAD.right}
            y1={yOf(frame, v)}
            y2={yOf(frame, v)}
            className={v === 0 ? "stroke-muted-foreground/50" : "stroke-border"}
            strokeWidth={1}
          />
          <text
            x={PAD.left - 8}
            y={yOf(frame, v)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-muted-foreground text-[12px]"
          >
            {compact.format(v)}
          </text>
        </g>
      ))}
    </g>
  )
}

export type BarDatum = { label: string; a: number; b: number }

/** Barres groupées (ex. revenus vs dépenses par mois). */
export function GroupedBars({
  data,
  names,
  title,
  width = DEFAULT_WIDTH,
  className,
}: {
  data: BarDatum[]
  names: [string, string]
  title: string
  /** largeur du viewBox ≈ largeur d'affichage en pixels */
  width?: number
  className?: string
}) {
  const plotW = width - PAD.left - PAD.right
  const frame = niceScale(0, Math.max(...data.flatMap((d) => [d.a, d.b]), 0))
  const group = plotW / data.length
  const bar = Math.min(group * 0.32, 22)
  const base = yOf(frame, 0)
  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-label={title}
        className="h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <Grid frame={frame} width={width} />
        {data.map((d, i) => {
          const cx = PAD.left + group * i + group / 2
          return (
            <g key={d.label}>
              <rect
                x={cx - bar - 1}
                y={yOf(frame, d.a)}
                width={bar}
                height={Math.max(0, base - yOf(frame, d.a))}
                rx={3}
                className="fill-emerald-500"
              >
                <title>{`${d.label} — ${names[0]} : ${full.format(d.a)} €`}</title>
              </rect>
              <rect
                x={cx + 1}
                y={yOf(frame, d.b)}
                width={bar}
                height={Math.max(0, base - yOf(frame, d.b))}
                rx={3}
                className="fill-red-500"
              >
                <title>{`${d.label} — ${names[1]} : ${full.format(d.b)} €`}</title>
              </rect>
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                className="fill-muted-foreground text-[12px] capitalize"
              >
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption className="text-muted-foreground mt-1 flex justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-emerald-500" /> {names[0]}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-red-500" /> {names[1]}
        </span>
      </figcaption>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Période</th>
            <th>{names[0]}</th>
            <th>{names[1]}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{full.format(d.a)} €</td>
              <td>{full.format(d.b)} €</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export type PointDatum = { label: string; value: number }

/** Courbe avec aire (ex. évolution du solde). */
export function AreaLine({
  data,
  title,
  width = DEFAULT_WIDTH,
  className,
}: {
  data: PointDatum[]
  title: string
  /** largeur du viewBox ≈ largeur d'affichage en pixels */
  width?: number
  className?: string
}) {
  const plotW = width - PAD.left - PAD.right
  const values = data.map((d) => d.value)
  const frame = niceScale(Math.min(...values, 0), Math.max(...values, 0))
  const step = data.length > 1 ? plotW / (data.length - 1) : 0
  const pts = data.map((d, i) => ({ x: PAD.left + step * i, y: yOf(frame, d.value), d }))
  const line = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ")
  const base = yOf(frame, Math.max(frame.lo, 0))
  const area = `${line} L${pts.at(-1)!.x.toFixed(1)},${base} L${pts[0].x.toFixed(1)},${base} Z`
  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-label={title}
        className="h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <Grid frame={frame} width={width} />
        <path d={area} className="fill-primary/15" />
        <path
          d={line}
          fill="none"
          className="stroke-primary"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {pts.map((p) => (
          <g key={p.d.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r={3.5}
              className="fill-background stroke-primary"
              strokeWidth={2}
            >
              <title>{`${p.d.label} : ${full.format(p.d.value)} €`}</title>
            </circle>
            <text
              x={p.x}
              y={H - 8}
              textAnchor="middle"
              className="fill-muted-foreground text-[12px] capitalize"
            >
              {p.d.label}
            </text>
          </g>
        ))}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Mois</th>
            <th>Montant</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{full.format(d.value)} €</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export type ShareDatum = { id: string; label: string; value: number; color: string; share: number }

/** Barres horizontales avec part du total (ex. dépenses par catégorie). */
export function ShareBars({
  data,
  format,
  className,
}: {
  data: ShareDatum[]
  format: (n: number) => string
  className?: string
}) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ul className={cn("grid gap-3", className)}>
      {data.map((d) => (
        <li key={d.id} className="grid gap-1.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: d.color }}
                aria-hidden
              />
              <span className="truncate">{d.label}</span>
            </span>
            <span className="text-muted-foreground shrink-0 tabular-nums">
              {format(d.value)} · {Math.round(d.share * 100)} %
            </span>
          </div>
          <div
            className="bg-muted h-2 overflow-hidden rounded-full"
            role="img"
            aria-label={`${d.label} : ${Math.round(d.share * 100)} % des dépenses`}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, backgroundColor: d.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
