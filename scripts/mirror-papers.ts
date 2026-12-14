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
  name = name.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/\.{2,}/g, ".")
    .replace(/^[-.]+|[-.]+$/g, "").slice(0, 80) || "file";
  return `papers/${job.route}/${hash}-${name}.${ext}`;
}

function sniff(bytes: Uint8Array): { ext: string; type: string } | null {
  const head = Buffer.from(bytes.subarray(0, 1024)).toString("latin1");
  if (head.includes("%PDF-")) return { ext: "pdf", type: "application/pdf" };
  if (head.startsWith("PK\u0003\u0004")) return { ext: "zip", type: "application/zip" };
  if (head.startsWith("ÐÏ\u0011à")) return { ext: "doc", type: "application/msword" };
  // Listening-exam recordings published alongside language papers.
  if (head.startsWith("ID3") || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) return { ext: "mp3", type: "audio/mpeg" };
  if (head.startsWith("RIFF") && head.slice(8, 12) === "WAVE") return { ext: "wav", type: "audio/wav" };
  if (head.slice(4, 8) === "ftyp") return { ext: "mp4", type: head.slice(8, 11) === "M4A" ? "audio/mp4" : "video/mp4" };
  return null;
}

const MAX_BYTES = 250e6;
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
      // Cloudflare's upload API takes at most 300 MB, and a runaway response
      // would exhaust memory, so stop reading past the cap.
      const tooBig = () => Object.assign(new Error(`larger than ${MAX_BYTES / 1e6} MB`), { final: true });
      if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) { await res.body?.cancel(); throw tooBig(); }
      const chunks: Uint8Array[] = [];
      let size = 0;
      for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
        size += chunk.length;
        if (size > MAX_BYTES) throw tooBig();
        chunks.push(chunk);
      }
      return new Uint8Array(Buffer.concat(chunks));
    } catch (error) {
      last = error;
      if ((error as { final?: boolean }).final) break;
      await sleep(1500 * 2 ** attempt);
    }
  }
  throw last;
}

type Put = (key: string, body: Uint8Array, type: string, source: string) => Promise<void>;
type Has = (key: string) => Promise<boolean>;

// Two ways in: the S3 keys the app itself uses (R2_* in .env), or a single
// Cloudflare API token (CLOUDFLARE_API_TOKEN, or one injected by a cloud
// session's network secret for api.cloudflare.com), with which the bucket and
// its public r2.dev address are created on first run.
async function storage(): Promise<{ put: Put; has: Has; publicBase: string }> {
  const s3Keys = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME", "R2_PUBLIC_URL"];
  if (s3Keys.every((k) => process.env[k]) && !process.argv.includes("--cloudflare-api")) {
    const bucket = process.env.R2_BUCKET_NAME!;
    const s3 = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
    });
    const put: Put = async (key, body, type, source) => {
      const exists = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key })).then(() => true, () => false);
      if (exists) return;
      await s3.send(new PutObjectCommand({
        Bucket: bucket, Key: key, Body: body, ContentType: type,
        ContentDisposition: `inline; filename="${key.split("/").pop()}"`,
        CacheControl: "public, max-age=31536000, immutable",
        Metadata: { source: source.slice(0, 1800) },
      }));
    };
    const has: Has = (key) => s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key })).then(() => true, () => false);
    return { put, has, publicBase: process.env.R2_PUBLIC_URL!.replace(/\/+$/, "") };
  }

  const api = "https://api.cloudflare.com/client/v4";
  // In a cloud session the proxy swaps this placeholder for the saved secret.
  const auth = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN ?? "injected-by-proxy"}` };
  const call = async (path: string, init: RequestInit = {}) => {
    const res = await fetch(api + path, { ...init, headers: { ...auth, ...(init.headers ?? {}) } });
    const json = await res.json().catch(() => ({})) as { success?: boolean; result?: unknown; errors?: unknown };
    return { status: res.status, ok: res.ok && json.success !== false, json };
  };
  let account = process.env.R2_ACCOUNT_ID ?? process.env.CLOUDFLARE_ACCOUNT_ID;
  if (!account) {
    const r = await call("/accounts");
    const list = r.json.result as Array<{ id: string; name: string }> | undefined;
    if (!r.ok || !list?.length) {
      console.error("No storage access: set the R2_* keys in .env, or a Cloudflare API token (see docs/hosting-past-papers.md).", r.status, JSON.stringify(r.json.errors ?? ""));
      process.exit(1);
    }
    account = list[0].id;
  }
  const bucket = process.env.R2_BUCKET_NAME || "elevateu-papers";
  const base = `/accounts/${account}/r2/buckets/${bucket}`;
  if ((await call(base)).status === 404) {
    const made = await call(`/accounts/${account}/r2/buckets`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: bucket }) });
    if (!made.ok) { console.error("Could not create the R2 bucket:", JSON.stringify(made.json.errors)); process.exit(1); }
    console.log(`Created R2 bucket ${bucket}.`);
  }
  let publicBase = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (!publicBase) {
    let domain = await call(`${base}/domains/managed`);
    if (!(domain.json.result as { enabled?: boolean } | undefined)?.enabled) {
      domain = await call(`${base}/domains/managed`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: true }) });
    }
    const host = (domain.json.result as { domain?: string } | undefined)?.domain;
    if (!host) { console.error("Could not turn on the bucket's public r2.dev address:", JSON.stringify(domain.json.errors)); process.exit(1); }
    publicBase = `https://${host}`;
  }
  // Cloudflare's API allows about 1,200 requests per 5 minutes per user, so
  // uploads are spaced to stay just under 4 a second across all workers.
  let nextSlot = 0;
  const slot = async () => {
    const at = Math.max(nextSlot, Date.now());
    nextSlot = at + 270;
    if (at > Date.now()) await sleep(at - Date.now());
  };
  const put: Put = async (key, body, type) => {
    for (let attempt = 0; ; attempt++) {
      await slot();
      const res = await fetch(`${api}${base}/objects/${key.split("/").map(encodeURIComponent).join("/")}`, {
        method: "PUT", headers: { ...auth, "Content-Type": type }, body: Buffer.from(body),
      });
      if (res.ok) return;
      const limited = res.status === 429;
      if (attempt >= (limited ? 12 : 3) || res.status < 500 && !limited) throw new Error(`R2 upload HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      await sleep(limited ? 30_000 : 2000 * 2 ** attempt);
    }
  };
  console.log(`Uploading to R2 bucket ${bucket}, served from ${publicBase}.`);
  const has: Has = async (key) => {
    await slot();
    const res = await fetch(`${api}${base}/objects/${key.split("/").map(encodeURIComponent).join("/")}`, { headers: { ...auth, Range: "bytes=0-0" } });
    await res.body?.cancel();
    return res.ok;
  };
  return { put, has, publicBase };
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
  const { put, has, publicBase } = await storage();
  mkdirSync(workDir, { recursive: true });
  // Progress is kept in the untracked .paper-mirror folder during a run and
  // copied into the committed map only at the end, so the repo stays clean.
  const progressPath = path.join(workDir, "files.json");
  const map: Record<string, string> = {
    ...JSON.parse(readFileSync(mapPath, "utf8")),
    ...(existsSync(progressPath) ? JSON.parse(readFileSync(progressPath, "utf8")) : {}),
  };
  // Files that failed before (blocked or removed) are skipped unless --retry-failed.
  const failurePath = path.join(workDir, "failures.json");
  const failures: Record<string, string> = existsSync(failurePath) && !process.argv.includes("--retry-failed")
    ? JSON.parse(readFileSync(failurePath, "utf8")) : {};
  const limit = Number(arg("limit") ?? Infinity);
  const concurrency = Number(arg("concurrency") ?? 6);
  // --adopt: files uploaded by hand to the bucket's manual/ folder, under the
  // name the original link downloads as, replace that link (see
  // docs/missing-past-papers.xlsx).
  if (process.argv.includes("--adopt")) {
    const progress = path.join(workDir, "files.json");
    let adopted = 0;
    // Names shared by several links get their folder in front, e.g. "2020 x.pdf".
    const parts = (url: string) => new URL(url).pathname.split("/").map(decodeURIComponent);
    const seen = new Map<string, Set<string>>();
    for (const url of Object.keys(failures)) {
      const p = parts(url);
      seen.set(p.at(-1)!, (seen.get(p.at(-1)!) ?? new Set()).add(p.join("/")));
    }
    for (const url of Object.keys(failures)) {
      const u = new URL(url);
      const p = parts(url);
      const name = seen.get(p.at(-1)!)!.size > 1 ? `${p.at(-2)} ${p.at(-1)}` : p.at(-1)!;
      const key = `manual/${name}`;
      if (key === "manual/" || !(await has(key))) continue;
      map[url] = key + u.hash;
      delete failures[url];
      adopted++;
    }
    const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(mapPath, JSON.stringify(sorted, null, 1) + "\n");
    writeFileSync(progress, JSON.stringify(sorted, null, 1) + "\n");
    writeFileSync(basePath, JSON.stringify({ base: publicBase }, null, 2) + "\n");
    writeFileSync(path.join(workDir, "failures.json"), JSON.stringify(failures, null, 2) + "\n");
    console.log(`Adopted ${adopted} hand-uploaded files; ${Object.keys(failures).length} still missing.`);
    return;
  }

  // Alternate between websites so several boards are downloaded at once.
  const byHost = new Map<string, Job[]>();
  for (const job of collectJobs(arg("only")).filter((job) => !map[job.url] && !failures[job.url])) {
    const host = new URL(job.url).hostname;
    byHost.set(host, [...(byHost.get(host) ?? []), job]);
  }
  const queues = [...byHost.values()];
  const jobs: Job[] = [];
  for (let i = 0; queues.some((q) => i < q.length); i++) for (const q of queues) if (i < q.length) jobs.push(q[i]);
  jobs.splice(limit);
  console.log(`${Object.keys(map).length} already hosted, ${jobs.length} to copy.`);

  const save = (final = false) => {
    const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(final ? mapPath : progressPath, JSON.stringify(sorted, null, 1) + "\n");
    if (final) writeFileSync(basePath, JSON.stringify({ base: publicBase }, null, 2) + "\n");
    writeFileSync(path.join(workDir, "failures.json"), JSON.stringify(failures, null, 2) + "\n");
  };

  // Spread requests across hosts so no single board gets hammered.
  const lastHit = new Map<string, number>();
  let done = 0, copied = 0, next = 0;
  const failedBefore = Object.keys(failures).length;
  async function worker() {
    while (next < jobs.length) {
      const job = jobs[next++];
      const host = new URL(job.url).hostname;
      const wait = (lastHit.get(host) ?? 0) + 200 - Date.now();
      lastHit.set(host, Date.now() + Math.max(wait, 0));
      if (wait > 0) await sleep(wait);
      try {
        const bytes = await download(job.url);
        const kind = sniff(bytes);
        if (!kind) throw new Error("not a PDF, ZIP or audio file (probably a web page)");
        const key = keyFor(job, kind.ext);
        await put(key, bytes, kind.type, job.url);
        map[job.url] = key;
        copied++;
      } catch (error) {
        failures[job.url] = String((error as Error).message ?? error);
      }
      done++;
      if (done % 25 === 0 || done === jobs.length) {
        save();
        console.log(`${done}/${jobs.length} — copied ${copied}, failed ${Object.keys(failures).length - failedBefore}`);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  save(true);
  console.log(`Done. ${copied} copied, ${Object.keys(failures).length - failedBefore} failed this run, ${Object.keys(failures).length} failed in all (see .paper-mirror/failures.json; --retry-failed tries them again).`);
  console.log("Commit src/lib/paperArchives/mirror/ and redeploy to serve the hosted copies.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
