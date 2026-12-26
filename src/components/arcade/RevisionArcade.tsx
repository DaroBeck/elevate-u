"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft,ArrowRight,BookOpen,Brain,Gamepad2,Leaf,Mountain,Swords,Target,Users,Compass,Medal,Clock,CheckCircle,Lock,Search,ChevronDown } from "lucide-react";
import { useMemo,useState } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import { arcadePilotCourses,getArcadeQuestions } from "@/lib/arcadeQuestions";
import { useArcadeStats } from "./ArcadeStatsStore";
import { useRescueProfile } from "./topicRescueStorage";
import { useBossTrails } from "./bossTrailStorage";
import { rescueStats } from "@/lib/topicRescue";
import { arcadePassport,recentArcadeActivity } from "@/lib/arcadePassport";
import { buildSubjectTrails } from "@/lib/bossTrails";
import "./revision-arcade.css";
const Recall=dynamic(()=>import("./RecallArcade").then(m=>m.RecallArcade));
const Rescue=dynamic(()=>import("./TopicRescue").then(m=>m.TopicRescue));
const Boss=dynamic(()=>import("./BossTrails").then(m=>m.BossTrails));
const Duels=dynamic(()=>import("./RevisionDuels").then(m=>m.RevisionDuels));
export const arcadeGames=[
  {id:"recall",title:"Recall Arcade",description:"Turn your own flashcards into seven different games. Every missed card goes back to your review queue.",short:"Flashcards · 3–10 min",icon:Brain,style:"recall"},
  {id:"rescue",title:"Topic Rescue",description:"Bring a little garden back to life by tackling topics you want to revisit, one answer at a time.",short:"Topic practice · 3–7 questions",icon:Leaf,style:"rescue"},
  {id:"boss",title:"Boss Battles & Subject Trails",description:"Climb through progressively harder checkpoints. Show the method where a question needs it, then take on the final boss.",short:"Method and challenge · your pace",icon:Mountain,style:"boss"},
  {id:"duels",title:"Revision Duels",description:"Challenge a classmate or work together. Same course, same questions, accuracy over speed.",short:"Private match · 2 players",icon:Swords,style:"duels"},
] as const;
export type ArcadeGame=typeof arcadeGames[number]["id"];
const arcadeHref=(game?:ArcadeGame)=>"/hub?view=arcade"+(game?"&game="+game:"");
export function arcadeGame(value:unknown):ArcadeGame|undefined{return arcadeGames.find(g=>g.id===value)?.id;}
function GameArt({game}:{game:ArcadeGame}){
  return <svg aria-hidden="true" viewBox="0 0 250 130" className="arcade-card-art" fill="none">
    <path d="M5 118Q72 80 128 111T245 105" stroke="currentColor" opacity=".16" strokeWidth="18" strokeLinecap="round"/>
    {game==="recall"?<>
      <g transform="translate(66 33) rotate(-12)"><rect width="70" height="86" rx="12" fill="#b9b4e8" stroke="#6559a2" strokeWidth="2"/><path d="M14 17h42M14 27h26M14 61h42M14 70h31" stroke="#fff" strokeWidth="3" strokeLinecap="round"/><circle cx="35" cy="44" r="10" fill="#f6dba4"/><path d="m31 43 3 4 7-8" stroke="#715e91" strokeWidth="2" strokeLinecap="round"/></g>
      <g transform="translate(135 13) rotate(11)"><rect width="70" height="86" rx="12" fill="#f6d5cc" stroke="#b97885" strokeWidth="2"/><path d="M13 19h43M13 28h32M13 62h43M13 71h26" stroke="#ac7185" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round"/><path d="M27 43Q35 29 43 43Q35 57 27 43Z" fill="#bd91d4"/></g>
      <path d="m39 25 3 6 6 2-6 3-3 6-2-6-6-3 6-2Z" fill="#f5c968"/><circle cx="216" cy="104" r="4" fill="#edb6cd"/>
    </>:game==="rescue"?<>
      <path d="M40 114Q58 72 126 76t87 38" fill="#a9ca8f"/><path d="M60 112q10-12 34-12t26 12" fill="#b59576"/><path d="M94 101V49M94 78Q68 53 67 69Q81 83 94 78ZM94 68Q116 42 126 58Q117 74 94 68Z" stroke="#52845e" strokeWidth="3" fill="#7ead72"/><circle cx="94" cy="44" r="13" fill="#edb4c4"/><circle cx="94" cy="44" r="5" fill="#f6db90"/><path d="M147 106q4-14 25-16 35-4 43 12-6 12-41 12-25 0-27-8Z" fill="#87c5c9" stroke="#f2d6b5" strokeWidth="4"/><path d="M149 32h25l-4 11h-17Z" fill="#f3c981"/><path d="M161 43v37" stroke="#b48b59" strokeWidth="4"/><circle cx="185" cy="28" r="16" fill="#f9df9f" opacity=".86"/>
    </>:game==="boss"?<>
      <path d="M34 112 104 26 154 92 180 50 223 112Z" fill="#9fb7c5"/><path d="m87 47 17-21 17 21-17-5Z" fill="#f9f0e6"/><path d="M71 113q16-22 47-25t22-28" stroke="#f0d499" strokeWidth="8" strokeDasharray="10 8" strokeLinecap="round"/><path d="M140 40v27m2-26 30 6-30 8" stroke="#7e6599" strokeWidth="3" fill="#e3a7b3"/><g fill="#f7dba4" stroke="#b8995f" strokeWidth="2"><circle cx="64" cy="112" r="9"/><circle cx="119" cy="89" r="9"/><circle cx="143" cy="58" r="9"/></g><path d="M181 28h19v30h-19zM176 28h29v-8h-7v5h-7v-5h-7v5h-8Z" fill="#b69ccf" stroke="#715f95" strokeWidth="2"/>
    </>:<>
      <path d="M52 37q22-22 45 0l53 65-16 11-56-49q-27-5-26-27Z" fill="#a7c6d5" stroke="#658696" strokeWidth="2"/><path d="M194 37q-20-23-45-1L96 102l16 11 56-49q27-5 26-27Z" fill="#eed3a7" stroke="#aa8b58" strokeWidth="2"/><circle cx="74" cy="45" r="12" fill="#dfeff0"/><circle cx="174" cy="45" r="12" fill="#fff1d6"/><path d="m74 39 0 12m-6-6h12m88 0h12" stroke="#607886" strokeWidth="2.5" strokeLinecap="round"/><path d="m124 17 4 10 11 2-10 5-4 10-4-10-10-4 10-4Z" fill="#c9a2dd"/><path d="M84 94 65 109m100-15 18 15" stroke="#9d7f9e" strokeWidth="3" strokeLinecap="round"/>
    </>}
  </svg>;
}
function Lobby({owner,subjects,duelsAvailable}:{owner:string;subjects:readonly StudySubject[];duelsAvailable:boolean}){
  const {stats}=useArcadeStats(owner);
  const rescueProfile=useRescueProfile(owner);
  const rescue=rescueStats(rescueProfile);
  const trails=useBossTrails(owner);
  const finished=trails.filter(t=>t.completedAt).length;
  const hits=trails.reduce((sum,trail)=>sum+trail.solved.length,0);
  const supported=subjects.filter(s=>getArcadeQuestions(s.path).length>0).length;
  const [courseScope,setCourseScope]=useState<"all"|"mine">("all");
  const [courseQuery,setCourseQuery]=useState("");
  const [showPassport,setShowPassport]=useState(true);
  const [showCoverage,setShowCoverage]=useState(false);
  const passport=arcadePassport(stats,rescueProfile,trails);
  const recent=recentArcadeActivity(stats,rescueProfile,trails);
  const courseRows=useMemo(()=>[...new Map([...arcadePilotCourses,...subjects.filter(s=>getArcadeQuestions(s.path).length)].map(s=>[s.path,s])).values()].map(course=>{
    const questions=getArcadeQuestions(course.path);
    const courseTrails=buildSubjectTrails(course.path,questions);
    return {...course,questionCount:questions.length,fullTrails:courseTrails.filter(t=>t.full).length};
  }),[subjects]);
  const filteredCourses=courseRows.filter(course=>(courseScope==="all"||subjects.some(s=>s.path===course.path))&&[course.name,course.board,course.level].join(" ").toLowerCase().includes(courseQuery.trim().toLowerCase()));
  const totalTrailCheckpoints=hits;
  const reviewCount=rescue.review+rescue.followUp;
  const recommended=reviewCount?"rescue":totalTrailCheckpoints&&!finished?"boss":stats.rounds===0?"recall":"boss";
  const recommendation=arcadeGames.find(game=>game.id===recommended)!;
  const recReason=reviewCount?reviewCount+" questions to revisit":totalTrailCheckpoints&&!finished?"Continue where you left off":stats.rounds===0?"Make your first round from your cards":"Try a new challenge";
  const savedName=(path:string)=>courseRows.find(c=>c.path===path)?.name;
  return <>
    <section className="arcade-hero hub-card" aria-labelledby="arcade-heading">
      <div><p className="arcade-kicker"><Gamepad2 size={18}/> Your revision playground</p><h2 id="arcade-heading">Revision Arcade</h2><p>One more question, one more little victory. Practise your own flashcards, restore a garden, tackle a boss trail or challenge a friend.</p><div className="arcade-pills"><span><Target size={15}/> Accuracy, not speed</span><span><BookOpen size={15}/> Helpful explanations and retries</span><span><Users size={15}/> Solo & private play</span></div></div>
      <div className="arcade-hero-art" aria-hidden><GameArt game="recall"/><GameArt game="rescue"/><GameArt game="boss"/><GameArt game="duels"/></div>
    </section>
    <section className="arcade-stat-grid" aria-label="Your private arcade progress">
      <div className="hub-card"><p>Recall rounds</p><strong>{stats.rounds}</strong><span>{stats.answered?Math.round(stats.correct/stats.answered*100)+"% first-try accuracy":"Start with your own cards"}</span></div>
      <div className="hub-card"><p>Rescue questions</p><strong>{rescue.solved}</strong><span>{rescue.rank.name}</span></div>
      <div className="hub-card"><p>Trail checkpoints</p><strong>{hits}</strong><span>{finished} completed trail{finished===1?"":"s"}</span></div>
    </section>
    <section className="arcade-start hub-card" aria-label="Find your next revision game">
      <div className="arcade-start-symbol"><Compass size={28}/></div><div><p className="arcade-kicker">Your next adventure</p><h3>{recommendation.title}</h3><p>{recReason}. There’s no countdown or daily requirement.</p></div>
      <Link className="hub-soft arcade-start-action" href={arcadeHref(recommendation.id)}>Start here <ArrowRight size={17}/></Link>
    </section>
        <h3 className="arcade-section-heading">Choose a game</h3>
    <div className="arcade-game-grid">
      {arcadeGames.map(game=><Link href={arcadeHref(game.id)} className={"arcade-game-card arcade-"+game.style} key={game.id}>
        <div className="arcade-game-visual"><span className="arcade-icon"><game.icon size={21}/></span><GameArt game={game.id}/><span className="arcade-type">{game.short}</span></div>
        <div className="arcade-card-body"><h4>{game.title}</h4><p>{game.description}</p><div className="arcade-card-bottom"><span>{game.id==="recall"?stats.rounds? "Play again":"Your cards":game.id==="rescue"?rescue.solved?"Return to your garden":"Solo game":game.id==="boss"?finished?"Continue your trails":"Solo challenge":duelsAvailable?"Private invitations":"Same-device play"}</span><strong>Open game <ArrowRight size={16}/></strong></div></div>
      </Link>)}
    </div>
    <section className="arcade-passport hub-card" aria-label="Arcade passport">
      <button type="button" className="arcade-disclosure" onClick={()=>setShowPassport(!showPassport)} aria-expanded={showPassport}><span className="arcade-disclosure-label"><Medal size={23}/><span><strong>Arcade passport</strong><small>{passport.earned} of {passport.stamps.length} stamps collected</small></span></span><ChevronDown size={18} className={showPassport?"arcade-turn":""}/></button>
      {showPassport&&<><div className="arcade-passport-track" role="progressbar" aria-label="Passport stamps" aria-valuenow={passport.earned} aria-valuemin={0} aria-valuemax={passport.stamps.length}><i style={{width:passport.earned/passport.stamps.length*100+"%"}}/></div>
      <div className="arcade-stamp-grid">{passport.stamps.map(stamp=><Link className={"arcade-stamp "+(stamp.current>=stamp.target?"earned":"")} href={arcadeHref(stamp.game)} key={stamp.id}><span className="arcade-stamp-art" aria-hidden>{stamp.icon}</span><span><strong>{stamp.title}</strong><small>{stamp.description}</small><span className="arcade-stamp-progress">{stamp.current>=stamp.target?<><CheckCircle size={13}/> Collected</>:<><Lock size={13}/> {Math.min(stamp.current,stamp.target)}/{stamp.target}</>}</span></span></Link>)}</div><p className="arcade-private-note">Your passport is a private collection, not a leaderboard or a currency. It never expires.</p></>}
    </section>
    <section className="hub-card arcade-journal" aria-label="Recent arcade activity">
      <h3><Clock size={19}/> Your adventure journal</h3>
      {!recent.length?<p className="arcade-private-note">Your completed rounds and checkpoints will appear here as you play.</p>:<ol>{recent.map((item,index)=><li key={item.game+item.at+index}><Link href={arcadeHref(item.game)}><strong>{item.title}</strong><span>{item.detail}{item.coursePath&&savedName(item.coursePath)?" · "+savedName(item.coursePath):""}</span></Link><time dateTime={new Date(item.at).toISOString()}>{new Date(item.at).toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"Europe/London"})}</time></li>)}</ol>}
    </section>
    <section className="hub-card arcade-coverage" aria-label="Available arcade courses">
      <button type="button" className="arcade-disclosure" onClick={()=>setShowCoverage(!showCoverage)} aria-expanded={showCoverage}><span className="arcade-disclosure-label"><BookOpen size={23}/><span><strong>Explore the course collection</strong><small>{courseRows.length} starter or saved courses with original questions</small></span></span><ChevronDown size={18} className={showCoverage?"arcade-turn":""}/></button>
      {showCoverage&&<><div className="arcade-course-filters"><label><Search size={16}/><input type="search" value={courseQuery} onChange={e=>setCourseQuery(e.target.value)} placeholder="Find a course or exam board" aria-label="Search arcade courses"/></label><div className="arcade-scope"><button type="button" aria-pressed={courseScope==="all"} onClick={()=>setCourseScope("all")}>All courses</button><button type="button" aria-pressed={courseScope==="mine"} onClick={()=>setCourseScope("mine")}>My subjects</button></div></div>
      <ul className="arcade-course-list">{filteredCourses.map(course=><li key={course.path}><span><strong>{course.name}</strong><small>{course.level} · {course.board}</small></span><span className="arcade-course-count">{course.questionCount} questions</span><span className="arcade-course-count">{course.fullTrails} boss trails</span><Link className="hub-link" href={course.path}>Course <ArrowRight size={14}/></Link></li>)}</ul>{!filteredCourses.length&&<p className="arcade-private-note">No courses match. Try all courses or add a subject from the Library.</p>}<p className="arcade-private-note">These counts are actual original questions and completed difficulty sets, not whole-specification coverage.</p></>}
    </section>
    <section className="hub-card p-4 sm:p-5"><h3 className="font-bold">Your library of games</h3><p className="mt-1 text-sm text-secondary">{supported?supported+" of your saved subjects have original practice questions ready.":"You can try a starter course before adding a subject."} Recall Arcade works from original flashcards you have saved yourself. New topic trails and questions can be added over time. The starter questions are independent ElevateU practice, not official exam papers; arcade scores are not exam grades or public league XP.</p><div className="mt-3 flex gap-4 flex-wrap"><Link href="/flashcards" className="hub-link">My flashcards <ArrowRight size={15}/></Link><Link href="/hub?view=subjects" className="hub-link">My subjects <ArrowRight size={15}/></Link></div></section>
  </>;
}
export function RevisionArcade({owner,subjects,game,preview,duelsAvailable}:{owner:string|null;subjects:readonly StudySubject[];game?:string;preview:boolean;duelsAvailable:boolean}){
  const chosen=arcadeGame(game);
  const courses=useMemo(()=>[...new Map([...arcadePilotCourses,...subjects.filter(s=>getArcadeQuestions(s.path).length)].map(s=>[s.path,s])).values()], [subjects]);
  if(!owner)return <section className="hub-card p-6" role="status">Loading your private Revision Arcade…</section>;
  return <div className="revision-arcade" key={owner}>
    {chosen?<><Link className="hub-link min-h-11" href={arcadeHref()}><ArrowLeft size={17}/> All revision games</Link><nav className="arcade-game-nav" aria-label="Revision games">{arcadeGames.map(g=><Link key={g.id} className="hub-soft" href={arcadeHref(g.id)} aria-current={chosen===g.id?"page":undefined}><g.icon size={17}/><span>{g.title}</span></Link>)}</nav>
    {chosen==="recall"&&<Recall owner={owner} subjects={subjects}/>}
    {chosen==="rescue"&&<Rescue owner={owner} subjects={subjects}/>}
    {chosen==="boss"&&<Boss owner={owner} subjects={subjects}/>}
    {chosen==="duels"&&<Duels owner={owner} subjects={subjects} courses={courses} demo={preview} available={duelsAvailable}/>}
    </>:<Lobby owner={owner} subjects={subjects} duelsAvailable={duelsAvailable}/>}
  </div>;
}
