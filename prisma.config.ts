import "dotenv/config"
import { defineConfig } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Les migrations passent par la connexion directe (DIRECT_URL) quand elle existe : les bases
  // managées (Neon…) fournissent aussi une URL « pooled » qui ne convient pas aux migrations.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL },
})
