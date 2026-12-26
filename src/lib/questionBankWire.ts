import type { BankQuestionImages, BankQuestionRef } from "@/lib/questionBankIndex";

// Each bank arrives complete, so filtering, counts, guest tasters and paper-building
// can all use exactly the same rows. Send paper metadata once and row field names
// once, rather than repeating JSON property names thousands of times. In particular,
// page numbers belong to an individual part, not its shared source paper.
const SHARED = [
  "paperId", "paperCode", "year", "sitting", "tier", "qualLevel", "paperLabel", "paperTitle", "boardName",
  "subjectName", "legacySpec", "era", "examinerPdf", "questionPdf", "schemePdf",
] as const;

type SharedKey = (typeof SHARED)[number];
type Shared = Pick<BankQuestionRef, SharedKey> & { imageBase?: string };
type Row = Omit<BankQuestionRef, SharedKey | "preview" | "images"> & {
  /** Left out when it is the same as the title. */
  preview?: string;
  images?: Omit<BankQuestionImages, "base">;
};

// A row contains a shared source index, a presence mask and the values of its
// present columns in column order. Thirty bits per mask word leave the sign bit
// untouched and allow additional fields without silently losing any metadata.
const MASK_BITS = 30;
type WireRow = [shared: number, mask: number[], ...values: unknown[]];
export type PackedQuestionRefs = { shared: Shared[]; columns: (keyof Row)[]; rows: WireRow[] };

export function packQuestionRefs(refs: readonly BankQuestionRef[]): PackedQuestionRefs {
  const shared: Shared[] = [];
  const seen = new Map<string, number>();
  const columns: (keyof Row)[] = [];
  const columnSet = new Set<string>();
  const sourceRows = refs.map((ref): [number, Record<string, unknown>] => {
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
    const key = JSON.stringify(common);
    let at = seen.get(key);
    if (at === undefined) {
      at = shared.push(common as Shared) - 1;
      seen.set(key, at);
    }
    for (const field of Object.keys(row)) {
      if (row[field] === undefined || columnSet.has(field)) continue;
      columnSet.add(field);
      columns.push(field as keyof Row);
    }
    return [at, row];
  });
  const rows = sourceRows.map(([at, row]): WireRow => {
    const mask = Array<number>(Math.ceil(columns.length / MASK_BITS)).fill(0);
    const values: unknown[] = [];
    columns.forEach((column, i) => {
      const value = row[column];
      if (value === undefined) return;
      mask[Math.floor(i / MASK_BITS)] |= 1 << (i % MASK_BITS);
      values.push(value);
    });
    return [at, mask, ...values];
  });
  return { shared, columns, rows };
}

export function unpackQuestionRefs({ shared, columns, rows }: PackedQuestionRefs): BankQuestionRef[] {
  return rows.map(([at, mask, ...values]) => {
    const { imageBase, ...common } = shared[at];
    let position = 0;
    const row: Record<string, unknown> = {};
    columns.forEach((column, i) => {
      if (mask[Math.floor(i / MASK_BITS)] & (1 << (i % MASK_BITS))) row[column] = values[position++];
    });
    const { images, preview, ...rest } = row as Row;
    return { ...common, ...rest, preview: preview === undefined ? rest.title : preview, ...(images ? { images: { base: imageBase ?? "", ...images } } : {}) };
  });
}
