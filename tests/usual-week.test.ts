import test from "node:test";
import assert from "node:assert/strict";
import { cleanUsualWeekSlot, mondayForUsualDate, parseUsualWeek, projectUsualWeek, usualWeekDayIndex, usualWeekLetter, visibleUsualWeekSlots, type UsualWeek, type UsualWeekSlot } from "../src/lib/usualWeek";

const school: UsualWeekSlot = {
  id: "school", title: "Chemistry", day: 0, start: "09:30", duration: 50, kind: "lesson", color: "mint", week: "A",
  subjectPath: "/a-level/chemistry/edexcel",
};
const club: UsualWeekSlot = {
  id: "music", title: "Music club", day: 0, start: "15:00", duration: 60, kind: "club", color: "lavender", week: "B",
};
const free: UsualWeekSlot = { id: "free", title: "Free period", day: 0, start: "13:00", duration: 45, kind: "free", color: "slate", week: "both" };
const rotation: UsualWeek = { mode: "alternating", anchor: "2026-12-28", slots: [school, club, free] };

test("alternating Mondays work before the anchor and across a year boundary", () => {
  assert.equal(mondayForUsualDate("2027-01-03"), "2026-12-28");
  assert.equal(usualWeekDayIndex("2027-01-03"), 6);
  assert.equal(usualWeekLetter("2026-12-21", rotation.anchor), "B");
  assert.equal(usualWeekLetter("2027-01-04", rotation.anchor), "B");
  assert.equal(usualWeekLetter("2027-01-11", rotation.anchor), "A");
  assert.equal(usualWeekLetter("2026-02-29", rotation.anchor), undefined);
  assert.equal(usualWeekLetter("2028-02-29", "2028-02-28"), "A");
});
test("projection keeps wall clock start, deduplicates dates, distinguishes a free period", () => {
  const schedule = projectUsualWeek(rotation, ["2027-01-04", "2026-12-28", "2026-12-28", "2027-01-05", "invalid"]);
  assert.deepEqual(schedule.map(event => [event.date, event.start, event.kind, event.templateId]), [
    ["2026-12-28", "09:30", "lesson", "school"], ["2026-12-28", "13:00", "free", "free"],
    ["2027-01-04", "13:00", "free", "free"], ["2027-01-04", "15:00", "club", "music"],
  ]);
  assert.equal(schedule[0].subjectPath, school.subjectPath);
  assert.equal(schedule[0].duration, 50);
  assert.equal(schedule[0].id, "usual-school-2026-12-28");
  assert.deepEqual(projectUsualWeek({...rotation, anchor:"2027-03-15"}, ["2027-03-15", "2027-03-29"]).filter(event => event.kind==="lesson").map(event => event.start), ["09:30", "09:30"]);
});
test("one-week display keeps Week B records in storage for re-enabling the rotation", () => {
  const paused = parseUsualWeek(JSON.stringify({ ...rotation, mode: "weekly" }));
  assert.equal(paused.slots.length, 3);
  assert.deepEqual(visibleUsualWeekSlots(paused, "B").map(slot => slot.id), ["school", "free"]);
  assert.deepEqual(visibleUsualWeekSlots({ ...paused, mode: "alternating" }, "B").map(slot => slot.id), ["music", "free"]);
});
test("corrupt entries cannot introduce bad links, invalid times or duplicate IDs", () => {
  assert.equal(cleanUsualWeekSlot({ ...school, start: "24:00" }), undefined);
  assert.equal(cleanUsualWeekSlot({ ...school, start: "23:30", duration: 60 }), undefined);
  assert.equal(cleanUsualWeekSlot({ ...school, color: "url(test)" }), undefined);
  assert.equal(cleanUsualWeekSlot({ ...school, subjectPath: "/../../admin" })?.subjectPath, undefined);
  const saved = parseUsualWeek(JSON.stringify({ ...rotation, anchor: "2026-12-31", slots: [school, school, { ...school, id: "bad", day: -1 }, free] }));
  assert.deepEqual(saved, { ...rotation, slots: [school, free] });
});
