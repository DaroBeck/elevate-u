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
export type PaperDocumentKind = "combined" | "all" | "questions" | "booklet" | "scheme";
export const paperDocumentLabels: Record<PaperDocumentKind, string> = {
  combined: "Questions and mark scheme", all: "Question paper, answer booklet and mark scheme", questions: "Question paper", booklet: "Blank answer booklet", scheme: "Mark scheme",
};
export type PaperPdfOptions = {
  title: string;
  /** A line under the title, such as the filters the questions came from. */
  details?: string;
  subject: string;
  /** Who holds the questions' copyright ("OCR", "Pearson Education Ltd"). */
  copyright?: string;
  style: PaperStyle;
  scheme: boolean;
  /** Omitted for existing callers: scheme selects the original combined/questions-only layout. */
  documentKind?: PaperDocumentKind;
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
  ensure(height: number) { if (height > this.room()) this.newPage(); }
  paragraph(s: string, size = 10, opts: { bold?: boolean; color?: ReturnType<typeof rgb>; gap?: number } = {}) {
    for (const row of s.split(/\r?\n/)) {
      const lines = this.wrap(row, size, WIDTH, opts.bold);
      for (const line of lines.length ? lines : [" "]) {
        this.ensure(size * 2);
        this.text(line, size, opts);
      }
    }
  }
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
      if (f.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) { out.push(line); line = ""; }
      for (const char of word) {
        if (line && f.widthOfTextAtSize(line + char, size) > width) { out.push(line); line = ""; }
        line += char;
      }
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

/** Every output uses the same group order and numbering as the selected paper. */
export async function buildPaperPdf(groups: BankQuestionRef[][], options: PaperPdfOptions, onProgress?: (done: number) => void) {
  const kind = options.documentKind ?? (options.scheme ? "combined" : "questions");
  const hasQuestions = kind === "combined" || kind === "all" || kind === "questions";
  const hasScheme = kind === "combined" || kind === "all" || kind === "scheme";
  const out = await makeWriter(options, paperDocumentLabels[kind]);
  const { doc } = out;
  const marks = marksOf(groups.flat());

  // A standalone booklet must not load question or mark-scheme images. Likewise
  // a question-only PDF never preloads or includes the mark scheme.
  const seenQ = new Set<string>(), seenS = new Set<string>();
  type Located = { base: string; image: BankImage };
  const once = (seen: Set<string>, base: string, list: BankImage[]): Located[] => list.flatMap(image => {
    const key = base + "/" + image[0];
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ base, image }];
  });
  const plan = groups.map(parts => ({
    parts: parts.map(p => {
      const base = p.images?.base ?? "";
      return { p, questions: hasQuestions ? once(seenQ, base, [...(p.images?.stem ?? []), ...(p.images?.question ?? [])]) : [],
        scheme: hasScheme ? once(seenS, base, p.images?.scheme ?? []) : [] };
    }),
  }));
  const all = plan.flatMap(group => group.parts.flatMap(p => [...p.questions, ...p.scheme]));
  let loaded = 0;
  const embedded = new Map<string, Crop>();
  await Promise.all(all.map(async ({base, image:[key,w,h]}) => {
    const image = await doc.embedPng(await loadPng(base,key));
    embedded.set(base + "/" + key, { image, w: w / ZOOM, h: h / ZOOM });
    onProgress?.(++loaded / all.length);
  }));
  const crop = (item: Located) => embedded.get(item.base + "/" + item.image[0])!;
  if (!all.length) onProgress?.(1);

  if (hasQuestions) {
    if (options.style === "exam") cover(out, groups.length, marks, options);
    else paperIntro(out, options, "Question paper", groups.length, marks);
    plan.forEach((group, n) => {
      const parts = group.parts.map(item=>item.p);
      const firstImage = group.parts.flatMap(item=>item.questions)[0];
      const first = firstImage && crop(firstImage);
      if (options.style === "exam") out.newPage();
      else if (first && out.room() < 30 + printedHeight(first)) out.newPage();
      out.ensure(36);
      out.text(`Question ${n+1}`, 12, { bold:true, gap:3 });
      out.paragraph(source(parts), 8, { color:grey, gap:4 });
      group.parts.forEach(({p,questions}) => {
        if (!p.images?.question.length) {
          out.paragraph(`Source Q${p.ref}: question image unavailable. Open the original question paper: ${p.questionPdf}`, 9, {color:grey});
        }
        questions.forEach(i=>out.crop(crop(i)));
        const lines = answerLinesFor(p);
        if (lines) out.lines(lines);
      });
      out.y -= options.style === "exam" ? 0 : 14;
    });
  }
  const questionPages=hasQuestions ? out.pages.length : 0;
  if (kind === "booklet" || kind === "all") {
    paperIntro(out, options, "Blank answer booklet", groups.length, marks);
    out.paragraph("Use this beside the matching question paper. Each numbered group and original source label matches that paper. This booklet contains no questions or answers.", 10, {color:grey});
    out.y -= 8;
    groups.forEach((parts,n) => {
      if (options.style==="exam" && n>0) out.newPage();
      out.ensure(80);
      out.text(`Question ${n+1}`,12,{bold:true});
      out.paragraph(source(parts),8,{color:grey});
      for (const p of parts) {
        out.ensure(64);
        out.text(`Source Q${p.ref} [${p.marks}]`,10,{bold:true});
        if (p.format==="multiple-choice") {
          const count=p.objective?.optionCount;
          const labels=count && count<=26 && Number.isInteger(count) ? Array.from({length:count},(_,i)=>p.objective?.letters?String.fromCharCode(65+i):String(i+1)).join("     ") : "";
          if (labels) out.paragraph("Options: " + labels,10,{color:grey});
          out.text("Your choice(s): ___________________________", 10);
          out.y-=8;
        } else out.lines(Math.max(3,p.marks*3));
      }
    });
  }
  if (hasScheme) {
    paperIntro(out, options, "Mark scheme", groups.length, marks);
    out.paragraph("Answers keep their original source question labels. Where a scheme is missing from the index, use the original exam-board document below.",9,{color:grey});
    out.y-=6;
    plan.forEach((group,n) => {
      const parts=group.parts.map(item=>item.p);
      out.ensure(44);
      out.text(`Question ${n+1}`,12,{bold:true});
      out.paragraph(source(parts), 8, {color:grey});
      const cap=parts.every(p=>p.format==="multiple-choice") ? .82 : 1;
      group.parts.forEach(({p,scheme}) => {
        if (!p.images?.scheme.length) out.paragraph(`Source Q${p.ref}: mark scheme image unavailable.${p.schemePdf ? " Original: " + p.schemePdf : " No original mark scheme indexed."}`,9,{color:grey});
        else if (scheme.length) {
          out.ensure(18);
          out.text(`Source Q${p.ref}`,8,{color:grey});
          scheme.forEach(i=>out.crop(crop(i),cap));
        } else out.paragraph(`Source Q${p.ref}: shares the mark-scheme extract already shown.`,8,{color:grey});
      });
      out.y -= 12;
    });
  }
  return finishPaper(out, options, paperDocumentLabels[kind], questionPages);
}

async function makeWriter(options: PaperPdfOptions, documentLabel: string) {
  const doc=await PDFDocument.create();
  doc.setTitle(`${options.title} · ${documentLabel}`);
  doc.setSubject(`${options.subject} · ${documentLabel}`);
  doc.setAuthor("ElevateU");
  doc.setCreator("ElevateU");
  doc.setProducer("ElevateU");
  doc.setKeywords(["ElevateU", options.subject, documentLabel]);
  return new Writer(doc,await doc.embedFont(StandardFonts.Helvetica),await doc.embedFont(StandardFonts.HelveticaBold));
}
function paperIntro(out: Writer, options: PaperPdfOptions, label: string, questions: number, marks: number) {
  out.newPage();
  out.paragraph(label, 19, {bold:true, gap:6});
  out.paragraph(options.title, 13, {bold:true,gap:4});
  if (options.details) out.paragraph(options.details, 10, {gap:4});
  out.paragraph(`${options.subject} · ${plural(questions, "question")} · ${marks} marks · Time allowed: ${duration(options.minutes)}`,9,{color:grey,gap:16});
}
async function finishPaper(out: Writer, options: PaperPdfOptions, label: string, questionPages = 0) {
  const {doc,font,bold}=out;
  const total = out.pages.length;
  const logo = await embedLogo(doc);
  const title = out.clean(options.title + " · " + label);
  out.pages.forEach((page,i)=>{
    header(page,logo,font,bold,title);
    page.drawLine({ start: { x: MARGIN, y: BOTTOM - 18 }, end: { x: A4[0] - MARGIN, y: BOTTOM - 18 }, thickness: 0.5, color: light });
    page.drawText(out.clean(`Questions © ${options.copyright ?? "the exam board"} · Published past papers · Personal study only.`),
      { x:MARGIN,y:BOTTOM-30,size:7,font,color:grey });
    page.drawText(`© ${new Date().getFullYear()} ElevateU. Selection and layout by ElevateU. Not for resale or redistribution.`,{x:MARGIN,y:BOTTOM-40,size:6.5,font,color:grey});
    const pageLabel=options.style==="exam" && i<questionPages-1 ? `${i+1}   Turn over` : `${i+1} / ${total}`;
    page.drawText(pageLabel,{x:A4[0]-MARGIN-bold.widthOfTextAtSize(pageLabel,8),y:BOTTOM-30,size:8,font:bold,color:ink});
  });
  watermark(out.pages,logo,bold);
  return {bytes:await doc.save(),pages:total};
}

/** A snapshot of one submitted part; missing source records must not drop the student's work. */
export type CompletedPaperPart = {
  id: string;
  question?: BankQuestionRef;
  max?: number;
  score?: import("./questionBankMarks").BankQuestionScore;
  response?: Pick<import("../components/topical/paperAnswers").PaperAnswer, "text" | "workingText" | "workingGrid" | "workingMarks" | "boxes" | "choices">;
  choiceLabel?: string;
  answered?: boolean;
  includeQuestion: boolean;
};

export type CompletedPaperInfo = {
  submittedAt: number;
  elapsedMs: number;
  mode: string;
  allowedMinutes?: number;
};

/** Canvas is only necessary for glyphs the standard PDF font cannot encode.
 * Never silently replace a student's equations or international-language text. */
async function studentText(out: Writer, raw: string) {
  const normal = raw.replace(/\r\n?/g,"\n").replace(/\t/g,"    ");
  if (normal.split("\n").every(line=>out.clean(line)===line)) {
    out.paragraph(normal,11,{gap:4});
    return;
  }
  const canvas=document.createElement("canvas");
  const scale=2, size=11*scale, pixelWidth=Math.ceil(WIDTH*scale), lineHeight=30;
  canvas.width=pixelWidth;
  const measure=canvas.getContext("2d");
  if (!measure) throw new Error("Text export needs canvas support.");
  const font=`${size}px system-ui, sans-serif`;
  measure.font=font;
  const lines:string[]=[];
  for(const paragraph of normal.split("\n")) {
    let line="";
    for (const char of paragraph) {
      if(line && measure.measureText(line+char).width>pixelWidth-8) { lines.push(line); line=""; }
      line+=char;
    }
    lines.push(line);
  }
  for(let i=0;i<lines.length;) {
    const count=Math.max(1,Math.floor((CONTENT_HEIGHT-10)*scale/lineHeight));
    if(out.room()<lineHeight/scale+8) out.newPage();
    const fit=Math.max(1,Math.min(count, Math.floor((out.room()-8)*scale/lineHeight)));
    const pageLines=lines.slice(i,i+fit);
    canvas.height=pageLines.length*lineHeight;
    const ctx=canvas.getContext("2d")!;
    ctx.font=font;ctx.fillStyle="#111827";
    pageLines.forEach((line,index)=>ctx.fillText(line,2,(index+1)*lineHeight-6));
    const png=await out.doc.embedPng(canvas.toDataURL("image/png"));
    out.crop({image:png,w:canvas.width/scale,h:canvas.height/scale});
    i+=fit;
  }
  canvas.width=canvas.height=1;
}

/** Render the same saved coordinate space and pressure/opacity conventions as ExamMarkup. */
async function studentDrawing(out: Writer, marks: NonNullable<NonNullable<CompletedPaperPart["response"]>["workingMarks"]>, grid: boolean) {
  const canvas=document.createElement("canvas");
  canvas.width=1500;canvas.height=1020;
  const ctx=canvas.getContext("2d");
  if(!ctx) throw new Error("Drawing export needs canvas support.");
  ctx.scale(1.5,1.5);
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,1000,680);
  ctx.strokeStyle="#d6deed";ctx.lineWidth=1;
  ctx.strokeRect(.5,.5,999,679);
  if(grid) {
    ctx.strokeStyle="#ccdbea";
    ctx.beginPath();
    for(let x=20;x<1000;x+=20) {ctx.moveTo(x,0);ctx.lineTo(x,680);}
    for(let y=20;y<680;y+=20) {ctx.moveTo(0,y);ctx.lineTo(1000,y);}
    ctx.stroke();
    ctx.strokeStyle="#94a3b8";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(500,0);ctx.lineTo(500,680);ctx.moveTo(0,340);ctx.lineTo(1000,340);ctx.stroke();
  }
  ctx.beginPath();ctx.rect(0,0,1000,680);ctx.clip();
  for(const mark of marks) {
    ctx.fillStyle=mark.color;ctx.strokeStyle=mark.color;
    if("points" in mark) {
      ctx.globalAlpha=mark.opacity;ctx.lineCap="round";
      const points=mark.points;
      if (points.length===1) {
        const p=points[0];ctx.beginPath();ctx.arc(p.x,p.y,mark.width*(.45+1.1*p.p)/2,0,Math.PI*2);ctx.fill();
      }
      for(let i=1;i<points.length;i++) {
        const a=points[i-1],b=points[i];ctx.lineWidth=mark.width*(.45+1.1*(a.p+b.p)/2);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    } else {
      ctx.globalAlpha=1;
      ctx.font=mark.kind==="math"?"21px Cambria Math, serif":"21px system-ui";
      mark.text.split("\n").forEach((line,i)=>ctx.fillText(line,mark.x,mark.y+i*23));
    }
  }
  const image=await out.doc.embedPng(canvas.toDataURL("image/png"));
  canvas.width=canvas.height=1;
  out.crop({image,w:WIDTH,h:WIDTH*.68});
}

/** Export submitted answers and their exact indexed question references.
 * Including original question crops is optional, never includes scheme images,
 * and a failed crop cannot prevent exporting the student's own work. */
export async function buildCompletedPracticePdf(parts: CompletedPaperPart[], options: PaperPdfOptions, info: CompletedPaperInfo, onProgress?:(done:number)=>void) {
  if (!Number.isFinite(info.submittedAt) || !parts.length) throw new Error("Choose a submitted practice first.");
  const out=await makeWriter(options,"Completed practice paper");
  const allMax=parts.reduce((n,p)=>n+(p.max??0),0);
  const marked=parts.filter(p=>p.score&&p.score.max===p.max);
  const awarded=marked.reduce((n,p)=>n+(p.score?.awarded??0),0);
  const markedMax=marked.reduce((n,p)=>n+(p.max??0),0);
  paperIntro(out, options, "Completed practice paper",parts.length,allMax);
  out.paragraph(`Submitted: ${new Date(info.submittedAt).toLocaleString("en-GB")} · ${info.mode}`,10,{color:grey});
  const seconds=Math.floor(Math.max(0,info.elapsedMs)/1000);
  out.paragraph(`Time taken: ${Math.floor(seconds/60)} min ${seconds%60} sec${info.allowedMinutes ? " / "+info.allowedMinutes+" min allowed" : ""}`,10);
  out.paragraph(markedMax ? `Marked: ${awarded}/${markedMax} · ${marked.length} of ${parts.length} question parts marked` : "No marks recorded yet.", 12,{bold:true});
  out.paragraph(parts.every(p=>p.max!==undefined) ? `Whole-test maximum: ${allMax}. ${marked.length<parts.length ? "Incomplete marking; do not treat as a final grade." : "All question parts marked."}` : "Whole-test maximum unavailable for at least one original question.",10,{color:grey});
  out.paragraph("This personal copy contains your submitted responses, saved rough working and current recorded marks. Mark-scheme answers are not embedded.",9,{color:grey});
  const seen=new Set<string>();
  let finished=0;
  for(const entry of parts) {
    const {question:q,response:r}=entry;
    out.newPage();
    out.text(`Part ${finished+1}`,14,{bold:true});
    if(q) {
      out.paragraph(source([q]),9,{color:grey});
      if (q.questionPdf) out.paragraph(`Original question paper: ${q.questionPdf}`,8,{color:grey});
    } else out.paragraph("Original question unavailable: " + entry.id,9,{color:grey});
    if(entry.score && entry.score.max===entry.max) out.text(`Recorded score: ${entry.score.awarded}/${entry.score.max} (${entry.score.method==="self" ? "self-marked" : "checked"})`,11,{bold:true});
    else out.text(`Not marked${entry.max ? " / "+entry.max+" available marks" : ""}`,10,{color:grey});
    if(entry.includeQuestion && q?.images) {
      let missing=!q.images.question.length;
      for(const [key,w,h] of [...q.images.stem,...q.images.question]) {
        const unique=q.images.base+"/"+key;
        if(seen.has(unique)) continue;
        try {
          const image=await out.doc.embedPng(await loadPng(q.images.base,key));
          out.crop({image,w:w/ZOOM,h:h/ZOOM});
          seen.add(unique);
        } catch { missing=true; }
      }
      if(missing) out.paragraph("One or more question images unavailable. Refer to the original question paper above.",9,{color:grey});
    } else out.paragraph("Question image not included. Refer to the original paper if available.",9,{color:grey});
    out.ensure(36);
    out.text("Your submitted response",12,{bold:true});
    if(entry.choiceLabel) await studentText(out,entry.choiceLabel);
    if(r?.text?.trim()) await studentText(out,r.text);
    if(!entry.choiceLabel && !r?.text?.trim()) out.paragraph(entry.answered ? "No stored typed or choice response." : "Unanswered or not recorded.",10,{color:grey});
    if(r?.workingText?.trim()) {
      out.ensure(35);out.text("Rough working",11,{bold:true});await studentText(out,r.workingText);
    }
    if(r?.workingMarks?.length || r?.workingGrid) {
      out.ensure(WIDTH*.68+36);
      out.text(r.workingGrid ? "Saved graph / drawing" : "Saved annotations",11,{bold:true});
      await studentDrawing(out,r.workingMarks??[],Boolean(r.workingGrid));
    }
    onProgress?.(++finished/parts.length);
  }
  return finishPaper(out,options,"Completed practice paper");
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

