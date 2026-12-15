import "server-only";
import { isClerkConfigured } from "./clerk";
import { isDatabaseConfigured } from "./prisma";

// Account sync (docs/account-sync.md) stays off until ACCOUNT_SYNC_ENABLED=1 is
// set, after prisma/patches/user-store.sql has been applied to that environment.
export const accountSyncEnabled = () => process.env.ACCOUNT_SYNC_ENABLED === "1" && isClerkConfigured && isDatabaseConfigured;
