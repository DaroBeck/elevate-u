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
  return <details className="mt-4 border-t border-[var(--surface-border)] pt-3">
    <summary className="min-h-11 cursor-pointer font-semibold">Safety and membership</summary>
    <div className="space-y-3">
      <p className="text-sm text-secondary">Study logs are private unless you opt in to share. Private notes are never shared.</p>
      {available ? <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void mutate({action:"report-group",room:room.id,reason});}}>
        <label className="min-w-48 text-sm">Report group<select className={input} required value={reason} onChange={e=>setReason(e.target.value)}><option value="">Choose a reason</option>{canopyReportReasons.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <button className="hub-soft" disabled={busy}>Save report</button>
        <p className="basis-full text-xs text-secondary">Preview reports are private but not actively monitored. For urgent concerns, speak to a trusted adult.</p>
      </form> : <p className="text-sm text-secondary">Report and block storage isn’t enabled in this preview.</p>}
      {!confirm ? <div className="flex flex-wrap gap-2"><button type="button" className="hub-soft" onClick={()=>setConfirm("leave")}>{room.host?"Close group":"Leave group"}</button>
        {!room.host && available && <button type="button" className="hub-soft" onClick={()=>setConfirm("block-group")}>Block group</button>}</div> :
        <div><p className="text-sm">{room.host?"Close this group for everyone? This invalidates the invite and removes access.":confirm==="block-group"?"Leave this group and prevent this account from rejoining it?":"Leave this group? You’ll need an invite again if it’s private."}</p>
          <div className="mt-2 flex gap-2"><button type="button" className="hub-soft" disabled={busy} onClick={()=>void mutate({action:confirm,room:room.id,confirmClose:room.host})}>Confirm</button>
            <button type="button" className="hub-soft" onClick={()=>setConfirm(undefined)}>Cancel</button></div></div>}
    </div>
  </details>;
}
