/** Local-only reader positions. Never store PDF URLs or document bodies. */
const key = (scope: string) => "elevateu:notebook-reader-positions:v1:" + encodeURIComponent(scope);
const limit = 80;

export function notebookPaperPage(value: unknown) {
  const candidate = typeof value === "string" && /^[1-9]\d{0,3}$/.test(value) ? Number(value) : value;
  return typeof candidate === "number" && Number.isInteger(candidate) && candidate >= 1 && candidate <= 9999
    ? candidate : undefined;
}

type PositionStorage = Pick<Storage,"getItem"|"setItem">;
function readAll(storage: PositionStorage, scope: string): [string,number][] {
  const raw: unknown = JSON.parse(storage.getItem(key(scope)) ?? "null");
  if (!Array.isArray(raw)) return [];
  return raw.slice(0,limit).filter((entry): entry is [string,number] =>
    Array.isArray(entry) && typeof entry[0] === "string" && entry[0].length <= 1600 && typeof entry[1] === "number" && notebookPaperPage(entry[1]) !== undefined);
}
export function readNotebookReaderPage(storage: PositionStorage, scope: string, document: string): number | undefined {
  try { return readAll(storage,scope).find(([id]) => id === document)?.[1]; }
  catch { return undefined; }
}
export function saveNotebookReaderPage(storage: PositionStorage, scope: string, document: string, page: number) {
  if (!document || document.length > 1600 || notebookPaperPage(page) === undefined) return;
  try {
    let prior: [string,number][];
    try { prior=readAll(storage,scope); } catch { prior=[]; }
    if (prior[0]?.[0] === document && prior[0][1] === page) return;
    storage.setItem(key(scope),JSON.stringify([[document,page],...prior.filter(([id])=>id!==document)].slice(0,limit)));
  } catch { /* browsing works without storage */ }
}
