import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseSchoolImport, parseSchoolCsv, parseSchoolIcs, validSchoolDate, schoolImportKey,
  matchImportedSchoolSubject, schoolImportLink, SCHOOL_IMPORT_CSV_TEMPLATE,
} from "../src/lib/schoolImport";
import { importSchoolAssignments, readSchoolAssignmentExternalIds, readAssignments } from "../src/lib/studentAssignmentsStorage";

test("school CSV parses quoted commas, doubled quotes, multiline notes, BOM and explicit IDs", () => {
  const result = parseSchoolImport('\uFEFFtitle,due_date,subject,instructions,link,estimate_minutes,external_id\r\n"Essay, part 2",2027-01-21,Biology,"Line 1\r\nLine ""2""",https://classroom.google.com/c/abc,40,lesson-20\r\n', "Google Classroom", "assignments.csv");
  assert.equal(result.format, "csv");
  assert.equal(result.rows.length, 1);
  const row = result.rows[0];
  assert.equal(row.title, "Essay, part 2");
  assert.equal(row.dueDate, "2027-01-21");
  assert.equal(row.instructions, 'Line 1\r\nLine "2"');
  assert.equal(row.estimateMinutes, 40);
  const again = parseSchoolCsv("title,due_date,external_id\nRenamed title,2027-01-22,lesson-20", "Google Classroom");
  assert.equal(schoolImportKey(row), schoolImportKey(again.rows[0]), "same source ID despite deadline/title change");
  assert.notEqual(schoolImportKey(row), schoolImportKey({...row,source:"Satchel One"}));
});
test("school CSV skips bad dates, duplicate identities and unsafe links without silently inventing deadlines", () => {
  const result = parseSchoolCsv("title,due_date,link,external_id,estimate_minutes\nMissing deadline,,javascript:alert(1),a,0\nInvalid date,01/02/2027,,b,30\nDuplicate title,,https://example.com,a,\nValid,2028-02-29,https://example.com/,c,20", "Satchel One");
  assert.equal(result.rows.length, 2);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.skippedCount, 1);
  assert.equal(result.rows[0].dueDate, undefined);
  assert.equal(result.rows[0].link, undefined);
  assert.equal(result.rows[0].estimateMinutes, undefined);
  assert.equal(result.rows[1].link, "https://example.com/");
  assert.ok(result.warnings.some(w => w.includes("ambiguous")));
  assert.equal(validSchoolDate("2027-02-29"), false);
  assert.equal(validSchoolDate("2028-02-29"), true);
  assert.equal(validSchoolDate("2027-13-01"), false);
  assert.equal(schoolImportLink("https://user:password@example.com"), undefined);
  assert.equal(schoolImportLink("data:text/html,<x>"), undefined);
});
test("school CSV rejects malformed quotes, unknown structure, and supports its own documented template", () => {
  assert.throws(() => parseSchoolCsv('title,due_date\n"unfinished', "Other school"), /closing quote/);
  assert.throws(() => parseSchoolCsv("weird,unknown\n1,2", "Other school"), /Title/);
  assert.equal(parseSchoolCsv(SCHOOL_IMPORT_CSV_TEMPLATE, "Other school").rows[0].title, "Example assignment");
  const cal = parseSchoolCsv("Subject,Start Date,Description\nPhysics homework,2027-04-01,Questions", "Google Classroom");
  assert.equal(cal.rows[0].kind, "calendar-event");
  assert.equal(cal.rows[0].subject, undefined);
});
const fixture = [
  "BEGIN:VCALENDAR", "VERSION:2.0",
  "BEGIN:VTIMEZONE", "TZID:Europe/London", "BEGIN:STANDARD", "DTSTART:19701025T020000", "END:STANDARD", "END:VTIMEZONE",
  "BEGIN:VEVENT", "UID:stable-uid@example.com", "DTSTART;TZID=Europe/London:20270121T133000", "DTEND;TZID=Europe/London:20270121T150000",
  "SUMMARY:Biology\\, practical", "DESCRIPTION:First line\\nLong cont", " inued line", "CATEGORIES:Biology",
  "URL:https://classroom.google.com/a", "BEGIN:VALARM", "DESCRIPTION:Don't leak alarm", "END:VALARM", "END:VEVENT",
  "BEGIN:VEVENT", "UID:stable-uid@example.com", "DTSTART;TZID=Europe/London:20270121T133000", "SUMMARY:Duplicate UID", "END:VEVENT",
  "BEGIN:VTODO", "UID:task-1", "DUE;VALUE=DATE:20270122", "SUMMARY:Chemistry assignment", "END:VTODO",
  "BEGIN:VEVENT", "UID:recurrence", "DTSTART:20270120T120000Z", "RRULE:FREQ=WEEKLY", "SUMMARY:Repeating class", "END:VEVENT",
  "BEGIN:VEVENT", "UID:recurrence", "RECURRENCE-ID:20270127T120000Z", "DTSTART:20270127T120000Z", "SUMMARY:Explicit date", "END:VEVENT",
  "BEGIN:VEVENT", "UID:cancelled", "STATUS:CANCELLED", "DTSTART:20270129T120000", "SUMMARY:Cancelled work", "END:VEVENT",
  "BEGIN:VTODO", "UID:complete", "STATUS:COMPLETED", "DUE:20270129", "SUMMARY:Completed work", "END:VTODO",
  "END:VCALENDAR",
].join("\r\n");
test("school ICS unfolds lines, keeps source timezone, reads VTODO DUE and skips recurring masters and inactive entries", () => {
  const result = parseSchoolImport(fixture, "Microsoft Teams", "school.ics");
  assert.equal(result.rows.length, 3);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.skippedCount, 3);
  assert.equal(result.rows[0].title, "Biology, practical");
  assert.equal(result.rows[0].dueDate, "2027-01-21");
  assert.equal(result.rows[0].sourceTime, "13:30 Europe/London");
  assert.equal(result.rows[0].instructions, "First line\nLong continued line");
  assert.equal(result.rows[0].subject, "Biology");
  assert.equal(result.rows[1].kind, "calendar-task");
  assert.equal(result.rows[1].dueDate, "2027-01-22");
  assert.equal(result.rows[2].sourceTime, "12:00 UTC");
  assert.ok(result.rows[0].externalId.startsWith("school-"));
  assert.ok(!result.rows[0].externalId.includes("@"));
  assert.ok(result.warnings.some(w => w.includes("start date")));
});
test("school ICS rejects incomplete files and invalid times, uses explicit event dates rather than DTEND", () => {
  assert.throws(() => parseSchoolIcs("BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:X\nEND:VCALENDAR", "Other school"), /mismatched/);
  const result = parseSchoolIcs("BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Bad time\nDTSTART:20270124T250000Z\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:All day\nDTSTART;VALUE=DATE:20270125\nDTEND;VALUE=DATE:20270126\nEND:VEVENT\nEND:VCALENDAR", "Other school");
  assert.equal(result.skippedCount, 1);
  assert.equal(result.rows[0].dueDate, "2027-01-25");
  assert.equal(result.rows[0].sourceTime, undefined);
});
test("school subject matching accepts a unique exact route or label, never guesses an ambiguous board", () => {
  const subjects = [
    {path:"/gcse/biology/aqa",name:"Biology",board:"AQA",level:"GCSE"},
    {path:"/a-level/biology/ocr-a",name:"Biology",board:"OCR",level:"A Level"},
  ];
  assert.equal(matchImportedSchoolSubject("Biology", subjects), undefined);
  assert.equal(matchImportedSchoolSubject("biology aqa", subjects), "/gcse/biology/aqa");
  assert.equal(matchImportedSchoolSubject("/a-level/biology/ocr-a", subjects), "/a-level/biology/ocr-a");
  assert.equal(matchImportedSchoolSubject("bio", subjects), undefined);
});
test("selected imports deduplicate re-imports and leave other owners and manually edited deadlines intact", () => {
  const map = new Map<string, string>();
  const storage = {
    getItem(key:string) { return map.get(key) ?? null; },
    setItem(key:string,value:string) { map.set(key,value); },
    removeItem(key:string) { map.delete(key); },
  };
  const rows = parseSchoolCsv("title,due_date,external_id\nBiology task,2027-01-21,1\nOther task,2027-01-23,2","Google Classroom").rows;
  let index = 0;
  const id = () => "test-assignment-" + (++index);
  const imported = importSchoolAssignments("school-test-one", [rows[0]], storage, 10000, id);
  assert.equal(imported.added, 1);
  assert.equal(readAssignments("school-test-one", storage).length, 1);
  assert.equal(readAssignments("school-test-two", storage).length, 0);
  const ids = readSchoolAssignmentExternalIds("school-test-one", storage);
  assert.equal(ids.length, 1);
  assert.equal(ids[0].externalId, rows[0].externalId);
  const second = importSchoolAssignments("school-test-one", [{...rows[0], dueDate:"2027-02-01"}], storage, 10001, id);
  assert.equal(second.added, 0);
  assert.equal(second.skipped, 1);
  assert.equal(readAssignments("school-test-one", storage)[0].dueDate, "2027-01-21");
});
test("iCalendar duplicate revisions choose the latest sequence and never resurrect cancelled schoolwork", () => {
  const result = parseSchoolIcs([
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT", "UID:a", "SEQUENCE:1", "SUMMARY:Old date", "DTSTART:20270101", "END:VEVENT",
    "BEGIN:VEVENT", "UID:a", "SEQUENCE:2", "SUMMARY:Revised date", "DTSTART:20270103", "END:VEVENT",
    "BEGIN:VEVENT", "UID:b", "SEQUENCE:3", "SUMMARY:Cancelled later", "DTSTART:20270102", "END:VEVENT",
    "BEGIN:VEVENT", "UID:b", "SEQUENCE:4", "STATUS:CANCELLED", "SUMMARY:Cancelled later", "DTSTART:20270102", "END:VEVENT",
    "END:VCALENDAR",
  ].join("\n"), "Other school");
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].title, "Revised date");
  assert.equal(result.rows[0].dueDate, "2027-01-03");
  assert.equal(result.duplicateCount, 2);
  assert.equal(result.skippedCount, 1);
});
test("known calendar timezone retains the exact timestamp and maps the date/time to the planner's local zone",()=>{
  const result=parseSchoolIcs(["BEGIN:VCALENDAR","BEGIN:VEVENT","UID:timed","SUMMARY:Summer deadline","DTSTART;TZID=Europe/London:20270601T230000","END:VEVENT","BEGIN:VTODO","UID:utc","SUMMARY:Midnight deadline","DUE:20270601T233000Z","END:VTODO","END:VCALENDAR"].join("\n"),"MyStudyLife","Europe/London");
  const rows=result.rows;
  assert.equal(rows[0].dueDate,"2027-06-01");assert.equal(rows[0].dueTime,"23:00");
  assert.equal(rows[0].dueAt,Date.parse("2027-06-01T22:00:00Z"));
  assert.equal(rows[0].deadlineMode,"instant");
  assert.equal(rows[1].dueDate,"2027-06-02");assert.equal(rows[1].dueTime,"00:30");
  assert.equal(rows[1].dueAt,Date.parse("2027-06-01T23:30:00Z"));
  assert.match(rows[1].sourceTime!,/UTC/);
});
test("floating times are local; unknown, ambiguous autumn and nonexistent spring timezone times need review",()=>{
  const rows=parseSchoolIcs(["BEGIN:VCALENDAR",
    "BEGIN:VEVENT","SUMMARY:Floating","DTSTART:20270101T133000","END:VEVENT",
    "BEGIN:VEVENT","SUMMARY:Unknown","DTSTART;TZID=Custom/School:20270101T133000","END:VEVENT",
    "BEGIN:VEVENT","SUMMARY:Autumn","DTSTART;TZID=Europe/London:20271031T013000","END:VEVENT",
    "BEGIN:VEVENT","SUMMARY:Spring","DTSTART;TZID=Europe/London:20270328T013000","END:VEVENT",
    "END:VCALENDAR"].join("\n"),"Other school","Europe/London").rows;
  assert.equal(rows[0].deadlineMode,"floating");assert.equal(rows[0].dueTime,"13:30");assert.equal(rows[0].dueAt,undefined);
  for(const row of rows.slice(1)){assert.equal(row.deadlineMode,"needs-review");assert.equal(row.dueAt,undefined);}
});
test("CSV deadlines preserve explicit offsets, floating clocks, date-only and second-precision instants",()=>{
  const result=parseSchoolCsv("title,due_at\nOffset deadline,2027-01-21T13:30:15+05:30","MyStudyLife","Europe/London");
  assert.equal(result.rows[0].dueAt,Date.parse("2027-01-21T08:00:15Z"));
  assert.equal(result.rows[0].dueDate,"2027-01-21");assert.equal(result.rows[0].dueTime,"08:00");
  const rows=parseSchoolCsv("title,due_date,due_time,time_zone\nLocal,2027-02-01,16:45,\nDate only,2027-02-01,,\nUnknown,2027-02-01,13:30,Custom/School","Other school","Europe/London").rows;
  assert.equal(rows[0].deadlineMode,"floating");assert.equal(rows[0].dueTime,"16:45");assert.equal(rows[0].dueAt,undefined);
  assert.equal(rows[1].deadlineMode,"date");assert.equal(rows[1].dueTime,undefined);
  assert.equal(rows[2].deadlineMode,"needs-review");
  const conflict=parseSchoolCsv("title,due_date,due_at\nBad,2027-02-01,2027-02-01T13:00Z","Other school");
  assert.equal(conflict.rows.length,0);assert.equal(conflict.skippedCount,1);
});
test("timed school imports retain the exact dueAt through assignment storage",()=>{
  const map=new Map<string,string>(),storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value);}};
  const row=parseSchoolCsv("title,due_at,external_id\nDeadline,2027-01-21T13:30:19Z,task","Other school","Europe/London").rows[0];
  const result=importSchoolAssignments("timed-owner",[row],storage,1000,()=>"imported-timed");
  assert.equal(result.added,1);
  const saved=readAssignments("timed-owner",storage)[0];
  assert.equal(saved.dueAt,row.dueAt);assert.equal(saved.dueTime,"13:30");
});
test("floating seconds need explicit local minute review and due_at requires a timezone",()=>{
  const i= parseSchoolIcs(["BEGIN:VCALENDAR","BEGIN:VEVENT","SUMMARY:Local seconds","DTSTART:20270121T133015","END:VEVENT","END:VCALENDAR"].join("\n"),"Other school","Europe/London").rows[0];
  assert.equal(i.deadlineMode,"needs-review");assert.equal(i.dueAt,undefined);assert.match(i.sourceTime!,/13:30:15/);
  const c=parseSchoolCsv("title,due_at\nUnspecified,2027-01-21T13:30:00","Other school","Europe/London");
  assert.equal(c.rows.length,0);assert.equal(c.skippedCount,1);
});
