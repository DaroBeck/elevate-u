import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CanopyLeaderboard } from "../src/components/canopy/CanopyLeaderboard";
import { parseCanopyInvite } from "../src/lib/canopy";
import { rankCanopyMembers, type GroupStudy } from "../src/lib/canopyStudy";

const totals:GroupStudy["totals"]=[
  {seat:1,you:false,today:60,week:240,active:false,goalCount:0},
  {seat:2,you:true,today:120,week:180,active:false,goalCount:1},
  {seat:3,you:false,today:120,week:120,active:false,goalCount:1},
  {seat:4,you:false,today:0,week:0,active:true,goalCount:0},
];
test("ranks only completed shared time for each period, giving ties equal rank",()=>{
  assert.deepEqual(rankCanopyMembers(totals,"today").map(x=>[x.seat,x.rank]),[[2,1],[3,1],[1,3]]);
  assert.deepEqual(rankCanopyMembers(totals,"week").map(x=>[x.seat,x.rank]),[[1,1],[2,2],[3,3]]);
  assert.equal(totals[0].seat,1);
});
test("leaderboard shows privacy, period controls and only participating pseudonyms",()=>{
  const html=renderToStaticMarkup(<CanopyLeaderboard totals={totals} room="test-room" groupName="Revision club"/>);
  for(const string of ["Group leaderboard","Revision club","For members","Today","This week","4 min","Private logs stay off the board","You"]) assert.ok(html.includes(string),string);
  assert.doesNotMatch(html,/Study buddy 3|Focusing now/);
});
test("pasted links and codes work with trailing spaces and capitals",()=>{
  const code="abcdefabcdefabcdefabcdef";
  assert.equal(parseCanopyInvite("  "+code.toUpperCase()+"  "),code);
  assert.equal(parseCanopyInvite(" https://example.test/hub?view=canopy#invite="+code.toUpperCase()+" "),code);
  assert.equal(parseCanopyInvite("https://example.test/?invite="+code),undefined);
  assert.equal(parseCanopyInvite("#invite="+code),undefined);
  assert.equal(parseCanopyInvite("javascript:alert(0)#invite="+code),undefined);
});
