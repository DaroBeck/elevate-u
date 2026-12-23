import assert from "node:assert/strict";
import test from "node:test";
import {parseSchoolLine,schoolDraftValid,schoolDaySummary,type SchoolAgendaItem} from "../src/lib/studyPlannerAssistant";
const today="2026-12-23";
test("drafts titled school work without treating missing dates as confirmed",()=>{
  const draft=parseSchoolLine("Homework: Chemistry questions due tomorrow",today)!;
  assert.deepEqual(draft,{kind:"homework",title:"Chemistry questions",date:"2026-12-24",time:undefined,duration:undefined});
  assert.equal(schoolDraftValid(draft,today),true);
  assert.equal(schoolDraftValid(parseSchoolLine("Homework: Chemistry questions",today)!,today),false);
  assert.equal(parseSchoolLine("Biology exam next friday 9am",today)?.date,"2027-01-01");
});
test("club requires clock and length; rejects impossible days and durations crossing midnight",()=>{
  assert.deepEqual(parseSchoolLine("Club: Debate Fri 4pm 1h",today),{kind:"extracurricular",title:"Debate",date:"2026-12-25",time:"16:00",duration:60});
  assert.equal(schoolDraftValid({kind:"class",title:"Class",date:today},today),false);
  assert.equal(schoolDraftValid({kind:"class",title:"Class",date:"2026-02-30",time:"13:00",duration:30},today),false);
  assert.equal(schoolDraftValid({kind:"class",title:"Class",date:today,time:"23:40",duration:30},today),false);
});
test("agenda prioritises recorded overdue homework and works around known occupied times",()=>{
  const agenda:SchoolAgendaItem[]=[{id:"a",kind:"homework",title:"Chemistry",date:"2026-12-22"},
    {id:"b",kind:"class",title:"School",date:today,time:"09:00",duration:60}];
  const now=+new Date(today+"T09:00");
  assert.deepEqual(schoolDaySummary(agenda,today,now,[{date:today,time:"10:00",duration:30}]).tip,{title:"Chemistry",duration:25,time:"10:30"});
  assert.equal(schoolDaySummary([...agenda,{id:"unknown",kind:"exam",title:"Mock",date:today}],today,now).tip?.time,undefined);
});
test("weekly class and finite homework series are explicit, editable draft fields",()=>{
 const cls=parseSchoolLine("Class: Biology every Monday 9am 50m",today)!;
 assert.equal(cls.title,"Biology");assert.equal(cls.repeat,"weekly");assert.equal(cls.date,"2026-12-28");assert.equal(schoolDraftValid(cls,today),true);
 const hw=parseSchoolLine("Homework: Chemistry every Friday 18:00 30m",today)!;
 assert.equal(hw.repeatCount,4);assert.equal(schoolDraftValid(hw,today),true);
 assert.equal(schoolDraftValid({...hw,repeatCount:25},today),false);
 assert.equal(schoolDraftValid({...hw,kind:"reminder"},today),false);
});
