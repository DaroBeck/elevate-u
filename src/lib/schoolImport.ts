/** Browser-local, deliberately read-only parsing of school calendar snapshots
 * and assignment CSV files. The caller must explicitly select rows before
 * writing into the student's private Assignment tracker. No network or OAuth. */
import type { StudySubject } from "./studyWorkspace";
import { schoolDeadline, parseSchoolDateTime, localSchoolZone, validSchoolDate, type SchoolDeadline, type SchoolDeadlineMode } from "./schoolImportTime";
export { validSchoolDate } from "./schoolImportTime";

export const SCHOOL_IMPORT_MAX_BYTES = 2_000_000;
export const SCHOOL_IMPORT_MAX_ROWS = 500;
export const SCHOOL_IMPORT_SOURCES = [
  { id: "Google Classroom", name: "Google Classroom", detail: "Use a permitted class Google Calendar .ics export or a simple assignment CSV.", links: [
    { name: "Classroom calendar help", href: "https://support.google.com/edu/classroom/answer/6272985?hl=en-gb" },
    { name: "Google Calendar export", href: "https://support.google.com/calendar/answer/37111?hl=en" },
  ] },
  { id: "Microsoft Teams", name: "Microsoft Teams / Outlook", detail: "If assignment dates appear in your Outlook calendar, export a permitted .ics snapshot; otherwise make a CSV from your own assignment list.", links: [
    { name: "Teams assignment calendars", href: "https://support.microsoft.com/en-gb/education/assignments/create-an-assignment-in-microsoft-teams" },
    { name: "Outlook .ics export", href: "https://support.microsoft.com/en-us/outlook/export-an-outlook-calendar-to-google-calendar" },
  ] },
  { id: "MyStudyLife", name: "MyStudyLife", detail: "If your MyStudyLife account permits calendar mirroring, export an individual calendar snapshot from your Google or Apple Calendar. If you have a CSV export, map its fields to the ElevateU template; we don't assume proprietary column layouts.", links: [
    { name: "MyStudyLife calendar and export guidance", href: "https://mystudylife.com/faq/" },
    { name: "MyStudyLife CSV export information", href: "https://mystudylife.com/mystudylife-is-levelling-up/" },
  ] },
  { id: "Satchel One", name: "Satchel One", detail: "Account settings may offer a homework iCal feed. If you can obtain a local .ics file through your calendar app, import that; otherwise use the CSV template. Do not paste a private feed link here.", links: [
    { name: "Satchel One calendar feed help", href: "https://help.satchelone.com/en/articles/11065562-account-settings" },
    { name: "Satchel One timetable help (PDF download where permitted)", href: "https://help.satchelone.com/en/articles/11065803-timetable" },
  ] },
  { id: "Other school", name: "Other school / calendar", detail: "Import a local iCalendar file or use the simple CSV template, including manually copied deadlines where no export is available.", links: [] },
] as const;
export type SchoolImportSource = typeof SCHOOL_IMPORT_SOURCES[number]["id"];
export type SchoolImportKind = "csv" | "calendar-event" | "calendar-task";
export type SchoolImportRow = {
  externalId: string;
  source: SchoolImportSource;
  title: string;
  dueDate?: string;
  dueTime?: string;
  dueAt?: number;
  deadlineMode?: SchoolDeadlineMode;
  subject?: string;
  subjectPath?: string;
  instructions?: string;
  link?: string;
  estimateMinutes?: number;
  sourceTime?: string;
  kind: SchoolImportKind;
};
export type SchoolImportResult = {
  format: "csv" | "ics";
  rows: SchoolImportRow[];
  duplicateCount: number;
  skippedCount: number;
  warnings: string[];
};
export class SchoolImportError extends Error {}

function plain(value: string, max: number): string {
  return value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "").trim().slice(0, max);
}
function matchKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
export function schoolImportFingerprint(value: string): string {
  // Stable non-cryptographic identifier: do not persist raw calendar UIDs
  // (which occasionally contain personal email addresses).
  let a = 2166136261, b = 0x9e3779b9;
  for (let i = 0; i < value.length; i++) {
    const n = value.charCodeAt(i);
    a = Math.imul(a ^ n, 16777619);
    b = Math.imul(b ^ n, 0x85ebca6b);
  }
  return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}
function externalId(value: string): string {
  return "school-" + schoolImportFingerprint(value);
}
export function schoolImportKey(row: Pick<SchoolImportRow, "source" | "externalId">): string {
  return row.source + "::" + row.externalId;
}
function fallbackKey(title: string, date?: string, time?: string) {
  return [matchKey(title), date ?? "", time ?? ""].join("|");
}
export function schoolImportLink(value: string | undefined): string | undefined {
  if (!value || value.length > 1600 || /[\x00-\x20\x7f]/.test(value.trim())) return undefined;
  try {
    const u = new URL(value);
    // Never make credentials, data/file URLs or unusual schemes actionable.
    if (u.protocol !== "https:" || u.username || u.password) return undefined;
    return u.href;
  } catch { return undefined; }
}
export function matchImportedSchoolSubject(value: string | undefined, subjects: readonly StudySubject[]): string | undefined {
  if (!value?.trim()) return undefined;
  const v = matchKey(value);
  const matching = subjects.filter(subject =>
    [subject.path, subject.name, subject.name + " " + subject.board,
      subject.name + " " + subject.level + " " + subject.board,
      subject.name + " " + subject.board + " " + subject.level]
      .some(alias => matchKey(alias) === v));
  return matching.length === 1 ? matching[0].path : undefined;
}
function cleanEstimate(value: string | undefined): number | undefined {
  if (!value || !/^\d{1,4}$/.test(value.trim())) return undefined;
  const result = Number(value.trim());
  return Number.isInteger(result) && result > 0 && result <= 720 ? result : undefined;
}
function pushUnique(result: SchoolImportResult, seen: Set<string>, row: SchoolImportRow) {
  const key = schoolImportKey(row);
  if (seen.has(key)) {
    result.duplicateCount++;
    return;
  }
  seen.add(key);
  result.rows.push(row);
}
function initialResult(format: SchoolImportResult["format"]): SchoolImportResult {
  return { format, rows: [], duplicateCount: 0, skippedCount: 0, warnings: [] };
}
function warn(result: SchoolImportResult, message: string) {
  if (result.warnings.length < 15) result.warnings.push(message);
}

export function parseSchoolCsvRecords(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let row: string[] = [], field = "", inQuote = false, closedQuote = false;
  function endField() { row.push(field); field = ""; closedQuote = false; }
  function endRow() {
    endField();
    if (row.some(cell => cell.trim())) records.push(row);
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuote) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { inQuote = false; closedQuote = true; }
      else field += c;
    } else if (c === '"' && !field && !closedQuote) {
      inQuote = true;
    } else if (c === ",") {
      endField();
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else if (closedQuote && /[ \t]/.test(c)) {
      // Tolerate whitespace after a quoted value.
    } else if (c === '"' || closedQuote) {
      throw new SchoolImportError("The CSV has a malformed quoted field. Use double quotes around cells containing commas or a new line.");
    } else field += c;
  }
  if (inQuote) throw new SchoolImportError("A quoted CSV field has no closing quote. Check the file before importing.");
  if (field || row.length || closedQuote) endRow();
  return records;
}
const headerKey = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
export function parseSchoolCsv(input: string, source: SchoolImportSource, targetZone=localSchoolZone()): SchoolImportResult {
  const records = parseSchoolCsvRecords(input);
  if (!records.length) throw new SchoolImportError("The CSV is empty.");
  const headers = records[0].map(headerKey);
  const nonEmptyHeaders = headers.filter(Boolean);
  if (new Set(nonEmptyHeaders).size !== nonEmptyHeaders.length)
    throw new SchoolImportError("The CSV contains duplicate column names. Keep one column for each field.");
  const find = (aliases: string[]) => aliases.map(alias => headers.indexOf(alias)).find(i => i >= 0) ?? -1;
  const titleColumn = find(["title", "assignment", "assignmenttitle", "task", "name"]);
  // Standard Google Calendar CSV uses Subject for event title. Treat that as
  // a title only where Start Date is present and there's no dedicated title.
  const calendarStyle = titleColumn < 0 && headers.includes("subject") && headers.includes("startdate");
  const title = calendarStyle ? find(["subject"]) : titleColumn;
  if (title < 0) throw new SchoolImportError("This CSV needs a Title column (download the template for the supported headers).");
  const date = find(calendarStyle ? ["startdate"] : ["duedate", "deadline", "date", "due"]);
  const subject = calendarStyle ? -1 : find(["subject", "course", "subjectpath"]);
  const timeColumn=find(calendarStyle?["starttime"]:["duetime","time"]);
  const timezoneColumn=find(["timezone","duetimezone","tzid"]);
  const exactColumn=find(["dueat","duedatetime"]);
  const description = find(["instructions", "description", "notes", "details"]);
  const link = find(["link", "url", "submissionlink"]);
  const mins = find(["estimateminutes", "estimatedminutes", "minutes"]);
  const id = find(["externalid", "assignmentid", "id", "uid"]);
  const result = initialResult("csv"), seen = new Set<string>();
  let extra = 0;
  for (const [index, record] of records.slice(1).entries()) {
    if (result.rows.length >= SCHOOL_IMPORT_MAX_ROWS) { extra++; continue; }
    const cell = (i: number) => i >= 0 ? record[i]?.trim() ?? "" : "";
    const rowTitle = plain(cell(title), 160), rowDate = cell(date);
    if (!rowTitle) {
      result.skippedCount++; warn(result, "Row " + (index + 2) + ": no title.");
      continue;
    }
    let deadline:SchoolDeadline|undefined;
    const clock=cell(timeColumn),zone=cell(timezoneColumn),exact=cell(exactColumn);
    if(exact){
      if(rowDate||clock||zone){result.skippedCount++;warn(result,"Row "+(index+2)+": use due_at OR due_date/due_time/time_zone, not both.");continue;}
      if(!/(?:Z|[+-]\d{2}:\d{2})$/.test(exact)){result.skippedCount++;warn(result,"Row "+(index+2)+": due_at needs an explicit ISO timezone; use due_date and due_time for floating local deadlines.");continue;}
      deadline=parseSchoolDateTime(exact,targetZone);
    }else if(rowDate){
      deadline=validSchoolDate(rowDate)?schoolDeadline(rowDate,clock||undefined,zone||undefined,targetZone):
        !clock&&!zone?parseSchoolDateTime(rowDate,targetZone):undefined;
    }
    if((rowDate||clock||zone||exact)&&!deadline){
      result.skippedCount++;
      warn(result, "Row " + (index + 2) + ": due date or time is invalid or ambiguous. Use YYYY-MM-DD and HH:mm, or an ISO date-time with timezone.");
      continue;
    }
    if(deadline?.mode==="needs-review")warn(result,"Row "+(index+2)+": timezone needs explicit local date/time confirmation.");
    const rowLink = schoolImportLink(cell(link));
    const estimateMinutes = cleanEstimate(cell(mins));
    if (cell(link) && !rowLink) warn(result, "Row " + (index + 2) + ": non-HTTPS or invalid link omitted.");
    if (cell(mins) && !estimateMinutes) warn(result, "Row " + (index + 2) + ": estimate omitted (use a whole number from 1 to 720).");
    const dueDate=deadline?.date;
    const explicitId = plain(cell(id), 1000);
    pushUnique(result, seen, {
      externalId: externalId(explicitId ? "explicit|" + explicitId : "snapshot|" + fallbackKey(rowTitle, rowDate||exact||undefined,clock||deadline?.time)),
      source,
      title: rowTitle,
      dueDate,
      dueTime:deadline?.dueTime,dueAt:deadline?.dueAt,deadlineMode:deadline?.mode,sourceTime:deadline?.time,
      subject: plain(cell(subject), 210) || undefined,
      instructions: plain(cell(description), 8000) || undefined,
      link: rowLink,
      estimateMinutes,
      kind: calendarStyle ? "calendar-event" : "csv",
    });
  }
  if (extra) { result.skippedCount += extra; warn(result, "The preview is limited to 500 entries. Split a larger file into smaller snapshots."); }
  if (calendarStyle) warn(result, "Calendar-style CSV rows use Start Date as the suggested deadline. Review the date, and only select assignment entries.");
  return result;
}

export type IcsProperty = { name: string; parameters: string; value: string };
function icsProperty(line: string): IcsProperty | undefined {
  let quoted = false, colon = -1;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted;
    else if (!quoted && line[i] === ":") { colon = i; break; }
  }
  if (colon < 0) return;
  const head = line.slice(0, colon), semi = head.indexOf(";");
  return { name: (semi < 0 ? head : head.slice(0, semi)).toUpperCase(), parameters: semi < 0 ? "" : head.slice(semi + 1), value: line.slice(colon + 1) };
}
export function unescapeSchoolIcs(value: string): string {
  return value.replace(/\\([nN,;\\])/g, (_m, char: string) => char.toLowerCase() === "n" ? "\n" : char);
}
export function schoolIcsDate(property: IcsProperty | undefined,targetZone=localSchoolZone()): SchoolDeadline|undefined {
  if(!property)return;
  const match=/^(20\d{2})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(property.value.trim());
  if(!match)return;
  const date=match[1]+"-"+match[2]+"-"+match[3];
  if(!match[4])return schoolDeadline(date,undefined,undefined,targetZone);
  const tzid=/(?:^|;)TZID=(?:"([^"]+)"|([^;]+))/i.exec(property.parameters);
  const zone=match[7]?"UTC":tzid?plain(tzid[1]??tzid[2],100):undefined;
  return schoolDeadline(date,match[4]+":"+match[5]+(match[6]?":"+match[6]:""),zone,targetZone);
}
export function schoolCalendarComponents(input: string): { kind: "calendar-task" | "calendar-event"; props: IcsProperty[] }[] {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n|\r/g, "\n").replace(/\n[ \t]/g, "");
  const result: { kind: "calendar-task" | "calendar-event"; props: IcsProperty[] }[] = [];
  const stack: string[] = [];
  let current: typeof result[number] | undefined, componentDepth = 0, complete = false;
  for (const raw of text.split("\n")) {
    const p = icsProperty(raw);
    if (!p) continue;
    const token = p.value.trim().toUpperCase();
    if (p.name === "BEGIN") {
      stack.push(token);
      if (stack.length === 2 && stack[0] === "VCALENDAR" && (token === "VEVENT" || token === "VTODO")) {
        current = { kind: token === "VEVENT" ? "calendar-event" : "calendar-task", props: [] };
        componentDepth = stack.length;
      }
    } else if (p.name === "END") {
      if (stack[stack.length - 1] !== token) throw new SchoolImportError("The iCalendar file has an unclosed or mismatched event.");
      if (current && stack.length === componentDepth && (token === "VEVENT" || token === "VTODO")) { result.push(current); current = undefined; }
      stack.pop();
      if (token === "VCALENDAR" && !stack.length) complete = true;
    } else if (current && stack.length === componentDepth) current.props.push(p);
  }
  if (stack.length || !complete) throw new SchoolImportError("That file is not a complete iCalendar (.ics) snapshot.");
  return result;
}
type CalendarRecord = ReturnType<typeof schoolCalendarComponents>[number];
function calendarIdentity(record: CalendarRecord): string | undefined {
  const uid = record.props.find(p => p.name === "UID");
  if (!uid?.value.trim()) return undefined;
  const recurrence = record.props.find(p => p.name === "RECURRENCE-ID");
  return [record.kind, unescapeSchoolIcs(uid.value).trim(), recurrence ? recurrence.parameters + ":" + recurrence.value.trim() : ""].join("\u0000");
}
function laterCalendarRevision(candidate: CalendarRecord, previous: CalendarRecord) {
  const prop = (record: CalendarRecord, name: string) => record.props.find(p => p.name === name)?.value.trim() || "";
  const sequence = (record: CalendarRecord) => /^\d{1,10}$/.test(prop(record, "SEQUENCE")) ? Number(prop(record, "SEQUENCE")) : 0;
  const compareSequence = sequence(candidate) - sequence(previous);
  if (compareSequence !== 0) return compareSequence > 0;
  const revisionTime = (record: CalendarRecord) => {
    const stamp = prop(record, "LAST-MODIFIED") || prop(record, "DTSTAMP");
    return /^\d{8}T\d{6}Z$/.test(stamp) ? stamp : "";
  };
  const candidateTime = revisionTime(candidate), previousTime = revisionTime(previous);
  if (candidateTime !== previousTime) return candidateTime > previousTime;
  // When the exporter supplied two otherwise indistinguishable revisions,
  // do not revive an explicitly cancelled or already completed assignment.
  return ["CANCELLED", "COMPLETED"].includes(prop(candidate, "STATUS").toUpperCase()) &&
    !["CANCELLED", "COMPLETED"].includes(prop(previous, "STATUS").toUpperCase());
}
export function latestSchoolCalendarRecords(input:string) {
  let duplicates=0;
  const unique: CalendarRecord[] = [], indexed = new Map<string, number>();
  for (const record of schoolCalendarComponents(input)) {
    const identity = calendarIdentity(record);
    if (!identity || !indexed.has(identity)) {
      if (identity) indexed.set(identity, unique.length);
      unique.push(record);
    } else {
      duplicates++;
      const previousIndex = indexed.get(identity)!;
      if (laterCalendarRevision(record, unique[previousIndex])) unique[previousIndex] = record;
    }
  }
  return {records:unique,duplicates};
}
export function parseSchoolIcs(input:string,source:SchoolImportSource,targetZone=localSchoolZone()):SchoolImportResult {
  const result=initialResult("ics"),seen=new Set<string>();
  const latest=latestSchoolCalendarRecords(input);result.duplicateCount=latest.duplicates;
  let recurrenceCount = 0, inactiveCount = 0, extra = 0;
  for (const [index, record] of latest.records.entries()) {
    if (result.rows.length >= SCHOOL_IMPORT_MAX_ROWS) { extra++; continue; }
    const prop = (name: string) => record.props.find(p => p.name === name);
    const field = (name: string) => unescapeSchoolIcs(prop(name)?.value || "");
    const status = field("STATUS").trim().toUpperCase(), recurrence = prop("RECURRENCE-ID");
    if (status === "CANCELLED" || status === "COMPLETED" || prop("COMPLETED") || (record.kind === "calendar-task" && field("PERCENT-COMPLETE").trim() === "100")) {
      result.skippedCount++; inactiveCount++;
      continue;
    }
    // A recurring calendar master is not a single homework deadline. Skip
    // it, but keep explicit detached occurrences with their own dates.
    if ((prop("RRULE") || prop("RDATE") || prop("EXRULE")) && !recurrence) {
      result.skippedCount++; recurrenceCount++;
      continue;
    }
    const title = plain(field("SUMMARY"), 160);
    if (!title) { result.skippedCount++; warn(result, "Calendar entry " + (index + 1) + ": no title."); continue; }
    const dateProp = record.kind === "calendar-task" ? prop("DUE") : prop("DTSTART");
    const parsed = schoolIcsDate(dateProp,targetZone);
    if ((dateProp && !parsed) || (record.kind === "calendar-event" && !parsed)) {
      result.skippedCount++; warn(result, "Calendar entry " + (index + 1) + ": invalid or missing start/due date."); continue;
    }
    const dueDate = parsed?.date, sourceTime = parsed?.time;
    const uid = plain(field("UID"), 1000);
    const instance = recurrence ? "|" + recurrence.parameters + ":" + recurrence.value : "";
    const link = schoolImportLink(field("URL").trim());
    if (field("URL").trim() && !link) warn(result, "Calendar entry " + (index + 1) + ": non-HTTPS or invalid link omitted.");
    const instructions = plain(field("DESCRIPTION"), 8000) || undefined;
    pushUnique(result, seen, {
      externalId: externalId(uid ? "uid|" + uid + instance : "snapshot|" + fallbackKey(title, dateProp?.value, sourceTime)),
      source,
      title,
      dueDate,
      dueTime:parsed?.dueTime,dueAt:parsed?.dueAt,deadlineMode:parsed?.mode,
      subject: plain(field("CATEGORIES"), 210) || undefined,
      instructions,
      link,
      sourceTime,
      kind: record.kind,
    });
  }
  if (recurrenceCount) warn(result, recurrenceCount + " repeating calendar series skipped. Export individual one-off dates or use the CSV template for those deadlines.");
  if (inactiveCount) warn(result, inactiveCount + " cancelled or completed calendar entries skipped.");
  if (extra) { result.skippedCount += extra; warn(result, "The preview is limited to 500 entries. Split a larger file into smaller snapshots."); }
  if (result.rows.some(row => row.kind === "calendar-event"))
    warn(result, "Calendar events use their start date as the suggested deadline, not their end date. Check that each selected event is actually schoolwork.");
  if (result.rows.some(row => row.sourceTime))
    warn(result, "Timed entries show the source time and the mapped deadline on this device. Known timezone instants are preserved; floating times remain local.");
  if(result.rows.some(row=>row.deadlineMode==="needs-review"))warn(result,"Unrecognised or ambiguous calendar timezones must be confirmed before import; no UTC assumption is made.");
  return result;
}

export function parseSchoolImport(input: string, source: SchoolImportSource, fileName?: string,targetZone=localSchoolZone()): SchoolImportResult {
  if (!SCHOOL_IMPORT_SOURCES.some(s => s.id === source)) throw new SchoolImportError("Choose the school source first.");
  if (new TextEncoder().encode(input).byteLength > SCHOOL_IMPORT_MAX_BYTES) throw new SchoolImportError("This snapshot exceeds 2 MB. Export a shorter date range or split your CSV.");
  const body = input.trim();
  if (!body) throw new SchoolImportError("Choose a calendar or CSV file, or paste its contents.");
  if (/\.ics$/i.test(fileName || "") || (!/\.csv$/i.test(fileName || "") && /^(?:\uFEFF)?BEGIN:VCALENDAR/i.test(body)))
    return parseSchoolIcs(body, source,targetZone);
  return parseSchoolCsv(body, source,targetZone);
}
export const SCHOOL_IMPORT_CSV_TEMPLATE =
  "title,due_date,due_time,time_zone,subject,instructions,link,estimate_minutes,external_id\r\n" +
  "Example assignment,2027-01-21,15:30,Europe/London,Biology,Replace this example with your own homework,,30,example-1\r\n";
