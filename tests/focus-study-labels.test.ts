import assert from "node:assert/strict";
import { test } from "node:test";
import { finishFocus, initialClock, parseFocusClock, pauseFocus, resumeFocus, startFocus } from "../src/lib/focusClock";
import { activityOverview, parseActivities, weeklyFocusBreakdown } from "../src/lib/hubActivity";

const monday = +new Date(2026, 11, 14, 10);
const label = { subject: "Biology · GCSE · AQA", subjectKey: "/gcse/biology/aqa", activity: "Past paper" };

test("timer retains its labels over refresh, pause and resume, and a finished break logs nothing", () => {
  const original = startFocus(initialClock, "focus:one", monday, label);
  const paused = pauseFocus(original, monday+60_000);
  const restored = parseFocusClock(JSON.stringify(paused), null);
  assert.deepEqual(restored.run?.details, label);
  const resumed = resumeFocus(restored, monday+120_000);
  const focus = finishFocus(resumed, monday+26*60_000);
  assert.equal(focus.activity?.seconds, 25*60);
  assert.deepEqual(focus.activity?.details, label);
  const rest = startFocus(focus.state, "focus:break", monday+26*60_000, label);
  assert.equal(rest.run?.details, undefined);
  assert.equal(finishFocus(rest, monday+31*60_000).activity, undefined);
});

test("weekly focus totals omit outside-week data, future data, papers and duplicate run IDs", () => {
  const rows = parseActivities(JSON.stringify([
    { id:"one", kind:"focus", seconds:600, endedAt:monday, details:label },
    { id:"one", kind:"focus", seconds:600, endedAt:monday, details:label },
    { id:"two", kind:"focus", seconds:60, endedAt:monday, details:{ subject:"biology", activity:"Homework" } },
    { id:"old", kind:"focus", seconds:1000, endedAt:monday-86_400_000 },
    { id:"future", kind:"focus", seconds:1000, endedAt:monday+86_400_000 },
    { id:"paper", kind:"paper", seconds:1000, endedAt:monday, details:label },
    { id:"unlabelled", kind:"focus", seconds:30, endedAt:monday, details:{subject:{unsafe:true},activity:123} },
  ]));
  assert.equal(rows[4].details,undefined);
  const week=weeklyFocusBreakdown(rows,monday);
  assert.equal(week.total,690);
  assert.deepEqual(week.subjects.map(x=>x.subject), [label.subject,"biology","No subject"]);
  assert.deepEqual(week.tasks.map(x=>x.activity), ["Past paper","Homework","No activity"]);
  const bare=rows.map(({details,...row})=>{assert.ok(!details || row.kind==="focus");return row;});
  assert.equal(activityOverview(rows,monday).studiedDays,activityOverview(bare,monday).studiedDays);
});
