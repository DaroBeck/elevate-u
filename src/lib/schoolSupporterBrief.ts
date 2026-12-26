import {schoolDateValid,type SchoolAgendaItem} from "./studyPlannerAssistant";

export type SupporterGrade={subject:string;grade:string};
export type SupporterChoices={schedule:boolean;details:boolean;grades:boolean};
const clean=(v:string,limit:number)=>v.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,limit);
const move=(iso:string,by:number)=>{const d=new Date(iso+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+by);return d.toISOString().slice(0,10);};
const names={homework:"Homework",class:"Class",extracurricular:"Extracurricular",exam:"Exam",reminder:"Reminder"};
export function createSupporterBrief(today:string, agenda:readonly SchoolAgendaItem[], grades:readonly SupporterGrade[], choices:SupporterChoices){
  if(!schoolDateValid(today))return "";
  const weekday=new Date(today+"T12:00:00Z").getUTCDay();
  const monday=move(today,-((weekday+6)%7)), sunday=move(monday,6);
  const week=agenda.filter(e=>schoolDateValid(e.date)&&e.date>=monday&&e.date<=sunday&&Object.hasOwn(names,e.kind));
  const lines=["Weekly supporter briefing",`Week of ${monday} to ${sunday}`];
  if(choices.schedule){
    lines.push("","This week at a glance");
    const pending=week.filter(e=>e.done!==true);
    for(const [kind,label] of Object.entries(names)){
      const n=pending.filter(e=>e.kind===kind).length;
      if(n)lines.push(`${label}: ${n}`);
    }
    if(!pending.length)lines.push("No pending entries recorded this week.");
    if(choices.details){
      lines.push("","Schedule details");
      for(const row of [...pending].sort((a,b)=>(a.date+(a.time??"")).localeCompare(b.date+(b.time??"")))){
        const time=row.time&&/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)?row.time:"";
        lines.push([row.date,time,names[row.kind],clean(row.title,100)].filter(Boolean).join(" · "));
      }
      if(!pending.length)lines.push("No pending entries recorded this week.");
    }
  }
  if(choices.grades){
    lines.push("","Selected grade summaries");
    const rows=grades.flatMap(g=>clean(g.subject,100)&&clean(g.grade,70)?[clean(g.subject,100)+": "+clean(g.grade,70)]:[]);
    lines.push(...(rows.length?rows:["No grade summaries recorded."]));
  }
  return lines.join("\n");
}
