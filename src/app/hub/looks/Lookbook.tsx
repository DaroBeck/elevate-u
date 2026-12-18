"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { ArrowRight, BookOpen, CalendarDays, Check, Clock, FlaskConical, GraduationCap, Grid2X2, Leaf, Library, NotebookPen, Pin, Plus, Ruler, Sparkles, Sprout, Sun, Trees, X } from "lucide-react";
import { demoWeek, extraSubjects, initialSubjects, looks, type Look } from "./looks-data";

const artIcons = { desk: GraduationCap, spark: Sparkles, notebook: NotebookPen, lamp: Sun, library: Library, leaf: Leaf, ruler: Ruler, pin: Pin };
const topicIcons = { science: Leaf, chemistry: FlaskConical, maths: Ruler, writing: BookOpen };
type Subject = (typeof initialSubjects)[number] | (typeof extraSubjects)[number];
const dateIcons = [Sun, CalendarDays, BookOpen, Sprout, Trees];

function Dashboard({ look, subjects, onAdd }: { look: Look; subjects: Subject[]; onAdd: (subject: Subject)=>void }) {
  const heading = useId();
  const [adding, setAdding] = useState(false);
  const [day, setDay] = useState<number | null>(null);
  const [resume, setResume] = useState<Subject>(initialSubjects[0]);
  const Art = artIcons[look.icon];
  const remaining = extraSubjects.filter(course => !subjects.some(subject => subject.id === course.id));
  return <article className="look-preview" data-look={look.id} aria-labelledby={heading}>
    <header className="look-chrome">
      <div className="look-logo">{look.id==="elevate-desk"?<Image src="/branding/logo.png" width={30} height={30} alt="" className="look-brand-image"/>:<GraduationCap size={20} aria-hidden="true"/>} ElevateU</div>
      <span className="look-view-title" id={heading}>{look.name}</span>
      <div className="look-chrome-tag">Theme preview</div>
    </header>
    <div className="look-shell">
      <nav className="look-side" aria-label={look.name + " sample navigation"}>
        {["Today", look.place, look.planner, "Garden", "Canopy"].map((label,i) => {
          const Icon = dateIcons[i];
          const links = ["hero","subjects","week","garden","canopy"];
          return <a href={"#" + heading + "-" + links[i]} key={label} aria-current={i===0?"location":undefined}><Icon size={16} aria-hidden="true"/><span>{label}</span></a>;
        })}
      </nav>
      <div className="look-main">
        <section id={heading+"-hero"} className="look-hero">
          <div className="look-hero-art" aria-hidden="true"><span className="look-art-orbit"/><span className="look-art-plate"><Art size={51} strokeWidth={1.35} /></span><span className="look-art-star">✦</span><span className="look-art-dot"/></div>
          <div className="look-hero-text"><p className="look-overline">Today in your study space</p><h3>Good afternoon.</h3><p>Pick up <strong>{resume.next}</strong> in {resume.name}.</p><Link className="look-primary" href="/hub">Open Student Hub <ArrowRight size={15} aria-hidden="true"/></Link></div>
        </section>
        <section className="look-card look-subjects" id={heading+"-subjects"}>
          <div className="look-section-head"><h3>{look.place}</h3><button className="look-button" type="button" onClick={()=>setAdding(v=>!v)} aria-expanded={adding}>{adding?<X size={14} aria-hidden="true"/>:<Plus size={14} aria-hidden="true"/>}{adding?"Close":look.action}</button></div>
          {adding&&<div className="look-add">
            <p>Try adding a sample subject.</p>
            {remaining.length ? remaining.map(subject=><button className="look-button" type="button" key={subject.id} onClick={()=>{onAdd(subject);setAdding(false);}}><Plus size={14} aria-hidden="true"/> {subject.name}</button>) : <p>All sample subjects are added.</p>}
          </div>}
          <ul className="look-subject-list">
            {subjects.map((subject,i) => {
              const Icon = topicIcons[subject.type];
              return <li className="look-subject-row" data-topic={subject.type} key={subject.id}>
                <button type="button" className="look-course" onClick={()=>setResume(subject)} aria-pressed={resume.id===subject.id}>
                  <span className="look-book"><Icon size={21} aria-hidden="true" /></span>
                  <span className="look-course-copy"><span className="look-meta">{subject.meta}</span><strong>{subject.name}</strong><span className="look-topic"><ArrowRight size={12} aria-hidden="true"/>{subject.next}</span></span>
                  <span className="look-index">{String(i+1).padStart(2,"0")}</span>
                </button>
              </li>;
            })}
          </ul>
        </section>
        <section className="look-card look-week" id={heading+"-week"}>
          <div className="look-section-head"><h3>{look.planner}</h3><Link href="/hub?view=plan">Open plan <ArrowRight size={14} aria-hidden="true"/></Link></div>
          <div className="look-calendar">
            {demoWeek.map(([name, number, task, topic],i)=><button className="look-day" type="button" data-topic={topic} key={name} aria-label={name+" "+number+(task?", "+task:", no session")} aria-pressed={day===i} onClick={()=>setDay(day===i?null:i)} data-today={i===3?true:undefined}><span className="look-date"><span>{name}</span><strong>{number}</strong></span>{task?<span className="look-event">{task}</span>:<Plus size={14} aria-hidden="true" className="look-empty-event"/>}</button>)}
          </div>
          {day!==null&&<p className="look-day-detail" role="status"><CalendarDays size={15} aria-hidden="true"/>{demoWeek[day][0]} {demoWeek[day][1]}: {demoWeek[day][2] || "No study planned"}</p>}
        </section>
        <div className="look-destinations">
          <Link className="look-card" href="/hub?view=garden" id={heading+"-garden"}><Sprout size={18} aria-hidden="true"/> Garden <ArrowRight size={14} aria-hidden="true"/></Link>
          <Link className="look-card" href="/hub?view=canopy" id={heading+"-canopy"}><Trees size={18} aria-hidden="true"/> Canopy <ArrowRight size={14} aria-hidden="true"/></Link>
          <Link className="look-card" href="/hub#focus-sprint"><Clock size={18} aria-hidden="true"/> Focus timer <ArrowRight size={14} aria-hidden="true"/></Link>
        </div>
      </div>
    </div>
  </article>;
}

export function Lookbook({initial}: {initial:Look["id"]}) {
  const [choice, choose] = useState<Look["id"]>(initial);
  const [compare, setCompare] = useState(false);
  const [comparison, setComparison] = useState<Look["id"]>("original");
  const [subjects, setSubjects] = useState<Subject[]>([...initialSubjects]);
  const selected = looks.find(look=>look.id===choice)!;
  const other = looks.find(look=>look.id===comparison && look.id!==choice) ?? looks.find(look=>look.id!==choice)!;
  function select(value:Look["id"]) {
    choose(value);
    const url = new URL(window.location.href);
    url.searchParams.set("look",value);
    window.history.replaceState(null,"",url);
  }
  function add(subject:Subject) {setSubjects(current=>current.some(s=>s.id===subject.id)?current:[...current,subject]);}
  return <div className="hub-lookbook">
    <header className="lookbook-header">
      <div><p className="lookbook-kicker">ElevateU · Design preview</p><h1>Find the right feel.</h1><p>Three new takes on your favourites. Try adding a sample subject or compare two looks side by side.</p></div>
      <a href="https://elevate-u-one.vercel.app/hub" className="lookbook-live">See the live Hub <ArrowRight size={16} aria-hidden="true"/></a>
    </header>
    <div className="lookbook-options" role="group" aria-label="Choose a theme">
      {looks.map((look,i)=><button type="button" className="lookbook-option" key={look.id} aria-pressed={choice===look.id} onClick={()=>select(look.id)}>
        <span className="lookbook-swatches" aria-hidden="true">{look.swatches.map(color=><i key={color} style={{backgroundColor:color}}/>)}</span>
        <span><small>{String(i+1).padStart(2,"0")}</small> {look.name}{i>=8&&<em className="lookbook-new">New</em>}</span>
        {choice===look.id&&<Check size={16} aria-hidden="true"/>}
      </button>)}
    </div>
    <div className="lookbook-controls">
      <div aria-live="polite"><strong>{selected.name}</strong><p>{selected.description}</p></div>
      <div className="lookbook-compare">
        <button type="button" aria-pressed={compare} onClick={()=>setCompare(!compare)}><Grid2X2 size={16} aria-hidden="true"/> Compare two looks</button>
        {compare&&<label>Compare with <select value={other.id} onChange={e=>{const look=looks.find(option=>option.id===e.currentTarget.value);if(look)setComparison(look.id);}}>{looks.filter(look=>look.id!==choice).map(look=><option key={look.id} value={look.id}>{look.name}</option>)}</select></label>}
      </div>
    </div>
    <div className="lookbook-canvases" data-compare={compare}>
      <Dashboard look={selected} subjects={subjects} onAdd={add}/>
      {compare&&<Dashboard look={other} subjects={subjects} onAdd={add}/>}
    </div>
    <p className="lookbook-note">Sample courses and sessions only. Switching looks or adding a sample subject won’t change your account or the live site.</p>
  </div>;
}
