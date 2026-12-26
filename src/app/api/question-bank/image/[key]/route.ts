import { localQuestionBankCrop } from "@/lib/questionBankCropUrl";
import mirrorBase from "@/lib/paperArchives/mirror/base.json";

// Question-bank crops live in public storage that doesn't send CORS headers,
// so the "Make a paper" PDF builder fetches them through here. Only crop
// files (a 16-character hash) under a bank's folder in qbank/ are passed on.
// Any bank name of letters, digits and hyphens is accepted (no list to fall
// behind when a bank is added); it cannot reach outside qbank/.
const base = (mirrorBase as { base: string }).base.replace(/\/+$/, "");

export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const bank = new URL(request.url).searchParams.get("bank") ?? "";
  if (!/^[0-9a-f]{16}\.webp$/.test(key) || !/^[a-z0-9-]+$/.test(bank)) return new Response("Not found", { status: 404 });
  const local=localQuestionBankCrop(bank,key);
  if(local)return Response.redirect(new URL(local,request.url),307);
  const upstream = await fetch(`${base}/qbank/${bank}/${key}`);
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
