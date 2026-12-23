"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import {useRouter} from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Clock3, Copy, Download, ExternalLink, Play, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { busyWeekSlots } from "@/lib/hubWeek";
import { slotsOverlap } from "@/lib/revisionGuide";
import { allowedSlot, defaultAvailability, realisticPlan, validTime, type Availability, type Suggestion, type PlanExam } from "@/lib/realisticPlan";
import { coursePlanKey, coursePlanLink, type CoursePlanUnit, type CoursePlanRequest } from "@/lib/coursePlan";
import { CoursePlanChoices, clearUndatedTopic } from "./CoursePlanChoices";
import { readPlanPreferences, writePlanPreferences } from "./PlanPreferences";
import { dateKey, dayAt, googleCalendarUrl, parseNotebookHref, parsePlanner, studyCalendarFile, type PlannerEntry, type PlannerSubject } from "@/lib/studyPlanner";

import { nextSpacedReview, openSpacedReviews } from "@/lib/spacedReview";
import {asMinutes,copyWeekPlan,displayDays,monday,moveDay,plannerColors,seriesDays,subjectCalendarColor,type PlannerColor,type CalendarView} from "@/lib/plannerCalendar";
import {isPlannerColor} from "@/lib/plannerColors";
import {projectUsualWeek,usualWeekCycleLabel} from "@/lib/usualWeek";
import {readUsualWeek,useUsualWeek} from "./usualWeekStorage";
import {UsualWeekEditor} from "./UsualWeekEditor";
import {PlannerDialog,StudyCalendarGrid} from "./StudyCalendarGrid";
import {PlanResourcePicker,type PlanStudyResource} from "./PlanResourcePicker";
import {StudySubjectPicker} from "@/components/study/StudySubjectPicker";
import type {StudySubject} from "@/lib/studyWorkspace";
import {calendarClash,findOpenStudySlots,type CalendarStatus,type FreeSlot} from "@/lib/calendarEnhancements";
import {useCalendarPreferences} from "./calendarPreferences";
import {PlannerFind} from "./PlannerFind";
import {PlanTemplatesPanel,SavePlanTemplate,usePlanTemplates} from "./PlanTemplates";
import {StudyInbox} from "./StudyInbox";
import {CalendarConnect,CalendarList} from "./CalendarConnect";
import {parseQuickAdd} from "@/lib/quickAdd";
import {assignmentClosed} from "@/lib/studentAssignments";
import {readAssignments,subscribeAssignments,emptyAssignmentSnapshot} from "@/lib/studentAssignmentsStorage";
import {schoolDayBusyBlocks,useSchoolDayBusyBlocks} from "@/lib/schoolDayStorage";
import {readExternalCalendars,refreshCalendars,useExternalCalendars,visibleExternal} from "./externalCalendars";
import {inboxItemDetails, parseStudyInbox, readStudyInboxSnapshot, removeStudyInboxItem, restoreStudyInboxItem, type StudyInboxItem} from "@/lib/studyInboxStorage";

import { plannedPaperKey, plannedRunHref, plannerChanged as changed, plannerStorageKey as storageKey } from "@/lib/plannedStudy";
import { preparePlannedStudy, usePlannedStudy } from "./plannedStudyStorage";
import { quickFocus } from "./FocusTimer";
const empty:PlannerEntry[]=[];
function subscribe(listener:()=>void) {
  window.addEventListener("storage",listener);
  window.addEventListener(changed,listener);
  return () => {window.removeEventListener("storage",listener);window.removeEventListener(changed,listener);};
}
const cache=new Map<string,{raw:string;entries:PlannerEntry[]}>();
function snapshot(key:string) {
  let raw:string;
  try {raw=localStorage.getItem(key)||"[]";} catch {return empty;}
  const existing=cache.get(key);
  if(existing?.raw===raw) return existing.entries;
  const entries=parsePlanner(raw);
  cache.set(key,{raw,entries});
  return entries;
}
const fallbackColors:Record<string,PlannerColor>={};
const colorCache=new Map<string,{raw:string;colors:Record<string,PlannerColor>}>();
function readColors(key:string){
  try{
    const raw=localStorage.getItem(key)??"{}";
    const prior=colorCache.get(key);
    if(prior?.raw===raw)return prior.colors;
    const value=JSON.parse(raw);
    if(!value||typeof value!=="object"||Array.isArray(value))return fallbackColors;
    const colors=Object.fromEntries(Object.entries(value).filter(([path,val])=>path.startsWith("/")&&isPlannerColor(val))) as Record<string,PlannerColor>;
    colorCache.set(key,{raw,colors});return colors;
  }catch{return fallbackColors;}
}
export function usePlannerEntries(userId:string) {
  const key=storageKey(userId);
  const read=useCallback(()=>snapshot(key),[key]);
  return useSyncExternalStore(subscribe,read,()=>empty);
}
export function addPrepSessions(userId:string, drafts: readonly Omit<PlannerEntry,"id">[], now:number){
  try {
    const raw=localStorage.getItem(storageKey(userId))??"[]";
    if(!Array.isArray(JSON.parse(raw)))return -1;
    const existing=parsePlanner(raw);
    const dates=[...new Set(drafts.flatMap(slot=>[moveDay(slot.date,-1),slot.date]))];
    const routine=projectUsualWeek(readUsualWeek(userId),dates).filter(x=>x.kind!=="free").map(x=>({...x,time:x.start}));
    const external=readExternalCalendars(userId).flatMap(calendar=>calendar.events.map(e=>({...e,time:e.allDay?"00:00":e.time,duration:e.allDay?Math.max(e.duration,1440):e.duration})));
    const valid:PlannerEntry[]=[];
    for(const slot of drafts){
      if(+new Date(slot.date+"T"+slot.time)<=now || [...existing.filter(e=>e.status!=="skipped"),...valid,...routine,...external,...schoolDayBusyBlocks(userId)].some(block=>slotsOverlap(slot,block)))continue;
      const [entry]=parsePlanner(JSON.stringify([{...slot,id:crypto.randomUUID()}]));
      if(entry&&(!slot.sourceHref||entry.sourceHref===slot.sourceHref))valid.push(entry);
    }
    if(valid.length){
      localStorage.setItem(storageKey(userId),JSON.stringify([...existing,...valid]));
      window.dispatchEvent(new Event(changed));
    }
    return valid.length;
  }catch{return -1;}
}
const frame="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]";
const control="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)]";
const primary="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-white hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed";
const input="block w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-[var(--surface)] px-3 py-2 text-base text-foreground";
function format(value:string, opts:Intl.DateTimeFormatOptions) {
  // Node and browser ICU releases disagree about the weekday comma in en-GB.
  return new Intl.DateTimeFormat("en-GB",opts).formatToParts(dayAt(value)).map(part=>part.type==="literal"?part.value.replaceAll(",",""):part.value).join("");
}
function download(entries:PlannerEntry[],subjects:PlannerSubject[],name:string) {
  const blob = new Blob([studyCalendarFile(entries,subjects)], {type:"text/calendar;charset=utf-8"});
  const href=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=href;
  anchor.download=name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(href),1000);
}
export function StudyPlanner({userId,subjects=[],savedSubjects=subjects,exactSubjects=[],initialDay,todayIso,busy=false,onToggleBusy,pausedPaths=[],examDates=[],runway=[],calendarExport,coursePlan,coursePlanningRunway=runway}:{userId:string;subjects?:PlannerSubject[];savedSubjects?:PlannerSubject[];exactSubjects?:StudySubject[];initialDay?:string;todayIso?:string;busy?:boolean;onToggleBusy?:()=>void;pausedPaths?:readonly string[];examDates?:readonly string[];runway?:readonly PlanExam[];calendarExport?:React.ReactNode;coursePlan?:CoursePlanRequest;coursePlanningRunway?:readonly PlanExam[]}) {
  const reviewKey=storageKey(userId)+":auto-review";
  const readReview=useCallback(()=>{
    try{return localStorage.getItem(reviewKey)!=="off";}catch{return true;}
  },[reviewKey]);
  const autoReview=useSyncExternalStore(subscribe,readReview,()=>true);
  const entries=usePlannerEntries(userId);
  const activeStudy=usePlannedStudy(userId);
  const [selected,setSelected]=useState(()=>initialDay ?? todayIso ?? dateKey(new Date()));
  const router=useRouter();
  const {preferences,save:savePreferences}=useCalendarPreferences(userId);
  const [viewOverride,setViewOverride]=useState<CalendarView|undefined>(initialDay?"day":undefined);
  const view=viewOverride??preferences.view;
  const [statusFilter,setStatusFilter]=useState<CalendarStatus>("all");
  const [findOpen,setFindOpen]=useState(false);
  const [connectOpen,setConnectOpen]=useState(false);
  const externalCalendars=useExternalCalendars(userId);
  const schoolBusy=useSchoolDayBusyBlocks(userId);
  const assignmentRows=useSyncExternalStore(subscribeAssignments,useCallback(()=>readAssignments(userId),[userId]),emptyAssignmentSnapshot);
  useEffect(()=>{void refreshCalendars(userId);const t=window.setInterval(()=>void refreshCalendars(userId),30*60_000);return ()=>window.clearInterval(t);},[userId]);
  const [templatesOpen,setTemplatesOpen]=useState(false);
  const templates=usePlanTemplates(userId);
  const [slots,setSlots]=useState<FreeSlot[]>();
  const [undo,setUndo]=useState<{before:PlannerEntry[];after:string;label:string;inbox?:StudyInboxItem}>();
  const [copyOpen,setCopyOpen]=useState(false);
  const [copyTarget,setCopyTarget]=useState("");
  const [settings,setSettings]=useState(false);
  const [usualOpen,setUsualOpen]=useState<{eventId?:string}>();
  const [subjectPicker,setSubjectPicker]=useState(false);
  const {timetable,save:saveUsual}=useUsualWeek(userId);
  const colorKey=storageKey(userId)+":colors";
  const colors=useSyncExternalStore(subscribe,useCallback(()=>readColors(colorKey),[colorKey]),()=>fallbackColors);
  const [draft,setDraft]=useState<PlannerEntry|null>(null);
  const [inboxDraft,setInboxDraft]=useState<{id:string;itemId:string}>();
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [remove,setRemove]=useState<string|null>(null);
  const [availability,setAvailability]=useState<Availability>(defaultAvailability);
  const [swapped,setSwapped]=useState<string[]>([]);
  const [weekMinutes,setWeekMinutes]=useState(25);
  const [weekSessions,setWeekSessions]=useState(3);
  const [weekDraft,setWeekDraft]=useState<Suggestion[] | null>(null);
  const [weekNotice,setWeekNotice]=useState("");

  const heading=useId();
  const formId=useId();
  const today=todayIso ?? dateKey(new Date());
  const dateName=format(selected,{weekday:"long",day:"numeric",month:"long"});
  const visibleDays=displayDays(view,selected);
  const routine=projectUsualWeek(timetable,visibleDays);
  function usualConflicts(days:readonly string[]):PlannerEntry[]{
    return [...projectUsualWeek(timetable,days).filter(e=>e.kind!=="free")
      .map(e=>({date:e.date,time:e.start,title:e.title,duration:e.duration,id:e.id})),...schoolDayBusyBlocks(userId).filter(e=>days.includes(e.date))];
  }
  function subjectColor(path:string,color:PlannerColor){
    const next={...colors,[path]:color};
    try{localStorage.setItem(colorKey,JSON.stringify(next));window.dispatchEvent(new Event(changed));}
    catch{setNotice("Could not save that colour on this device.");}
  }
  function editSession(entry:PlannerEntry){
    setInboxDraft(undefined);setDraft(entry);setError("");setRemove(null);setSubjectPicker(false);setSlots(undefined);
  }
  function setView(next:CalendarView){
    setViewOverride(next);
    savePreferences({view:next});
  }
  const { due, next:nextReview }=openSpacedReviews(entries,today);
  useEffect(()=>{
    if(!initialDay || selected!==initialDay)return;
    const fragment=window.location.hash.slice(1);
    if(!/^plan-entry-[\w-]{1,128}$/.test(fragment) || !entries.some(e=>e.date===initialDay&&"plan-entry-"+e.id===fragment))return;
    const frame=requestAnimationFrame(()=>document.getElementById(fragment)?.focus());
    return ()=>cancelAnimationFrame(frame);
  },[entries,initialDay,selected]);
  function jumpToReview(entry:PlannerEntry) {
    setViewOverride("day");setSelected(entry.date);editSession(entry);
  }
  function changeAutoReview(enabled:boolean) {
    try {
      localStorage.setItem(reviewKey,enabled?"on":"off");
      window.dispatchEvent(new Event(changed));
      setNotice(enabled?"Automatic reviews are on.":"Automatic reviews are off. Existing reviews stayed in the plan.");
      setError("");
    } catch {setError("Couldn’t change automatic reviews. Check that browser storage is allowed.");}
  }
  function newSession(date=selected,time="16:00",duration=45) {
    editSession({id:crypto.randomUUID(),title:"",date,time,duration});
  }
  const [quickPreview,setQuickPreview]=useState<{id:string;assumptions:string[];confirmed:boolean}>();
  const activeQuick=quickPreview?.id===draft?.id?quickPreview:undefined;
  function quickAdd(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const field=e.currentTarget.elements.namedItem("quick-add");
    if(!(field instanceof HTMLInputElement))return;
    const parsed=parseQuickAdd(field.value,today,subjects);
    if(!parsed){setNotice("Type a study session before previewing it.");return;}
    const id=crypto.randomUUID();
    setQuickPreview({id,assumptions:parsed.assumptions??[],confirmed:false});
    setSelected(parsed.date);
    editSession({id,title:parsed.title,date:parsed.date,time:parsed.time??"16:00",duration:parsed.duration??45,subjectKey:parsed.subjectKey});
    field.value="";
  }
  function closeDraft(){setInboxDraft(undefined);setDraft(null);setRemove(null);setSubjectPicker(false);setError("");}
  function chooseResource(value:PlanStudyResource|undefined){
    if(!draft)return;
    update({sourceHref:value?.href, resourceKind:value?.kind,planKey:undefined,
      ...(value?{title:value.label.slice(0,100)}:{})});
  }
  function update(patch:Partial<PlannerEntry>) {
    if(patch.date!==undefined||patch.time!==undefined||patch.duration!==undefined)setSlots(undefined);
    setDraft(value=>value?{...value,...patch}:value);
  }
  function persist(next:PlannerEntry[],message:string,undoLabel?:string,inbox?:StudyInboxItem) {
    try {
      const key=storageKey(userId);
      const before=snapshot(key);
      const after=JSON.stringify(next);
      localStorage.setItem(key,after);
      setUndo(undoLabel?{before,after,label:undoLabel,inbox}:undefined);
      window.dispatchEvent(new Event(changed));
      setNotice(message);
      setError("");
      return true;
    } catch {
      setError("Couldn’t save to this browser. Check that browser storage is allowed.");
      return false;
    }
  }
  function undoLast() {
    if(!undo)return;
    let raw:string|null;
    try{raw=localStorage.getItem(storageKey(userId));}catch{setNotice("Could not read the calendar on this device.");return;}
    if(raw!==undo.after){
      setUndo(undefined);setNotice("The plan changed elsewhere. No changes were undone.");return;
    }
    if(persist(undo.before,"Undid "+undo.label+".")&&undo.inbox&&!restoreStudyInboxItem(userId,undo.inbox)) {
      setNotice("The calendar change was undone, but the task couldn’t be restored to the inbox.");
    }
  }
  function adjustOnGrid(entry:PlannerEntry,delta:Pick<PlannerEntry,"date"|"time"|"duration">) {
    const existing=snapshot(storageKey(userId));
    const current=existing.find(e=>e.id===entry.id);
    if(!current||current.status==="done"||current.status==="skipped"){setNotice("Reopen the block before moving it on the grid.");return;}
    if(current.date!==entry.date||current.time!==entry.time||current.duration!==entry.duration){setNotice("That block changed. Try again from the latest calendar.");return;}
    const moved=current.date!==delta.date||current.time!==delta.time;
    if(!moved&&current.duration===delta.duration)return;
    const [change]=parsePlanner(JSON.stringify([{...current,...delta,originalDuration:current.originalDuration??current.duration,
      ...(moved?{status:"moved",movedFrom:current.movedFrom??current.date}:{})}]));
    if(!change||asMinutes(change.time)+change.duration>1440)return;
    if(change.date!==current.date&&examDates.includes(change.date)){
      setNotice("That’s an exam day. Choose a different day or use Edit block to schedule it intentionally.");return;
    }
    const days=[moveDay(change.date,-1),change.date];
    const collision=calendarClash(change,[...usualConflicts(days),...existing.filter(e=>e.id!==change.id&&e.status!=="skipped")]);
    if(collision){setNotice("That change would overlap "+collision.title+". Your block stayed where it was.");return;}
    persist(existing.map(e=>e.id===change.id?change:e),moved?"Block moved.":"Block resized.",moved?"moving the block":"resizing the block");
  }
  function duplicateBlock(entry:PlannerEntry) {
    const {title,time,duration,subjectKey,color,sourceHref,resourceKind,noReview}=entry;
    editSession({id:crypto.randomUUID(),title,date:entry.date,time,duration,subjectKey,color,sourceHref,resourceKind,noReview});
    setNotice("Duplicate ready to edit. The original is unchanged.");
  }
  function suggestTimes(entry:PlannerEntry){
    const now=Date.now(), day=dateKey(new Date(now));
    const from=entry.date<day?day:entry.date;
    const days=seriesDays(from,7);
    const routine=projectUsualWeek(timetable,[moveDay(from,-1),...days]);
    setSlots(findOpenStudySlots({from,duration:entry.duration,now,availability:readPlanPreferences(userId).availability,
      busy:[...snapshot(storageKey(userId)).filter(e=>e.id!==entry.id&&e.status!=="skipped"),...routine.filter(e=>e.kind!=="free").map(e=>({...e,time:e.start})),...schoolDayBusyBlocks(userId)],
      free:routine.filter(e=>e.kind==="free").map(e=>({...e,time:e.start})),examDays:examDates}));
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!draft)return;
    if(activeQuick?.assumptions.length&&!activeQuick.confirmed){setError("Confirm the interpretation before saving.");return;}
    const previous=snapshot(storageKey(userId)).find(e=>e.id===draft.id);
    const fromInbox=inboxDraft?.id===draft.id;
    const inboxItem=fromInbox?parseStudyInbox(readStudyInboxSnapshot(userId)).find(item=>item.id===inboxDraft.itemId):undefined;
    if(fromInbox&&(!inboxItem||previous)){setError("This task changed elsewhere or is already scheduled. Reopen it from Study Inbox.");return;}
    if(asMinutes(draft.time)+draft.duration>1440){setError("Choose an end time before midnight.");return;}
    const moved=previous && (previous.date!==draft.date || previous.time!==draft.time);
    const [valid]=parsePlanner(JSON.stringify([{...draft,title:draft.title.trim(),...(previous ? {originalDuration:previous.originalDuration??previous.duration} : {}),...(moved ? {status:previous.status==="done"||previous.status==="skipped"?previous.status:"moved",movedFrom:previous.movedFrom??previous.date} : {})}]));
    if(!valid) {setError("Enter a session name, valid date and time, and a duration from 5 to 480 minutes.");return;}
    const existing=snapshot(storageKey(userId));
    if(activeQuick){
      const now=Date.now(), start=+new Date(valid.date+"T"+valid.time);
      if(!Number.isFinite(start)||start<=now){setError("Choose a future date and time.");return;}
      const days=seriesDays(valid.date,7);
      const external=externalCalendars.flatMap(calendar=>calendar.events.map(e=>({...e,id:e.uid,title:"a read-only calendar event",...(e.allDay?{time:"00:00",duration:Math.max(e.duration,1440)}:{})})));
      const busyBlocks=[...existing.filter(e=>e.status!=="skipped"),...usualConflicts([moveDay(valid.date,-1),...days]),...external];
      if(calendarClash(valid,busyBlocks)){
        const found=findOpenStudySlots({from:valid.date,duration:valid.duration,now:Math.max(now,start-1),
          availability:readPlanPreferences(userId).availability,busy:busyBlocks,free:[],examDays:examDates});
        setSlots(found.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,1));
        setError("That time overlaps your plan, usual week, or a read-only calendar event. Choose the available time below or edit the time.");
        return;
      }
    }
    if((!previous||previous.date!==valid.date||previous.time!==valid.time||previous.duration!==valid.duration)&&usualConflicts([valid.date]).some(block=>slotsOverlap(valid,block))){
      setError("This block overlaps a class, school exam or commitment. Pick another time.");return;
    }
    if(valid.planKey&&!previous&&(existing.some(entry=>entry.planKey===valid.planKey&&entry.status!=="skipped") || existing.some(entry=>entry.status!=="skipped"&&slotsOverlap(entry,valid)))) {setError("This topic is already scheduled, or this slot overlaps another session.");return;}
    if(valid.planKey&&!previous&&(+new Date(valid.date+"T"+valid.time)<=Date.now()||coursePlanningRunway.some(exam=>exam.exam.date===valid.date))) {setError("Choose an upcoming day without a scheduled exam.");return;}
    if(inboxItem){
      if(+new Date(valid.date+"T"+valid.time)<=Date.now()){setError("Choose a time in the future for this inbox task.");return;}
      if(examDates.includes(valid.date)){setError("This is an exam day. Pick another date for this inbox task.");return;}
      const conflict=calendarClash(valid,[...usualConflicts([moveDay(valid.date,-1),valid.date]),...existing.filter(entry=>entry.status!=="skipped")]);
      if(conflict){setError("This time overlaps "+conflict.title+". Your task is still in the inbox.");return;}
      if(inboxItem.kind==="course"&&existing.some(entry=>entry.planKey===inboxItem.id&&entry.status!=="skipped")){
        setError("This course topic is already scheduled.");return;
      }
    }
    if(persist([...existing.filter(e=>e.id!==valid.id),valid],inboxItem?"Scheduled from Study Inbox.":"Study session saved.",
      inboxItem?"scheduling the inbox task":!previous&&!valid.planKey?"adding the block":undefined,inboxItem)) {
      if(inboxItem)removeStudyInboxItem(userId,inboxItem.id);
      else if(valid.planKey)clearUndatedTopic(userId,valid.planKey);
      setSelected(valid.date);
      closeDraft();
      if(inboxItem)requestAnimationFrame(()=>(document.getElementById("plan-entry-"+valid.id)??document.getElementById("study-plan-calendar"))?.focus({preventScroll:true}));
    }
  }
  function startStudy(entry:PlannerEntry) {
    const current=snapshot(storageKey(userId)).find(row=>row.id===entry.id);
    if(!current || current.status==="done" || current.status==="skipped") {setError("Reopen this block before starting a study session.");return;}
    if (JSON.stringify(current)!==JSON.stringify(draft)) {setError("Save your changes before starting this block.");return;}
    if (!activeStudy && quickFocus(userId,25,false)==="busy") {
      setError("Finish or stop your existing Focus timer before starting this block."); return;
    }
    const subject=subjects.find(row=>row.key===current.subjectKey)?.label ??
      current.subjectKey?.split("/")[2]?.split("-").map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(" ") ?? "";
    const planned=preparePlannedStudy(userId,current,subject,examDates);
    if(!planned.ok) {
      setError(planned.reason==="busy"?"Finish or discard the current planned session before starting another.":"Couldn’t start this block. Check that browser storage is allowed.");
      return;
    }
    const href=plannedRunHref(planned.run);
    closeDraft();
    if(href) router.push(href);
    else setNotice("Use the focus controls at the bottom of the screen.");
  }
  function mark(entry:PlannerEntry,status:PlannerEntry["status"],needsPractice=false) {
    const existing=snapshot(storageKey(userId));
    const current=existing.find(e=>e.id===entry.id);
    if(!current)return;
    const now = new Date();
    const review=status==="done" ? nextSpacedReview({entry:current,existing:[...existing,...usualConflicts(seriesDays(dateKey(now),46))],now,id:crypto.randomUUID(),enabled:readReview(),needsPractice,busy,paused:pausedPaths.includes(current.subjectKey??""),examDates}) : null;
    const handled=review?.status==="added" || review?.status==="complete" || review?.status==="pending";
    const updated=existing.map(e=>e.id===entry.id?{...e,status,completedOn:status==="done"?dateKey(now):undefined,...(handled?{reviewHandled:true as const}:{})}:e);
    const message=review?.status==="added" ? "Next review added for "+format(review.entry.date,{weekday:"short",day:"numeric",month:"short"})+" at "+review.entry.time+"."
      : review?.status==="complete" ? "Review finished. You’ve reached the end of this review sequence."
      : review?.status==="pending" ? "Session marked done. A review for this topic is already on your plan."
      : review?.status==="full" ? "Session marked done. No free review slot was found near the due date."
      : status==="done" ? "Session marked done." : status==="skipped" ? "Session skipped. Nothing was moved to another day." : "Session reopened.";
    if(persist(review?.status==="added"?[...updated,review.entry]:updated,message))closeDraft();
  }
  const planSubjects=savedSubjects.filter(s=>!pausedPaths.includes(s.key));
  const weeklyMinutes=busy?Math.min(15,weekMinutes):weekMinutes;
  function previewWeek(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now=Date.now(), existing=snapshot(storageKey(userId));
    const busySlots=busy?busyWeekSlots(existing, dateKey(new Date(now))):undefined;
    const limit=busySlots?.remaining??weekSessions;
    const prefs=readPlanPreferences(userId);
    if (Object.values(availability).some(w=>w.enabled&&(!validTime(w.start)||!validTime(w.end)||w.start>=w.end))) {
      setWeekNotice("Enter a start time before the end time for each available window."); return;
    }
    writePlanPreferences(userId,{...prefs,availability});
    const next=realisticPlan({subjects:planSubjects, existing, blocked:usualConflicts(seriesDays(dateKey(new Date(now)),7)), exams:runway, now, availability, duration:weeklyMinutes, limit, before:busySlots?.before, adjustment:prefs.adjustment});
    setSwapped([]);
    setWeekDraft(next);
    setWeekNotice(next.length ? "Review the suggested sessions below. Nothing has been added yet." :
      !planSubjects.length ? "All your saved subjects are paused this week." :
      busySlots && !limit ? "You’ve already planned at least two sessions this week. Nothing extra was added." :
      busy ? "No spare slot before Monday. It’s fine to leave this week as it is." :
      "No free slots in your available windows in the next seven days.");
  }
  function swapSession(slot:Suggestion) {
    if(!weekDraft)return;
    const keep=weekDraft.filter(row=>row!==slot), exclude=[...swapped,slot.date+slot.time];
    const now=Date.now(), existing=snapshot(storageKey(userId));
    const [replacement]=realisticPlan({subjects:planSubjects, existing, blocked:usualConflicts(seriesDays(dateKey(new Date(now)),7)), exams:runway, now, availability, duration:weeklyMinutes,
      limit:1,before:busy?busyWeekSlots(existing,dateKey(new Date(now))).before:undefined,
      adjustment:readPlanPreferences(userId).adjustment, exclude,keep});
    if(!replacement){setWeekNotice("No other slot fits your availability. Your original suggestion is still here.");return;}
    setSwapped(exclude);
    setWeekDraft([...keep,replacement].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)));
    setWeekNotice("Suggestion swapped. Nothing has been added yet.");
  }
  function addWeek(now:number,single?:Suggestion) {
    const chosen=single?[single]:weekDraft;
    if(!chosen?.length) return;
    const existing=snapshot(storageKey(userId));
    const busySlots=busy?busyWeekSlots(existing,dateKey(new Date(now))):undefined;
    if(chosen.length>(busySlots?.remaining??weekSessions)||chosen.some(e=>e.duration>weeklyMinutes||pausedPaths.includes(e.subjectKey??"")||Boolean(busySlots&&e.date>=busySlots.before))){setWeekDraft(null);setWeekNotice("Your week settings changed. Build a fresh preview.");return;}
    if(chosen.some(slot=>!allowedSlot(slot,availability,runway,[...existing,...usualConflicts([slot.date])],now))) {
      setWeekDraft(null);setWeekNotice("Your calendar changed. Build a fresh preview to avoid overlaps.");return;
    }
    const additions=chosen.map(({ date,time,duration,title,subjectKey })=>({date,time,duration,title,subjectKey,id:crypto.randomUUID()}));
    if(persist([...existing,...additions],`${additions.length} sessions added to your plan.`)){
      const prefs=readPlanPreferences(userId);
      if(prefs.adjustment)writePlanPreferences(userId,{availability:prefs.availability});
      setSelected(additions[0].date);setWeekDraft(single?weekDraft?.filter(row=>row!==single)??null:null);
      setWeekNotice(additions.length===1?"Session added. You can edit or remove it from your planner.":`${additions.length} sessions added. You can edit or remove each one from your planner.`);
    }
  }
  const [calendarTopic,setCalendarTopic]=useState<{request:CoursePlanRequest;unit:CoursePlanUnit}>();
  function scheduleTopic(request:CoursePlanRequest, unit:CoursePlanUnit) {
    setError("");setCalendarTopic(undefined);
    editSession({id:crypto.randomUUID(),title:unit.title.slice(0,100),date:selected,time:"17:00",duration:25,subjectKey:request.course.path,planKey:coursePlanKey(request,unit),sourceHref:coursePlanLink(request,unit)});
  }
  function scheduleInbox(itemId:string,date?:string,time?:string) {
    const item=parseStudyInbox(readStudyInboxSnapshot(userId)).find(row=>row.id===itemId);
    if(!item){setNotice("This task is no longer in your Study Inbox.");return;}
    const existing=snapshot(storageKey(userId));
    if(existing.some(entry=>item.kind==="course"?entry.planKey===item.id&&entry.status!=="skipped":entry.id===item.id)){
      setNotice("This task is already scheduled.");return;
    }
    const details=inboxItemDetails(item);
    let day=date??(selected<today?today:selected);
    let start=time??"17:00";
    if(!date&&!time&&day===today){
      const now=new Date();
      const next=Math.max(17*60,Math.ceil((now.getHours()*60+now.getMinutes()+2)/15)*15);
      if(next+details.duration>=1440){day=moveDay(today,1);}
      else start=String(Math.floor(next/60)).padStart(2,"0")+":"+String(next%60).padStart(2,"0");
    }
    const id=item.kind==="task"?item.id:crypto.randomUUID();
    setCalendarTopic(undefined);
    editSession({id,title:details.title.slice(0,100),date:day,time:start,duration:details.duration,subjectKey:details.subjectKey,
      sourceHref:details.sourceHref,resourceKind:details.resourceKind,...(item.kind==="course"?{planKey:item.id}:{})});
    setInboxDraft({id,itemId:item.id});
  }
  const original=draft&&entries.find(e=>e.id===draft.id);
  const selectedResource=draft?.sourceHref&&(draft.resourceKind==="topic"||draft.resourceKind==="paper"||draft.resourceKind==="cards"||draft.resourceKind==="collection")
    ? {kind:draft.resourceKind,href:draft.sourceHref,label:draft.title} : undefined;
  const copyDate=/^\d{4}-\d{2}-\d{2}$/.test(copyTarget)&&Number.isFinite(+dayAt(copyTarget))&&dateKey(dayAt(copyTarget))===copyTarget?copyTarget:undefined;
  const copyResult=copyOpen&&copyDate ? copyWeekPlan(selected,copyDate,entries,usualConflicts(seriesDays(monday(copyDate),7)),examDates):undefined;
  function copyNow(){
    if(!copyDate)return;
    const target=monday(copyDate);
    const result=copyWeekPlan(selected,copyDate,snapshot(storageKey(userId)),usualConflicts(seriesDays(target,7)),examDates);
    if(!result.copied.length)return;
    const blocks=result.copied.map(block=>({...block,id:crypto.randomUUID()}));
    if(persist([...snapshot(storageKey(userId)),...blocks],`${blocks.length} ${blocks.length===1?"block":"blocks"} copied to the week of ${format(target,{day:"numeric",month:"long"})}.`,"copying the week")){
      setCopyOpen(false);setSelected(target);setView("week");
    }
  }
  if(usualOpen)return <section aria-label="Edit your usual timetable" className="space-y-3">
    <div className="flex justify-end"><button type="button" className={primary} onClick={()=>setUsualOpen(undefined)}><ChevronLeft size={15} aria-hidden/> Done · Back to plan</button></div>
    <UsualWeekEditor timetable={timetable} onSave={saveUsual} referenceDate={selected} subjects={exactSubjects} initialEventId={usualOpen.eventId}/>
  </section>;
  return <section aria-labelledby={heading} className="space-y-4">
    <h2 id={heading} className="sr-only">Study plan</h2>
    <CoursePlanChoices request={coursePlan} userId={userId} entries={entries} openCalendar={(request,unit)=>{setCalendarTopic({request,unit});document.getElementById("study-plan-calendar")?.focus();}}/>
    <form onSubmit={quickAdd} className="planner-quick-add" aria-label="Quick add a study session">
      <Plus size={17} aria-hidden/>
      <input name="quick-add" className="planner-input" maxLength={160} autoComplete="off" placeholder="Quick add: “Chemistry papers fri 5pm 1h”" aria-label="Quick add, for example Chemistry papers Friday 5pm for 1 hour"/>
      <button type="submit" className="planner-button">Preview</button>
    </form>
    <StudyCalendarGrid date={selected} view={view} today={today} setDate={setSelected} setView={setView} entries={entries} subjects={savedSubjects}
      usual={routine} exams={runway} onCreate={(date,time,duration)=>{if(calendarTopic){editSession({id:crypto.randomUUID(),title:calendarTopic.unit.title.slice(0,100),date,time:time??"17:00",duration:duration??25,subjectKey:calendarTopic.request.course.path,planKey:coursePlanKey(calendarTopic.request,calendarTopic.unit),sourceHref:coursePlanLink(calendarTopic.request,calendarTopic.unit)});setCalendarTopic(undefined);}
        else newSession(date,time,duration);}}
      inbox={<StudyInbox key={userId} userId={userId} subjects={subjects} entries={entries} onSchedule={item=>scheduleInbox(item.id)}/>}
      onInboxDrop={scheduleInbox}
      external={[...visibleExternal(externalCalendars),...schoolBusy.map(e=>({uid:e.id,title:e.title,date:e.date,time:e.time,duration:e.duration,allDay:e.duration===1440,calendarId:"school-planner",calendarName:"School planner",color:"lavender" as const})),...assignmentRows.filter(a=>!assignmentClosed(a)&&a.dueDate).map(a=>({uid:a.id,title:(a.dueTime?"Due "+a.dueTime+": ":"Due: ")+a.title,date:a.dueDate!,time:"00:00",duration:1440,allDay:true,calendarId:"assignment-deadlines",calendarName:"Assignment deadline (not a time block)",color:"peach" as const})),...assignmentRows.filter(a=>!assignmentClosed(a)&&a.task?.workDate).map(a=>({uid:"work-"+a.id,title:(a.task?.workTime?"Work on "+a.task.workTime+": ":"Work on: ")+a.title,date:a.task!.workDate!,time:"00:00",duration:1440,allDay:true,calendarId:"task-work-dates",calendarName:"Intended work date (not a time block)",color:"blue" as const}))]} calendars={<CalendarList owner={userId} calendars={externalCalendars} onConnect={()=>setConnectOpen(true)}/>}
      onEdit={editSession} onAdjust={adjustOnGrid} onFind={()=>setFindOpen(true)} onTemplates={()=>setTemplatesOpen(true)} onUndo={undo?undoLast:undefined}
      preferences={preferences} statusFilter={statusFilter} onStatusFilter={setStatusFilter} onUsualVisibility={usual=>savePreferences({usual})} onUsual={eventId=>setUsualOpen({eventId})} onSettings={()=>setSettings(true)} onCopy={()=>{setCopyTarget(moveDay(monday(selected),7));setCopyOpen(true);}}
      subjectColors={colors} onSubjectColor={subjectColor} notice={notice} rotation={timetable.mode==="alternating"?usualWeekCycleLabel(timetable,selected):undefined}
      headerExtra={calendarTopic?<div className="planner-notice flex flex-wrap items-center gap-2"><p>Pick a time for <strong>{calendarTopic.unit.title}</strong>.</p>
        <button type="button" className="planner-button" onClick={()=>scheduleTopic(calendarTopic.request,calendarTopic.unit)}>Choose time on {dateName}</button>
        <button type="button" className="planner-button" onClick={()=>setCalendarTopic(undefined)}>Cancel</button></div>:undefined}/>
    {connectOpen&&<CalendarConnect owner={userId} calendars={externalCalendars} onClose={()=>setConnectOpen(false)}/>}
    {error&&!draft&&!settings&&<p role="alert" className="text-sm text-red-400">{error}</p>}
    {(due.length>0||nextReview) && <div className="flex flex-wrap items-center gap-2">
      {due.length>0&&<button type="button" className={control} onClick={()=>jumpToReview(due[0])}><RefreshCw size={15} aria-hidden/>{due.length} {due.length===1?"review":"reviews"} due</button>}
      {nextReview&&<button type="button" className={control} onClick={()=>jumpToReview(nextReview)}>Next review: {format(nextReview.date,{day:"numeric",month:"short"})} · {nextReview.time}</button>}
    </div>}
    <details className={frame+" px-4 sm:px-5"} onToggle={e=>{if(e.currentTarget.open&&!weekDraft)setAvailability(readPlanPreferences(userId).availability);}}>
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 py-3 text-sm font-bold"><Sparkles size={17} className="text-accent" aria-hidden /> Build my revision week <ChevronRight size={16} className="ml-auto text-accent" aria-hidden /></summary>
      <div className="space-y-3 pb-4">
        <p className="text-sm text-secondary">{busy ? "Keep this week to two planned sessions. Suggestions are 15 minutes or less, stop on Sunday and skip subjects you’ve paused." : "Spread revision across your saved subjects over the next seven days. The draft works around your usual week, existing study blocks and exam days. It does not read your external calendars."}</p>
        {savedSubjects.length ? <>
          <form onSubmit={previewWeek} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {(["school","weekend"] as const).map(kind=>{
                const label=kind==="school"?"School nights (Mon–Fri)":"Weekend";
                const updateWindow=(delta:Partial<Availability[typeof kind]>)=>{
                  const next={...availability,[kind]:{...availability[kind],...delta}};
                  setAvailability(next);setWeekDraft(null);setWeekNotice("");
                  if(Object.values(next).every(w=>validTime(w.start)&&validTime(w.end)&&w.start<w.end))writePlanPreferences(userId,{...readPlanPreferences(userId),availability:next});
                };
                return <fieldset key={kind} className="rounded-xl border border-[var(--surface-border)] p-2">
                  <legend className="px-1 text-sm font-semibold">{label}</legend>
                  <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={availability[kind].enabled} onChange={e=>updateWindow({enabled:e.target.checked})} /> Available</label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="min-w-0 text-sm">From<input aria-label={label+" from"} className={input} type="time" disabled={!availability[kind].enabled} required value={availability[kind].start} onChange={e=>updateWindow({start:e.target.value})}/></label>
                    <label className="min-w-0 text-sm">Until<input aria-label={label+" until"} className={input} type="time" disabled={!availability[kind].enabled} required value={availability[kind].end} onChange={e=>updateWindow({end:e.target.value})}/></label>
                  </div>
                </fieldset>;
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="min-w-0 space-y-1 text-sm font-medium">Session length<select className={input} value={weeklyMinutes} disabled={busy} onChange={e=>{setWeekMinutes(Number(e.target.value));setWeekDraft(null);setWeekNotice("");}}>{[15,25,45].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>
              {!busy && <label className="min-w-0 space-y-1 text-sm font-medium">Sessions<select className={input} value={weekSessions} onChange={e=>{setWeekSessions(Number(e.target.value));setWeekDraft(null);setWeekNotice("");}}>{[2,3].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}
            </div>
            <button type="submit" className={control}>Preview week</button>
          </form>
          <p role="status" className={weekNotice?"text-sm text-secondary":"sr-only"}>{weekNotice}</p>
          {Boolean(weekDraft?.length) && <>
            <ul aria-label="Suggested sessions" className="divide-y divide-[var(--surface-border)]">
              {weekDraft?.map(slot=><li key={slot.date} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2 text-sm">
                <strong className="min-w-0 break-words">{slot.title}</strong><span className="text-xs text-secondary">{format(slot.date,{weekday:"short",month:"short",day:"numeric"})} · {slot.time} · {slot.duration} min</span>
                <span className="basis-full text-xs text-secondary">{slot.reason}</span>
                <div className="mt-1 flex flex-wrap gap-2"><button type="button" className={control} onClick={()=>addWeek(Date.now(),slot)}>Accept session</button><button type="button" className={control} onClick={()=>swapSession(slot)}>Swap this slot</button></div>
              </li>)}
            </ul>
            <button type="button" onClick={()=>addWeek(Date.now())} className={primary}>Add sessions to my plan</button>
          </>}
        </> : <Link className="hub-link" href="/hub?view=subjects#browse-qualifications">Add a subject first</Link>}
      </div>
    </details>

    {findOpen&&<PlannerDialog title="Find in your calendar" onClose={()=>setFindOpen(false)}>
      <PlannerFind entries={entries} exams={runway} subjects={subjects} selected={selected} today={today}
        onJump={day=>{setFindOpen(false);setSelected(day);setViewOverride("day");}}
        onEdit={entry=>{setFindOpen(false);setSelected(entry.date);setViewOverride("day");editSession(entry);}}
        onExam={()=>{setFindOpen(false);router.push("/hub?view=exams",{scroll:false});}}/>
    </PlannerDialog>}
    {templatesOpen&&<PlannerDialog title="Block templates" onClose={()=>setTemplatesOpen(false)}>
      <PlanTemplatesPanel templates={templates.items} onUse={template=>{setTemplatesOpen(false);editSession({...template.block,id:crypto.randomUUID(),date:selected,time:template.block.time});}} onRemove={templates.remove}/>
    </PlannerDialog>}
    {settings&&<PlannerDialog title="Planner settings" onClose={()=>{setSettings(false);setError("");}}>
      <div className="space-y-3">
        {onToggleBusy&&<button type="button" className={control} aria-pressed={busy} onClick={onToggleBusy}>Busy week {busy?"on":"off"}</button>}
        <div className={frame+" grid gap-2 p-3"}>
          <h4 className="font-semibold">Calendar display</h4>
          <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={preferences.compact} onChange={e=>savePreferences({compact:e.target.checked})}/>Compact hours</label>
          <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={preferences.weekdays} onChange={e=>savePreferences({weekdays:e.target.checked})}/>Weekdays only in Week view</label>
          <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={preferences.exams} onChange={e=>savePreferences({exams:e.target.checked})}/>Show exam dates</label>
          <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={preferences.usual} onChange={e=>savePreferences({usual:e.target.checked})}/>Show usual-week blocks</label>
          <label className="block text-sm">Initially scroll to<select className={input+" mt-1"} value={preferences.startHour} onChange={e=>savePreferences({startHour:Number(e.target.value)})}>
            {Array.from({length:21},(_,h)=><option key={h} value={h}>{String(h).padStart(2,"0")}:00</option>)}
          </select></label>
          <p className="text-xs text-secondary">While focused on the calendar: C to create, T for today, / to find. Display settings stay in this browser.</p>
        </div>
        <div className={frame+" p-3"}>
          <h4 className="flex items-center gap-2 font-semibold"><RefreshCw size={15} aria-hidden/>Spaced review</h4>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={autoReview} onChange={e=>changeAutoReview(e.target.checked)}/> Add reviews automatically</label>
          <p className="text-xs text-secondary">After a session, schedule a 10-minute recall block after 1, 3, 7, 14 or 30 days. Existing reviews stay if you switch this off.</p>
        </div>
        <p className="text-xs text-secondary">Your plan is saved in this browser. Calendar exports are copies, not a live sync.</p>
        {calendarExport??(entries.length>0&&<button type="button" onClick={()=>download(entries,subjects,"elevateu-study-plan.ics")} className={control}><Download size={15} aria-hidden/>Export plan (.ics)</button>)}
        {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>
    </PlannerDialog>}
    {copyOpen&&<PlannerDialog title="Copy week" onClose={()=>setCopyOpen(false)}>
      <p className="text-sm text-secondary">Copy study blocks from the week of {format(monday(selected),{day:"numeric",month:"long"})}. Existing blocks stay put. Completed and moved blocks become new planned sessions. Automatic reviews and your usual-week timetable aren’t copied.</p>
      <label className="my-4 block text-sm font-semibold">Copy to the week containing
        <input aria-label="Destination week" className={input+" mt-1"} type="date" value={copyTarget} onChange={e=>setCopyTarget(e.target.value)}/>
      </label>
      {copyResult&&<p role="status" className="mb-3 text-sm text-secondary">{copyResult.copied.length} ready to copy{copyResult.conflicts?"; "+copyResult.conflicts+" won’t fit or are already scheduled":""}.</p>}
      <div className="flex justify-end gap-2"><button type="button" className={control} onClick={()=>setCopyOpen(false)}>Cancel</button><button type="button" className={primary} disabled={!copyResult?.copied.length} onClick={copyNow}>Copy blocks</button></div>
    </PlannerDialog>}
    {draft&&<PlannerDialog title={original?"Edit block":inboxDraft?"Schedule inbox task":"Add a block"} onClose={closeDraft}>
      <form onSubmit={save} className="space-y-3" aria-labelledby={formId}>
        {activeQuick&&<section aria-label="Quick add preview" className="rounded-xl border border-[var(--surface-border)] p-3 text-sm">
          <p className="font-semibold">Review before adding</p>
          <p>{subjects.find(subject=>subject.key===draft.subjectKey)?.label??"No subject"} · {draft.date} · {draft.time} · {draft.duration} min</p>
          {!!activeQuick.assumptions.length&&<>
            <ul className="my-2 list-disc pl-5 text-secondary">{activeQuick.assumptions.map(item=><li key={item}>{item}</li>)}</ul>
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={activeQuick.confirmed} onChange={e=>setQuickPreview({...activeQuick,confirmed:e.target.checked})}/> I’ve checked the subject, day, time and duration.</label>
          </>}
        </section>}
        <span id={formId} className="sr-only">{original?"Edit study block":"New study block"}</span>
        {inboxDraft&&<p className="text-sm text-secondary">This task stays in your Study Inbox until you save the block.</p>}
        <fieldset className="min-w-0"><legend className="mb-2 text-sm font-semibold">Subject</legend>
          <div className="flex flex-wrap gap-1.5">
            <button className="planner-subject-chip" type="button" aria-pressed={!draft.subjectKey} onClick={()=>update({subjectKey:undefined,sourceHref:parseNotebookHref(draft.sourceHref),resourceKind:undefined,planKey:undefined})}>No subject</button>
            {subjects.map(s=><button key={s.key} type="button" className="planner-subject-chip" aria-pressed={draft.subjectKey===s.key} data-color={colors[s.key]??subjectCalendarColor(s.key)}
              onClick={()=>{if(draft.subjectKey!==s.key)update({subjectKey:s.key,sourceHref:parseNotebookHref(draft.sourceHref),resourceKind:undefined,planKey:undefined,color:undefined});}}>{s.label}</button>)}
            {draft.subjectKey&&!subjects.some(s=>s.key===draft.subjectKey)&&<span className="planner-subject-chip" data-color={draft.color??"slate"}>Previously saved subject</span>}
            <button className="planner-subject-chip" aria-expanded={subjectPicker} type="button" onClick={()=>setSubjectPicker(!subjectPicker)}><Plus size={15} aria-hidden/> Add a subject</button>
          </div>
        </fieldset>
        {subjectPicker&&<div className={frame+" p-3"}><StudySubjectPicker inline userId={userId} saved={exactSubjects} onAdd={subject=>{update({subjectKey:subject.path,color:undefined,resourceKind:undefined,sourceHref:parseNotebookHref(draft.sourceHref),planKey:undefined});setSubjectPicker(false);}}/></div>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className="col-span-2 min-w-0 space-y-1 text-sm font-medium sm:col-span-1">Day<input type="date" required className={input} value={draft.date} onChange={e=>update({date:e.target.value})}/></label>
          <label className="min-w-0 space-y-1 text-sm font-medium">Start<input type="time" required className={input} value={draft.time} onChange={e=>update({time:e.target.value})}/></label>
          <label className="min-w-0 space-y-1 text-sm font-medium">Length (minutes)<input type="number" min={5} max={480} required className={input} value={draft.duration||""} onChange={e=>update({duration:e.target.valueAsNumber||0})}/></label>
        </div>
        <div className="space-y-1">
          <button type="button" className={control} onClick={()=>suggestTimes(draft)}><Sparkles size={15} aria-hidden/> Find a free time</button>
          {slots&&<div aria-label="Available times" className="planner-slot-list">{slots.length?slots.map(slot=><button key={slot.date+slot.time} type="button" className="planner-button"
            onClick={()=>{update({date:slot.date,time:slot.time});setSlots(undefined);}}>{format(slot.date,{weekday:"short",day:"numeric",month:"short"})} · {slot.time}{slot.preferred?" · Free period":""}</button>):<p className="text-xs text-secondary" role="status">No matching time in the next seven days. Try a shorter block or check your availability.</p>}</div>}
        </div>
        <PlanResourcePicker coursePath={draft.subjectKey} value={selectedResource} onChange={chooseResource}/>
        {draft.sourceHref&&<Link href={draft.sourceHref} className="hub-link min-h-9 text-xs">Open {draft.resourceKind==="paper"?"past paper":draft.resourceKind==="cards"?"flashcards":draft.resourceKind==="collection"?"practice collection":parseNotebookHref(draft.sourceHref)?"notebook page":"course topic"} <ExternalLink size={13} aria-hidden/></Link>}
        <label className="block space-y-1 text-sm font-medium">Block name<input required maxLength={100} className={input} value={draft.title} placeholder="e.g. Chemistry homework" onChange={e=>update({title:e.target.value})}/></label>
        <fieldset><legend className="mb-1 text-sm font-medium">Block colour</legend><div className="planner-color-pick">
          {plannerColors.map(color=><button type="button" key={color} aria-pressed={color===(draft.color??colors[draft.subjectKey??""]??subjectCalendarColor(draft.subjectKey??""))}
            data-color={color} aria-label={color+" colour"} onClick={()=>update({color})}>{color===(draft.color??colors[draft.subjectKey??""]??subjectCalendarColor(draft.subjectKey??""))&&<Check size={14} aria-hidden/>}</button>)}
        </div></fieldset>
        <label className="flex min-h-10 items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-4 accent-accent" checked={!draft.noReview} onChange={e=>update({noReview:e.target.checked?undefined:true})}/> Add a follow-up review when I finish</label>
        {original&&<div className="space-y-2 border-t border-[var(--surface-border)] pt-2">
          <p className="text-xs text-secondary"><Clock3 className="mr-1 inline size-3" aria-hidden/>{original.status==="done"?"Done":original.status==="skipped"?"Skipped":original.status==="moved"?"Moved":"Planned"}{original.movedFrom&&" · moved from "+format(original.movedFrom,{day:"numeric",month:"short"})}</p>
          {remove===original.id?<div className="flex flex-wrap gap-2"><p className="w-full text-sm">Delete this block?</p><button className={control} type="button" onClick={()=>{if(persist(snapshot(storageKey(userId)).filter(e=>e.id!==original.id),"Study block deleted.","deleting the block"))closeDraft();}}>Delete block</button><button className={control} type="button" onClick={()=>setRemove(null)}>Keep block</button></div>:
            <div className="flex flex-wrap gap-2">
              {original.status==="done"||original.status==="skipped"?<button className={control} type="button" onClick={()=>mark(original,original.movedFrom?"moved":"planned")}>Reopen</button>:<>
                <button className={primary} type="button" onClick={()=>startStudy(original)}><Play size={15} aria-hidden/>{activeStudy?.block.id===original.id?"Open study session":"Start study"}</button>
                <button className={control} type="button" onClick={()=>mark(original,"done")}>Mark done</button>
                {original.reviewStage!==undefined&&autoReview&&!original.noReview&&!original.reviewHandled&&<button className={control} type="button" onClick={()=>mark(original,"done",true)}>Needs practice</button>}
                <button className={control} type="button" onClick={()=>mark(original,"skipped")}>Skip</button></>}
              <button className={control} type="button" onClick={()=>duplicateBlock(original)}><Copy size={14} aria-hidden/>Duplicate</button>
              <button className={control} type="button" onClick={()=>setRemove(original.id)}><Trash2 size={14} aria-hidden/>Delete</button>
            </div>}
          {original.status!=="done"&&original.status!=="skipped"&&<p className="text-xs text-secondary">{plannedPaperKey(original)?"Opens the exact paper and its exam timer.":"Starts a focus timer for the length of this block."} Finishing logs the time you studied. You can then mark this block done or leave it on your plan.</p>}
          {original.status!=="done"&&original.status!=="skipped"&&<details><summary className="cursor-pointer py-2 text-sm text-secondary">Export this block</summary>
            <div className="flex flex-wrap gap-2"><DocumentLink className={control} href={googleCalendarUrl(original,subjects.find(s=>s.key===original.subjectKey)?.label)}>Google Calendar <ExternalLink size={12} aria-hidden/></DocumentLink>
              <button className={control} onClick={()=>download([original],subjects,"elevateu-study-session.ics")} type="button">Apple / .ics <Download size={13} aria-hidden/></button></div>
          </details>}
        </div>}
        {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
        <SavePlanTemplate entry={draft} onSave={templates.save}/>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--surface-border)] pt-3">
          <button type="button" className="planner-button" onClick={closeDraft}>Cancel</button>
          <button type="submit" className={primary}>Save block</button>
        </div>
      </form>
    </PlannerDialog>}
  </section>;
}
