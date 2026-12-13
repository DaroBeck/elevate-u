import { writeFileSync } from "node:fs";
import { getExactPastPapers, listCatalogueRoutes } from "../../src/lib/paperCatalog";
const out: Record<string, unknown[]> = {};
for (const route of listCatalogueRoutes()) {
  const [l, s, b] = route.split("/");
  const a = getExactPastPapers(l, s, b);
  out[route] = (a?.papers ?? []).map(p => ({ code: p.code, session: p.session, year: p.year, kind: p.kind, group: p.group, title: p.title, qp: p.questionPaper, ms: p.markScheme, er: p.examinerReport, modified: p.modified, legacy: p.legacy, variant: p.variant, tier: (p as {tier?: string}).tier }));
}
writeFileSync(process.argv[2], JSON.stringify(out));
