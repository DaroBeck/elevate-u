import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { downloadableHostedPdf, paperPackFiles, paperPackRequest, packPapers, safePackName } from "@/lib/paperPack";
import { storedZip } from "@/lib/storedZip.server";

export const runtime = "nodejs";
export const maxDuration = 45;

const maxDocuments = 56;
const maxFile = 9 * 1024 * 1024;
const maxTotal = 32 * 1024 * 1024;

async function getPdf(url: string, signal: AbortSignal) {
  const verified = downloadableHostedPdf(url);
  if (!verified) return;
  try {
    const response = await fetch(verified, { signal, redirect: "error", cache: "no-store" });
    if (!response.ok || !response.body) return;
    const declared = Number(response.headers.get("content-length"));
    if (declared > maxFile) { await response.body.cancel(); return; }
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
    return data;
  } catch { /* Keep a source link if the document exceeds limits or is unavailable. */ }
}

export async function GET(request: Request) {
  const parsed = paperPackRequest(new URL(request.url).searchParams);
  if (!parsed) return new Response("Choose a valid paper, sitting or course.", {status:400});
  const [level,subject,board] = parsed.course.split("/");
  const data = await getDisplayPastPapers(level,subject,board);
  const papers = packPapers(data?.papers ?? [],parsed.scope,parsed.value);
  const files = paperPackFiles(papers);
  if (!files.length) return new Response("No published files match this selection.",{status:404});
  const filename = "elevateu-" + parsed.course.replaceAll("/","-") + "-" + safePackName(parsed.scope === "paper"
    ? papers.map(p => p.session + " " + p.title + " " + (p.code ?? "")).join("-")
    : parsed.value || "full-archive");
  const copyright = "Past-paper documents remain the property of the awarding body. Only PDFs already served by ElevateU are eligible to be included; other public documents remain links.";
  const notes = ["ElevateU past paper file list",parsed.course,copyright,""];
  const headers = { "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff" };
  if (parsed.list) {
    for (const f of files) notes.push(f.label,f.url,"");
    return new Response(notes.join("\n"),{headers:{...headers,"Content-Type":"text/plain; charset=utf-8","Content-Disposition":`attachment; filename="${filename}-files.txt"`}});
  }
  // Four concurrent reads, per-file and final-size limits, and a shared
  // deadline keep a large course from overrunning a deployment.
  const signal = AbortSignal.any([request.signal,AbortSignal.timeout(29_000)]);
  const eligible = files.filter(file=>file.hosted).slice(0,maxDocuments);
  const included = new Set<string>();
  const entries: { name:string; data:Uint8Array }[] = [];
  let total = 0;
  for (let i = 0; i < eligible.length && !signal.aborted && total < maxTotal; i += 4) {
    const finished = await Promise.all(eligible.slice(i,i+4).map(async file => ({file,bytes:await getPdf(file.url,signal)})));
    for (const {file,bytes} of finished) {
      if (!bytes || total + bytes.length > maxTotal) continue;
      entries.push({name:file.name,data:bytes});
      included.add(file.url); total += bytes.length;
    }
  }
  notes.push(`${entries.length} PDFs included; ${files.length - included.size} documents provided as links only.`,
    "For large selections, download a year or sitting separately for smaller packs.", "");
  for (const f of files) notes.push((included.has(f.url)?"Included: ":"Link only: ") + f.label,f.url,"");
  entries.unshift({name:"readme-and-source-links.txt",data:Buffer.from(notes.join("\n"))});
  const chunks = storedZip(entries);
  const body = new ReadableStream<Uint8Array>({ start(controller) { for (const chunk of chunks) controller.enqueue(chunk); controller.close(); }});
  return new Response(body,{headers:{...headers,"Content-Type":"application/zip","Content-Disposition":`attachment; filename="${filename}.zip"`}});
}
