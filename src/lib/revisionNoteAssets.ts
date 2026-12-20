import { parseNoteNavigation, type NoteNavigation } from "./revisionNoteNavigation";

export const noteUploadMaxPages = 60;
export const noteUploadMaxBytes = 4 * 1024 * 1024;
export const noteBundleId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export type NoteBundle = { id: string; pages: number; navigation?: NoteNavigation; courseReader?: true };

export function parseNoteBundle(value: unknown): NoteBundle | undefined {
  if (!value || typeof value !== "object") return;
  const {id, pages, navigation, courseReader} = value as Partial<NoteBundle>;
  if (typeof id === "string" && noteBundleId.test(id) && typeof pages === "number" &&
    Number.isInteger(pages) && pages >= 1 && pages <= noteUploadMaxPages) return {id, pages, ...(navigation ? {navigation:parseNoteNavigation(navigation,pages)} : {}), ...(courseReader === true ? {courseReader:true as const} : {})};
}

export function noteAssetNumber(asset: string, pages: number): number | null {
  const n = /^p[1-9]\d?$/.test(asset) ? Number(asset.slice(1)) : 0;
  return n > 0 && n <= pages ? n : null;
}

export function noteAssetPath(coursePath: string, index: number, asset: string) {
  return "/api/revision-notes" + coursePath + "/" + index + "/" + asset;
}

export function noteAssetAllowed(asset: string, pages: number, canView: boolean, canDownload: boolean) {
  return canView && (asset === "download" ? canDownload : noteAssetNumber(asset, pages) !== null);
}

export function legacyNotesLink(raw: string | undefined): string | undefined {
  if (!raw || !/^https:\/\//i.test(raw)) return;
  try { const url = new URL(raw); if (!url.username && !url.password) return url.href; } catch {}
}
