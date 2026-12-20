// SQA courses offered at National 5, Higher and Advanced Higher, grouped for
// the header menu and the level pages. Every course is examined by SQA, so the
// board slot is always "sqa".

export type ScottishLevel = "national-5" | "higher" | "advanced-higher";

export const SCOTTISH_LEVELS: readonly ScottishLevel[] = ["national-5", "higher", "advanced-higher"];

// The board slot keeps the familiar "sqa" code in URLs.
export const sqaBoard = { code: "sqa", name: "Qualifications Scotland" } as const;

const N5: ScottishLevel = "national-5";
const H: ScottishLevel = "higher";
const AH: ScottishLevel = "advanced-higher";

type SqaCourse = { name: string; levels: readonly ScottishLevel[] };

// Checked against the awarding body's National Qualifications subject pages and
// course specifications for session 2026–27. Qualifications Scotland replaced SQA
// on 1 February 2026; the courses, codes and sqa.org.uk documents carry over.
export const sqaCourseCategories: { name: string; courses: SqaCourse[] }[] = [
  {
    name: "Sciences",
    courses: [
      { name: "Biology", levels: [N5, H, AH] },
      { name: "Chemistry", levels: [N5, H, AH] },
      { name: "Environmental Science", levels: [N5, H] },
      { name: "Human Biology", levels: [H] },
      { name: "Physics", levels: [N5, H, AH] },
    ],
  },
  {
    name: "Mathematics",
    courses: [
      { name: "Applications of Mathematics", levels: [N5, H] },
      { name: "Mathematics", levels: [N5, H, AH] },
      { name: "Mathematics of Mechanics", levels: [AH] },
      { name: "Statistics", levels: [AH] },
    ],
  },
  {
    name: "Technologies",
    courses: [
      { name: "Administration and IT", levels: [N5, H] },
      { name: "Computing Science", levels: [N5, H, AH] },
      { name: "Design and Manufacture", levels: [N5, H, AH] },
      { name: "Electronics", levels: [N5] },
      { name: "Engineering Science", levels: [N5, H, AH] },
      { name: "Fashion and Textile Technology", levels: [N5, H] },
      { name: "Graphic Communication", levels: [N5, H, AH] },
      { name: "Practical Metalworking", levels: [N5] },
      { name: "Practical Woodworking", levels: [N5] },
    ],
  },
  {
    name: "Business",
    courses: [
      { name: "Accounting", levels: [N5, H, AH] },
      { name: "Business Management", levels: [N5, H, AH] },
      { name: "Economics", levels: [N5, H, AH] },
    ],
  },
  {
    name: "English and Languages",
    courses: [
      { name: "Cantonese", levels: [N5, H, AH] },
      { name: "English", levels: [N5, H, AH] },
      { name: "ESOL", levels: [N5, H] },
      { name: "French", levels: [N5, H, AH] },
      { name: "Gaelic (Learners)", levels: [N5, H, AH] },
      { name: "Gàidhlig", levels: [N5, H, AH] },
      { name: "German", levels: [N5, H, AH] },
      { name: "Italian", levels: [N5, H, AH] },
      { name: "Latin", levels: [N5, H, AH] },
      { name: "Mandarin (Simplified)", levels: [N5, H, AH] },
      { name: "Mandarin (Traditional)", levels: [N5, H, AH] },
      { name: "Spanish", levels: [N5, H, AH] },
      { name: "Urdu", levels: [N5, H] },
    ],
  },
  {
    name: "Social Subjects",
    courses: [
      { name: "Classical Studies", levels: [N5, H, AH] },
      { name: "Geography", levels: [N5, H, AH] },
      { name: "History", levels: [N5, H, AH] },
      { name: "Modern Studies", levels: [N5, H, AH] },
      { name: "Philosophy", levels: [N5, H] },
      { name: "Politics", levels: [H] },
      { name: "Psychology", levels: [N5, H] },
      { name: "Religious, Moral and Philosophical Studies", levels: [N5, H, AH] },
      { name: "Sociology", levels: [N5, H] },
    ],
  },
  {
    name: "Expressive Arts",
    courses: [
      { name: "Art and Design", levels: [N5, H] },
      { name: "Art and Design (Design)", levels: [AH] },
      { name: "Art and Design (Expressive)", levels: [AH] },
      { name: "Dance", levels: [N5, H] },
      { name: "Drama", levels: [N5, H, AH] },
      { name: "Media", levels: [N5, H] },
      { name: "Music", levels: [N5, H, AH] },
      { name: "Music Technology", levels: [N5, H, AH] },
      { name: "Photography", levels: [H] },
    ],
  },
  {
    name: "Health, Food and Care",
    courses: [
      { name: "Care", levels: [N5, H] },
      { name: "Childcare and Development", levels: [H] },
      { name: "Health and Food Technology", levels: [N5, H, AH] },
      { name: "Physical Education", levels: [N5, H, AH] },
      { name: "Practical Cake Craft", levels: [N5] },
      { name: "Practical Cookery", levels: [N5] },
    ],
  },
];

export function isScottishLevel(level: string): level is ScottishLevel {
  return (SCOTTISH_LEVELS as readonly string[]).includes(level);
}

// The level's courses, grouped by category (empty categories dropped).
export function sqaCategoriesFor(level: ScottishLevel): { name: string; subjects: string[] }[] {
  return sqaCourseCategories
    .map(category => ({
      name: category.name,
      subjects: category.courses.filter(course => course.levels.includes(level)).map(course => course.name),
    }))
    .filter(category => category.subjects.length > 0);
}

export function sqaSubjectsFor(level: ScottishLevel): string[] {
  return sqaCategoriesFor(level).flatMap(category => category.subjects).sort((a, b) => a.localeCompare(b));
}
