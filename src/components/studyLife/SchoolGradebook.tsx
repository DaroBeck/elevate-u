"use client";
import { Calculator, Plus, Trash2, Pencil, Check, BookOpen } from "lucide-react";
import { useMemo,useState,type FormEvent } from "react";
import { assessmentScore,type SchoolAssessment } from "@/lib/schoolAssessments";
import { bpToPercentage,gradePlanResult,percentageToBp,sameSchoolTerm,type SchoolGradePlan,type GradePlanDraft } from "@/lib/schoolGradebook";
import { removeSchoolGradebook,saveSchoolGradebook,useSchoolGradebooks } from "@/lib/schoolGradebookStorage";
import type { StudySubject } from "@/lib/studyWorkspace";
import styles from "./SchoolInsights.module.css";

type Form={title:string;subject:string;coursePath:string;term:string;components:{id:string;label:string;weight:string;assessmentId?:string}[];bands:{id:string;label:string;minimum:string}[];target:string};
type Props={owner:string;subjects:readonly StudySubject[];assessments:readonly SchoolAssessment[];today:string;onShowRecords:()=>void};
const percent=(value:number)=>value.toLocaleString("en-GB",{minimumFractionDigits:0,maximumFractionDigits:2})+"%";
const component=(weight="")=>({id:crypto.randomUUID(),label:"",weight});
const newForm=():Form=>({title:"",subject:"",coursePath:"",term:"",components:[component("100")],bands:[],target:""});
const formFrom=(row:SchoolGradePlan):Form=>({title:row.title,subject:row.subject,coursePath:row.coursePath,term:row.term,components:row.components.map(c=>({...c,weight:bpToPercentage(c.weightBp)})),bands:row.bands.map(b=>({...b,minimum:bpToPercentage(b.minimumBp)})),target:row.targetBp!==undefined?bpToPercentage(row.targetBp):""});
function parseForm(form:Form):GradePlanDraft|undefined{
  const components=form.components.flatMap(c=>{const weight=percentageToBp(c.weight);return weight!==undefined&&weight>0&&c.label.trim()?[{id:c.id,label:c.label,weightBp:weight,assessmentId:c.assessmentId}]:[];});
  const bands=form.bands.flatMap(b=>{const minimum=percentageToBp(b.minimum);return minimum!==undefined&&b.label.trim()?[{id:b.id,label:b.label,minimumBp:minimum}]:[];});
  const target=form.target.trim()?percentageToBp(form.target):undefined;
  if(components.length!==form.components.length||bands.length!==form.bands.length||form.target.trim()&&target===undefined)return;
  return {title:form.title,coursePath:form.coursePath,subject:form.subject,term:form.term,components,bands,...(target!==undefined?{targetBp:target}:{})};
}
export function SchoolGradebook({owner,subjects,assessments,today,onShowRecords}:Props){
  const plans=useSchoolGradebooks(owner);
  const [form,setForm]=useState<Form|null>(null),[editing,setEditing]=useState<SchoolGradePlan>(),
    [removeId,setRemoveId]=useState<string>(),[message,setMessage]=useState(""),[error,setError]=useState("");
  const courses=useMemo(()=>[...new Map([
    ...assessments.flatMap(a=>a.coursePath?[[a.coursePath,{path:a.coursePath,name:a.subject,level:"Previously recorded",board:""}] as const]:[]),
    ...subjects.map(s=>[s.path,s] as const),
  ])].map(([,s])=>s),[subjects,assessments]);
  const update=(next:Partial<Form>)=>setForm(old=>old?{...old,...next}:old);
  const total=form?.components.reduce((sum,c)=>sum+(percentageToBp(c.weight)??0),0)??0;
  const selectable=(form:Form)=>assessments.filter(a=>a.coursePath===form.coursePath&&sameSchoolTerm(a.term,form.term)&&a.marks&&a.date<=today);
  function start(plan?:SchoolGradePlan){setEditing(plan);setForm(plan?formFrom(plan):newForm());setError("");setMessage("");setRemoveId(undefined);}
  function changeComponent(id:string,patch:Partial<Form["components"][number]>){if(form)update({components:form.components.map(c=>c.id===id?{...c,...patch}:c)});}
  function changeBand(id:string,patch:Partial<Form["bands"][number]>){if(form)update({bands:form.bands.map(c=>c.id===id?{...c,...patch}:c)});}
  function submit(e:FormEvent){
    e.preventDefault();if(!form)return;setError("");setMessage("");
    const draft=parseForm(form);
    if(!draft||!draft.title.trim()||!draft.term.trim()||!draft.coursePath){setError("Check course, term, component names and decimal percentages (up to two decimal places).");return;}
    // Drafts with incomplete weights can be saved; calculators remain unavailable.
    const result=saveSchoolGradebook(owner,draft,editing?.id,editing?.updatedAt);
    if(!result.ok){setError(result.message);return;}setForm(null);setEditing(undefined);setMessage("School gradebook saved.");
  }
  const terms=[...new Set(assessments.flatMap(a=>a.term?[a.term]:[]))];
  return <section className={"hub-card p-4 sm:p-5 "+styles.stack} aria-labelledby="school-gradebook" id="gradebook">
    <div className={styles.header}><div><p className={styles.eyebrow}><Calculator size={17}/> My school gradebook</p><h3 className={styles.heading} id="school-gradebook">Weighted results & targets</h3><p className={styles.muted}>Enter a real school marking scheme for one exact subject and term. Only linked numeric marks count; grade-only feedback remains in assessment history. There are no assumed grade boundaries.</p></div><button type="button" className="hub-primary" onClick={()=>start()}><Plus size={16}/> New gradebook</button></div>
    {message&&<p className={styles.notice} role="status"><Check size={16}/>{message}</p>}
    {error&&!form&&<p className={styles.error} role="alert">{error}</p>}
    {form&&<form className={styles.gradeForm} onSubmit={submit} aria-label="Edit weighted gradebook">
      <div className={styles.form}>
        <label className={styles.full}>Gradebook name<input required maxLength={120} value={form.title} onChange={e=>update({title:e.target.value})} placeholder="e.g. Autumn term chemistry"/></label>
        <label>Exact subject<select required value={form.coursePath} onChange={e=>{const s=courses.find(c=>c.path===e.target.value);update({coursePath:e.target.value,subject:s?.name??"",components:form.components.map(c=>({...c,assessmentId:undefined}))});}}><option value="">Choose subject</option>{editing&&!courses.some(s=>s.path===editing.coursePath)&&<option value={editing.coursePath}>{editing.subject} (previously selected)</option>}{courses.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level}{s.board?" · "+s.board:""}</option>)}</select></label>
        <label>School term / period<input required list="gradebook-terms" value={form.term} maxLength={70} onChange={e=>update({term:e.target.value})} placeholder="e.g. Autumn 2026"/><small>Match the term label on your saved assessments.</small></label>
        <datalist id="gradebook-terms">{terms.map(term=><option key={term} value={term}/>)}</datalist>
      </div>
      <div className={styles.header}><div><h4>Component weights</h4><p className={styles.muted}>Each mark contributes its percentage × its stated weight. Leave a future component unlinked until marks arrive.</p></div><strong className={styles.tag}>{percent(total/100)} allocated</strong></div>
      {form.components.map((c,index)=><fieldset className={styles.gradeComponent} key={c.id}><legend>Component {index+1}</legend>
        <label>Name<input required maxLength={120} value={c.label} onChange={e=>changeComponent(c.id,{label:e.target.value})} placeholder="e.g. Mock test"/></label>
        <label>Weight (%)<input required inputMode="decimal" value={c.weight} onChange={e=>changeComponent(c.id,{weight:e.target.value})} placeholder="30"/></label>
        <label className={styles.gradeLink}>School assessment<select value={c.assessmentId??""} onChange={e=>changeComponent(c.id,{assessmentId:e.target.value||undefined})}><option value="">Pending / unmarked component</option>{c.assessmentId&&!selectable(form).some(a=>a.id===c.assessmentId)&&<option value={c.assessmentId}>Current link needs checking</option>}{selectable(form).filter(a=>!form.components.some(other=>other.id!==c.id&&other.assessmentId===a.id)).map(a=><option key={a.id} value={a.id}>{a.title} · {a.date} · {percent(assessmentScore(a)!)}</option>)}</select></label>
        <button type="button" className="hub-soft" aria-label={"Remove component "+(index+1)} disabled={form.components.length===1} onClick={()=>update({components:form.components.filter(row=>row.id!==c.id)})}><Trash2 size={16}/></button>
      </fieldset>)}
      <button type="button" className="hub-soft" disabled={form.components.length>=50} onClick={()=>update({components:[...form.components,component()]})}><Plus size={15}/> Add component</button>
      {total!==10000&&<p className={styles.muted}>Weights must reach exactly 100% for a usable calculation. You can save an unfinished scheme.</p>}
      <div className={styles.form}><label>Target overall percentage (optional)<input inputMode="decimal" value={form.target} onChange={e=>update({target:e.target.value})} placeholder="e.g. 75"/><small>Calculates the required average on remaining weighted components. Not an official target grade.</small></label></div>
      <details className={styles.detail} open={form.bands.length>0||undefined}><summary>Custom school grade labels (optional)</summary><p className={styles.muted}>Only add boundaries your school has actually defined. Grade labels are applied only after every component is scored.</p>
        {form.bands.map((band,index)=><fieldset key={band.id} className={styles.gradeComponent}><legend>Grade band {index+1}</legend><label>School grade label<input required value={band.label} maxLength={40} onChange={e=>changeBand(band.id,{label:e.target.value})} placeholder="e.g. Merit"/></label><label>Minimum (%)<input required inputMode="decimal" value={band.minimum} onChange={e=>changeBand(band.id,{minimum:e.target.value})} placeholder="e.g. 65"/></label><button className="hub-soft" type="button" aria-label={"Remove grade band "+(index+1)} onClick={()=>update({bands:form.bands.filter(b=>b.id!==band.id)})}><Trash2 size={16}/></button></fieldset>)}
        <button className="hub-soft" disabled={form.bands.length>=20} type="button" onClick={()=>update({bands:[...form.bands,{id:crypto.randomUUID(),label:"",minimum:""}]})}><Plus size={15}/> Add school grade band</button>
      </details>
      {error&&<p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}><button className="hub-primary" type="submit">Save gradebook</button><button className="hub-soft" type="button" onClick={()=>{setForm(null);setError("");}}>Cancel</button></div>
    </form>}
    {!plans.length&&!form&&<div className={styles.empty}><Calculator size={27}/><strong>No school grading schemes yet</strong><p>Record term-specific assessment marks, then set up the exact weighting used by your school.</p></div>}
    {plans.map(plan=>{
      const summary=gradePlanResult(plan,assessments,today);
      return <article className={styles.record} key={plan.id}>
        <div className={styles.recordTop}><div><h4>{plan.title}</h4><p className={styles.muted}>{plan.subject} · {plan.term}</p><span className={styles.tag}>Custom school scheme</span></div><div className={styles.score}>{summary.finalPercentage!==undefined?<><strong>{percent(summary.finalPercentage)}</strong><small>Completed weighted percentage</small>{summary.band&&<small>Custom grade: {summary.band}</small>}</>:summary.scoredAverage!==undefined?<><strong>{percent(summary.scoredAverage)}</strong><small>Scored components only</small></>:<strong className={styles.smallScore}>Not calculated</strong>}</div></div>
        <p className={styles.muted}>{percent(summary.scoredWeightBp/100)} of final weight scored · {percent(summary.pendingWeightBp/100)} explicitly pending · {percent(summary.totalWeightBp/100)} allocated</p>
        <ul className={styles.gradeResults}>{summary.components.map(row=><li key={row.component.id}><div><strong>{row.component.label}</strong><p>{row.assessment?.title??(row.state==="pending"?"Awaiting assessment":"Check link")}</p></div><span>{percent(row.component.weightBp/100)} weight</span><strong>{row.percentage!==undefined?percent(row.percentage):row.state==="pending"?"Pending":"Unavailable"}</strong>{row.weightedPoints!==undefined&&<small>{row.weightedPoints.toLocaleString("en-GB",{maximumFractionDigits:2})} weighted points</small>}</li>)}</ul>
        {summary.issues.length>0&&<div className={styles.error}><div><strong>Calculation unavailable</strong><ul>{summary.issues.map(issue=><li key={issue}>{issue}</li>)}</ul></div></div>}
        {!summary.issues.length&&summary.weightedPoints!==undefined&&<p className={styles.muted}>{summary.weightedPoints.toLocaleString("en-GB",{maximumFractionDigits:2})} points contributed towards the full 100-point total. {summary.finalPercentage===undefined?"Not a final grade.":"All weighted components are present."}</p>}
        {plan.targetBp!==undefined&&!summary.target&&!summary.issues.length&&<p className={styles.muted}>Link at least one numeric assessment to calculate the required average on pending components.</p>}
        {plan.targetBp!==undefined&&summary.target&&<div className={styles.next}><BookOpen size={18}/><div><strong>Personal school target: {percent(plan.targetBp/100)}</strong>{summary.target.requiredAverage!==undefined&&<p className={styles.change}>{percent(summary.target.requiredAverage)} required weighted average</p>}<p>{summary.target.message}</p></div></div>}
        {plan.bands.length>0&&<details className={styles.detail}><summary>Your school&apos;s manually entered bands</summary><p>{plan.bands.map(b=>b.label+" ≥ "+percent(b.minimumBp/100)).join(" · ")}</p></details>}
        <div className={styles.actions}><button type="button" className="hub-soft" onClick={()=>start(plan)}><Pencil size={15}/> Edit scheme</button><button type="button" onClick={onShowRecords} className="hub-link">School assessment records</button>
          {removeId===plan.id?<><span>Remove this scheme? Marks are kept.</span><button type="button" className="hub-soft" onClick={()=>{setRemoveId(undefined);if(removeSchoolGradebook(owner,plan.id,plan.updatedAt)){setMessage("Gradebook removed. Assessment records are unchanged.");setError("");}else setError("Could not remove gradebook; refresh if changed elsewhere.");}}>Confirm removal</button><button type="button" className="hub-soft" onClick={()=>setRemoveId(undefined)}>Keep</button></>:<button type="button" className="hub-soft" onClick={()=>setRemoveId(plan.id)}><Trash2 size={15}/> Remove scheme</button>}
        </div>
      </article>;
    })}
    <p className={styles.muted}>A calculation from your entered school weights is not a predicted grade, official boundary or exam-board result. Targets are arithmetic what-if estimates only; your profile and official exam progress remain unchanged.</p>
  </section>;
}
