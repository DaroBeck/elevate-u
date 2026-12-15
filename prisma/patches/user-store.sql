-- Account sync for the Student Hub (UserStore in prisma/schema.prisma).
-- Additive and idempotent: apply once per environment, against that
-- environment's own database:
--   npx prisma db execute --file prisma/patches/user-store.sql --schema prisma/schema.prisma
BEGIN;
CREATE TABLE IF NOT EXISTS "UserStore" (
  "userId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserStore_pkey" PRIMARY KEY ("userId", "key")
);
COMMIT;
