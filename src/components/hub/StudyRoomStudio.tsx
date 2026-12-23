"use client";

import { useState } from "react";
import { Check, CopyPlus, LampDesk, LockKeyhole, RotateCcw, Save, Sparkles, Trash2 } from "lucide-react";
import type { StudyRewardLedger } from "@/lib/studyRewards";
import { applyRoomPreset, collectibleUnlocked, defaultDecor, deskFinishes, deskItems, MAX_ROOM_PRESETS, roomCollectibles, roomDecor, roomLighting, roomMugs, roomPlants, roomRugs, roomShelves, roomStyles, roomWindows, starterPresets, windowFinishes, type RoomCollectible, type RoomPreferences, type RoomPreset } from "@/lib/studyRoom";
import { StudyRoomScene } from "./StudyRoomScene";
import { useRoomPresets } from "./studyRoomStorage";

function Options<T extends string>({label,value,choices,update}:{label:string;value:T;choices:[T,string][];update:(value:T)=>void}) {
  return <fieldset className="study-room-option"><legend>{label}</legend><div className="study-room-chips">
    {choices.map(([key,name])=><button key={key} type="button" className="study-room-chip" aria-pressed={key===value} onClick={()=>update(key)}>{name}</button>)}
  </div></fieldset>;
}
function choices<T extends Record<string,string>>(value:T){return Object.entries(value) as [keyof T & string,string][];}

export function StudyRoomStudio({owner,room,medals,edit,stopSound}:{owner:string;room:RoomPreferences;medals:StudyRewardLedger["medals"];edit:(patch:Partial<RoomPreferences>)=>void;stopSound:()=>void}) {
  const {presets,save,rename,remove}=useRoomPresets(owner);
  const [tab,setTab]=useState<"looks"|"scene"|"furniture"|"keepsakes">("looks");
  const [name,setName]=useState("");
  const [renameId,setRenameId]=useState("");
  const [renameValue,setRenameValue]=useState("");
  const [removeId,setRemoveId]=useState("");
  const [notice,setNotice]=useState("");
  const [reset,setReset]=useState(false);
  const earned=Object.keys(roomCollectibles).filter(id=>id!=="none"&&collectibleUnlocked(id as RoomCollectible,medals)).length;
  function apply(preset:RoomPreset){stopSound();edit(applyRoomPreset(room,preset,medals));setNotice(preset.name+" applied.");}
  const previewTime=+new Date(2026,11,23,10,10);
  const presetCards=(rows:readonly RoomPreset[],editable=false)=><div className="room-preset-grid">{rows.map(preset=><article className="room-preset-card" key={preset.id}>
    <button type="button" className="room-preset-art" onClick={()=>apply(preset)} aria-label={"Apply "+preset.name}>
      <StudyRoomScene room={preset.decor} now={previewTime}/><span>{preset.name}</span>
    </button>
    {editable&&<div className="room-preset-actions">
      {renameId===preset.id?<form className="room-inline-form" onSubmit={e=>{e.preventDefault();if(rename(preset.id,renameValue)){setNotice("Room renamed.");setRenameId("");}else setNotice("Enter a name and check browser storage.");}}><label className="sr-only" htmlFor={"rename-"+preset.id}>Room name</label><input id={"rename-"+preset.id} maxLength={40} value={renameValue} onChange={e=>setRenameValue(e.target.value)} required/><button type="submit" className="hub-soft"><Check size={15}/>Save</button><button type="button" className="hub-soft" onClick={()=>setRenameId("")}>Cancel</button></form>:
      <button type="button" className="hub-soft" onClick={()=>{setRenameId(preset.id);setRenameValue(preset.name);}}>Rename</button>}
      {removeId===preset.id?<><button className="hub-soft" type="button" onClick={()=>{if(remove(preset.id)){setNotice("Saved layout removed. Your current room is unchanged.");setRemoveId("");}else setNotice("Could not remove layout.");}}>Remove saved layout</button><button type="button" className="hub-soft" onClick={()=>setRemoveId("")}>Cancel</button></>:<button className="hub-soft" type="button" aria-label={"Remove saved layout "+preset.name} onClick={()=>setRemoveId(preset.id)}><Trash2 size={15}/></button>}
    </div>}
  </article>)}</div>;

  return <section className="hub-card study-room-panel study-room-decor room-studio">
    <div className="flex flex-wrap justify-between items-center gap-2"><div><div className="study-room-kicker"><Sparkles size={14}/>Your room studio</div><h3 className="flex items-center gap-2 font-bold text-lg"><LampDesk className="text-accent" size={19}/>Make it yours</h3></div>
      {reset?<div className="flex flex-wrap gap-1.5"><button type="button" className="hub-soft" onClick={()=>{stopSound();edit(defaultDecor);setReset(false);setNotice("Room reset. Saved layouts and study goal are safe.");}}>Reset current layout</button><button type="button" className="hub-soft" onClick={()=>setReset(false)}>Cancel</button></div>:<button className="hub-soft" type="button" onClick={()=>setReset(true)}><RotateCcw size={15}/>Reset decor</button>}
    </div>
    <nav className="room-studio-nav" aria-label="Room customisation">
      {([["looks","Room layouts"],["scene","Window & lighting"],["furniture","Furniture & objects"],["keepsakes","Keepsakes"]] as const).map(([key,label])=><button key={key} type="button" aria-pressed={tab===key} className="study-room-chip" onClick={()=>setTab(key)}>{label}{key==="keepsakes"&&<span className="room-tab-count">{earned}/6</span>}</button>)}
    </nav>
    {tab==="looks"&&<>
      <div className="study-room-option"><p className="font-semibold text-xs text-secondary">Room palette</p><div className="study-room-palettes">{Object.entries(roomStyles).map(([key,p])=><button type="button" key={key} aria-pressed={room.style===key} className="study-room-palette" onClick={()=>edit({style:key as RoomPreferences["style"]})}><span className="study-room-swatch" style={{background:p.wall}}><span style={{background:p.trim}}/><span style={{background:p.wood}}/><span style={{background:p.lamp}}/></span><span>{p.label}</span></button>)}</div></div>
      <div className="room-studio-block"><h4 className="font-bold text-sm">Ready-made rooms</h4><p className="text-xs text-secondary">Try a different place. Your current study task never changes.</p>{presetCards(starterPresets)}</div>
      <div className="room-studio-block"><h4 className="font-bold text-sm flex items-center gap-2"><CopyPlus size={17}/>My saved rooms</h4><p className="text-xs text-secondary">Save your current room before trying another layout. Keep up to {MAX_ROOM_PRESETS} on this profile.</p>
        <form className="room-inline-form room-create-preset" onSubmit={e=>{e.preventDefault();if(save(name,roomDecor(room))){setName("");setNotice("Layout saved.");}else setNotice("Could not save. Check the name, saved-room limit or browser storage.");}}><label className="sr-only" htmlFor="new-room-name">New room name</label><input id="new-room-name" placeholder="Name this room" maxLength={40} value={name} onChange={e=>setName(e.target.value)} required/><button type="submit" className="hub-soft" disabled={!name.trim()||presets.length>=MAX_ROOM_PRESETS}><Save size={16}/>Save current room</button></form>
        {presets.length?presetCards(presets,true):<p className="text-xs text-secondary mt-3">No custom rooms yet.</p>}
      </div>
    </>}
    {tab==="scene"&&<div className="study-room-decor-grid"><Options label="Window view" choices={choices(roomWindows)} value={room.window} update={window=>edit({window})}/><Options label="Curtains & blinds" choices={choices(windowFinishes)} value={room.curtains} update={curtains=>edit({curtains})}/><Options label="Lamp light" choices={choices(roomLighting)} value={room.light} update={light=>edit({light,lamp:true})}/><fieldset className="study-room-option"><legend>Little details</legend><div className="study-room-chips"><button type="button" className="study-room-chip" aria-pressed={room.lamp} onClick={()=>edit({lamp:!room.lamp})}>Lamp {room.lamp?"on":"off"}</button><button className="study-room-chip" type="button" aria-pressed={room.clock} onClick={()=>edit({clock:!room.clock})}>{room.clock?"Clock":"Wall print"}</button></div></fieldset></div>}
    {tab==="furniture"&&<div className="study-room-decor-grid"><Options label="Desk finish" choices={choices(deskFinishes)} value={room.desk} update={desk=>edit({desk})}/><Options label="Desk arrangement" choices={choices(deskItems)} value={room.item} update={item=>edit({item})}/><Options label="Bookshelf" choices={choices(roomShelves)} value={room.shelf} update={shelf=>edit({shelf})}/><Options label="Desk plant" choices={choices(roomPlants)} value={room.plant} update={plant=>edit({plant})}/><Options label="Rug" choices={choices(roomRugs)} value={room.rug} update={rug=>edit({rug})}/><Options label="Mug" choices={choices(roomMugs)} value={room.mug} update={mug=>edit({mug})}/></div>}
    {tab==="keepsakes"&&<div className="room-studio-block"><h4 className="text-sm font-bold">Little milestones for your shelf</h4><p className="text-xs text-secondary">These come from your actual study achievements. They are permanent and don’t cost points. No need to study extra to keep them.</p><div className="room-keepsake-grid">{Object.entries(roomCollectibles).map(([key,item])=>{const id=key as RoomCollectible,unlocked=collectibleUnlocked(id,medals);return <button key={id} type="button" className="room-keepsake-card" aria-pressed={room.collectible===id&&unlocked} disabled={!unlocked} onClick={()=>edit({collectible:id})}><span className="room-keepsake-icon" aria-hidden="true">{item.icon||"○"}</span><span className="min-w-0"><strong>{item.label}</strong>{item.hint&&<small>{item.hint}</small>}</span>{!unlocked?<LockKeyhole size={16} aria-label="Locked"/>:room.collectible===id?<Check size={16} aria-label="Placed"/>:null}</button>;})}</div></div>}
    {notice&&<p role="status" className="text-xs mt-3 text-secondary">{notice}</p>}
  </section>;
}
