"use client"

import { useTheme } from "next-themes"
import { Toaster as SileoToaster } from "sileo"
import "sileo/styles.css"

export function Toaster() {
  const { resolvedTheme } = useTheme()
  return (
    <SileoToaster
      position="top-right"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      options={{ duration: 6000 }}
    />
  )
}
