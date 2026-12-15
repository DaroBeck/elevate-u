import mirrorBase from "@/lib/paperArchives/mirror/base.json";

// Question-bank crops live in public storage that doesn't send CORS headers,
// so the "Make a paper" PDF builder fetches them through here. Only crop
// files (a 16-character hash) under the question-bank prefixes are passed on.
const base = (mirrorBase as { base: string }).base.replace(/\/+$/, "");
const PREFIXES = new Set(["ocr-biology-a", "edexcel-chemistry", "ocr-mei-maths", "ocr-mei-further-maths"]);

export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const bank = new URL(request.url).searchParams.get("bank") ?? "";
  if (!/^[0-9a-f]{16}\.webp$/.test(key) || !PREFIXES.has(bank)) return new Response("Not found", { status: 404 });
  const upstream = await fetch(`${base}/qbank/${bank}/${key}`);
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
