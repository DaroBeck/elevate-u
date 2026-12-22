import test from "node:test";
import assert from "node:assert/strict";
import { filterHeaderGroups, headerSearchMatches } from "../src/lib/headerMenuSearch";
import { gcseHeaderGroups } from "../src/lib/gcseHeaderMenu";

test("normal names and learner aliases work without reordering the catalogue",()=>{
 const groups=gcseHeaderGroups();
 assert.equal(filterHeaderGroups(groups,""),groups);
 for(const [alias,expected] of [["maths","Mathematics"],["comp sci","Computer Science"]]){
  assert.ok(filterHeaderGroups(groups,alias).some(group=>group.label===expected));
 }
 assert.ok(headerSearchMatches("further maths","Further Mathematics"));
 const maths=groups.find(group=>group.label==="Mathematics")!;
 const filtered=filterHeaderGroups(groups,"maths");
 assert.deepEqual(filtered.find(group=>group.key===maths.key)?.entries,maths.entries);
 assert.deepEqual(filterHeaderGroups(groups,"unlikely no results"),[]);
});
test("board filters preserve exact route, and qualification ordering remains UK first",()=>{
 const groups=gcseHeaderGroups();
 const matches=filterHeaderGroups(groups,"biology edexcel");
 const biology=matches.find(group=>group.label==="Biology")!;
 assert.ok(biology.entries.some(entry=>entry.directHref?.startsWith("/gcse/")));
 assert.ok(biology.entries.some(entry=>entry.directHref?.startsWith("/igcse/")));
 assert.equal(biology.entries[0].directHref?.startsWith("/gcse/"),true);
 assert.ok(biology.entries.every(entry=>entry.label.toLowerCase().includes("edexcel")));
});
test("category and level search correctly narrows nested links",()=>{
 const group={key:"science", label:"Sciences",entries:[{label:"Biology",links:[{label:"SL",href:"/ib/biology/sl"},{label:"HL",href:"/ib/biology/hl"}]}]};
 assert.deepEqual(filterHeaderGroups([group],"biology hl")[0].entries[0].links,[group.entries[0].links[1]]);
});
