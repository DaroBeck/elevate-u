import "server-only";
import { isClerkConfigured } from "./clerk";
import { isDatabaseConfigured } from "./prisma";

// Deliberately separate from Canopy. Configure and verify the isolated schema
// before enabling real remote matches on a deployment.
export const revisionDuelsEnabled=()=>process.env.REVISION_DUELS_ENABLED==="1"&&isClerkConfigured&&isDatabaseConfigured;
