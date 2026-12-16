// Use an explicit PDF hint only for documents with a known content type whose
// URL has no extension (for example, a freshly generated PDF blob).
export function navigationTarget(href?: string, documentType?: "pdf"): "_blank" | undefined {
  if (!href) return undefined;
  if (documentType === "pdf" && href.startsWith("blob:")) return "_blank";
  if (/^data:application\/pdf[;,]/i.test(href)) return "_blank";
  try {
    const url = new URL(href, "https://elevate-u.example");
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    if (documentType === "pdf" || /\.pdf$/i.test(decodeURIComponent(url.pathname))) return "_blank";
  } catch { /* Unknown URLs do not get a separate browsing context. */ }
  return undefined;
}

// Staff-authored rich text already follows the editor's existing trust rules.
// Normalise only anchor browsing targets here; this is not an HTML sanitizer.
export function normaliseRichLinkTargets(html: string) {
  return html.replace(/<a(?=[\s>])((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, (_, raw: string) => {
    const attributes = raw.match(/[^\s=<>"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g) ?? [];
    const href = attributes.find(attr => /^href\s*=/i.test(attr))?.replace(/^href\s*=\s*["']?|["']$/gi, "");
    const filtered = attributes.filter(attr => !/^target(?:\s*=|$)/i.test(attr));
    const separate = navigationTarget(href) === "_blank";
    if (separate) {
      const rel = filtered.findIndex(attr => /^rel(?:\s*=|$)/i.test(attr));
      if (rel >= 0) filtered.splice(rel, 1);
      filtered.push('target="_blank"', 'rel="noopener noreferrer"');
    }
    return "<a" + (filtered.length ? " " + filtered.join(" ") : "") + ">";
  });
}
