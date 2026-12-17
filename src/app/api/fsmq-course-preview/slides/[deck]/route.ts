import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fsmqSlidesAllowed, renderFsmqLessonSlides } from "@/lib/fsmqLessonSlides";

export async function GET(request:Request,{params}:{params:Promise<{deck:string}>}) {
  if (!fsmqSlidesAllowed(process.env)) return new Response(null,{status:404});
  const {deck}=await params;
  if (!/^[a-z-]+$/.test(deck)) return new Response(null,{status:404});
  const pdf=await renderFsmqLessonSlides(deck,await readFile(join(process.cwd(),"public","branding","logo.png")));
  if (!pdf) return new Response(null,{status:404});
  const disposition=new URL(request.url).searchParams.get("download")==="1" ? "attachment" : "inline";
  return new Response(Uint8Array.from(pdf),{headers:{
    "Content-Type":"application/pdf",
    "Content-Disposition":disposition+'; filename="elevateu-'+deck+'-slides.pdf"',
    "Cache-Control":"private, no-store",
    "X-Robots-Tag":"noindex, nofollow",
    "X-Content-Type-Options":"nosniff",
  }});
}
