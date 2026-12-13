/*
 * Copies every exam-board file in the past-paper catalogue into Cloudflare R2
 * and records official URL -> bucket key in
 * src/lib/paperArchives/mirror/files.json, which the site then serves instead
 * of the board's link (the board stays credited as the source).
 *
 *   npm run papers:mirror                    # everything
 *   npm run papers:mirror -- --limit 20      # a quick trial
 *   npm run papers:mirror -- --only gcse/biology
 *
 * Needs R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME
 * and R2_PUBLIC_URL in .env. Safe to stop and re-run: finished files are
 * skipped. Failures are listed in .paper-mirror/failures.json.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getExactPastPapers, listCatalogueRoutes } from "../src/lib/paperCatalog";

const root = path.resolve(__dirname, "..");
const mapPath = path.join(root, "src/lib/paperArchives/mirror/files.json");
const basePath = path.join(root, "src/lib/paperArchives/mirror/base.json");
const workDir = path.join(root, ".paper-mirror");

function loadEnv() {
  const file = path.join(root, ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

type Job = { url: string; route: string };

function collectJobs(only?: string): Job[] {
  const jobs = new Map<string, Job>();
  for (const route of listCatalogueRoutes()) {
    if (only && !route.startsWith(only)) continue;
    const [level, subject, board] = route.split("/");
    const archive = getExactPastPapers(level, subject, board);
    if (!archive) continue;
    const urls = [
      ...archive.papers.flatMap((p) => [p.questionPaper, p.markScheme, p.examinerReport, ...(p.extras ?? []).map((e) => e.url)]),
      ...(archive.collections ?? []).map((c) => c.url),
    ];
    for (const url of urls) {
      if (!url || !/^https:\/\//.test(url) || jobs.has(url)) continue;
      jobs.set(url, { url, route });
    }
  }
  return [...jobs.values()];
}

function keyFor(job: Job, ext: string): string {
  const hash = createHash("sha1").update(job.url).digest("hex").slice(0, 10);
  let name = decodeURIComponent(new URL(job.url).pathname.split("/").filter(Boolean).pop() ?? "file");
  name = name.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "file";
  return `papers/${job.route}/${hash}-${name}.${ext}`;
}

function sniff(bytes: Uint8Array): { ext: string; type: string } | null {
  const head = Buffer.from(bytes.subarray(0, 1024)).toString("latin1");
  if (head.includes("%PDF-")) return { ext: "pdf", type: "application/pdf" };
  if (head.startsWith("PK\u0003\u0004")) return { ext: "zip", type: "application/zip" };
  if (head.startsWith("ÐÏ\u0011à")) return { ext: "doc", type: "application/msword" };
  return null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function download(url: string): Promise<Uint8Array> {
  let last: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(120_000),
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
          Accept: "application/pdf,application/zip,*/*",
        },
      });
      if (res.status === 404 || res.status === 410) throw Object.assign(new Error(`HTTP ${res.status}`), { final: true });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    } catch (error) {
      last = error;
      if ((error as { final?: boolean }).final) break;
      await sleep(1500 * 2 ** attempt);
    }
  }
  throw last;
}

async function main() {
  loadEnv();
  if (process.argv.includes("--plan")) {
    const jobs = collectJobs(arg("only"));
    const hosts = new Map<string, number>();
    for (const job of jobs) hosts.set(new URL(job.url).hostname, (hosts.get(new URL(job.url).hostname) ?? 0) + 1);
    console.log(`${jobs.length} official files across ${new Set(jobs.map((j) => j.route)).size} routes:`);
    for (const [host, n] of [...hosts].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(6)}  ${host}`);
    return;
  }
  const need = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME", "R2_PUBLIC_URL"];
  const missing = need.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`Missing in .env: ${missing.join(", ")}`);
    process.exit(1);
  }
  const bucket = process.env.R2_BUCKET_NAME!;
  const publicBase = process.env.R2_PUBLIC_URL!.replace(/\/+$/, "");
  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  });

  mkdirSync(workDir, { recursive: true });
  const map: Record<string, string> = JSON.parse(readFileSync(mapPath, "utf8"));
  const failures: Record<string, string> = {};
  const limit = Number(arg("limit") ?? Infinity);
  const concurrency = Number(arg("concurrency") ?? 6);
  const jobs = collectJobs(arg("only")).filter((job) => !map[job.url]).slice(0, limit);
  console.log(`${Object.keys(map).length} already hosted, ${jobs.length} to copy.`);

  const save = () => {
    const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(mapPath, JSON.stringify(sorted, null, 1) + "\n");
    writeFileSync(basePath, JSON.stringify({ base: publicBase }, null, 2) + "\n");
    writeFileSync(path.join(workDir, "failures.json"), JSON.stringify(failures, null, 2) + "\n");
  };

  // Spread requests across hosts so no single board gets hammered.
  const lastHit = new Map<string, number>();
  let done = 0, copied = 0, next = 0;
  async function worker() {
    while (next < jobs.length) {
      const job = jobs[next++];
      const host = new URL(job.url).hostname;
      const wait = (lastHit.get(host) ?? 0) + 400 - Date.now();
      lastHit.set(host, Date.now() + Math.max(wait, 0));
      if (wait > 0) await sleep(wait);
      try {
        const bytes = await download(job.url);
        const kind = sniff(bytes);
        if (!kind) throw new Error("not a PDF/ZIP (probably a login or error page)");
        const key = keyFor(job, kind.ext);
        const exists = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key })).then(() => true, () => false);
        if (!exists) {
          await s3.send(new PutObjectCommand({
            Bucket: bucket, Key: key, Body: bytes, ContentType: kind.type,
            ContentDisposition: `inline; filename="${key.split("/").pop()}"`,
            CacheControl: "public, max-age=31536000, immutable",
            Metadata: { source: job.url.slice(0, 1800) },
          }));
        }
        map[job.url] = key;
        copied++;
      } catch (error) {
        failures[job.url] = String((error as Error).message ?? error);
      }
      done++;
      if (done % 25 === 0 || done === jobs.length) {
        save();
        console.log(`${done}/${jobs.length} — copied ${copied}, failed ${Object.keys(failures).length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  save();
  console.log(`Done. ${copied} copied, ${Object.keys(failures).length} failed (see .paper-mirror/failures.json).`);
  console.log("Commit src/lib/paperArchives/mirror/ and redeploy to serve the hosted copies.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
