"use client";

import Link from "next/link";
import { ClipboardList, Plus, BookOpen, CalendarDays, Search, MessageSquare, Target, Trash2, Pencil, ArrowRight, Check } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import { dateKey, dayAt } from "@/lib/studyPlanner";
import { assessmentModes,assessmentTypes,assessmentSeries,assessmentScore,emptyAssessmentDraft,revisionPrompt,type AssessmentDraft,type SchoolAssessment,type AssessmentType,type AssessmentMode } from "@/lib/schoolAssessments";
import { removeSchoolAssessment,saveSchoolAssessment,useSchoolAssessments } from "@/lib/schoolAssessmentsStorage";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import styles from "./SchoolInsights.module.css";

type Props = {owner:string;subjects:readonly StudySubject[]};
type Form = AssessmentDraft & {earned:string;available:string};
function blank():Form { return {...emptyAssessmentDraft(dateKey(new Date())),earned:"",available:""}; }
function asForm(row:SchoolAssessment):Form { const {title,subject,coursePath,type,date,dueDate,mode,teacherGrade,comparisonGroup,feedback,strengths,revisit,nextStep,marks}=row; return {title,subject,coursePath,type,date,dueDate,mode,teacherGrade,comparisonGroup,feedback,strengths,revisit,nextStep,earned:marks?String(marks.earned):"",available:marks?String(marks.available):""}; }
const prettyDate = (date: string) => dayAt(date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const percentage=(x:number)=>x.toLocaleString("en-GB",{maximumFractionDigits:1})+"%";

export function SchoolAssessments(props:Props) { return <AssessmentsView key={props.owner} {...props}/>; }
function AssessmentsView({owner,subjects}:Props) {
  const rows=useSchoolAssessments(owner);
  const [form,setForm]=useState<Form|null>(null),[editId,setEditId]=useState<string>(),[editRevision,setEditRevision]=useState<number>(),[deleteId,setDeleteId]=useState<string>();
  const [query,setQuery]=useState(""),[subjectFilter,setSubjectFilter]=useState("all"),[type,setType]=useState<"all"|AssessmentType>("all");
  const [message,setMessage]=useState(""),[error,setError]=useState("");
  const subjectKey=(row:SchoolAssessment)=>row.coursePath??"custom:"+row.subject;
  const subjectOptions=useMemo(()=>[...new Map([...subjects.map(s=>[s.path,s.name+" · "+s.level+" · "+s.board] as const),...rows.map(row=>[subjectKey(row),row.subject] as const)])], [subjects,rows]);
  const visible=rows.filter(row=>(subjectFilter==="all"||subjectKey(row)===subjectFilter)&&(type==="all"||row.type===type)&&[row.title,row.subject,row.teacherGrade??"",row.feedback,row.revisit,row.nextStep].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const groups=assessmentSeries(visible);
  const update=(values:Partial<Form>)=>setForm(old=>old?{...old,...values}:old);
  function start(row?:SchoolAssessment) {setMessage("");setError("");setDeleteId(undefined);setEditId(row?.id);setEditRevision(row?.updatedAt);setForm(row?asForm(row):blank());}
  function submit(e:FormEvent) {
    e.preventDefault(); if (!form) return; setError("");setMessage("");
    const {earned,available,...draft}=form;
    const hasMarks=earned.trim()!==""||available.trim()!=="";
    if(hasMarks&&(!earned.trim()||!available.trim()||!Number.isFinite(Number(earned))||!Number.isFinite(Number(available))||Number(earned)<0||Number(available)<=0||Number(earned)>Number(available))){setError("Enter marks earned and total available, or leave both fields blank.");return;}
    if(hasMarks&&form.date>dateKey(new Date())){setError("Scored assessments must have taken place already.");return;}
    const result=saveSchoolAssessment(owner,{...draft,...(hasMarks?{marks:{earned:Number(earned),available:Number(available)}}:{marks:undefined})},editId,Date.now(),editRevision);
    if(!result.ok){setError(result.message);return;}
    setForm(null);setEditId(undefined);setMessage("Saved to school assessments.");
  }
  function inbox(row:SchoolAssessment){setError("");const taskName=("Review: "+(row.revisit.trim()||row.title)).replace(/[\r\n\u0000-\u001f]/g," ").slice(0,100);const result=addStudyInboxTask(owner,{title:taskName,subjectKey:row.coursePath,duration:20});setMessage(result.ok?"Added a 20-minute review task to your Study Inbox.":result.message);}
  return <div className={styles.stack}>
    <section className={styles.hero+" hub-card"} aria-labelledby="school-assessments-title">
      <div><p className={styles.eyebrow}><ClipboardList size={17}/> School progress</p><h2 id="school-assessments-title">My school assessments</h2><p>Keep class tests, mocks, homework marks and teacher feedback together. These are your own school records, separate from official exam grades.</p>
      <div className={styles.actions}><button className="hub-primary" type="button" onClick={()=>start()}><Plus size={17}/> Record assessment</button><Link href="/hub?view=progress" className="hub-soft">Official exam progress <ArrowRight size={15}/></Link></div></div>
      <div className={styles.heroStat}><span>Assessments saved</span><strong>{rows.length}</strong><small>{rows.filter(r=>r.feedback).length} with teacher feedback</small></div>
    </section>
    {message&&<p role="status" className={styles.notice}><Check size={17}/>{message}</p>}
    {error&&!form&&<p role="alert" className={styles.error}>{error}</p>}
    {form&&<section className="hub-card p-5" aria-labelledby="assessment-form-title"><h3 id="assessment-form-title" className={styles.heading}>{editId?"Edit assessment":"Record an assessment"}</h3><p className={styles.muted}>Record feedback even if marks have not been returned. A school mock is not an official examination.</p>
      <form onSubmit={submit} className={styles.form}>
        <label className={styles.full}>Title<input required maxLength={120} value={form.title} onChange={e=>update({title:e.target.value})} placeholder="e.g. Biology end-of-topic test"/></label>
        <label>Subject<select value={form.coursePath??""} onChange={e=>{const subject=subjects.find(s=>s.path===e.target.value);update({coursePath:e.target.value||undefined,subject:subject?subject.name:(form.coursePath?"":form.subject)});}}><option value="">Custom subject / general</option>{form.coursePath&&!subjects.some(s=>s.path===form.coursePath)&&<option value={form.coursePath}>{form.subject} (previously selected)</option>}{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}</select></label>
        {!form.coursePath&&<label>Subject name<input required maxLength={120} placeholder="e.g. English" value={form.subject} onChange={e=>update({subject:e.target.value})}/></label>}
        <label>Assessment type<select value={form.type} onChange={e=>update({type:e.target.value as AssessmentType})}>{Object.entries(assessmentTypes).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
        <label>Assessment / scheduled date<input required type="date" value={form.date} onChange={e=>update({date:e.target.value})}/></label>
        <label>Project or homework deadline (optional)<input type="date" value={form.dueDate??""} onChange={e=>update({dueDate:e.target.value||undefined})}/></label>
        <label>Attempt conditions<select value={form.mode} onChange={e=>update({mode:e.target.value as AssessmentMode})}>{Object.entries(assessmentModes).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
        <label>Marks earned<input type="number" step="any" min="0" max="10000" value={form.earned} onChange={e=>update({earned:e.target.value})} placeholder="Optional"/></label>
        <label>Marks available<input type="number" step="any" min="0.01" max="10000" value={form.available} onChange={e=>update({available:e.target.value})} placeholder="Optional"/></label>
        <label>Grade given by school (optional)<input value={form.teacherGrade??""} onChange={e=>update({teacherGrade:e.target.value})} maxLength={40} placeholder="e.g. A or 7"/></label>
        <label className={styles.full}>Comparable series (optional)<input value={form.comparisonGroup??""} onChange={e=>update({comparisonGroup:e.target.value})} maxLength={80} placeholder="e.g. Weekly topic tests with similar scope"/><small>Only assign the same label to similar assessments of the same subject, type and conditions. Different tests can have different difficulty.</small></label>
        <label className={styles.full}>Teacher feedback<textarea rows={4} value={form.feedback} onChange={e=>update({feedback:e.target.value})} maxLength={2500} placeholder="Feedback, corrections or comments"/></label>
        <label>What went well<textarea rows={3} value={form.strengths} onChange={e=>update({strengths:e.target.value})} maxLength={1000}/></label>
        <label>Topics or skills to revisit<textarea rows={3} value={form.revisit} onChange={e=>update({revisit:e.target.value})} maxLength={1000}/></label>
        <label className={styles.full}>My next step<textarea rows={2} value={form.nextStep} onChange={e=>update({nextStep:e.target.value})} maxLength={500} placeholder="One achievable action based on feedback"/></label>
        {error&&<p role="alert" className={styles.error+" "+styles.full}>{error}</p>}
        <div className={styles.actions+" "+styles.full}><button className="hub-primary" type="submit">Save assessment</button><button className="hub-soft" type="button" onClick={()=>{setForm(null);setError("");}}>Cancel</button></div>
      </form>
    </section>}
    <section className="hub-card p-4 sm:p-5" aria-labelledby="assessment-history"><h3 className={styles.heading} id="assessment-history">Assessment history</h3>
      <div className={styles.filters}><label><Search size={16}/><span className="sr-only">Search assessments</span><input type="search" aria-label="Search assessments" placeholder="Find title, topic or feedback" value={query} onChange={e=>setQuery(e.target.value)}/></label><label><span className="sr-only">Filter by subject</span><select aria-label="Filter by subject" value={subjectFilter} onChange={e=>setSubjectFilter(e.target.value)}><option value="all">All subjects</option>{subjectOptions.map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label><label><span className="sr-only">Filter by assessment type</span><select aria-label="Filter by assessment type" value={type} onChange={e=>setType(e.target.value as typeof type)}><option value="all">All assessment types</option>{Object.entries(assessmentTypes).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label></div>
      {visible.length===0?<div className={styles.empty}><ClipboardList size={28}/><strong>{rows.length?"No matching assessments":"Your assessment notebook is empty"}</strong><p>{rows.length?"Change your filters or search terms.":"Add a class test, homework mark or teacher comment to start."}</p></div>:<div className={styles.stack}>{visible.map(row=>{
        const score=assessmentScore(row);
        return <article className={styles.record} key={row.id}>
          <div className={styles.recordTop}><div><p className={styles.tag}>{assessmentTypes[row.type]} · {assessmentModes[row.mode]}</p><h4>{row.title}</h4><p className={styles.muted}><CalendarDays size={14}/> {prettyDate(row.date)} · {row.subject}</p></div><div className={styles.score}>{score!==undefined?<><strong>{percentage(score)}</strong><small>{row.marks!.earned}/{row.marks!.available}</small></>:<strong className={styles.smallScore}>No marks</strong>}{row.teacherGrade&&<small>School grade: {row.teacherGrade}</small>}</div></div>
          <details className={styles.detail}><summary><MessageSquare size={15}/> Feedback & revision plan</summary>
            {row.feedback&&<><h5>Teacher feedback</h5><p>{row.feedback}</p></>}
            {row.strengths&&<><h5>What went well</h5><p>{row.strengths}</p></>}
            {row.revisit&&<><h5>Topics to revisit</h5><p>{row.revisit}</p></>}
            <div className={styles.next}><Target size={18}/><div><strong>{row.nextStep?"My next step":"Suggested next step"}</strong><p>{revisionPrompt(row)}</p></div></div>
            <div className={styles.actions}><button className="hub-soft" type="button" onClick={()=>inbox(row)}><Plus size={15}/> Add review to Study Inbox</button>{row.coursePath&&<Link href={row.coursePath+"/question-bank"} className="hub-link"><BookOpen size={15}/> Practise subject</Link>}</div>
          </details>
          {row.dueDate&&<p className={styles.muted}>Deadline: {prettyDate(row.dueDate)}</p>}
          {row.comparisonGroup&&<p className={styles.muted}>Comparable series: {row.comparisonGroup}</p>}
          <div className={styles.actions}><button className="hub-soft" type="button" onClick={()=>start(row)}><Pencil size={14}/> Edit</button>{deleteId===row.id?<><span>Remove this assessment?</span><button type="button" className="hub-soft" onClick={()=>{setDeleteId(undefined);if(removeSchoolAssessment(owner,row.id)){setMessage("Assessment removed.");setError("");}else setError("Could not remove assessment.");}}>Confirm removal</button><button className="hub-soft" type="button" onClick={()=>setDeleteId(undefined)}>Keep</button></>:<button className="hub-soft" type="button" onClick={()=>setDeleteId(row.id)}><Trash2 size={14}/> Remove</button>}</div>
        </article>;
      })}</div>}
    </section>
    <section className="hub-card p-4 sm:p-5" aria-labelledby="school-series"><h3 id="school-series" className={styles.heading}>Comparable school results</h3><p className={styles.muted}>Only your explicitly matched series, with the same subject, type and attempt conditions, appear here. A change in scores is not an official grade or evidence that a study method caused a result.</p>{groups.length?groups.map(group=><article className={styles.record} key={group.key}><div className={styles.recordTop}><div><h4>{group.label}</h4><p className={styles.muted}>{group.subject} · {assessmentTypes[group.type]} · {assessmentModes[group.mode]}</p></div><div className={styles.score}><strong>{percentage(group.latest)}</strong><small>Most recent</small></div></div><p className={styles.muted}>{group.chronological.length} scored results on {group.distinctDays} dates. {group.change===undefined?"More than one date is needed for comparison.":group.distinctDays<3?"Early comparison only; a larger sample is needed.":"Descriptive change across the recorded series."}</p>{group.change!==undefined&&<p className={styles.change}>{group.change>0?"+":""}{group.change.toFixed(1)} percentage points from first to latest</p>}<ul className={styles.barList}>{group.chronological.map(item=><li key={item.id}><div><span>{item.title} · {prettyDate(item.date)}</span><strong>{percentage(assessmentScore(item)!)}</strong></div><div className={styles.track} aria-hidden="true"><i style={{width:assessmentScore(item)+"%"}}/></div></li>)}</ul></article>):<p className={styles.empty}>No explicit comparable series yet. Add a series label when recording actually comparable school assessments.</p>}</section>
    <p className={styles.muted}>Your assessment history is stored in this browser, scoped to your profile. It does not change your official exam grades, target grades, public rankings or rewards.</p>
  </div>;
}
