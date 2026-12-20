"use client"

/**
 * Graphiques SVG interactifs, sans dépendance : survol (souris, toucher, clavier) avec infobulle
 * et mise en évidence, couleurs héritées du thème (clair / sombre). Chaque graphique garde une
 * alternative textuelle (`aria-label` + tableau masqué).
 * Les montants sont formatés ici à partir d'un code devise (une fonction ne peut pas être passée
 * d'un composant serveur à un composant client).
 */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { CategoryChip } from "@/lib/category-icons"
import { formatMoney } from "@/lib/money"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"

const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 })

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

/** Largeur du `viewBox` avant la première mesure (rendu serveur). */
const DEFAULT_WIDTH = 560
const MIN_WIDTH = 280
const H = 240
const PAD = { top: 12, right: 12, bottom: 28, left: 48 }
const PLOT_H = H - PAD.top - PAD.bottom

const MIN_FILL_H = 240

/**
 * Mesure la taille réelle du conteneur et la renvoie comme taille du `viewBox` : le SVG est alors
 * affiché à l'échelle 1:1, donc le texte des axes garde la même taille (en pixels) sur petit comme sur grand écran.
 * `fixed` force une largeur ; `fill` fait aussi suivre la hauteur du conteneur (sinon hauteur fixe `H`).
 */
function useChartWidth(fixed?: number, fill = false) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: DEFAULT_WIDTH, h: MIN_FILL_H })
  useEffect(() => {
    const el = ref.current
    if (!el || (fixed && !fill)) return
    const update = () => {
      const w = Math.max(MIN_WIDTH, Math.round(el.clientWidth))
      const h = Math.max(MIN_FILL_H, Math.round(el.clientHeight))
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fixed, fill])
  return [ref, fixed ?? size.w, fill ? size.h : H] as const
}

type Frame = { lo: number; hi: number; values: number[] }
const yOf = (f: Frame, v: number, h = H) => {
  const plotH = h - PAD.top - PAD.bottom
  return PAD.top + plotH - ((v - f.lo) / (f.hi - f.lo)) * plotH
}

/** Infobulle positionnée en % du conteneur (suit l'échelle du SVG), bornée pour ne pas déborder. */
function Tooltip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div
      role="status"
      className="bg-popover text-popover-foreground pointer-events-none absolute z-10 min-w-32 rounded-lg border px-3 py-2 text-xs whitespace-nowrap shadow-md"
      style={{
        left: `${Math.min(85, Math.max(15, x))}%`,
        top: `${y}%`,
        transform: "translate(-50%, calc(-100% - 8px))",
      }}
    >
      {children}
    </div>
  )
}

function Swatch({ className, color }: { className?: string; color?: string }) {
  return (
    <span
      className={cn("inline-block size-2.5 shrink-0 rounded-sm", className)}
      style={color ? { backgroundColor: color } : undefined}
      aria-hidden
    />
  )
}

function Grid({
  frame,
  width,
  height = H,
  fmt = (v: number) => compact.format(v),
}: {
  frame: Frame
  width: number
  height?: number
  fmt?: (v: number) => string
}) {
  return (
    <g>
      {frame.values.map((v) => (
        <g key={v}>
          <line
            x1={PAD.left}
            x2={width - PAD.right}
            y1={yOf(frame, v, height)}
            y2={yOf(frame, v, height)}
            className={v === 0 ? "stroke-muted-foreground/50" : "stroke-border"}
            strokeWidth={1}
          />
          <text
            x={PAD.left - 8}
            y={yOf(frame, v, height)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-muted-foreground text-[12px]"
          >
            {fmt(v)}
          </text>
        </g>
      ))}
    </g>
  )
}

export type BarDatum = { label: string; a: number; b: number }

/** Barres groupées (ex. revenus vs dépenses par mois) ; survol d'une période = détail + solde. */
export function GroupedBars({
  data,
  names,
  title,
  currency,
  width: widthProp,
  fill = false,
  className,
}: {
  data: BarDatum[]
  names: [string, string]
  title: string
  currency: string
  /** largeur du viewBox ≈ largeur d'affichage en pixels */
  width?: number
  /** remplit la hauteur du conteneur (qui doit avoir une hauteur définie : flex-1 ou grille étirée) */
  fill?: boolean
  className?: string
}) {
  const [boxRef, width, h] = useChartWidth(widthProp, fill)
  const [active, setActive] = useState<number | null>(null)
  const moneyEl = (n: number) => moneyNode(n, currency)
  const plotW = width - PAD.left - PAD.right
  const frame = niceScale(0, Math.max(...data.flatMap((d) => [d.a, d.b]), 0))
  const group = plotW / data.length
  const bar = Math.min(group * 0.32, 22)
  const base = yOf(frame, 0, h)
  const cur = active === null ? null : data[active]
  return (
    <figure className={cn(fill && "flex flex-col", className)}>
      <div
        ref={boxRef}
        className={cn("relative", fill && "min-h-60 flex-1")}
        onPointerLeave={() => setActive(null)}
      >
        <svg
          viewBox={`0 0 ${width} ${h}`}
          role="img"
          aria-label={title}
          className={fill ? "absolute inset-0 size-full" : "h-auto w-full"}
          preserveAspectRatio="xMidYMid meet"
        >
          <Grid frame={frame} width={width} height={h} />
          {data.map((d, i) => {
            const cx = PAD.left + group * i + group / 2
            const dim = active !== null && active !== i
            return (
              <g key={d.label} className={cn("transition-opacity", dim && "opacity-40")}>
                {active === i && (
                  <rect
                    x={cx - group / 2 + 2}
                    y={PAD.top}
                    width={group - 4}
                    height={h - PAD.top - PAD.bottom}
                    rx={6}
                    className="fill-muted/60"
                  />
                )}
                <rect
                  x={cx - bar - 1}
                  y={yOf(frame, d.a, h)}
                  width={bar}
                  height={Math.max(0, base - yOf(frame, d.a, h))}
                  rx={3}
                  className="fill-emerald-500"
                />
                <rect
                  x={cx + 1}
                  y={yOf(frame, d.b, h)}
                  width={bar}
                  height={Math.max(0, base - yOf(frame, d.b, h))}
                  rx={3}
                  className="fill-red-500"
                />
                <text
                  x={cx}
                  y={h - 8}
                  textAnchor="middle"
                  className={cn(
                    "fill-muted-foreground text-[12px] capitalize",
                    active === i && "fill-foreground font-medium",
                  )}
                >
                  {d.label}
                </text>
                {/* zone de survol couvrant toute la hauteur de la période */}
                <rect
                  x={cx - group / 2}
                  y={0}
                  width={group}
                  height={h}
                  fill="transparent"
                  tabIndex={0}
                  role="presentation"
                  className="cursor-pointer outline-none"
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
              </g>
            )
          })}
        </svg>
        {cur && active !== null && (
          <Tooltip
            x={((PAD.left + group * active + group / 2) / width) * 100}
            y={(Math.min(yOf(frame, cur.a, h), yOf(frame, cur.b, h)) / h) * 100}
          >
            <p className="mb-1 font-medium capitalize">{cur.label}</p>
            <p className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5">
                <Swatch className="bg-emerald-500" /> {names[0]}
              </span>
              <span className="font-medium tabular-nums">{moneyEl(cur.a)}</span>
            </p>
            <p className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5">
                <Swatch className="bg-red-500" /> {names[1]}
              </span>
              <span className="font-medium tabular-nums">{moneyEl(cur.b)}</span>
            </p>
            <p className="text-muted-foreground mt-1 flex items-center justify-between gap-4 border-t pt-1">
              <span>Solde</span>
              <span
                className={cn(
                  "font-medium tabular-nums",
                  cur.a - cur.b >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive",
                )}
              >
                {moneyEl(Math.round((cur.a - cur.b) * 100) / 100)}
              </span>
            </p>
          </Tooltip>
        )}
      </div>
      <figcaption className="text-muted-foreground mt-1 flex justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <Swatch className="bg-emerald-500" /> {names[0]}
        </span>
        <span className="flex items-center gap-1.5">
          <Swatch className="bg-red-500" /> {names[1]}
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
              <td>{moneyEl(d.a)}</td>
              <td>{moneyEl(d.b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export type DayDatum = { day: number; label: string; value: number }

/** Dépenses jour par jour sur un mois : barres, moyenne en pointillés, infobulle avec cumul. */
export function DailyBars({
  data,
  title,
  currency,
  width: widthProp,
  className,
}: {
  data: DayDatum[]
  title: string
  currency: string
  /** largeur du viewBox ≈ largeur d'affichage en pixels */
  width?: number
  className?: string
}) {
  const [boxRef, width] = useChartWidth(widthProp)
  const [active, setActive] = useState<number | null>(null)
  const moneyEl = (n: number) => moneyNode(n, currency)
  const plotW = width - PAD.left - PAD.right
  const frame = niceScale(0, Math.max(...data.map((d) => d.value), 0))
  const group = plotW / data.length
  const bar = Math.max(2, Math.min(group * 0.68, 22))
  const base = yOf(frame, 0)
  const total = data.reduce((s, d) => s + d.value, 0)
  const avg = data.length ? total / data.length : 0
  const cumul = data.reduce<number[]>((acc, d) => [...acc, (acc.at(-1) ?? 0) + d.value], [])
  const showLabel = (d: DayDatum) => d.day === 1 || d.day % 5 === 0 || d.day === data.length
  const cx = (i: number) => PAD.left + group * i + group / 2
  const cur = active === null ? null : data[active]
  return (
    <figure className={className}>
      <div ref={boxRef} className="relative" onPointerLeave={() => setActive(null)}>
        <svg
          viewBox={`0 0 ${width} ${H}`}
          role="img"
          aria-label={title}
          className="h-auto w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <Grid frame={frame} width={width} />
          {avg > 0 && (
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={yOf(frame, avg)}
              y2={yOf(frame, avg)}
              className="stroke-muted-foreground"
              strokeDasharray="5 4"
              strokeWidth={1.25}
            />
          )}
          {data.map((d, i) => (
            <g key={d.day}>
              {active === i && (
                <rect
                  x={cx(i) - group / 2}
                  y={PAD.top}
                  width={group}
                  height={PLOT_H}
                  rx={4}
                  className="fill-muted/60"
                />
              )}
              <rect
                x={cx(i) - bar / 2}
                y={yOf(frame, d.value)}
                width={bar}
                height={Math.max(0, base - yOf(frame, d.value))}
                rx={Math.min(3, bar / 2)}
                className={cn(
                  "fill-red-500 transition-opacity",
                  active !== null && active !== i && "opacity-40",
                )}
              />
              {showLabel(d) && (
                <text
                  x={cx(i)}
                  y={H - 8}
                  textAnchor="middle"
                  className={cn(
                    "fill-muted-foreground text-[12px]",
                    active === i && "fill-foreground font-medium",
                  )}
                >
                  {d.day}
                </text>
              )}
              <rect
                x={cx(i) - group / 2}
                y={0}
                width={group}
                height={H}
                fill="transparent"
                tabIndex={0}
                role="presentation"
                className="cursor-pointer outline-none"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            </g>
          ))}
        </svg>
        {cur && active !== null && (
          <Tooltip
            x={(cx(active) / width) * 100}
            y={(Math.min(yOf(frame, cur.value), base - 4) / H) * 100}
          >
            <p className="mb-1 font-medium capitalize">{cur.label}</p>
            <p className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5">
                <Swatch className="bg-red-500" /> Dépenses
              </span>
              <span className="font-medium tabular-nums">{moneyEl(cur.value)}</span>
            </p>
            <p className="text-muted-foreground mt-1 flex items-center justify-between gap-4 border-t pt-1">
              <span>Cumul du mois</span>
              <span className="font-medium tabular-nums">{moneyEl(cumul[active])}</span>
            </p>
          </Tooltip>
        )}
      </div>
      <figcaption className="text-muted-foreground mt-1 flex justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <Swatch className="bg-red-500" /> Dépenses du jour
        </span>
        {avg > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="border-muted-foreground w-4 border-t border-dashed" /> Moyenne :{" "}
            {moneyEl(Math.round(avg * 100) / 100)} / jour
          </span>
        )}
      </figcaption>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Jour</th>
            <th>Dépenses</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{d.label}</td>
              <td>{moneyEl(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export type PointDatum = { label: string; value: number }

/** Courbe avec aire (ex. évolution du solde) ; survol = repère vertical + valeur du mois. */
export function AreaLine({
  data,
  title,
  currency,
  unit = "currency",
  width: widthProp,
  className,
}: {
  data: PointDatum[]
  title: string
  currency: string
  /** « percent » : valeurs en % (ex. taux d'épargne) au lieu de montants */
  unit?: "currency" | "percent"
  /** largeur du viewBox ≈ largeur d'affichage en pixels */
  width?: number
  className?: string
}) {
  const [boxRef, width] = useChartWidth(widthProp)
  const [active, setActive] = useState<number | null>(null)
  const percent = unit === "percent"
  const money = (n: number) => (percent ? `${Math.round(n * 10) / 10} %` : formatMoney(n, currency))
  const moneyEl = (n: number) => (percent ? money(n) : moneyNode(n, currency))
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
  const hit = data.length > 1 ? step : plotW
  const cur = active === null ? null : pts[active]
  return (
    <figure className={className}>
      <div ref={boxRef} className="relative" onPointerLeave={() => setActive(null)}>
        <svg
          viewBox={`0 0 ${width} ${H}`}
          role="img"
          aria-label={title}
          className="h-auto w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <Grid frame={frame} width={width} fmt={percent ? (v) => `${v} %` : undefined} />
          <path d={area} className="fill-primary/15" />
          <path
            d={line}
            fill="none"
            className="stroke-primary"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {cur && (
            <line
              x1={cur.x}
              x2={cur.x}
              y1={PAD.top}
              y2={PAD.top + PLOT_H}
              className="stroke-muted-foreground/50"
              strokeDasharray="4 4"
            />
          )}
          {pts.map((p, i) => (
            <g key={p.d.label}>
              <circle
                cx={p.x}
                cy={p.y}
                r={active === i ? 6 : 3.5}
                className="fill-background stroke-primary transition-[r]"
                strokeWidth={2}
              />
              <text
                x={p.x}
                y={H - 8}
                textAnchor="middle"
                className={cn(
                  "fill-muted-foreground text-[12px] capitalize",
                  active === i && "fill-foreground font-medium",
                )}
              >
                {p.d.label}
              </text>
              <rect
                x={p.x - hit / 2}
                y={0}
                width={hit}
                height={H}
                fill="transparent"
                tabIndex={0}
                role="presentation"
                className="cursor-pointer outline-none"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            </g>
          ))}
        </svg>
        {cur && (
          <Tooltip x={(cur.x / width) * 100} y={(cur.y / H) * 100}>
            <p className="mb-0.5 font-medium capitalize">{cur.d.label}</p>
            <p className="font-medium tabular-nums">{moneyEl(cur.d.value)}</p>
          </Tooltip>
        )}
      </div>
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
              <td>{moneyEl(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export type ShareDatum = {
  id: string
  label: string
  value: number
  color: string
  share: number
  icon?: string | null
}

/** Barres horizontales avec part du total (ex. dépenses par catégorie) ; survol = ligne mise en avant. */
export function ShareBars({
  data,
  currency,
  className,
}: {
  data: ShareDatum[]
  currency: string
  className?: string
}) {
  const [active, setActive] = useState<string | null>(null)
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ul className={cn("grid gap-1", className)} onPointerLeave={() => setActive(null)}>
      {data.map((d) => (
        <li
          key={d.id}
          tabIndex={0}
          className={cn(
            "grid gap-1.5 rounded-lg px-2 py-1.5 text-sm transition outline-none",
            active === d.id && "bg-muted/60",
            active !== null && active !== d.id && "opacity-50",
          )}
          onPointerEnter={() => setActive(d.id)}
          onFocus={() => setActive(d.id)}
          onBlur={() => setActive(null)}
        >
          <div className="flex items-center justify-between gap-3">
            <CategoryChip name={d.label} icon={d.icon} color={d.color} />
            <span className="text-muted-foreground shrink-0 tabular-nums">
              {moneyNode(d.value, currency)} · {Math.round(d.share * 100)} %
            </span>
          </div>
          <div
            className="bg-muted h-2 overflow-hidden rounded-full"
            role="img"
            aria-label={`${d.label} : ${Math.round(d.share * 100)} % des dépenses`}
          >
            <div
              className="h-full rounded-full transition-[width]"
              style={{ width: `${(d.value / max) * 100}%`, backgroundColor: d.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export type DonutDatum = { id: string; label: string; value: number; color: string }

/** Anneau avec total au centre et légende ; survol d'un segment ou d'une ligne = détail au centre. */
export function DonutChart({
  data,
  total,
  centerLabel,
  title,
  currency,
  className,
}: {
  data: DonutDatum[]
  total: number
  centerLabel: string
  title: string
  currency: string
  className?: string
}) {
  const [active, setActive] = useState<string | null>(null)
  const moneyEl = (n: number) => moneyNode(n, currency)
  const R = 62
  const C = 2 * Math.PI * R
  const sum = data.reduce((s, d) => s + d.value, 0) || 1
  const GAP = data.length > 1 ? 3 : 0
  // début de chaque segment : cumul des longueurs précédentes (calculé hors du rendu des éléments)
  const starts = data.map((_, i) =>
    data.slice(0, i).reduce((acc, d) => acc + (d.value / sum) * C, 0),
  )
  const cur = data.find((d) => d.id === active)
  return (
    <figure className={cn("grid items-center gap-5 sm:grid-cols-[auto_1fr]", className)}>
      <div className="relative mx-auto size-52" onPointerLeave={() => setActive(null)}>
        <svg viewBox="0 0 160 160" className="size-full -rotate-90" role="img" aria-label={title}>
          <circle cx="80" cy="80" r={R} fill="none" strokeWidth="20" className="stroke-muted" />
          {data.map((d, i) => {
            const len = (d.value / sum) * C
            return (
              <circle
                key={d.id}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                strokeWidth={active === d.id ? 26 : 20}
                stroke={d.color}
                strokeDasharray={`${Math.max(0, len - GAP)} ${C}`}
                strokeDashoffset={-starts[i]}
                className="cursor-pointer transition-[stroke-width,opacity]"
                style={{ opacity: active && active !== d.id ? 0.35 : 1 }}
                onPointerEnter={() => setActive(d.id)}
                onPointerDown={() => setActive(d.id)}
              />
            )
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center px-6 text-center leading-tight">
          <span className="text-xl font-semibold tabular-nums">
            {moneyEl(cur ? cur.value : total)}
          </span>
          <span className="text-muted-foreground max-w-24 truncate text-xs">
            {cur ? `${cur.label} · ${Math.round((cur.value / sum) * 100)} %` : centerLabel}
          </span>
        </div>
      </div>
      <figcaption className="w-full" onPointerLeave={() => setActive(null)}>
        {/* grille commune : noms à gauche, montants et pourcentages alignés à droite sur toutes les lignes */}
        <ul className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 gap-y-1 text-sm">
          {data.map((d) => (
            <li
              key={d.id}
              tabIndex={0}
              className={cn(
                "col-span-3 grid cursor-default grid-cols-subgrid items-center rounded-md px-1.5 py-1 transition outline-none",
                active === d.id && "bg-muted/60",
                active && active !== d.id && "opacity-50",
              )}
              onPointerEnter={() => setActive(d.id)}
              onFocus={() => setActive(d.id)}
              onBlur={() => setActive(null)}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: d.color }}
                  aria-hidden
                />
                <span className="truncate">{d.label}</span>
              </span>
              <span className="text-right font-medium tabular-nums">{moneyEl(d.value)}</span>
              <span className="text-muted-foreground min-w-10 text-right tabular-nums">
                {Math.round((d.value / sum) * 100)} %
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  )
}

const SPARK = { W: 240, H: 72, pad: 6 }

/** Position verticale (0 à 1, du haut) d'une valeur entre `lo` et `hi` dans une sparkline. */
const sparkY = (v: number, lo: number, hi: number) =>
  (SPARK.pad + (SPARK.H - SPARK.pad * 2) * (1 - (v - lo) / (hi - lo || 1))) / SPARK.H

/** Lignes de repère horizontales (haut, milieu, bas) à l'intérieur du SVG d'une sparkline. */
function SparkGrid() {
  return (
    <>
      {[0, 0.5, 1].map((t) => {
        const y = SPARK.pad + (SPARK.H - SPARK.pad * 2) * t
        return (
          <line
            key={t}
            x1={0}
            x2={SPARK.W}
            y1={y}
            y2={y}
            className="stroke-border"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
    </>
  )
}

/**
 * Axes d'une sparkline en HTML (texte net, quelle que soit la largeur) :
 * valeurs min / milieu / max à gauche, mois en dessous (un sur trois, jusqu'au dernier).
 */
function SparkAxes({
  lo,
  hi,
  labels,
  children,
}: {
  lo: number
  hi: number
  labels: string[]
  children: ReactNode
}) {
  const n = labels.length
  const ticks = labels.map((l, i) => ({ l, i })).filter(({ i }) => (n - 1 - i) % 3 === 0)
  const mid = (lo + hi) / 2
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-1.5">
      <div
        aria-hidden
        className="text-muted-foreground relative min-w-7 text-[10px] leading-none tabular-nums"
      >
        {[hi, mid, lo].map((v, k) => (
          <span
            key={k}
            className="absolute right-0 -translate-y-1/2"
            style={{ top: `${sparkY(v, lo, hi) * 100}%` }}
          >
            {compact.format(v)}
          </span>
        ))}
      </div>
      {children}
      <span />
      <div aria-hidden className="text-muted-foreground relative h-4 text-[10px] capitalize">
        {ticks.map(({ l, i }) => (
          <span
            key={i}
            className="absolute top-1 -translate-x-1/2 whitespace-nowrap"
            style={{
              left: `${((SPARK.pad + ((SPARK.W - SPARK.pad * 2) / Math.max(1, n - 1)) * i) / SPARK.W) * 100}%`,
            }}
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Mini-courbe avec axes (valeurs à gauche, mois en bas) ; survol = point et valeur du mois. */
export function Sparkline({
  values,
  labels,
  currency,
  title,
  className,
  strokeClass = "stroke-primary",
  fillClass = "fill-primary/15",
  dotClass = "fill-primary",
}: {
  values: number[]
  /** libellé de chaque valeur (ex. mois), même longueur que `values` */
  labels?: string[]
  currency?: string
  title: string
  className?: string
  strokeClass?: string
  fillClass?: string
  dotClass?: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const W = 240
  const Hh = 72
  const pad = 6
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  const step = values.length > 1 ? (W - pad * 2) / (values.length - 1) : 0
  const pts = values.map((v, i) => ({
    x: pad + step * i,
    y: pad + (Hh - pad * 2) * (1 - (v - lo) / span),
  }))
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
  const area = `${line} L${pts.at(-1)!.x.toFixed(1)},${Hh} L${pts[0].x.toFixed(1)},${Hh} Z`
  const last = pts.at(-1)!
  const shown = active === null ? last : pts[active]
  const interactive = currency !== undefined
  const plot = (
    <div
      className={cn("relative", className)}
      onPointerLeave={() => setActive(null)}
      onPointerMove={(e) => {
        if (!interactive || pts.length < 2) return
        const r = e.currentTarget.getBoundingClientRect()
        const x = ((e.clientX - r.left) / r.width) * W
        setActive(Math.min(pts.length - 1, Math.max(0, Math.round((x - pad) / step))))
      }}
    >
      <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={title} className="h-auto w-full">
        <SparkGrid />
        <path d={area} className={fillClass} />
        <path
          d={line}
          fill="none"
          className={strokeClass}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {active !== null && (
          <line
            x1={shown.x}
            x2={shown.x}
            y1={0}
            y2={Hh}
            className="stroke-muted-foreground/40"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <circle
          cx={shown.x}
          cy={shown.y}
          r={active === null ? 4 : 5}
          className={cn(dotClass, "stroke-background")}
          strokeWidth={2}
        />
      </svg>
      {interactive && active !== null && (
        <Tooltip x={(shown.x / W) * 100} y={(shown.y / Hh) * 100}>
          {labels?.[active] && <p className="mb-0.5 font-medium capitalize">{labels[active]}</p>}
          <p className="font-medium tabular-nums">{moneyNode(values[active], currency)}</p>
        </Tooltip>
      )}
    </div>
  )
  return labels ? (
    <SparkAxes lo={lo} hi={hi} labels={labels}>
      {plot}
    </SparkAxes>
  ) : (
    plot
  )
}

/** Deux courbes superposées sur la même échelle (ex. revenus et dépenses), au format des sparklines. */
export function DualSparkline({
  a,
  b,
  labels,
  names,
  currency,
  title,
  className,
}: {
  a: number[]
  b: number[]
  labels: string[]
  names: [string, string]
  currency: string
  title: string
  className?: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const W = 240
  const Hh = 72
  const pad = 6
  const hi = Math.max(...a, ...b, 0)
  const span = hi || 1
  const step = a.length > 1 ? (W - pad * 2) / (a.length - 1) : 0
  const toPts = (vs: number[]) =>
    vs.map((v, i) => ({ x: pad + step * i, y: pad + (Hh - pad * 2) * (1 - v / span) }))
  const pa = toPts(a)
  const pb = toPts(b)
  const path = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
  const i = active ?? a.length - 1
  const plot = (
    <div
      className={cn("relative", className)}
      onPointerLeave={() => setActive(null)}
      onPointerMove={(e) => {
        if (pa.length < 2) return
        const r = e.currentTarget.getBoundingClientRect()
        const x = ((e.clientX - r.left) / r.width) * W
        setActive(Math.min(pa.length - 1, Math.max(0, Math.round((x - pad) / step))))
      }}
    >
      <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={title} className="h-auto w-full">
        <SparkGrid />
        <path
          d={`${path(pa)} L${pa.at(-1)!.x.toFixed(1)},${Hh} L${pa[0].x.toFixed(1)},${Hh} Z`}
          className="fill-emerald-500/10"
        />
        <path
          d={path(pb)}
          fill="none"
          className="stroke-red-500"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={path(pa)}
          fill="none"
          className="stroke-emerald-500"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {active !== null && (
          <line
            x1={pa[i].x}
            x2={pa[i].x}
            y1={0}
            y2={Hh}
            className="stroke-muted-foreground/40"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <circle
          cx={pa[i].x}
          cy={pa[i].y}
          r={active === null ? 4 : 5}
          className="stroke-background fill-emerald-500"
          strokeWidth={2}
        />
        <circle
          cx={pb[i].x}
          cy={pb[i].y}
          r={active === null ? 4 : 5}
          className="stroke-background fill-red-500"
          strokeWidth={2}
        />
      </svg>
      {active !== null && (
        <Tooltip x={(pa[i].x / W) * 100} y={(Math.min(pa[i].y, pb[i].y) / Hh) * 100}>
          <p className="mb-0.5 font-medium capitalize">{labels[i]}</p>
          <p className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <Swatch className="bg-emerald-500" /> {names[0]}
            </span>
            <span className="font-medium tabular-nums">{moneyNode(a[i], currency)}</span>
          </p>
          <p className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <Swatch className="bg-red-500" /> {names[1]}
            </span>
            <span className="font-medium tabular-nums">{moneyNode(b[i], currency)}</span>
          </p>
        </Tooltip>
      )}
    </div>
  )
  return (
    <SparkAxes lo={0} hi={hi} labels={labels}>
      {plot}
    </SparkAxes>
  )
}
