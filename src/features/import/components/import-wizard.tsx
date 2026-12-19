"use client"

import { AlertTriangle, CheckCircle2, FileUp } from "lucide-react"
import Link from "next/link"
import { useMemo, useState, useTransition } from "react"
import { toast } from "@/lib/toast"
import { ColorDot, SelectInput } from "@/components/select-input"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { decodeCsvBytes, parseCsv } from "@/lib/csv"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"
import { importTransactionsAction, previewImportAction } from "../actions"
import { buildRows, guessMapping, MAX_ROWS, type Mapping, type ParsedRow } from "../mapping"

type Account = { id: string; name: string; color: string | null }
type PreviewRow = ParsedRow & { duplicate: boolean; resolvedCategory: string | null }

const MAX_BYTES = 5 * 1024 * 1024

export function ImportWizard({ accounts, currency }: { accounts: Account[]; currency: string }) {
  const [fileName, setFileName] = useState("")
  const [table, setTable] = useState<string[][] | null>(null)
  const [mapping, setMapping] = useState<Mapping | null>(null)
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "")
  const [error, setError] = useState("")
  const [preview, setPreview] = useState<PreviewRow[] | null>(null)
  const [selected, setSelected] = useState<boolean[]>([])
  const [done, setDone] = useState<{ imported: number; skipped: number } | null>(null)
  const [pending, start] = useTransition()

  const header = useMemo(() => table?.[0] ?? [], [table])
  const built = useMemo(
    () => (table && mapping ? buildRows(table, mapping) : null),
    [table, mapping],
  )
  const columnOptions = (withNone = false) => [
    ...(withNone ? [{ value: "-1", label: "— aucune —", muted: true }] : []),
    ...header.map((h, i) => ({
      value: String(i),
      label: mapping?.hasHeader ? `${h.trim() || `Colonne ${i + 1}`}` : `Colonne ${i + 1}`,
    })),
  ]

  async function onFile(file: File | undefined) {
    setError("")
    setPreview(null)
    setDone(null)
    if (!file) return
    if (file.size > MAX_BYTES) return setError("Fichier trop volumineux (5 Mo maximum).")
    const text = decodeCsvBytes(await file.arrayBuffer())
    const rows = parseCsv(text)
    if (rows.length < 2)
      return setError("Le fichier doit contenir une ligne d'en-têtes et au moins une ligne.")
    setFileName(file.name)
    setTable(rows)
    setMapping(guessMapping(rows[0]))
  }

  function runPreview() {
    if (!built || !accountId) return
    start(async () => {
      const r = await previewImportAction({
        accountId,
        rows: built.rows.map((x) => ({ ...x, selected: true })),
      })
      if (r.error !== undefined) return void toast.error(r.error)
      const rows = built.rows.map((x, i) => ({
        ...x,
        duplicate: r.rows[i].duplicate,
        resolvedCategory: r.rows[i].category,
      }))
      setPreview(rows)
      setSelected(rows.map((x) => !x.duplicate)) // les doublons probables sont décochés
    })
  }

  function runImport() {
    if (!preview) return
    start(async () => {
      const r = await importTransactionsAction({
        accountId,
        rows: preview.map((x, i) => ({
          date: x.date,
          description: x.description,
          amount: x.amount,
          category: x.category,
          selected: selected[i],
        })),
      })
      if (r.error) return void toast.error(r.error)
      toast.success(
        `${r.imported} transaction${(r.imported ?? 0) > 1 ? "s" : ""} importée${(r.imported ?? 0) > 1 ? "s" : ""}.`,
      )
      setDone({ imported: r.imported ?? 0, skipped: r.skipped ?? 0 })
      setPreview(null)
      setTable(null)
      setMapping(null)
    })
  }

  if (done)
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <CheckCircle2 className="size-10 text-emerald-500" />
          <h2 className="text-lg font-medium">
            {done.imported} transaction{done.imported > 1 ? "s" : ""} importée
            {done.imported > 1 ? "s" : ""}
          </h2>
          {done.skipped > 0 && (
            <p className="text-muted-foreground text-sm">
              {done.skipped} ligne{done.skipped > 1 ? "s" : ""} ignorée{done.skipped > 1 ? "s" : ""}{" "}
              (décochée{done.skipped > 1 ? "s" : ""}).
            </p>
          )}
          <div className="flex gap-2">
            <Link href="/transactions" className={buttonVariants()}>
              Voir les transactions
            </Link>
            <Button variant="outline" onClick={() => setDone(null)}>
              Importer un autre fichier
            </Button>
          </div>
        </CardContent>
      </Card>
    )

  const count = selected.filter(Boolean).length
  const dupCount = preview?.filter((r) => r.duplicate).length ?? 0
  const total = preview?.reduce((s, r, i) => (selected[i] ? s + r.amount : s), 0) ?? 0

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Fichier et compte</CardTitle>
          <CardDescription>
            Export CSV de votre banque (UTF-8 ou Windows-1252, séparateur « ; » « , » ou tabulation,
            5 Mo et {MAX_ROWS} lignes maximum).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="file">Fichier CSV</Label>
            <Input
              id="file"
              type="file"
              accept=".csv,text/csv,text/plain"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            {fileName && table && (
              <p className="text-muted-foreground text-xs">
                {fileName} · {table.length - (mapping?.hasHeader ? 1 : 0)} ligne(s) lue(s)
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="account">Compte de destination</Label>
            <SelectInput
              id="account"
              value={accountId}
              onValueChange={(v) => {
                setAccountId(v)
                setPreview(null)
              }}
              options={accounts.map((a) => ({
                value: a.id,
                label: a.name,
                icon: <ColorDot color={a.color} />,
              }))}
            />
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm sm:col-span-2">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {table && mapping && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">2. Colonnes</CardTitle>
            <CardDescription>
              Nestly a deviné les colonnes ; vérifiez-les avec l&apos;aperçu des premières lignes.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-primary size-4"
                checked={mapping.hasHeader}
                onChange={(e) => {
                  setMapping({ ...mapping, hasHeader: e.target.checked })
                  setPreview(null)
                }}
              />
              La première ligne contient les en-têtes
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["date", "Date", false],
                  ["description", "Libellé", false],
                  ["category", "Catégorie (facultatif)", true],
                ] as const
              ).map(([k, label, optional]) => (
                <div key={k} className="grid gap-2">
                  <Label>{label}</Label>
                  <SelectInput
                    aria-label={label}
                    value={String(mapping[k])}
                    onValueChange={(v) => {
                      setMapping({ ...mapping, [k]: Number(v) })
                      setPreview(null)
                    }}
                    options={columnOptions(optional)}
                  />
                </div>
              ))}
            </div>
            <fieldset className="grid gap-3">
              <legend className="mb-1 text-sm font-medium">Montants</legend>
              <div className="bg-muted grid w-fit grid-cols-2 gap-1 rounded-lg p-1 text-sm">
                {(
                  [
                    ["single", "Une colonne (négatif = dépense)"],
                    ["split", "Débit et crédit séparés"],
                  ] as const
                ).map(([v, label]) => (
                  <label
                    key={v}
                    className={cn(
                      "cursor-pointer rounded-md px-3 py-1.5 text-center font-medium",
                      mapping.mode === v ? "bg-background shadow-sm" : "text-muted-foreground",
                    )}
                  >
                    <input
                      type="radio"
                      name="mode"
                      className="sr-only"
                      checked={mapping.mode === v}
                      onChange={() => {
                        setMapping({ ...mapping, mode: v })
                        setPreview(null)
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {mapping.mode === "single" ? (
                  <div className="grid gap-2">
                    <Label>Colonne montant</Label>
                    <SelectInput
                      aria-label="Colonne montant"
                      value={String(mapping.amount)}
                      onValueChange={(v) => {
                        setMapping({ ...mapping, amount: Number(v) })
                        setPreview(null)
                      }}
                      options={columnOptions()}
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid gap-2">
                      <Label>Colonne débit</Label>
                      <SelectInput
                        aria-label="Colonne débit"
                        value={String(mapping.debit)}
                        onValueChange={(v) => {
                          setMapping({ ...mapping, debit: Number(v) })
                          setPreview(null)
                        }}
                        options={columnOptions()}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Colonne crédit</Label>
                      <SelectInput
                        aria-label="Colonne crédit"
                        value={String(mapping.credit)}
                        onValueChange={(v) => {
                          setMapping({ ...mapping, credit: Number(v) })
                          setPreview(null)
                        }}
                        options={columnOptions()}
                      />
                    </div>
                  </>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-primary size-4"
                  checked={mapping.invert}
                  onChange={(e) => {
                    setMapping({ ...mapping, invert: e.target.checked })
                    setPreview(null)
                  }}
                />
                Inverser les signes (relevé de carte de crédit : achats positifs)
              </label>
            </fieldset>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 text-muted-foreground text-left">
                  <tr>
                    {header.map((h, i) => (
                      <th key={i} className="px-2 py-1.5 font-medium whitespace-nowrap">
                        {mapping.hasHeader ? h || `Colonne ${i + 1}` : `Colonne ${i + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {table
                    .slice(mapping.hasHeader ? 1 : 0, (mapping.hasHeader ? 1 : 0) + 3)
                    .map((r, i) => (
                      <tr key={i}>
                        {header.map((_, j) => (
                          <td key={j} className="max-w-48 truncate px-2 py-1.5">
                            {r[j]}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {built && (
              <p className="text-sm">
                <strong>{built.rows.length}</strong> ligne{built.rows.length > 1 ? "s" : ""} valide
                {built.rows.length > 1 ? "s" : ""}
                {built.errors.length > 0 && (
                  <span className="text-amber-600">
                    {" "}
                    · {built.errors.length} illisible{built.errors.length > 1 ? "s" : ""} (ignorée
                    {built.errors.length > 1 ? "s" : ""})
                  </span>
                )}
                {built.tooMany && (
                  <span className="text-destructive">
                    {" "}
                    · seules les {MAX_ROWS} premières sont conservées
                  </span>
                )}
              </p>
            )}
            {built && built.errors.length > 0 && (
              <details className="text-muted-foreground text-xs">
                <summary className="cursor-pointer">Voir les lignes ignorées</summary>
                <ul className="mt-1 grid gap-0.5">
                  {built.errors.slice(0, 20).map((e) => (
                    <li key={e.line}>
                      Ligne {e.line} : {e.message}
                    </li>
                  ))}
                  {built.errors.length > 20 && <li>… et {built.errors.length - 20} autres</li>}
                </ul>
              </details>
            )}
            <Button
              className="w-fit"
              disabled={pending || !built || built.rows.length === 0 || !accountId}
              onClick={runPreview}
            >
              <FileUp className="size-4" /> Aperçu de l&apos;import
            </Button>
          </CardContent>
        </Card>
      )}

      {preview && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">3. Vérification</CardTitle>
            <CardDescription>
              {dupCount > 0
                ? `${dupCount} doublon${dupCount > 1 ? "s" : ""} probable${dupCount > 1 ? "s" : ""} (même compte, jour, montant et libellé qu'une transaction existante) : décoché${dupCount > 1 ? "s" : ""} par défaut.`
                : "Aucun doublon détecté."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="max-h-[28rem] overflow-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-muted-foreground sticky top-0 text-left">
                  <tr>
                    <th className="w-10 px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label="Tout sélectionner"
                        className="accent-primary size-4"
                        checked={selected.every(Boolean)}
                        onChange={(e) => setSelected(selected.map(() => e.target.checked))}
                      />
                    </th>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Libellé</th>
                    <th className="px-3 py-2 font-medium">Catégorie</th>
                    <th className="px-3 py-2 text-right font-medium">Montant</th>
                    <th className="px-3 py-2 font-medium">État</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {preview.map((r, i) => (
                    <tr key={r.line} className={cn(!selected[i] && "opacity-50")}>
                      <td className="px-3 py-1.5">
                        <input
                          type="checkbox"
                          aria-label={`Importer la ligne ${r.line}`}
                          className="accent-primary size-4"
                          checked={selected[i]}
                          onChange={(e) =>
                            setSelected(selected.map((s, j) => (j === i ? e.target.checked : s)))
                          }
                        />
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {r.date.split("-").reverse().join("/")}
                      </td>
                      <td className="max-w-64 truncate px-3 py-1.5">{r.description}</td>
                      <td className="text-muted-foreground px-3 py-1.5">
                        {r.resolvedCategory ??
                          (r.category ? (
                            <span title="Catégorie inconnue : la transaction sera sans catégorie">
                              {r.category} ?
                            </span>
                          ) : (
                            "—"
                          ))}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-1.5 text-right font-medium whitespace-nowrap tabular-nums",
                          r.amount < 0
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-600 dark:text-emerald-400",
                        )}
                      >
                        {r.amount > 0 ? "+" : "−"}
                        {moneyNode(Math.abs(r.amount), currency)}
                      </td>
                      <td className="px-3 py-1.5">
                        {r.duplicate ? (
                          <Badge
                            variant="outline"
                            className="gap-1 border-amber-500/50 font-normal text-amber-600"
                          >
                            <AlertTriangle className="size-3" /> Doublon probable
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="font-normal">
                            Nouveau
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                <strong>{count}</strong> sur {preview.length} sélectionnée{count > 1 ? "s" : ""} ·
                solde{" "}
                <span className={cn("tabular-nums", total < 0 && "text-destructive")}>
                  {moneyNode(total, currency)}
                </span>
              </p>
              <Button disabled={pending || count === 0} onClick={runImport}>
                Importer {count} transaction{count > 1 ? "s" : ""}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
