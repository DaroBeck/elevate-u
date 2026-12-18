export const THEME_COOKIE = "elevateu-theme";
export type SiteTheme = "light" | "dark" | "cozy";

export function parseSiteTheme(value: unknown): SiteTheme {
  return value === "light" || value === "cozy" ? value : "dark";
}
