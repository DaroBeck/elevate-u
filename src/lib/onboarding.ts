// Onboarding subject-picker config. A student studies within ONE track (a
// level or level-pair) — we don't allow mixing across tracks (e.g. GCSE with
// A-Level); anyone who needs that is pointed at support. Each track has a total
// subject cap counted across its levels.
import {
  allSubjectsForLevel,
  level2MenuSubjects,
  level3MenuSubjects,
  OTHER_SUBJECTS_LABEL,
  slugify,
  type Level,
} from "@/lib/subjects";

import { SUBJECT_CHANGE_COOLDOWN_MS } from "./subjectLimits";

export type TrackId = "gcse-igcse" | "as-a" | "ib" | "ap" | "scotland";

export type Track = {
  id: TrackId;
  label: string;
  blurb: string;
  levels: Level[];
  limit: number;
  // Subject names surfaced first (before searching). Must match real names in
  // the levels' subject lists; any that don't exist are silently ignored.
  popular: string[];
};

export const TRACKS: Track[] = [
  {
    id: "gcse-igcse",
    label: "GCSE & IGCSE",
    blurb: "Pick up to 12 subjects across GCSE and IGCSE.",
    levels: ["gcse", "igcse"],
    limit: 12,
    popular: [
      "Mathematics",
      "Biology",
      "Chemistry",
      "Physics",
      "Combined Science",
      "English Language",
      "English Literature",
      "Computer Science",
      "Geography",
      "History",
      "Business",
      "French",
    ],
  },
  {
    id: "as-a",
    label: "AS & A Level",
    blurb: "Pick up to 5 subjects across AS and A Level.",
    levels: ["as-level", "a-level"],
    limit: 5,
    popular: [
      "Mathematics",
      "Biology",
      "Chemistry",
      "Physics",
      "Further Mathematics",
      "Economics",
      "Psychology",
      "Computer Science",
      "English Literature",
      "History",
    ],
  },
  {
    id: "ib",
    label: "IB Diploma",
    blurb: "Pick up to 6 subjects.",
    levels: ["ib"],
    limit: 6,
    popular: [
      "Mathematics: Analysis and Approaches",
      "Biology",
      "Chemistry",
      "Physics",
      "Economics",
      "History",
      "Psychology",
      "Language A: Literature",
    ],
  },
  {
    id: "ap",
    label: "AP",
    blurb: "Pick up to 15 AP subjects.",
    levels: ["ap"],
    limit: 15,
    popular: [
      "AP Calculus AB",
      "AP Calculus BC",
      "AP Biology",
      "AP Chemistry",
      "AP Physics 1: Algebra-Based",
      "AP Computer Science A",
      "AP Psychology",
      "AP Statistics",
      "AP English Language and Composition",
      "AP Microeconomics",
      "AP Macroeconomics",
      "AP United States History",
    ],
  },
  {
    id: "scotland",
    label: "National 5, Higher & Advanced Higher",
    blurb: "Pick up to 10 SQA courses across National 5, Higher and Advanced Higher.",
    levels: ["national-5", "higher", "advanced-higher"],
    limit: 10,
    popular: [
      "Mathematics",
      "English",
      "Biology",
      "Chemistry",
      "Physics",
      "Human Biology",
      "Applications of Mathematics",
      "Computing Science",
      "Geography",
      "History",
      "Modern Studies",
      "Business Management",
    ],
  },
];

export type SelectedSubject = {
  level: Level;
  subject: string; // slug
  subjectName: string;
  board: string; // board / SL-HL / collegeboard code
  boardName: string;
};

export function trackById(id: string): Track | undefined {
  return TRACKS.find((t) => t.id === id);
}

export function trackForLevels(levels: Level[]): Track | undefined {
  if (levels.length === 0) return undefined;
  return TRACKS.find((t) => levels.every((l) => t.levels.includes(l)));
}

// A subject option within a track: a subject name plus the track levels that
// actually offer it (so the picker can offer the right level choice).
export type SubjectOption = { name: string; levels: Level[] };

// The "Other" bucket = the header OTHER menu's Level 2 / Level 3 qualifications
// (AQA Further Maths, WJEC Additional Maths, OCR FSMQ Additional Maths). These
// can be added on top of ANY main stage, up to OTHER_SUBJECT_LIMIT — Level 2/3
// are their own levels, so a selection's level tells us which bucket it's in.
export const OTHER_SUBJECT_LIMIT = 3;
const OTHER_LEVELS: Level[] = ["level-2", "level-3"];

export function isOtherLevel(level: string): boolean {
  return (OTHER_LEVELS as string[]).includes(level);
}

export function otherSubjectOptions(): SubjectOption[] {
  const byName = new Map<string, Level[]>();
  const sources: [Level, { subject: string }[]][] = [
    ["level-2", level2MenuSubjects],
    ["level-3", level3MenuSubjects],
  ];
  for (const [level, list] of sources) {
    for (const entry of list) {
      const arr = byName.get(entry.subject) ?? [];
      arr.push(level);
      byName.set(entry.subject, arr);
    }
  }
  return [...byName.entries()]
    .map(([name, levels]) => ({ name, levels }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function subjectOptionsForTrack(track: Track): SubjectOption[] {
  const byName = new Map<string, Level[]>();
  for (const level of track.levels) {
    for (const name of allSubjectsForLevel(level)) {
      if (name === OTHER_SUBJECTS_LABEL) continue;
      const arr = byName.get(name) ?? [];
      arr.push(level);
      byName.set(name, arr);
    }
  }
  return [...byName.entries()]
    .map(([name, levels]) => ({ name, levels }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function selectionKey(s: {
  level: string;
  subject: string;
  board: string;
}): string {
  return `${s.level}/${s.subject}/${s.board}`;
}

// The account cooldown uses the same seven-day interval as My Desk.
export function subjectChangeStatus(updatedAt?: number): {
  locked: boolean;
  nextChangeAt: number | null;
} {
  if (typeof updatedAt !== "number" || updatedAt <= 0) {
    return { locked: false, nextChangeAt: null };
  }
  const nextChangeAt = updatedAt + SUBJECT_CHANGE_COOLDOWN_MS;
  return { locked: Date.now() < nextChangeAt, nextChangeAt };
}

export function selectionsChanged(
  a: SelectedSubject[],
  b: SelectedSubject[],
): boolean {
  const ka = new Set(a.map(selectionKey));
  const kb = new Set(b.map(selectionKey));
  if (ka.size !== kb.size) return true;
  for (const k of ka) if (!kb.has(k)) return true;
  return false;
}

export function parseSelections(value: unknown): SelectedSubject[] {
  if (!Array.isArray(value)) return [];
  const out: SelectedSubject[] = [];
  for (const v of value) {
    if (
      v &&
      typeof v.level === "string" &&
      typeof v.subjectName === "string" &&
      typeof v.board === "string"
    ) {
      out.push({
        level: v.level,
        subject: typeof v.subject === "string" ? v.subject : slugify(v.subjectName),
        subjectName: v.subjectName,
        board: v.board,
        boardName: typeof v.boardName === "string" ? v.boardName : v.board,
      });
    }
  }
  return out;
}
