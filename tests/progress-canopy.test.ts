import assert from "node:assert/strict";
import test from "node:test";
import {progressCanopyRooms,progressCanopyTotals} from "../src/lib/progressCanopy";
const room="10000000-1000-1000-1000-100000000001";
test("the Progress group selector retains only valid member-group IDs and names",()=>{
  assert.deepEqual(progressCanopyRooms({rooms:[
    {id:room,name:" Biologists ",ownerEmail:"example@example.org",inviteCode:"secret"},
    {id:"javascript:alert(1)",name:"Bad"},
    {id:"10000000-1000-1000-1000-100000000002",name:""},
  ]}),[{id:room,name:"Biologists"}]);
});
test("ranking input keeps only aggregate time, seat and status, and rejects malformed totals",()=>{
  assert.deepEqual(progressCanopyTotals({totals:[
    {seat:1,you:true,today:600,week:1800,active:false,goalCount:2,detail:"private notes",userId:"test"},
    {seat:2,you:false,today:1200,week:1000},
    {seat:3,you:false,today:-1,week:1500},
  ]}),[{seat:1,you:true,today:600,week:1800,active:false,goalCount:2}]);
});
