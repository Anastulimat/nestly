"use client"

import Link from "next/link"
import { Download, Ellipsis, Tags, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/** Actions secondaires de la page Transactions, regroupées dans un menu. */
export function TransactionsToolsMenu({
  exportHref,
  canImport,
}: {
  exportHref: string
  canImport: boolean
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <Ellipsis className="size-4" /> Outils
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem render={<Link href="/settings/categories" />}>
          <Tags className="size-4" /> Catégories
        </DropdownMenuItem>
        {canImport && (
          <DropdownMenuItem render={<Link href="/transactions/import" />}>
            <Upload className="size-4" /> Importer
          </DropdownMenuItem>
        )}
        {/* vrai lien <a> : c'est un téléchargement de fichier */}
        <DropdownMenuItem render={<a href={exportHref} />}>
          <Download className="size-4" /> Exporter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
