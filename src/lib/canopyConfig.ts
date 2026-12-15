import "server-only";
import { isClerkConfigured } from "./clerk";
import { isDatabaseConfigured } from "./prisma";

// Keep account features off until production credentials, isolated data,
// schema and release readiness have been explicitly checked.
export const canopyEnabled = () => process.env.CANOPY_ENABLED === "1" && isClerkConfigured && isDatabaseConfigured;
export const studySyncEnabled = () => process.env.STUDY_SYNC_ENABLED === "1" && isClerkConfigured && isDatabaseConfigured;
