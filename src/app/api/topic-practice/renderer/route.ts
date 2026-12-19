import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const runtime="nodejs";
export const dynamic="force-dynamic";

/** The published PDF.js worker contains no course data or credentials. */
export async function GET(request: Request) {
  const legacy=new URL(request.url).searchParams.get("variant")==="legacy";
  const workerRoot=join(process.cwd(), "node_modules", "pdfjs-dist");
  const worker=legacy ? join(workerRoot, "legacy", "build", "pdf.worker.min.mjs") : join(workerRoot, "build", "pdf.worker.min.mjs");
  return new Response(new Uint8Array(await readFile(worker)),{headers:{
    "Content-Type":"text/javascript; charset=utf-8",
    "Cache-Control":"public, max-age=3600",
    "X-Content-Type-Options":"nosniff",
  }});
}
