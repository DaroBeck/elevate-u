import type { Color, PDFFont, PDFPage } from "pdf-lib";
import { mathPieces, mathSymbols, type MathPiece } from "./mathNotation";

type Box = {
  width: number;
  ascent: number;
  descent: number;
  draw: (page: PDFPage, x: number, y: number, color: Color) => void;
};

function textBox(source: string, font: PDFFont, size: number): Box {
  const text = mathSymbols(source);
  return {
    width: font.widthOfTextAtSize(text, size),
    ascent: size * .8,
    descent: size * .24,
    draw: (p, x, y, color) => { if (text.trim()) p.drawText(text, { x, y, font, size, color }); },
  };
}

function rowBox(boxes: readonly Box[]): Box {
  return {
    width: boxes.reduce((sum, box) => sum + box.width, 0),
    ascent: Math.max(0, ...boxes.map(box => box.ascent)),
    descent: Math.max(0, ...boxes.map(box => box.descent)),
    draw: (p, x, y, color) => {
      for (const box of boxes) { box.draw(p, x, y, color); x += box.width; }
    },
  };
}

function pieceBox(piece: MathPiece, font: PDFFont, size: number, depth = 0): Box {
  if (piece.kind === "text") return textBox(piece.text, font, size);
  const innerSize = size * .82;
  const inner = (value: string) => depth < 5
    ? rowBox(mathPieces(value).map(p => pieceBox(p, font, innerSize, depth + 1)))
    : textBox(value, font, innerSize);
  const above = inner(piece.numerator), below = inner(piece.denominator);
  const padding = size * .23, centre = size * .26, gap = size * .16;
  const width = Math.max(above.width, below.width) + padding * 2;
  const numY = centre + gap + above.descent;
  const denY = centre - gap - below.ascent;
  return {
    width, ascent: numY + above.ascent, descent: below.descent - denY,
    draw: (p, x, y, color) => {
      above.draw(p, x + (width - above.width) / 2, y + numY, color);
      p.drawLine({ start: { x: x + padding / 2, y: y + centre }, end: { x: x + width - padding / 2, y: y + centre }, thickness: Math.max(.45, size * .052), color });
      below.draw(p, x + (width - below.width) / 2, y + denY, color);
    },
  };
}

export type PdfMathLine = Box & { advance: number; lift: number };

export function wrapPdfMath(text: string, font: PDFFont, size: number, available: number, baseAdvance: number): PdfMathLine[] {
  const lines: PdfMathLine[] = [];
  for (const paragraph of text.split("\n")) {
    let row: Box[] = [], word: Box[] = [], currentWidth = 0;
    let whitespace = "";
    const finish = () => {
      const line = rowBox(row);
      const lift = Math.max(0, line.ascent - size * .8);
      const drop = Math.max(0, line.descent - size * .24);
      lines.push({ ...line, lift, advance: baseAdvance + lift + drop });
      row = []; currentWidth = 0;
    };
    const addWord = () => {
      if (!word.length) return;
      const combined = rowBox(word);
      const gap = textBox(whitespace, font, size);
      if (row.length && currentWidth + gap.width + combined.width > available) finish();
      if (row.length && whitespace) { row.push(gap); currentWidth += gap.width; }
      row.push(combined); currentWidth += combined.width;
      word = []; whitespace = "";
    };
    for (const piece of mathPieces(paragraph)) {
      if (piece.kind !== "text") { word.push(pieceBox(piece, font, size)); continue; }
      for (const chunk of piece.text.split(/(\s+)/).filter(Boolean)) {
        if (/^\s+$/.test(chunk)) { addWord(); whitespace += chunk; }
        else word.push(textBox(chunk, font, size));
      }
    }
    addWord(); finish();
  }
  return lines;
}
