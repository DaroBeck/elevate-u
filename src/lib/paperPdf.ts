// Builds a practice paper as a real A4 PDF in the browser, from the question
// bank's crops: a "standard" layout (questions flowing down the page) or an
// "exam" layout (a cover page, each question on a new page). Both end with
// the mark scheme when asked for.
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { BankImage, BankQuestionRef } from "./questionBankIndex";
import { localQuestionBankCrop } from "./questionBankCropUrl";
import { duration } from "./questionBankPaper";

/** The copyright line's holder for a board's questions. */
export function copyrightHolder(board?: string) {
  if (!board) return undefined;
  return /edexcel|pearson/i.test(board) ? "Pearson Education Ltd" : board;
}

export type PaperStyle = "standard" | "exam";
export type PaperPdfOptions = {
  title: string;
  /** A line under the title, such as the filters the questions came from. */
  details?: string;
  subject: string;
  /** Who holds the questions' copyright ("OCR", "Pearson Education Ltd"). */
  copyright?: string;
  style: PaperStyle;
  scheme: boolean;
  minutes: number;
};

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 44;
const TOP = 66;            // room for the running header (logo, wordmark, title)
const BOTTOM = 60;
const WIDTH = A4[0] - 2 * MARGIN;
// Crops are rendered at 2x the PDF's own size, so half their pixel width is
// their printed width in points.
const ZOOM = 2;
const ink = rgb(0.07, 0.07, 0.09);
const grey = rgb(0.38, 0.38, 0.42);
const light = rgb(0.75, 0.75, 0.78);
// The logo's colours, as the site's light theme prints them.
const brain = rgb(0xb3 / 255, 0x46 / 255, 0x71 / 255);
const cap = rgb(0x34 / 255, 0x30 / 255, 0xb5 / 255);

const marksOf = (rows: BankQuestionRef[]) => rows.reduce((t, q) => t + q.marks, 0);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const number = (q: BankQuestionRef) => q.ref.replace(/\(.*$/, "");
const source = (parts: BankQuestionRef[]) => {
  const q = parts[0];
  const ref = parts.length === 1 ? q.ref : number(q);
  return `${q.sitting} · ${q.paperLabel ?? q.paperCode} · Source Q${ref} · ${plural(marksOf(parts), "mark")}`;
};

// PNG bytes of each crop, kept for the page's lifetime so a new preview is quick.
const pngCache = new Map<string, Promise<ArrayBuffer>>();

function imageUrl(base: string, key: string) {
  const bank = base.replace(/\/+$/, "").split("/").pop() ?? "";
  return localQuestionBankCrop(bank,key+".webp") ?? `/api/question-bank/image/${key}.webp?bank=${encodeURIComponent(bank)}`;
}

function loadPng(base: string, key: string) {
  const url = imageUrl(base, key);
  let png = pngCache.get(url);
  if (!png) {
    png = (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Could not load ${key}`);
      const bitmap = await createImageBitmap(await res.blob());
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
      const blob = await new Promise<Blob>((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(new Error("PNG")), "image/png"));
      return blob.arrayBuffer();
    })();
    png.catch(() => pngCache.delete(url));
    pngCache.set(url, png);
  }
  return png;
}

const spelled: Record<string, string> = {
  "α": "alpha", "β": "beta", "γ": "gamma", "δ": "delta", "Δ": "delta", "λ": "lambda", "μ": "micro", "π": "pi", "σ": "sigma", "Σ": "sum", "χ": "chi",
  "→": "->", "←": "<-", "↔": "<->", "≥": ">=", "≤": "<=", "≠": "!=", "≈": "~", "−": "-", "⁺": "+", "⁻": "-",
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "\u00a0": " ",
};

type Crop = { image: PDFImage; w: number; h: number };

const CONTENT_HEIGHT = A4[1] - TOP - BOTTOM;
/** A crop's height on the page, as Writer.crop places it. */
const LINE_GAP = 20;
const rule = rgb(0.72, 0.72, 0.76);
const printedHeight = (c: Crop, cap = 1) => c.h * Math.min(cap, WIDTH / c.w, CONTENT_HEIGHT / c.h);

class Writer {
  page!: PDFPage;
  y = 0;
  pages: PDFPage[] = [];
  private chars: Set<number>;
  constructor(public doc: PDFDocument, public font: PDFFont, public bold: PDFFont) {
    this.chars = new Set(font.getCharacterSet());
  }

  /** Swap characters the standard fonts can't encode (β, →, ≥…) for words or plain ones. */
  clean(s: string) {
    return [...s.normalize("NFC")].map(ch => this.chars.has(ch.codePointAt(0)!) ? ch : (spelled[ch] ?? "?")).join("");
  }

  newPage() {
    this.page = this.doc.addPage(A4);
    this.pages.push(this.page);
    this.y = A4[1] - TOP;
  }
  room() { return this.y - BOTTOM; }
  text(s: string, size: number, opts: { bold?: boolean; color?: ReturnType<typeof rgb>; x?: number; gap?: number } = {}) {
    this.y -= size;
    this.page.drawText(this.clean(s), { x: opts.x ?? MARGIN, y: this.y, size, font: opts.bold ? this.bold : this.font, color: opts.color ?? ink });
    this.y -= opts.gap ?? size * 0.45;
  }
  wrap(s: string, size: number, width: number, bold = false) {
    const f = bold ? this.bold : this.font;
    const out: string[] = [];
    let line = "";
    for (const word of this.clean(s).split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (f.widthOfTextAtSize(next, size) > width && line) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
    return out;
  }
  crop(c: Crop, scaleCap = 1) {
    const scale = Math.min(scaleCap, WIDTH / c.w, CONTENT_HEIGHT / c.h);
    const w = c.w * scale, h = c.h * scale;
    if (h > this.room()) this.newPage();
    this.y -= h;
    this.page.drawImage(c.image, { x: MARGIN, y: this.y, width: w, height: h });
    this.y -= 4;
  }
  /** Ruled answer lines across the text width, carried over to a new page when they run out of room. */
  lines(count: number) {
    for (let i = 0; i < count; i++) {
      if (this.room() < LINE_GAP + 4) this.newPage();
      this.y -= LINE_GAP;
      this.page.drawLine({ start: { x: MARGIN + 18, y: this.y }, end: { x: A4[0] - MARGIN, y: this.y }, thickness: 0.5, color: rule });
    }
    this.y -= 10;
  }
}

/** Answer lines for a written part whose crop has none of its own (OCR MEI answers go in a separate booklet;
 *  Edexcel's working space is blank, so the crop's trim leaves it out): about three a mark. */
export const answerLinesFor = (q: Pick<BankQuestionRef, "format" | "marks" | "answerLines">) =>
  q.format === "multiple-choice" || q.answerLines ? 0 : Math.min(30, Math.max(3, q.marks * 3));

/** Build the PDF and count its pages. `onProgress` gets the share of crops loaded so far (0 to 1). */
export async function buildPaperPdf(groups: BankQuestionRef[][], options: PaperPdfOptions, onProgress?: (done: number) => void) {
  const doc = await PDFDocument.create();
  doc.setTitle(options.title);
  doc.setSubject(`${options.subject} · practice paper`);
  doc.setAuthor("ElevateU");
  doc.setCreator("ElevateU");
  doc.setProducer("ElevateU");
  doc.setKeywords(["ElevateU", options.subject, "practice paper"]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const out = new Writer(doc, font, bold);

  // Each question's crops, then its mark scheme's, without repeats (a shared
  // lead-in is shown once, with the first part that uses it).
  const seenQ = new Set<string>(), seenS = new Set<string>();
  const once = (seen: Set<string>, list: BankImage[]) => list.filter(i => !seen.has(i[0]) && Boolean(seen.add(i[0])));
  const plan = groups.map(parts => ({
    parts,
    base: parts[0].images?.base ?? "",
    // Each part's crops, then the lines to answer it on.
    questions: parts.flatMap((p): (BankImage | number)[] => {
      const shown = once(seenQ, [...(p.images?.stem ?? []), ...(p.images?.question ?? [])]);
      const lines = answerLinesFor(p);
      return lines ? [...shown, lines] : shown;
    }),
    scheme: parts.flatMap(p => once(seenS, p.images?.scheme ?? [])),
  }));
  const isImage = (i: BankImage | number): i is BankImage => typeof i !== "number";
  const all = plan.flatMap(p => [...p.questions.filter(isImage), ...(options.scheme ? p.scheme : [])].map(i => [p.base, i] as const));
  let loaded = 0;
  const embedded = new Map<string, Crop>();
  await Promise.all(all.map(async ([base, [key, w, h]]) => {
    const image = await doc.embedPng(await loadPng(base, key));
    embedded.set(key, { image, w: w / ZOOM, h: h / ZOOM });
    onProgress?.(++loaded / all.length);
  }));
  const crop = (i: BankImage) => embedded.get(i[0])!;
  const marks = marksOf(groups.flat());

  if (options.style === "exam") cover(out, groups.length, marks, options);
  else {
    out.newPage();
    for (const line of out.wrap(options.title, 17, WIDTH, true)) out.text(line, 17, { bold: true, gap: 4 });
    if (options.details) for (const line of out.wrap(options.details, 10, WIDTH)) out.text(line, 10, { gap: 4 });
    out.text(`${options.subject} · ${plural(groups.length, "question")} · ${marks} marks · Time allowed: ${duration(options.minutes)}`, 9, { color: grey, gap: 16 });
  }

  plan.forEach((item, n) => {
    const firstImage = item.questions.find(isImage);
    const first = firstImage && crop(firstImage);
    if (options.style === "exam") {
      out.newPage();
      out.text(`Question ${n + 1}`, 12, { bold: true, gap: 3 });
      out.text(source(item.parts), 8, { color: grey, gap: 12 });
    } else {
      // Keep the label with the start of its question.
      if (first && out.room() < 14 + printedHeight(first)) out.newPage();
      out.text(source(item.parts), 8, { bold: true, color: grey, gap: 6 });
    }
    item.questions.forEach(i => isImage(i) ? out.crop(crop(i)) : out.lines(i));
    out.y -= options.style === "exam" ? 0 : 14;
  });

  // Pages before this one are the questions ("Turn over" on all but the last).
  const questionPages = out.pages.length;
  if (options.scheme) {
    out.newPage();
    out.text("Mark scheme", 17, { bold: true, gap: 4 });
    out.text(`${options.title} · answers with their original question labels`, 9, { color: grey, gap: 14 });
    plan.forEach(item => {
      if (!item.scheme.length) return;
      const first = crop(item.scheme[0]);
      // Multiple-choice answers are narrow: print them at question size.
      const mcq = item.parts.every(p => p.format === "multiple-choice");
      const cap = mcq ? 0.82 : 1;
      if (out.room() < 14 + printedHeight(first, cap)) out.newPage();
      out.text(`Mark scheme · ${source(item.parts)}`, 8, { bold: true, color: grey, gap: 5 });
      item.scheme.forEach(i => out.crop(crop(i), cap));
      out.y -= 12;
    });
  }

  const total = out.pages.length;
  const logo = await embedLogo(doc);
  const title = out.clean(options.title);
  out.pages.forEach((page, i) => {
    header(page, logo, font, bold, title);
    page.drawLine({ start: { x: MARGIN, y: BOTTOM - 18 }, end: { x: A4[0] - MARGIN, y: BOTTOM - 18 }, thickness: 0.5, color: light });
    page.drawText(out.clean(`${options.subject} · Questions © ${options.copyright ?? "the exam board"}, reproduced from published past papers.`),
      { x: MARGIN, y: BOTTOM - 30, size: 7, font, color: grey });
    page.drawText(`© ${new Date().getFullYear()} ElevateU. The selection, layout, topic tags and difficulty are ElevateU's own. For personal study only: not for resale or redistribution.`,
      { x: MARGIN, y: BOTTOM - 40, size: 6.5, font, color: grey });
    const label = options.style === "exam" && i < questionPages - 1 ? `${i + 1}   Turn over` : `${i + 1} / ${total}`;
    page.drawText(label, { x: A4[0] - MARGIN - bold.widthOfTextAtSize(label, 8), y: BOTTOM - 30, size: 8, font: bold, color: ink });
  });
  watermark(out.pages, logo, bold);
  return { bytes: await doc.save(), pages: total };
}

let logoBytes: Promise<ArrayBuffer> | undefined;

/** The ElevateU logo, embedded once per document (undefined if it can't be fetched). */
async function embedLogo(doc: PDFDocument) {
  logoBytes ??= fetch("/branding/logo.png").then(r => { if (!r.ok) throw new Error("logo"); return r.arrayBuffer(); });
  try { return await doc.embedPng(await logoBytes); } catch { logoBytes = undefined; return undefined; }
}

/** The running header: the logo and "ElevateU" (its U in the logo's pink), the paper's title, a brand line. */
function header(page: PDFPage, logo: PDFImage | undefined, font: PDFFont, bold: PDFFont, title: string) {
  const top = A4[1] - 22, h = 24;
  let x = MARGIN;
  if (logo) {
    const w = h * logo.width / logo.height;
    page.drawImage(logo, { x, y: top - h, width: w, height: h });
    x += w + 5;
  }
  const size = 13, base = top - h / 2 - size * 0.35;
  page.drawText("Elevate", { x, y: base, size, font: bold, color: ink });
  page.drawText("U", { x: x + bold.widthOfTextAtSize("Elevate", size), y: base, size, font: bold, color: brain });
  const left = x + bold.widthOfTextAtSize("ElevateU", size) + 24, room = A4[0] - MARGIN - left;
  let t = title;
  while (t.length > 1 && font.widthOfTextAtSize(t, 8) > room) t = t.slice(0, -2) + "…";
  if (font.widthOfTextAtSize(t, 8) > room) t = "";
  page.drawText(t, { x: A4[0] - MARGIN - font.widthOfTextAtSize(t, 8), y: base + 1, size: 8, font, color: grey });
  // The site's brand stripe: pink into cap blue.
  const y = top - h - 6, mid = MARGIN + WIDTH * 0.5;
  page.drawLine({ start: { x: MARGIN, y }, end: { x: mid, y }, thickness: 1.2, color: brain });
  page.drawLine({ start: { x: mid, y }, end: { x: A4[0] - MARGIN, y }, thickness: 1.2, color: cap });
}

/**
 * The ElevateU logo, tiled faintly over every page (on top of the questions, so
 * a screenshot of any one question carries it) with the name between the tiles.
 * Faint enough that every graph and table stays easy to read.
 */
function watermark(pages: PDFPage[], logo: PDFImage | undefined, font: PDFFont) {
  const size = 112, gapX = 190, gapY = 165;
  const height = logo ? size * logo.height / logo.width : 0;
  for (const page of pages) {
    for (let row = 0, y = 30; y < A4[1]; row++, y += gapY) {
      for (let x = (row % 2 ? -50 : 45); x < A4[0]; x += gapX) {
        if (logo) page.drawImage(logo, { x, y, width: size, height, opacity: 0.06 });
        page.drawText("ElevateU", {
          x: x + size + 6, y: y + height + 24, size: 15, font, color: rgb(0.43, 0.25, 0.6), opacity: 0.06, rotate: degrees(28),
        });
      }
    }
  }
}

function cover(out: Writer, questions: number, marks: number, options: PaperPdfOptions) {
  out.newPage();
  const { page, font, bold } = out;
  const right = A4[0] - MARGIN;
  out.y -= 8;
  for (const line of out.wrap(options.title, 20, WIDTH, true)) out.text(line, 20, { bold: true, gap: 6 });
  out.y -= 2;
  for (const line of out.wrap(options.subject, 12, WIDTH, true)) out.text(line, 12, { bold: true, gap: 5 });
  if (options.details) for (const line of out.wrap(options.details, 9.5, WIDTH)) out.text(line, 9.5, { color: grey, gap: 4 });
  out.y -= 4;
  out.text(`Time allowed: ${duration(options.minutes)}`, 11, { bold: true, gap: 16 });

  // "You can use" box.
  const boxTop = out.y;
  page.drawRectangle({ x: MARGIN, y: boxTop - 58, width: 230, height: 58, borderColor: ink, borderWidth: 0.8 });
  page.drawText("You can use:", { x: MARGIN + 8, y: boxTop - 16, size: 9, font: bold, color: ink });
  page.drawText("• a ruler", { x: MARGIN + 8, y: boxTop - 31, size: 9, font, color: ink });
  page.drawText("• a scientific or graphical calculator", { x: MARGIN + 8, y: boxTop - 44, size: 9, font, color: ink });
  out.y = boxTop - 78;

  // Candidate details.
  const detailsTop = out.y;
  page.drawRectangle({ x: MARGIN, y: detailsTop - 112, width: WIDTH, height: 112, borderColor: ink, borderWidth: 0.8 });
  page.drawText("Please write clearly in black ink.", { x: MARGIN + 10, y: detailsTop - 18, size: 9, font: bold, color: ink });
  const field = (label: string, y: number) => {
    page.drawText(label, { x: MARGIN + 10, y, size: 9, font, color: ink });
    page.drawLine({ start: { x: MARGIN + 100, y: y - 2 }, end: { x: right - 12, y: y - 2 }, thickness: 0.6, color: ink });
  };
  field("First name(s)", detailsTop - 44);
  field("Last name", detailsTop - 68);
  page.drawText("Date", { x: MARGIN + 10, y: detailsTop - 92, size: 9, font, color: ink });
  page.drawLine({ start: { x: MARGIN + 100, y: detailsTop - 94 }, end: { x: MARGIN + 250, y: detailsTop - 94 }, thickness: 0.6, color: ink });
  page.drawText("Score", { x: MARGIN + 290, y: detailsTop - 92, size: 9, font, color: ink });
  page.drawRectangle({ x: MARGIN + 330, y: detailsTop - 100, width: 60, height: 20, borderColor: ink, borderWidth: 0.6 });
  page.drawText(`/ ${marks}`, { x: MARGIN + 396, y: detailsTop - 92, size: 9, font: bold, color: ink });
  out.y = detailsTop - 136;

  const section = (title: string, lines: string[]) => {
    out.text(title, 10, { bold: true, gap: 6 });
    for (const l of lines) for (const [i, w] of out.wrap(l, 9.5, WIDTH - 12).entries()) {
      out.y -= 9.5;
      if (i === 0) page.drawText("•", { x: MARGIN, y: out.y, size: 9.5, font, color: ink });
      page.drawText(w, { x: MARGIN + 12, y: out.y, size: 9.5, font, color: ink });
      out.y -= 4.5;
    }
    out.y -= 12;
  };
  section("INSTRUCTIONS", [
    "Use black ink. You can use an HB pencil, but only for graphs and diagrams.",
    "Answer all the questions in the spaces provided.",
    "Where appropriate, show your working and give units.",
    "If you need extra space, use lined paper and label each answer with its question number.",
  ]);
  section("INFORMATION", [
    `This paper has ${plural(questions, "question")}. The total mark for this paper is ${marks}.`,
    "The marks for each question are shown in brackets [ ].",
    "Each question is labelled with the exam it comes from.",
  ]);
  section("ADVICE", ["Read each question carefully before you start your answer."]);
  page.drawText("An ElevateU practice paper. Not an official exam paper.", { x: MARGIN, y: BOTTOM + 8, size: 8, font: bold, color: grey });
}

