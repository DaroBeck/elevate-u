"use client";

import Link from "next/link";
import {useAuth} from "@clerk/nextjs";
import {ArrowRight,RefreshCw,Trophy} from "lucide-react";
import {useCallback,useEffect,useState} from "react";
import type {GroupStudy} from "@/lib/canopyStudy";
import {progressCanopyRooms,progressCanopyTotals,type ProgressCanopyRoom} from "@/lib/progressCanopy";
import {canopyDemoRequest} from "@/lib/canopyDemo";
import {CanopyLeaderboard} from "@/components/canopy/CanopyLeaderboard";

type ReadGroup=(suffix:string,init:RequestInit)=>Promise<unknown>;
export const readDemoCanopyLeaderboard:ReadGroup=async(path,init)=>{
  const response=await canopyDemoRequest(path,init);
  if(!response.ok)throw new Error("Couldn’t load demo rankings.");
  return response.json();
};

export function ProgressCanopyLeaderboard({available,demoRequest}:{available:boolean;demoRequest?:ReadGroup}){
  if(demoRequest)return <ProgressRankings read={demoRequest} demo/>;
  if(available)return <AccountProgressRankings/>;
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="progress-canopy-heading">
    <h3 id="progress-canopy-heading" className="flex items-center gap-2 font-bold"><Trophy size={19} aria-hidden/> Canopy rankings</h3>
    <p className="mt-1 text-sm text-secondary">Group rankings appear here when shared study is available. Solo study stays private.</p>
    <Link className="hub-link min-h-11" href="/hub?view=canopy">Open Canopy <ArrowRight size={15} aria-hidden/></Link>
  </section>;
}
function AccountProgressRankings(){
  const {isLoaded,isSignedIn,userId,getToken}=useAuth();
  const read=useCallback<ReadGroup>(async(path,init)=>{
    const token=await getToken();
    if(!token)throw new Error("Sign in again to load group rankings.");
    const response=await fetch("/api/canopy"+path,{...init,headers:{Authorization:"Bearer "+token},cache:"no-store",redirect:"error"});
    if(!response.ok)throw new Error(response.status===401?"Sign in again to load group rankings.":"Couldn’t load Canopy rankings right now.");
    return response.json();
  },[getToken]);
  if(!isLoaded)return <p className="hub-card p-4 text-sm text-secondary">Checking Canopy access…</p>;
  if(!isSignedIn)return <section className="hub-card p-4 sm:p-5">
    <h3 className="font-bold">Canopy rankings</h3>
    <p className="mt-1 text-sm text-secondary">Join a study group to see its shared rankings here.</p>
    <Link className="hub-link min-h-11" href="/hub?view=canopy">Open Canopy <ArrowRight size={15} aria-hidden/></Link>
  </section>;
  return <ProgressRankings key={userId} read={read}/>;
}
function ProgressRankings({read,demo=false}:{read:ReadGroup;demo?:boolean}){
  const [directory,setDirectory]=useState<{rooms:ProgressCanopyRoom[];error?:string}>();
  const [selection,setSelection]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [ranking,setRanking]=useState<{room:string;totals:GroupStudy["totals"];error?:string}>();
  const group=directory?.rooms.find(x=>x.id===selection)??directory?.rooms[0];
  const id=group?.id;
  const current=ranking?.room===id?ranking:undefined;
  useEffect(()=>{
    const controller=new AbortController();
    void read("",{signal:controller.signal}).then(data=>{
      if(!controller.signal.aborted)setDirectory({rooms:progressCanopyRooms(data)});
    }).catch(err=>{
      if(!controller.signal.aborted)setDirectory({rooms:[],error:err instanceof Error?err.message:"Couldn’t load your groups."});
    });
    return ()=>controller.abort();
  },[read,refresh]);
  useEffect(()=>{
    if(!id)return;
    const controller=new AbortController();
    void read("/study?"+new URLSearchParams({room:id}),{signal:controller.signal}).then(data=>{
      if(!controller.signal.aborted)setRanking({room:id,totals:progressCanopyTotals(data)});
    }).catch(err=>{
      if(!controller.signal.aborted)setRanking({room:id,totals:[],error:err instanceof Error?err.message:"Couldn’t load this ranking."});
    });
    return ()=>controller.abort();
  },[id,read,refresh]);
  return <section className="hub-card space-y-2 p-4 sm:p-5" aria-labelledby="progress-canopy-rankings">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="progress-canopy-rankings" className="flex items-center gap-2 font-bold"><Trophy size={19} aria-hidden/>Canopy rankings {demo&&<span className="text-xs font-normal text-secondary">· Preview demo</span>}</h3>
      <button className="hub-soft min-h-11" type="button" onClick={()=>{setRanking(undefined);setRefresh(x=>x+1);}} aria-label="Refresh rankings"><RefreshCw size={15} aria-hidden/> Refresh</button>
    </div>
    <p className="text-sm text-secondary">{demo?"Demo groups are saved only in this browser. Any example activity is labelled in Canopy.":"Only study time members choose to share with this group appears here. Private sessions don’t count."}</p>
    {!directory?<p role="status" className="text-sm text-secondary">Loading your groups…</p>:directory.error?<p role="status" className="text-sm text-secondary">{directory.error}</p>:
      !group?<p className="text-sm text-secondary">No joined groups yet.</p>:<>
        {directory.rooms.length>1&&<label className="inline-grid gap-1 text-sm font-semibold">Study group<select className="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary px-3" value={id} onChange={e=>setSelection(e.target.value)}>
          {directory.rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}
        </select></label>}
        {!current?<p role="status" className="text-sm text-secondary">Loading rankings…</p>:current.error?<p role="status" className="text-sm text-secondary">{current.error}</p>:
          <CanopyLeaderboard key={group.id} totals={current.totals} room={group.id} groupName={group.name}/>}
      </>}
    <Link className="hub-link min-h-11" href={demo?"/hub?view=canopy&demo=canopy":group?"/hub?view=canopy&room="+encodeURIComponent(group.id):"/hub?view=canopy"}>Open Canopy <ArrowRight size={15} aria-hidden/></Link>
  </section>;
}
