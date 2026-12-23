"use client";
import { useState } from "react";
import { canopyReportReasons, type CanopyRoom } from "@/lib/canopy";

type Props = { room:CanopyRoom; busy:boolean; mutate:(data:object)=>Promise<boolean> };
const input="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2";

export function CanopyPlan({room,busy,mutate}:Props) {
  const [agenda,setAgenda]=useState<string>();
  const [task,setTask]=useState("");
  const plan=room.collaboration;
  if(!plan) return <p className="hub-card p-4 text-sm">Shared planning storage hasn’t been enabled for this preview.</p>;
  return <section className="hub-card space-y-4 p-4" aria-label="Shared agenda and project tasks">
    <div><h4 className="font-bold">Shared session agenda</h4>
    <p className="break-words text-sm text-secondary">{plan.agenda || "No agenda yet."}</p></div>
    {room.host && <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void mutate({action:"agenda",room:room.id,text:agenda??plan.agenda});}}>
      <label className="min-w-48 flex-1 text-sm">Set an agenda<input className={input} value={agenda??plan.agenda} onChange={e=>setAgenda(e.target.value)} maxLength={160} placeholder="e.g. Do a timed maths section, then compare methods" /></label>
      <button className="hub-soft" disabled={busy}>Save agenda</button>
    </form>}
    <div><h4 className="font-bold">Group project checklist</h4>
      <p className="text-sm text-secondary">Visible to everyone in this invite-only group. Use short task names only, no links or personal details.</p></div>
    <ul className="space-y-1">{plan.tasks.map(item=><li className="flex items-start justify-between gap-2" key={item.id}>
      <label className="flex min-h-11 min-w-0 items-center gap-2 text-sm"><input type="checkbox" checked={item.done} disabled={busy} onChange={e=>void mutate({action:"task-state",room:room.id,task:item.id,done:e.target.checked})}/><span className="break-words">{item.title}</span></label>
      {item.removable && <button type="button" className="hub-link min-h-11" disabled={busy} aria-label={"Remove task: "+item.title} onClick={()=>void mutate({action:"task-remove",room:room.id,task:item.id})}>Remove</button>}
    </li>)}</ul>
    {plan.tasks.length<30 && <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();const value=task;void mutate({action:"task-add",room:room.id,text:value}).then(ok=>{if(ok)setTask(current=>current===value?"":current);});}}>
      <label className="min-w-48 flex-1 text-sm">New project task<input className={input} value={task} onChange={e=>setTask(e.target.value)} minLength={2} maxLength={120} required /></label>
      <button className="hub-soft" disabled={busy}>Add task</button>
    </form>}
  </section>;
}

export function CanopySafety({room,busy,mutate}:Props) {
  const [confirm,setConfirm]=useState<"leave"|"block-group">();
  const [reason,setReason]=useState("");
  const available=room.collaboration!==undefined;
  return <section className="hub-card p-5" aria-labelledby="canopy-safety-title">
    <h4 id="canopy-safety-title" className="mb-3 font-semibold">Safety and membership</h4>
    <div className="space-y-3">
      <p className="text-sm text-secondary">Study logs are private unless you opt in to share. Private notes are never shared. Canopy XP participation is a separate opt-in; you can withdraw in the league tab.</p>
      {available ? <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void mutate({action:"report-group",room:room.id,reason});}}>
        <label className="min-w-48 text-sm">Report group<select className={input} required value={reason} onChange={e=>setReason(e.target.value)}><option value="">Choose a reason</option>{canopyReportReasons.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <button className="hub-soft" disabled={busy}>Save report</button>
        <p className="basis-full text-xs text-secondary">Preview reports are private but not actively monitored. For urgent concerns, speak to a trusted adult.</p>
      </form> : <p className="text-sm text-secondary">Report and block storage isn’t enabled in this preview.</p>}
      {!confirm ? <div className="flex flex-wrap gap-2"><button type="button" className="hub-soft" onClick={()=>setConfirm("leave")}>{room.host?"Close group":"Leave group"}</button>
        {!room.host && available && <button type="button" className="hub-soft" onClick={()=>setConfirm("block-group")}>Block group</button>}</div> :
        <div><p className="text-sm">{room.host?"Close this group for everyone? This invalidates the invite and deletes the group’s study logs, including private ones.":confirm==="block-group"?"Leave and block this group? This removes your study logs in this group, including private ones, as well as your league participation and RSVPs. You can unblock the group later, but your logs won’t be restored.":"Leave this group? This removes your study logs in this group, including private ones, as well as your league participation and RSVPs. You’ll need another invite to rejoin a private group."}</p>
          <div className="mt-2 flex gap-2"><button type="button" className="hub-soft" disabled={busy} onClick={()=>void mutate({action:confirm,room:room.id,confirmClose:room.host})}>{room.host?"Close group for everyone":confirm==="block-group"?"Leave and block group":"Leave group"}</button>
            <button type="button" className="hub-soft" onClick={()=>setConfirm(undefined)}>Cancel</button></div></div>}
    </div>
  </section>;
}

export function CanopyBlockedGroups({request,onUnblocked}:{
  request:(suffix:string, init?:RequestInit)=>Promise<Response>; onUnblocked:()=>void;
}) {
  const [open,setOpen]=useState(false);
  const [groups,setGroups]=useState<{id:string; name:string}[] | null>();
  const [working,setWorking]=useState(false);
  const [problem,setProblem]=useState("");
  const [status,setStatus]=useState("");
  async function load() {
    setWorking(true); setProblem("");
    try {
      const response=await request("?blocked=1");
      if(!response.ok) throw new Error("Couldn’t load your blocked groups. Try again.");
      const data=await response.json() as {blocked:{id:string;name:string}[]|null};
      setGroups(data.blocked);
    } catch(e) { setProblem(e instanceof Error?e.message:"Couldn’t load your blocked groups."); }
    finally { setWorking(false); }
  }
  async function unblock(id:string) {
    setWorking(true);setProblem("");setStatus("");
    try {
      const response=await request("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"unblock-group",room:id})});
      if(!response.ok) throw new Error("Couldn’t unblock this group. Try again.");
      setGroups(current=>current?.filter(g=>g.id!==id));
      setStatus("Group unblocked. This didn’t rejoin the group. Private groups still need an invite.");
      onUnblocked();
    } catch(e) { setProblem(e instanceof Error?e.message:"Couldn’t unblock this group."); }
    finally { setWorking(false); }
  }
  return <section className="hub-card p-4">
    <h3 className="font-bold"><button type="button" className="min-h-11" aria-expanded={open} onClick={()=>{
      setOpen(!open);
      if(!open) void load();
    }}>Blocked groups</button></h3>
    {open && <div aria-busy={working} className="space-y-2">
      <p className="text-sm text-secondary">Only you can see this list. Unblocking does not restore membership.</p>
      {problem&&<div role="alert" className="text-sm">{problem} <button type="button" className="hub-link" disabled={working} onClick={()=>void load()}>Refresh list</button></div>}
      {!!status&&<p role="status" className="text-sm">{status}</p>}
      {groups===null ? <p className="text-sm">Group block storage isn’t enabled on this preview.</p> :
        groups?.length ? <ul className="divide-y divide-[var(--surface-border)]">{groups.map(group=><li className="flex items-center justify-between gap-2 py-1 text-sm" key={group.id}>
          <span className="break-words">{group.name}</span>
          <button type="button" className="hub-soft min-h-11" aria-label={"Unblock "+group.name} disabled={working} onClick={()=>void unblock(group.id)}>Unblock</button>
        </li>)}</ul> : groups && <p className="text-sm">You haven’t blocked any active groups.</p>}
    </div>}
  </section>;
}
