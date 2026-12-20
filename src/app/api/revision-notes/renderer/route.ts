import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";

export const dynamic = "force-dynamic";
export async function GET() {
  const headers = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"};
  if (!can(await getStaffRole(), "edit")) return new Response(null, {status:403, headers});
  const path = createRequire(import.meta.url).resolve("pdfjs-dist/build/pdf.worker.min.mjs");
  return new Response(new Uint8Array(await readFile(path)), {headers:{...headers, "Content-Type":"text/javascript; charset=utf-8"}});
}
