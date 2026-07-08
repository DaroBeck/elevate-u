export type Level =
  | "gcse"
  | "igcse"
  | "o-level"
  | "as-level"
  | "a-level"
  | "ib"
  | "ap"
  | "level-2"
  | "level-3";

export type ExamBoard = {
  code: string;
  name: string;
};

export const levelLabels: Record<Level, string> = {
  gcse: "GCSE",
  igcse: "IGCSE",
  "o-level": "Cambridge O Level",
  "as-level": "AS Level",
  "a-level": "A Level",
  ib: "IB",
  ap: "AP",
  "level-2": "Level 2",
  "level-3": "Level 3",
};

// Exam boards available per level. "Additional Maths" is offered on every
// level alongside the standard boards below.
export const examBoardsByLevel: Record<Level, ExamBoard[]> = {
  gcse: [
    { code: "aqa", name: "AQA" },
    { code: "edexcel", name: "Edexcel" },
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
    { code: "eduqas", name: "Eduqas" },
  ],
  igcse: [
    { code: "cambridge", name: "Cambridge" },
    { code: "edexcel", name: "Edexcel" },
  ],
  "o-level": [{ code: "cambridge", name: "Cambridge" }],
  "as-level": [
    { code: "aqa", name: "AQA" },
    { code: "edexcel", name: "Edexcel" },
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
    { code: "cambridge", name: "Cambridge" },
  ],
  "a-level": [
    { code: "aqa", name: "AQA" },
    { code: "edexcel", name: "Edexcel" },
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
    { code: "cambridge", name: "Cambridge" },
  ],
  ib: [{ code: "ib", name: "International Baccalaureate" }],
  ap: [{ code: "collegeboard", name: "College Board" }],
  "level-2": [
    { code: "aqa", name: "AQA" },
    { code: "wjec", name: "WJEC" },
  ],
  "level-3": [
    { code: "ocr", name: "OCR" },
    { code: "wjec", name: "WJEC" },
  ],
};

// Subjects offered under GCSE. Reused as the base list for the header's
// subject mega-dropdown across levels until per-level lists are refined.
export const gcseSubjects: string[] = [
  "Biology",
  "Chemistry",
  "Combined Science",
  "Computer Science",
  "English Language",
  "English Literature",
  "French",
  "Geography",
  "German",
  "History",
  "Latin",
  "Mathematics",
  "Physical Education",
  "Physics",
  "Religious Studies",
  "Statistics",
  "Ancient History",
  "Arabic",
  "Art and Design",
  "Astronomy",
  "Biblical Hebrew",
  "Built Environment",
  "Business",
  "Chinese",
  "Citizenship Studies",
  "Classical Civilisation",
  "Classical Greek",
  "Dance",
  "Design and Technology",
  "Digital Technology",
  "Drama",
  "Electronics",
  "Film Studies",
  "Food Preparation and Nutrition",
  "Geology",
  "Greek",
  "Gujarati",
  "Health and Social Care",
  "Hebrew (Modern)",
  "ICT",
  "Italian",
  "Japanese",
  "Media Studies",
  "Music",
  "Panjabi",
  "Persian",
  "Polish",
  "Psychology",
  "Russian",
  "Sociology",
  "Spanish",
  "Turkish",
  "Urdu",
  "Welsh Language",
  "Other Subjects",
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
