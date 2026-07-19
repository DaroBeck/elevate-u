import { PrismaClient } from "@prisma/client";

// Whether a database is wired up. Queries throw without DATABASE_URL, so
// callers gate on this (like isClerkConfigured / isStorageConfigured).
export const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
