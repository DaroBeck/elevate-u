import { commandWordsFor, formulaSheetFor } from "@/lib/studySheets/data";
import { commandWordsPdf, formulaSheetPdf } from "@/lib/studySheets/render";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";

// Opens a branded study sheet straight as a PDF: /gcse/physics/aqa/sheets/formula-sheet.pdf
export async function GET(_request: Request, { params }: { params: Promise<{ level: string; subject: string; board: string; sheet: string }> }) {
  const { level, subject, board, sheet } = await params;
  if (!Object.hasOwn(levelLabels, level)) return new Response("Not found", { status: 404 });
  const name = resolveSubjectForLevel(level as Level, subject);
  const boardName = name ? examBoardsFor(level as Level, name).find(b => b.code === board)?.name : undefined;
  if (!name || !boardName) return new Response("Not found", { status: 404 });
  const levelLabel = levelLabels[level as Level];
  const eyebrow = levelLabel.includes(boardName) ? levelLabel : [levelLabel, boardName].join(" · ");
  let bytes: Uint8Array;
  let file: string;
  if (sheet === "formula-sheet.pdf") {
    const formulas = formulaSheetFor(level, subject);
    if (!formulas) return new Response("Not found", { status: 404 });
    bytes = await formulaSheetPdf(formulas, { title: `${name} formula sheet`, eyebrow,
      note: `Written by ElevateU from the national subject content. Your exam board’s specification and the equation sheet it provides are the final word on what you need to learn.` });
    file = `ElevateU ${name} formula sheet.pdf`;
  } else if (sheet === "command-words.pdf") {
    bytes = await commandWordsPdf(commandWordsFor(subject), { title: `${name} command words`, eyebrow,
      note: `Meanings written by ElevateU. ${boardName} publishes its own command word list for this subject; where the wording differs, follow your exam board.` });
    file = `ElevateU ${name} command words.pdf`;
  } else return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(bytes), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${file.replace(/[^\w .-]/g, "")}"`,
    "Cache-Control": "public, max-age=3600, s-maxage=86400",
  } });
}
