import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { downloadableHostedPdf, paperPackFiles, paperPackRequest, packPapers, safePackName } from "@/lib/paperPack";
import { paperPackManifest, type PackFileResult } from "@/lib/paperPackManifest";
import { storedZip } from "@/lib/storedZip.server";

export const runtime = "nodejs";
export const maxDuration = 45;

const maxDocuments = 56;
const maxFile = 9 * 1024 * 1024;
const maxTotal = 32 * 1024 * 1024;

function declaredSize(response: Response) {
  const header = response.headers.get("content-length");
  if (!header || !/^\d+$/.test(header)) return;
  const size = Number(header);
  if (Number.isSafeInteger(size)) return size;
}

async function headPdf(url: string, signal: AbortSignal) {
  const verified = downloadableHostedPdf(url);
  if (!verified) return;
  try {
    const response = await fetch(verified, { method:"HEAD",signal,redirect:"error",cache:"no-store" });
    if (response.ok && /^application\/pdf\b/i.test(response.headers.get("content-type") ?? "")) return declaredSize(response);
  } catch { /* A missing size never blocks the manifest. */ }
}

async function getPdf(url: string, signal: AbortSignal) {
  const verified = downloadableHostedPdf(url);
  if (!verified) return;
  try {
    const response = await fetch(verified, { signal, redirect: "error", cache: "no-store" });
    if (!response.ok || !response.body) return;
    const declared = declaredSize(response);
    if (declared !== undefined && declared > maxFile) {
      await response.body.cancel();
      if (/^application\/pdf\b/i.test(response.headers.get("content-type") ?? "")) return { size: declared };
      return;
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    for (;;) {
      const result = await reader.read();
      if (result.done) break;
      bytes += result.value.byteLength;
      if (bytes > maxFile) { await reader.cancel(); return; }
      chunks.push(result.value);
    }
    const data = Buffer.concat(chunks, bytes);
    if (!data.subarray(0, 1024).includes("%PDF-")) return;
    return { data, size: bytes };
  } catch { /* Keep a source link if the document exceeds limits or is unavailable. */ }
}

export async function GET(request: Request) {
  const parsed = paperPackRequest(new URL(request.url).searchParams);
  if (!parsed) return new Response("Choose a valid paper, sitting or course.", {status:400});
  const [level,subject,board] = parsed.course.split("/");
  const data = await getDisplayPastPapers(level,subject,board);
  const papers = packPapers(data?.papers ?? [],parsed.scope,parsed.value);
  const files = paperPackFiles(papers,parsed.mode,data?.papers);
  if (!files.length) return new Response(parsed.mode === "questions" ? "No standalone question-paper PDFs match this selection." : "No published files match this selection.",{status:404});
  const filename = "elevateu-" + parsed.course.replaceAll("/","-") + "-" + safePackName(parsed.scope === "paper"
    ? papers.map(p => p.session + " " + p.title + " " + (p.code ?? "")).join("-")
    : parsed.value || "full-archive") + (parsed.mode === "questions" ? "-questions-only" : "");
  const headers = { "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff" };
  const results = new Map<string, PackFileResult>();
  if (parsed.list) {
    // Head requests are only for the trusted hosted origin, and never chase redirects.
    const known = files.filter(file => file.hosted).slice(0,maxDocuments);
    const signal = AbortSignal.any([request.signal,AbortSignal.timeout(4500)]);
    for (let i = 0; i < known.length && !signal.aborted; i += 8) {
      await Promise.all(known.slice(i,i+8).map(async file => {
        const bytes = await headPdf(file.url,signal);
        if (bytes !== undefined) results.set(file.url, {status:bytes > maxFile ? "link only" : "available to package",bytes});
      }));
    }
    const manifest = paperPackManifest(parsed.course,parsed.mode,files,results,false);
    return new Response(manifest,{headers:{...headers,"Content-Type":"text/plain; charset=utf-8","Content-Disposition":`attachment; filename="${filename}-files.txt"`}});
  }
  // Four concurrent reads, per-file and final-size limits, and a shared
  // deadline keep a large course from overrunning a deployment.
  const signal = AbortSignal.any([request.signal,AbortSignal.timeout(29_000)]);
  const eligible = files.filter(file=>file.hosted).slice(0,maxDocuments);
  const entries: { name:string; data:Uint8Array }[] = [];
  let total = 0;
  for (let i = 0; i < eligible.length && !signal.aborted && total < maxTotal; i += 4) {
    const finished = await Promise.all(eligible.slice(i,i+4).map(async file => ({file,pdf:await getPdf(file.url,signal)})));
    for (const {file,pdf} of finished) {
      if (!pdf) continue;
      if (!pdf.data || total + pdf.size > maxTotal) {
        results.set(file.url,{status:"link only",bytes:pdf.size});
        continue;
      }
      entries.push({name:file.name,data:pdf.data});
      results.set(file.url,{status:"included",bytes:pdf.size});
      total += pdf.size;
    }
  }
  const manifest = paperPackManifest(parsed.course,parsed.mode,files,results,true);
  entries.unshift({name:"readme-and-source-links.txt",data:Buffer.from(manifest)});
  const chunks = storedZip(entries);
  const body = new ReadableStream<Uint8Array>({ start(controller) { for (const chunk of chunks) controller.enqueue(chunk); controller.close(); }});
  return new Response(body,{headers:{...headers,"Content-Type":"application/zip","Content-Disposition":`attachment; filename="${filename}.zip"`}});
}
