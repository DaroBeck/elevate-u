import assert from "node:assert/strict";
import { test } from "node:test";
import { CANOPY_SAMPLE_INVITE, canopyDemoRequest } from "../src/lib/canopyDemo";

test("browser-local flows keep private records off the group feed and make safe demo actions reviewable",async()=>{
  const ls=new Map<string,string>();
  Object.defineProperty(globalThis,"window",{value:{localStorage:{getItem:(k:string)=>ls.get(k),setItem:(k:string,v:string)=>ls.set(k,v)}},configurable:true});
  // Throw if the demo ever takes the network path.
  const old=globalThis.fetch; globalThis.fetch=async()=>{throw new Error("Unexpected network");};
  const request=async(s="",p?:Record<string,unknown>)=>{
    const r=await canopyDemoRequest(s,p?{method:"POST",body:JSON.stringify(p)}:undefined);
    return {status:r.status,body:await r.json()};
  };
  try {
    assert.equal((await request()).body.rooms.length,0);
    assert.equal((await request("?find=sample")).body.groups.length,2);
    const privateSample=(await request("",{action:"join",code:CANOPY_SAMPLE_INVITE})).body.room;
    assert.equal(privateSample.publicGroup,false);
    assert.equal(privateSample.members.length,3);
    const sampleStudy=(await request("/study?room="+privateSample.id)).body;
    assert.equal(sampleStudy.feed.length,2);
    const publicRoom=(await request("?find=after-school")).body.groups[0];
    await request("",{action:"join-public",room:publicRoom.id});
    assert.equal((await request("",{action:"report-group",room:publicRoom.id,reason:"other"})).body.reported,true);
    assert.equal((await request("",{action:"block-group",room:publicRoom.id})).body.left,true);
    assert.equal((await request("?find=after-school")).body.groups.length,0);
    assert.equal((await request("?blocked=1")).body.blocked.length,1);
    await request("",{action:"unblock-group",room:publicRoom.id});
    assert.equal((await request("?find=after-school")).body.groups[0].joined,false);
    const own=(await request("",{action:"create",name:"My test room",publicGroup:false})).body;
    const room=own.room.id;
    assert.match(own.code,/^[\da-f]{24}$/);
    assert.equal(own.room.code,undefined);
    assert.equal((await request("",{action:"start",room,untimed:true})).body.room.untimed,true);
    assert.equal((await request("",{action:"pause",room})).body.room.status,"paused");
    assert.equal((await request("",{action:"resume",room})).body.room.status,"running");
    await request("",{action:"finish",room});
    await request("",{action:"reset",room});
    const timed=await request("",{action:"start",room,minutes:15});
    assert.equal(timed.body.room.remainingMs,15*60_000);
    assert.equal(timed.body.room.untimed,undefined);
    assert.equal((await request("",{action:"agenda",room,text:"Solve one problem each"})).body.room.collaboration.agenda,"Solve one problem each");
    assert.equal((await request("",{action:"task-add",room,text:"Try question three"})).body.room.collaboration.tasks.length,1);
    await request("/study",{action:"manual",room,minutes:25,activity:"homework",subject:"History",detail:"Private note"});
    const view=()=>request("/study?room="+room);
    const privateView=(await view()).body;
    assert.equal(privateView.mine.length,1);
    assert.equal(privateView.mine[0].shared,false);
    assert.equal(privateView.feed.length,0);
    assert.equal(privateView.today,1500);
    assert.equal(privateView.totals[0].today,0);
    await request("/study",{action:"privacy",room,id:privateView.mine[0].id,shared:true});
    const shared=(await view()).body;
    assert.equal(shared.feed.length,1);
    assert.equal(shared.feed[0].detail,undefined);
    assert.equal(shared.totals[0].today,1500);
    const code=(await request("",{action:"new-invite",room})).body.code;
    assert.notEqual(code,own.code);
    assert.equal((await request("",{action:"join",code:own.code})).status,404);
    assert.equal((await request("",{action:"leave",room})).status,403);
    assert.equal((await request("",{action:"leave",room,confirmClose:true})).body.left,true);
    assert.equal((await view()).status,404);
  } finally {globalThis.fetch=old;}
});
