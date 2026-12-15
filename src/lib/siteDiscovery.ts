export const publicSiteOrigin = "https://elevate-u-one.vercel.app";

export function isPreviewDeployment(): boolean {
  return process.env.VERCEL_ENV === "preview";
}
