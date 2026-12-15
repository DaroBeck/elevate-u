import { dateKey, dayAt, type PlannerEntry } from "./studyPlanner";

export function weekStart(date:string) {
  const day = dayAt(date);
  day.setDate(day.getDate() - (day.getDay() + 6) % 7);
  return dateKey(day);
}

export function weekReview(entries:readonly PlannerEntry[], day:string, seconds:number) {
  const from = weekStart(day);
  const limit=dayAt(from); limit.setDate(limit.getDate()+7);
  const end=dateKey(limit);
  const within=(date:string)=>date>=from&&date<end;
  const rows=entries.filter(e=>within(e.movedFrom??e.date));
  const done=rows.filter(e=>e.status==="done").length;
  const skipped=rows.filter(e=>e.status==="skipped").length;
  const moved=rows.filter(e=>e.status==="moved").length;
  const open=rows.filter(e=>e.status!=="done"&&e.status!=="skipped"&&e.status!=="moved");
  const passed=open.filter(e=>e.date<day).length;
  const suggestion=!rows.length ? "Put one 15-minute session in your plan to give yourself a starting point." :
    skipped+passed>=2 ? "Next week, replace two longer sessions with one 15-minute slot you can realistically protect." :
    moved>=2 ? "Next week, book one session at a time you rarely need to move." :
    done>0 ? "Keep the slot that worked and use the next session to retry one tricky question." :
    "Make the next session easier to start: pick the exact question or resource beforehand.";
  return { planned:rows.length, plannedMinutes:rows.reduce((sum,e)=>sum+e.duration,0), done, skipped, moved, loggedMinutes:Math.floor(Math.max(0,seconds)/60), suggestion };
}
