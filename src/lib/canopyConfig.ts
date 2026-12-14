import "server-only";

export function canopyPreviewEnabled() {
  return process.env.VERCEL_ENV === "preview" ||
    (process.env.NODE_ENV === "development" && process.env.CANOPY_LOCAL_TEST === "1");
}
