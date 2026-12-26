import { mergeRunway, nominalBoardTime } from "./examRunway";

export type TimetableEntry = ReturnType<typeof mergeRunway>[number];
const encoder = new TextEncoder();
export function formatStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function timetableStart({ exam, official }: TimetableEntry) {
  if (exam.time) return { time: exam.time, published: false };
  if (official && exam.date === official.date && !official.sessionLabel) return { time: nominalBoardTime(official), published: true };
  return { time: undefined, published: false };
}

export function instantInZone(date: string, time: string, timeZone: string) {
  const wall = +new Date(`${date}T${time}:00Z`);
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone, timeZoneName: "longOffset", hour: "numeric",
  });
  // Sample both sides of a clock change. When a local time repeats, choose its
  // first occurrence; when it does not exist, leave the event as date-only.
  const result = [-86_400_000, 0, 86_400_000].flatMap(delta => {
    const offset = (at: number) => {
      const name = format.formatToParts(at).find(part => part.type === "timeZoneName")?.value;
      const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(name ?? "");
      return match ? (match[1] === "-" ? -1 : 1) * (60 * Number(match[2]) + Number(match[3])) * 60_000 : 0;
    };
    const instant = wall - offset(wall + delta);
    return instant + offset(instant) === wall ? [instant] : [];
  });
  return result.length ? new Date(Math.min(...result)) : undefined;
}

export function escapeText(value: string) {
  // iCalendar TEXT fields disallow ASCII control characters other than tabs/newlines.
  return value.replace(/\\/g, "\\\\").replace(/\r\n|[\r\n]/g, "\\n").replace(/[;,]/g, "\\$&").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

export function foldLine(line: string) {
  let folded = "", size = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (size + bytes > 75) {
      folded += "\r\n ";
      size = 1;
    }
    folded += character;
    size += bytes;
  }
  return folded;
}

export function exportExamCalendar(entries: readonly TimetableEntry[], localZone: string, now = new Date(), boardDatesOnly = false) {
  const stamp = formatStamp(now);
  const events = entries.flatMap(entry => {
    const { exam } = entry;
    const { time, published } = timetableStart(entry);
    const useBoardDate=boardDatesOnly&&Boolean(entry.official);
    const date=useBoardDate?entry.official!.date:exam.date;
    const instant = !useBoardDate && time && instantInZone(date,time,published?"Europe/London":localZone);
    const summary = escapeText(useBoardDate?entry.official!.title:exam.title);
    const details = useBoardDate ? "Official board exam date. Check with your school or exam centre for your start time." : published
      ? `Published UK start: ${time}. Confirm the actual start with your school or exam centre.`
      : instant ? "Start time you entered in ElevateU." : "No confirmed start time. Check with your school or exam centre.";
    return [
      "BEGIN:VEVENT",
      `UID:${useBoardDate?entry.official!.id:exam.id}@elevate-u-one.vercel.app`,
      `DTSTAMP:${stamp}`,
      instant ? `DTSTART:${formatStamp(instant)}` : `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${escapeText(details)}`,
      // These are timetable reminders, not busy blocks of unverified length.
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ];
  });
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ElevateU//Exam Runway//EN",
    "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR",
  ].map(foldLine).join("\r\n") + "\r\n";
}
