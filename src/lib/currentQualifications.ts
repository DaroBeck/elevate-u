import data from "./paperArchives/current-qualification-review.json";

type Document = { label: string; url: string };
type ActiveQualification = {
  level: string;
  subject: string;
  board: { code: string; name: string };
  docs: Document[];
  source: string;
  syllabusCode?: string;
};
type RetiredQualification = { route: string; source: string; reason: string };
type ReviewedSpecifications = { docs: Document[]; source: string };
type CourseNote = { text: string; source: string };

const notes: Partial<Record<string, CourseNote>> = {
  "ap/ap-networking/collegeboard": {
    text: "Limited school pilot in 2026–27. The course opens to all eligible schools in fall 2027; the first AP Exam is in May 2028.",
    source: "https://apcentral.collegeboard.org/courses/ap-networking",
  },
};

const review: {
  additions: ActiveQualification[];
  retired: RetiredQualification[];
  specifications: Partial<Record<string, ReviewedSpecifications>>;
  notes?: Partial<Record<string, CourseNote>>;
} = data;

export const currentQualificationAdditions: readonly ActiveQualification[] = review.additions;
export const retiredQualifications: readonly RetiredQualification[] = review.retired;
export const currentQualificationSpecifications = review.specifications;
const retiredRoutes = new Set(review.retired.map(entry => entry.route));

export function isRetiredQualification(level: string, slug: string, board: string): boolean {
  return retiredRoutes.has(`${level}/${slug}/${board}`);
}

export function getQualificationNote(level: string, slug: string, board: string): CourseNote | undefined {
  const route = `${level}/${slug}/${board}`;
  return review.notes?.[route] ?? notes[route];
}
