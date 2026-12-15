type LinkHistoryHead = { id: string; afterUrl: string | null; beforeUrl: string | null };

export function matchingResourceRevision(
  revision: string | null, historyInstalled: boolean, latest?: LinkHistoryHead,
) {
  return !historyInstalled || (revision ?? "") === (latest?.id ?? "");
}

export function resourceUndoUrl(latest: LinkHistoryHead | undefined, current: string | null, base: string | null, validPublic: (url: string) => boolean) {
  if (!latest || latest.afterUrl !== current) return undefined;
  const before = latest.beforeUrl;
  if (before === base || (before && validPublic(before))) return before;
}
