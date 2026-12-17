import { getFsmqPractice } from "@/lib/topicPracticeFsmq";
import { isPracticeKind } from "@/lib/topicPracticeDocuments";
import { renderTopicPracticePdf } from "@/lib/topicPracticePdf";
import { topicPracticePreviewEnabled } from "@/lib/topicPracticePreview";

export const runtime="nodejs";

export async function GET(request:Request,{params}:{params:Promise<{skill:string;kind:string}>}) {
  if(!topicPracticePreviewEnabled()) return new Response(null,{status:404});
  const {skill,kind}=await params;
  if(!isPracticeKind(kind)) return new Response(null,{status:404});
  const pack=getFsmqPractice(skill);
  if(!pack) return new Response(null,{status:404});
  const bytes=await renderTopicPracticePdf(pack,kind);
  const mode=new URL(request.url).searchParams.get("download")==="1"?"attachment":"inline";
  return new Response(new Uint8Array(bytes), {headers:{
    "Content-Type":"application/pdf",
    "Content-Disposition": mode+'; filename="elevateu-fsmq-'+pack.key+"-"+kind+'.pdf"',
    "Cache-Control":"private, max-age=600",
    "X-Content-Type-Options":"nosniff",
    "X-Robots-Tag":"noindex, nofollow",
  }});
}
