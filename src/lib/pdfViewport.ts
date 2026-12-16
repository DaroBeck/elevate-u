export function pdfViewport(url: string, page?: number, zoom?: string) {
  const i = url.indexOf("#");
  const base = i < 0 ? url : url.slice(0, i);
  const hash = i < 0 ? "" : url.slice(i + 1);
  if (page === undefined && zoom === undefined) return url;
  // Named destinations are not form parameters. Keep them until the learner
  // explicitly chooses a page, but do not append a second fragment.
  if (hash && !hash.includes("=") && page === undefined) return url;
  const params = new URLSearchParams(hash.includes("=") ? hash : "");
  if (page !== undefined) {
    params.delete("nameddest");
    params.set("page", String(page));
  }
  if (zoom !== undefined) {
    params.delete("view");
    if (zoom === "width") params.set("view", "FitH");
    else params.set("zoom", zoom);
    if (zoom === "width") params.delete("zoom");
  }
  return base + "#" + params.toString();
}

export function pdfStartingPage(url: string) {
  const page = Number(new URLSearchParams(url.split("#")[1]).get("page"));
  return Number.isInteger(page) && page >= 1 && page <= 9999 ? page : 1;
}
