import type { Metadata } from "next";
import Link from "next/link";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { indexedQuestionRoutes,getIndexedQuestionRefs } from "@/lib/questionBankIndexed";
import { correctionSourceSignature } from "@/lib/questionBankCorrection";
import { correctionTopicOptions } from "@/lib/questionBankCorrectionLookup";
import { BankCorrectionEditor } from "./BankCorrectionEditor";

export const metadata:Metadata={title:"Question Bank editor | ElevateU Admin",robots:{index:false,follow:false}};
const path="/staff/question-bank-editor";
const field="min-h-11 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-foreground";
const link="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4";
function routeLabel(route:string){return route.split("/").map(part=>part.replaceAll("-"," ")).join(" · ");}
export default async function QuestionBankEditorPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  await requireStaffResourceAdmin(true);
  const params=await searchParams;
  const routes=indexedQuestionRoutes().sort();
  const route=typeof params.route==="string"&&routes.includes(params.route)?params.route:routes[0];
  const query=(typeof params.q==="string"?params.q:"").slice(0,240).trim();
  const id=typeof params.item==="string"?params.item:"";
  const [level,subject,board]=route.split("/");
  const rows=getIndexedQuestionRefs(level,subject,board);
  const selected=rows.filter(q=>q.id===id);
  const question=selected.length===1?selected[0]:undefined;
  const words=query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches=words.length?rows.filter(q=>words.every(word=>[q.id,q.sitting,q.paperCode,q.ref,`Q${q.ref}`,q.tier,q.title].join(" ").toLowerCase().includes(word))):[];
  const options=question?await correctionTopicOptions(route):[];
  return <div className="space-y-5">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-brain">Admin View</p><h1 className="mt-1 text-3xl font-extrabold">Question Bank editor</h1>
      <p className="mt-2 text-sm text-secondary">Find the precise paper and question part, review the publisher’s PDF, and prepare a correction to its indexed tags or crops.</p>
      <Link href="/staff/repair-queue" className={link}>Back to Repair Queue</Link></header>
    <form method="get" action={path} className="grid gap-3 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 md:grid-cols-[1fr_1fr_auto]">
      <label className="grid gap-1 text-sm font-medium">Exact course <select name="route" defaultValue={route} className={field}>{routes.map(r=><option key={r} value={r}>{routeLabel(r)}</option>)}</select></label>
      <label className="grid gap-1 text-sm font-medium">Paper code, sitting, reference, or exact ID<input name="q" defaultValue={query} className={field} placeholder="8461/1F June 2025 Q01.8" maxLength={240} required /></label>
      <button className="min-h-11 self-end rounded-lg bg-accent px-4 font-semibold text-primary" type="submit">Find question</button>
    </form>
    {id&&!question&&<p className="rounded-lg bg-gold/10 p-3 text-sm" role="status">That exact question ID was not found uniquely in this course. Choose a result from the search below.</p>}
    {query&&<section className="space-y-2"><h2 className="font-bold">{matches.length.toLocaleString("en-GB")} matching question parts</h2>
      {matches.length>40&&<p className="text-sm text-secondary">Showing the first 40. Include the paper code, sitting and question number to narrow the search.</p>}
      <ul className="grid gap-2">{matches.slice(0,40).map((row,i)=><li key={row.id+":"+i}><Link className="block rounded-xl border border-[var(--surface-border)] p-3 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent" href={`${path}?${new URLSearchParams({route,q:query,item:row.id})}`}>
        <span className="block text-sm font-semibold">{row.sitting} · {row.paperCode} · Q{row.ref} · {row.marks} marks {row.tier&&`· ${row.tier}`}</span><span className="block truncate text-xs text-secondary">{row.title}</span></Link></li>)}</ul></section>}
    {question&&<BankCorrectionEditor key={route+question.id} route={route} question={question} source={correctionSourceSignature(question)} topics={options}/>}
    {!query&&!id&&<p className="text-sm text-secondary">{rows.length.toLocaleString("en-GB")} indexed question parts in this course. Enter a paper reference or use an exact link from the Repair Queue.</p>}
  </div>;
}
