/** Reads a typed line like “Chemistry papers fri 5pm 1h” into a study session. */

export type QuickAddResult = { title: string; date: string; time?: string; duration?: number; subjectKey?: string; assumptions?: string[] };

const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (date: string) => new Date(date + "T00:00:00Z");
const addDays = (date: string, n: number) => { const d = utc(date); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

function take(text: string, pattern: RegExp): [RegExpMatchArray | null, string] {
  const match = text.match(pattern);
  return match ? [match, (text.slice(0, match.index) + " " + text.slice((match.index ?? 0) + match[0].length)).replace(/\s+/g, " ").trim()] : [null, text];
}

function hour(h: number, minutes: number, meridiem?: string) {
  if(h>(meridiem?12:23)||(meridiem&&h===0))return;
  let value = h;
  if (meridiem) { value = h % 12; if (meridiem.startsWith("p")) value += 12; }
  return value < 24 && minutes < 60 ? pad(value) + ":" + pad(minutes) : undefined;
}

export function parseQuickAdd(input: string, today: string, subjects: readonly { key: string; label: string }[] = []): QuickAddResult | undefined {
  let text = input.replace(/\s+/g, " ").trim().slice(0, 160);
  if (!text) return undefined;
  let dateRead=false;
  const assumptions:string[]=[];
  let date = today, time: string | undefined, duration: number | undefined, m: RegExpMatchArray | null;

  // Length: “1h”, “1.5 hours”, “45m”, “for 30 mins”, “1h30”.
  [m, text] = take(text, /\b(?:for\s+)?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)(?:\s*(\d{1,2})\s*(?:m|min|mins)?)?\b/i);
  if (m) duration = Math.round(Number(m[1]) * 60 + Number(m[3] ?? 0));
  else {
    [m, text] = take(text, /\b(?:for\s+)?(\d{1,3})\s*(m|min|mins|minutes)\b/i);
    if (m) duration = Number(m[1]);
  }

  // Time range: “4-5pm”, “16:00-17:30”.
  [m, text] = take(text, /\b(?:at\s+|from\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (m) {
    const endMeridiem = m[6]?.toLowerCase(), startMeridiem = m[3]?.toLowerCase() ?? endMeridiem;
    const start = hour(Number(m[1]), Number(m[2] ?? 0), startMeridiem), end = hour(Number(m[4]), Number(m[5] ?? 0), endMeridiem);
    if (start && end) {
      time = start;
      const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
      const length = toMin(end) - toMin(start);
      if (length > 0) duration = length;
    }
  } else {
    // Single time: “5pm”, “at 17:30”, “noon”.
    [m, text] = take(text, /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
    if (m) time = m[3] ? hour(Number(m[1]), Number(m[2] ?? 0), m[3].toLowerCase()) : hour(Number(m[4]), Number(m[5]));
    else {
      [m, text] = take(text, /\b(noon|midday|tonight|this evening|after school|morning)\b/i);
      if (m) time = { noon: "12:00", midday: "12:00", tonight: "19:00", "this evening": "19:00", "after school": "16:00", morning: "09:00" }[m[1].toLowerCase()];
    }
  }

  // Day: “today”, “tomorrow”, “fri”, “next monday”, “in 3 days”, “12 Jan”, “12/1”.
  [m, text] = take(text, /\b(today|tod|tomorrow|tmrw|tmr)\b/i);
  if (m) { dateRead=true; date = /^tod/i.test(m[1]) ? today : addDays(today, 1); }
  else {
    [m, text] = take(text, /\b(?:on\s+)?(next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|urday|sday)?\b/i);
    if (m) {
      const target = days.findIndex(d => d.startsWith(m![2].toLowerCase().slice(0, 3)));
      dateRead=true;
      const weekday = utc(today).getUTCDay();
      // “next fri” is Friday of next week (weeks start on Monday); “fri” is the coming Friday, or today.
      date = m[1] ? addDays(today, 7 - ((weekday + 6) % 7) + ((target + 6) % 7)) : addDays(today, (target - weekday + 7) % 7);
    } else {
      [m, text] = take(text, /\bin\s+(\d{1,2})\s+days?\b/i);
      if (m) { dateRead=true; date = addDays(today, Number(m[1])); }
      else {
        [m, text] = take(text, /\b(?:on\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b|\b(?:on\s+)?(\d{1,2})\/(\d{1,2})\b/i);
        if (m) {
          const dayOfMonth = Number(m[1] ?? m[3]), month = m[2] ? months.indexOf(m[2].toLowerCase().slice(0, 3)) : Number(m[4]) - 1;
          if(m[3]&&Number(m[3])<=12&&Number(m[4])<=12)assumptions.push("Numeric dates use day/month.");
          const year = utc(today).getUTCFullYear();
          for (const y of [year, year + 1]) {
            const d = new Date(Date.UTC(y, month, dayOfMonth));
            if (d.getUTCMonth() === month && iso(d) >= today) { dateRead=true; date = iso(d); break; }
          }
        }
      }
    }
  }

  const title = text.replace(/\s+(?:on|at|for)$/i, "").trim();
  const lower = title.toLowerCase();
  if(/\b(?:\d{1,2}(?:am|pm)|\d{1,2}:\d{2}|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|tomorrow)\b/i.test(title)) assumptions.push("More than one possible day or time was entered. Check the preview.");
  const matches = [...subjects].sort((a, b) => b.label.length - a.label.length)
    .filter(s => { const name = s.label.toLowerCase().replace(/\s*\(.*\)$/, "").split(/ · | – | - /)[0].trim(); return name.length > 2 && lower.includes(name); });
  const normalize=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const qualified=matches.filter(s=>normalize(lower).includes(normalize(s.label)));
  const subject=matches.length===1?matches[0]:qualified.length===1?qualified[0]:undefined;
  if(matches.length>1&&!subject)assumptions.push("More than one subject matches. Select the exact course, or confirm No subject.");
  if(!dateRead)assumptions.push("No clear day: previewing today.");
  if(!time)assumptions.push("No clear time: previewing 16:00.");
  const exactDuration=duration!==undefined&&duration>=5&&duration<=480?duration:undefined;
  if(!exactDuration)assumptions.push("No usable duration: previewing 45 minutes.");
  return {title:(title||"Study session").slice(0,100),date,time,duration:exactDuration,subjectKey:subject?.key,...(assumptions.length&&{assumptions})};
}
