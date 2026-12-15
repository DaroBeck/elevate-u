// Offline editorial check. The staff page never fetches URLs supplied by users.
// Node 24+: NODE_USE_ENV_PROXY=1 node --import tsx scripts/check-staff-resource-links.ts
import { writeFile } from "node:fs/promises";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { archiveSittingKey } from "../src/lib/paperPractice";
import type { BrokenCheck } from "../src/lib/staffResourceGaps";

const sources = [
  ["biology", "ocr-a"], ["chemistry", "edexcel"],
  ["mathematics", "ocr-b"], ["further-mathematics", "ocr-b"],
] as const;
const permitted = new Set(["www.ocr.org.uk", "qualifications.pearson.com"]);
const urls = new Set<string>();
for (const [subject, board] of sources) {
  for (const paper of getExactPastPapers("a-level", subject, board)?.papers ?? []) {
    if (paper.modified || paper.legacy || archiveSittingKey(paper) !== "June 2025") continue;
    for (const value of [paper.questionPaper, paper.markScheme]) {
      if (!value) continue;
      try {
        const url = new URL(value);
        if (url.protocol === "https:" && permitted.has(url.hostname) && !url.port && !url.username && !url.password && /\.pdf$/i.test(url.pathname)) urls.add(value);
      } catch { /* no publisher URL */ }
    }
  }
}

async function check(url: string) {
  try {
    // Do not follow redirects; a protected, moved or rate-limited document
    // needs a human check, not a broken-link label.
    const response = await fetch(url, {
      method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(7000),
    });
    if (response.status === 404 || response.status === 410) return response.status;
    if (response.ok && /^(application\/pdf|application\/octet-stream)(?:;|$)/i.test(response.headers.get("content-type") ?? "")) return 200;
  } catch { /* no conclusive result */ }
  return 0;
}

async function main() {
  const requests = [...urls].sort();
  const broken: BrokenCheck[] = [];
  let reachable = 0;
  for (let i = 0; i < requests.length; i += 5) {
    const batch = requests.slice(i, i + 5);
    await Promise.all(batch.map(async url => {
      const first = await check(url);
      if (first === 200) reachable++;
      if ((first === 404 || first === 410) && (await check(url)) === first) broken.push({ url, status: first });
    }));
  }
  const data = { checkedAt: new Date().toISOString(), checked: requests.length, reachable,
    uncertain: requests.length - reachable - broken.length, broken: broken.sort((a, b) => a.url.localeCompare(b.url)) };
  if (!data.checked || data.checked === data.uncertain) throw new Error("Link check was inconclusive; retained previous evidence.");
  await writeFile(new URL("../src/lib/staffGapData/link-checks.json", import.meta.url), JSON.stringify(data, null, 2) + "\n");
  console.log(data);
}
void main();
