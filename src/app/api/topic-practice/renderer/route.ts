import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

export const runtime="nodejs";
export const dynamic="force-dynamic";

/** The published PDF.js worker contains no course data or credentials. */
export async function GET() {
  const worker=createRequire(import.meta.url).resolve("pdfjs-dist/build/pdf.worker.min.mjs");
  return new Response(new Uint8Array(await readFile(worker)),{headers:{
    "Content-Type":"text/javascript; charset=utf-8",
    "Cache-Control":"public, max-age=3600",
    "X-Content-Type-Options":"nosniff",
  }});
}
