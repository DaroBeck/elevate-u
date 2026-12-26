import type { ArcadeStats } from "./recallArcadeStats";
import type { RescueProfile } from "./topicRescue";
import type { TrailRecord } from "./bossTrails";

export type ArcadePassportGame = "recall"|"rescue"|"boss";
export type ArcadePassportStamp = { id:string; title:string; icon:string; description:string; current:number; target:number; game:ArcadePassportGame };
export function arcadePassport(stats:ArcadeStats, rescue:RescueProfile, trails:readonly TrailRecord[]){
  const questions=Object.values(rescue.courses).flatMap(course=>Object.values(course.questions));
  const restored=questions.filter(q=>q.firstSolvedAt).length;
  const corrected=questions.filter(q=>q.attempts>1&&q.misses>0).length;
  const solved=trails.reduce((sum,trail)=>sum+new Set(trail.solved).size,0);
  const completed=trails.filter(trail=>trail.completedAt).length;
  const playedModes=Object.keys(stats.best).length;
  const stamps:ArcadePassportStamp[]=[
    {id:"first-recall",title:"Memory spark",icon:"✦",description:"Finish a recall round.",current:stats.rounds,target:1,game:"recall"},
    {id:"explorer",title:"Game explorer",icon:"◈",description:"Set a record in all seven recall modes.",current:playedModes,target:7,game:"recall"},
    {id:"recall-review",title:"Recall regular",icon:"☀",description:"Answer 25 flashcard prompts.",current:stats.answered,target:25,game:"recall"},
    {id:"first-rescue",title:"First bloom",icon:"✿",description:"Restore three different rescue questions.",current:restored,target:3,game:"rescue"},
    {id:"rescue-recover",title:"Comeback keeper",icon:"♥",description:"Practise three missed questions more than once.",current:corrected,target:3,game:"rescue"},
    {id:"garden",title:"Sanctuary steward",icon:"❋",description:"Restore 15 different questions.",current:restored,target:15,game:"rescue"},
    {id:"trail-start",title:"Trailblazer",icon:"▲",description:"Complete three distinct trail checkpoints.",current:solved,target:3,game:"boss"},
    {id:"trail-finish",title:"Summit seeker",icon:"♜",description:"Complete one subject trail.",current:completed,target:1,game:"boss"},
    {id:"trail-five",title:"Wayfinder",icon:"✧",description:"Complete five subject trails.",current:completed,target:5,game:"boss"},
  ];
  return {stamps,earned:stamps.filter(stamp=>stamp.current>=stamp.target).length};
}
export type ArcadeActivity={game:ArcadePassportGame; at:number; title:string; detail:string; coursePath?:string};
export function recentArcadeActivity(stats:ArcadeStats,rescue:RescueProfile,trails:readonly TrailRecord[]):ArcadeActivity[]{
  const recall:ArcadeActivity[]=stats.recent.slice(0,5).map(round=>({game:"recall",at:round.at,title:"Recall round",detail:round.correct+" of "+round.answered+" correct on first try"}));
  const repairs:ArcadeActivity[]=Object.entries(rescue.courses).flatMap(([coursePath,course])=>{
    const finished=course.round?.finishedAt;
    if(!finished||!course.round)return [];
    return [{game:"rescue" as const,at:finished,title:course.round.topic+" rescue",detail:course.round.steps.filter(step=>step.state==="correct").length+" questions restored",coursePath}];
  });
  const climbs:ArcadeActivity[]=trails.filter(trail=>trail.solved.length).map(trail=>({game:"boss",at:trail.updatedAt,title:trail.topic,detail:trail.completedAt?"Trail completed":trail.solved.length+" checkpoints completed",coursePath:trail.coursePath}));
  return [...recall,...repairs,...climbs].sort((a,b)=>b.at-a.at).slice(0,8);
}
