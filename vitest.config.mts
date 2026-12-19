import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // fuseau fixe : les calculs de dates de l'app sont en UTC, les tests ne doivent pas dépendre de la machine
    env: { TZ: "UTC" },
  },
})
