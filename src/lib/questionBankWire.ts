import type { BankQuestionImages, BankQuestionRef } from "@/lib/questionBankIndex";

// The question bank filters in the browser, so the page sends it every record. Every part of
// a paper repeats the same titles, links and image address: here they are sent once.
const SHARED = [
  "paperId", "paperCode", "year", "sitting", "tier", "qualLevel", "paperLabel", "paperTitle", "boardName",
  "subjectName", "legacySpec", "era", "examinerPdf", "questionPage", "contextPage", "schemePage", "questionPdf", "schemePdf",
] as const;

type SharedKey = (typeof SHARED)[number];
type Shared = Pick<BankQuestionRef, SharedKey> & { imageBase?: string };
type Row = Omit<BankQuestionRef, SharedKey | "preview" | "images"> & {
  /** Left out when it is the same as the title. */
  preview?: string;
  images?: Omit<BankQuestionImages, "base">;
};

export type PackedQuestionRefs = { shared: Shared[]; rows: [number, Row][] };

export function packQuestionRefs(refs: readonly BankQuestionRef[]): PackedQuestionRefs {
  const shared: Shared[] = [];
  const seen = new Map<string, number>();
  const rows = refs.map((ref): [number, Row] => {
    const row: Record<string, unknown> = { ...ref };
    const common: Record<string, unknown> = {};
    for (const key of SHARED) {
      if (row[key] !== undefined) common[key] = row[key];
      delete row[key];
    }
    if (ref.images) {
      const { base, ...images } = ref.images;
      common.imageBase = base;
      row.images = images;
    }
    if (ref.preview === ref.title) delete row.preview;
    const id = JSON.stringify(common);
    let at = seen.get(id);
    if (at === undefined) {
      at = shared.push(common as Shared) - 1;
      seen.set(id, at);
    }
    return [at, row as Row];
  });
  return { shared, rows };
}

export function unpackQuestionRefs({ shared, rows }: PackedQuestionRefs): BankQuestionRef[] {
  return rows.map(([at, row]) => {
    const { imageBase, ...common } = shared[at];
    const { images, preview = row.title, ...rest } = row;
    return { ...common, ...rest, preview, ...(images ? { images: { base: imageBase ?? "", ...images } } : {}) };
  });
}
