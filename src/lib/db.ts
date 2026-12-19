import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

const globalForPrisma = globalThis as unknown as { prismaClientV3?: PrismaClient }

export const db =
  globalForPrisma.prismaClientV3 ??
  new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

if (process.env.NODE_ENV !== "production") globalForPrisma.prismaClientV3 = db
