import { getFsmqPractice } from "@/lib/topicPracticeFsmq";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isPracticeKind, isPracticeSolution } from "@/lib/topicPracticeDocuments";
import { renderTopicPracticePdf } from "@/lib/topicPracticePdf";
import { renderTopicPracticeWord } from "@/lib/topicPracticeWord";

export const runtime="nodejs";

export async function GET(request:Request,{params}:{params:Promise<{skill:string;kind:string}>}) {
  const {skill,kind}=await params;
  if(!isPracticeKind(kind)) return new Response(null,{status:404});
  const pack=getFsmqPractice(skill);
  if(!pack) return new Response(null,{status:404});
  const query=new URL(request.url).searchParams;
  const format=query.get("format")??"pdf";
  let bytes:Uint8Array;
  if(format==="pdf") bytes=await renderTopicPracticePdf(pack,kind);
  else if(format==="docx"&&isPracticeSolution(kind)) bytes=renderTopicPracticeWord(pack,kind,await readFile(join(process.cwd(),"public/branding/logo.png")));
  else return new Response(null,{status:404});
  const mode=format==="docx"||query.get("download")==="1"?"attachment":"inline";
  return new Response(new Uint8Array(bytes), {headers:{
    "Content-Type":format==="docx"?"application/vnd.openxmlformats-officedocument.wordprocessingml.document":"application/pdf",
    "Content-Disposition": mode+'; filename="elevateu-fsmq-'+pack.key+"-"+kind+"."+format+'"',
    "Cache-Control":"private, max-age=600",
    "X-Content-Type-Options":"nosniff",
  }});
}
