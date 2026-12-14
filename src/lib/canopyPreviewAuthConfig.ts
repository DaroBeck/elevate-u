import "server-only";

const issuer = "https://worthy-cattle-5.clerk.accounts.dev";
const branch = "dot/subject-resource-availability";

export function canopyPreviewIssuer() {
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== branch) return null;
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  if (!key.startsWith("pk_test_")) return null;
  const host = Buffer.from(key.slice(8), "base64").toString("utf8");
  return host === new URL(issuer).host + "$" ? issuer : null;
}

export function canopyPreviewOrigins() {
  return ["elevate-u-git-dot-subject-resource-availability-elevate-u2.vercel.app", process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter((host): host is string => Boolean(host && /^[a-z0-9-]+\.vercel\.app$/.test(host)))
    .map(host => "https://" + host);
}
