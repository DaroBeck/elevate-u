const resourceRoute = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]{1,100}\/[a-z0-9-]{1,35}\/(?:question-bank|past-papers|specification|overview|grade-boundaries)$/;

export function resourceUsagePath(path: unknown): string | null {
  return typeof path === "string" && resourceRoute.test(path) ? path : null;
}

export function resourceUsageWindow(now: Date, days = 28) {
  const through = now.toISOString().slice(0, 10);
  const from = new Date(Date.parse(through) - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  return { from, through };
}
