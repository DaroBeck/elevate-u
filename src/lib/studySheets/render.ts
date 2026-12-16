import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { CommandWordGuide, FormulaSheet } from "./data";

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 46;
const WIDTH = A4[0] - 2 * MARGIN;
const BOTTOM = 62;
const ink = rgb(0.086, 0.067, 0.157);
const grey = rgb(0.33, 0.31, 0.4);
const rule = rgb(0.84, 0.81, 0.89);
const tint = rgb(0.957, 0.941, 0.976);
// The logo's colours, as the site's light theme prints them.
const plum = rgb(0.43, 0.25, 0.6);
const brain = rgb(0xb3 / 255, 0x46 / 255, 0x71 / 255);
const cap = rgb(0.23, 0.45, 0.85);

const root = process.cwd();
// Traced explicitly through outputFileTracingIncludes in next.config.ts.
const asset = (file: string) => readFile(path.join(/*turbopackIgnore: true*/ root, file));

type Fonts = { regular: PDFFont; bold: PDFFont };
export type SheetMeta = { title: string; eyebrow: string; note: string };

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? line + " " + word : word;
      if (line && font.widthOfTextAtSize(next, size) > width) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
  }
  return lines;
}

class Writer {
  doc: PDFDocument; fonts: Fonts; logo?: PDFImage; meta: SheetMeta;
  page!: PDFPage; y = 0; pages: PDFPage[] = [];
  constructor(doc: PDFDocument, fonts: Fonts, meta: SheetMeta, logo?: PDFImage) {
    this.doc = doc; this.fonts = fonts; this.meta = meta; this.logo = logo;
    this.newPage(true);
  }
  newPage(first = false) {
    this.page = this.doc.addPage(A4);
    this.pages.push(this.page);
    const top = A4[1] - MARGIN;
    // A thin pink, blue and cream stripe, like the site's brand stripe.
    const third = A4[0] / 3;
    this.page.drawRectangle({ x: 0, y: A4[1] - 5, width: third, height: 5, color: brain });
    this.page.drawRectangle({ x: third, y: A4[1] - 5, width: third, height: 5, color: cap });
    this.page.drawRectangle({ x: 2 * third, y: A4[1] - 5, width: third, height: 5, color: rgb(0.96, 0.9, 0.76) });
    if (first) {
      const logoHeight = 44;
      if (this.logo) {
        const scale = logoHeight / this.logo.height;
        this.page.drawImage(this.logo, { x: MARGIN, y: top - logoHeight + 4, width: this.logo.width * scale, height: logoHeight });
      }
      const left = MARGIN + (this.logo ? (this.logo.width * logoHeight / this.logo.height) + 14 : 0);
      this.page.drawText(this.meta.eyebrow.toUpperCase(), { x: left, y: top - 6, size: 8, font: this.fonts.bold, color: plum });
      const titleLines = wrap(this.meta.title, this.fonts.bold, 19, A4[0] - MARGIN - left);
      let y = top - 28;
      for (const line of titleLines) { this.page.drawText(line, { x: left, y, size: 19, font: this.fonts.bold, color: ink }); y -= 22; }
      y = Math.min(y + 8, top - logoHeight - 6);
      this.page.drawLine({ start: { x: MARGIN, y }, end: { x: A4[0] - MARGIN, y }, thickness: 1.4, color: plum });
      this.y = y - 18;
    } else {
      this.page.drawText(this.meta.title, { x: MARGIN, y: top - 6, size: 8.5, font: this.fonts.bold, color: grey });
      this.page.drawLine({ start: { x: MARGIN, y: top - 13 }, end: { x: A4[0] - MARGIN, y: top - 13 }, thickness: .5, color: rule });
      this.y = top - 32;
    }
  }
  ensure(height: number) { if (this.y - height < BOTTOM) this.newPage(); }
  paragraph(text: string, size = 9.5, color = grey) {
    const lines = wrap(text, this.fonts.regular, size, WIDTH);
    this.ensure(lines.length * size * 1.4);
    for (const line of lines) { this.page.drawText(line, { x: MARGIN, y: this.y, size, font: this.fonts.regular, color }); this.y -= size * 1.4; }
    this.y -= 4;
  }
  heading(text: string, note?: string) {
    const noteLines = note ? wrap(note, this.fonts.regular, 8.5, WIDTH) : [];
    this.ensure(30 + noteLines.length * 12 + 30);
    this.y -= 8;
    this.page.drawRectangle({ x: MARGIN, y: this.y - 5, width: 3, height: 16, color: brain });
    this.page.drawText(text, { x: MARGIN + 10, y: this.y, size: 12.5, font: this.fonts.bold, color: ink });
    this.y -= 18;
    for (const line of noteLines) { this.page.drawText(line, { x: MARGIN + 10, y: this.y, size: 8.5, font: this.fonts.regular, color: grey }); this.y -= 12; }
    this.y -= 4;
  }
  /** One row: a bold left column and wrapped detail to its right (or below, if the left is too wide). */
  row(left: string, right: string | undefined, leftWidth: number, shaded: boolean, tag?: string) {
    const pad = 6, size = 10, small = 8.8;
    const tagWidth = tag ? this.fonts.bold.widthOfTextAtSize(tag, 7) + 8 : 0;
    const leftLines = wrap(left, this.fonts.bold, size, leftWidth - 2 * pad - tagWidth);
    const stacked = leftLines.length > 2;
    const rightWidth = stacked ? WIDTH - 2 * pad : WIDTH - leftWidth - pad;
    const fullLeft = stacked ? wrap(left, this.fonts.bold, size, WIDTH - 2 * pad - tagWidth) : leftLines;
    const rightLines = right ? wrap(right, this.fonts.regular, small, rightWidth) : [];
    const leftHeight = fullLeft.length * 13.5;
    const rightHeight = rightLines.length * 12;
    const height = (stacked ? leftHeight + rightHeight : Math.max(leftHeight, rightHeight)) + 2 * pad;
    this.ensure(height);
    if (shaded) this.page.drawRectangle({ x: MARGIN, y: this.y - height + 10, width: WIDTH, height, color: tint });
    let y = this.y - pad + 2;
    for (const line of fullLeft) { this.page.drawText(line, { x: MARGIN + pad, y: y - 4, size, font: this.fonts.bold, color: ink }); y -= 13.5; }
    if (tag) {
      const x = MARGIN + pad + Math.max(...fullLeft.map(l => this.fonts.bold.widthOfTextAtSize(l, size))) + 6;
      const ty = this.y - pad - 3;
      this.page.drawRectangle({ x, y: ty - 2, width: tagWidth - 2, height: 10, color: rgb(0.93, 0.88, 0.97), borderColor: plum, borderWidth: .4 });
      this.page.drawText(tag, { x: x + 3, y: ty + 0.5, size: 7, font: this.fonts.bold, color: plum });
    }
    let ry = stacked ? y : this.y - pad + 2;
    const rx = stacked ? MARGIN + pad : MARGIN + leftWidth;
    for (const line of rightLines) { this.page.drawText(line, { x: rx, y: ry - 3, size: small, font: this.fonts.regular, color: grey }); ry -= 12; }
    this.y -= height;
  }
  finish() {
    const total = this.pages.length;
    this.pages.forEach((page, index) => {
      page.drawLine({ start: { x: MARGIN, y: 42 }, end: { x: A4[0] - MARGIN, y: 42 }, thickness: .5, color: rule });
      const note = wrap(this.meta.note, this.fonts.regular, 7, WIDTH - 70);
      note.forEach((line, i) => page.drawText(line, { x: MARGIN, y: 31 - i * 9, size: 7, font: this.fonts.regular, color: grey }));
      const label = `ElevateU · ${index + 1} / ${total}`;
      page.drawText(label, { x: A4[0] - MARGIN - this.fonts.bold.widthOfTextAtSize(label, 7.5), y: 31, size: 7.5, font: this.fonts.bold, color: plum });
    });
  }
}

async function start(meta: SheetMeta) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(meta.title);
  doc.setAuthor("ElevateU");
  doc.setCreator("ElevateU");
  const [regularBytes, boldBytes, logoBytes] = await Promise.all([
    asset("src/lib/studySheets/fonts/DejaVuSans.ttf"),
    asset("src/lib/studySheets/fonts/DejaVuSans-Bold.ttf"),
    asset("public/branding/logo.png").catch(() => undefined),
  ]);
  const fonts = {
    regular: await doc.embedFont(regularBytes, { subset: true }),
    bold: await doc.embedFont(boldBytes, { subset: true }),
  };
  const logo = logoBytes ? await doc.embedPng(logoBytes).catch(() => undefined) : undefined;
  return new Writer(doc, fonts, meta, logo);
}

export async function formulaSheetPdf(sheet: FormulaSheet, meta: SheetMeta) {
  const w = await start(meta);
  w.paragraph(sheet.intro, 10);
  for (const section of sheet.sections) {
    w.heading(section.title, section.note);
    section.rows.forEach((row, i) => w.row(row.eq, row.words, row.words ? WIDTH * 0.46 : WIDTH, i % 2 === 0, row.higher ? "HT" : undefined));
  }
  if (sheet.footnote) w.paragraph(sheet.footnote, 8.5);
  w.finish();
  return w.doc.save();
}

export async function commandWordsPdf(guide: CommandWordGuide, meta: SheetMeta) {
  const w = await start(meta);
  w.paragraph(guide.intro + " Read the command word first: it tells you what kind of answer earns the marks.", 10);
  w.heading("Command words", guide.area);
  guide.words.forEach((entry, i) => w.row(entry.word, entry.meaning, WIDTH * 0.27, i % 2 === 0));
  w.y -= 6;
  w.heading("Exam technique");
  for (const tip of [
    "Check the marks: a 1-mark question needs one point; a 6-mark question needs developed, linked points.",
    "Underline the command word and the topic before you write.",
    "If the question says ‘use the information’ or ‘use the data’, quote it in your answer.",
  ]) w.row("•", tip, 18, false);
  w.finish();
  return w.doc.save();
}
