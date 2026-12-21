import { isPreviewDeployment } from "./siteDiscovery";

// Set only when ElevateU officially launches. Absence and preview are closed.
export const updatesPublic = (): boolean =>
  process.env.ELEVATEU_OFFICIAL_LAUNCH === "1" && !isPreviewDeployment();
