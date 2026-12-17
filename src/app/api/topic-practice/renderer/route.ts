import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const runtime="nodejs";
export const dynamic="force-dynamic";

/** The published PDF.js worker contains no course data or credentials. */
export async function GET() {
  const worker=join(process.cwd(), "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
  return new Response(new Uint8Array(await readFile(worker)),{headers:{
    "Content-Type":"text/javascript; charset=utf-8",
    "Cache-Control":"public, max-age=3600",
    "X-Content-Type-Options":"nosniff",
  }});
}
