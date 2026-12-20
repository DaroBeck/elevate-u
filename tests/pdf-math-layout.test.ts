import assert from "node:assert/strict";
import test from "node:test";
import { PDFDocument, StandardFonts, rgb, type PDFPage } from "pdf-lib";
import { wrapPdfMath } from "../src/lib/pdfMathLayout";
import { renderTopicPracticeWord } from "../src/lib/topicPracticeWord";

test("PDF line draws the numerator above a real bar and the denominator below it", async()=>{
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const [row] = wrapPdfMath(String.raw`Use \frac{2}{7} here.`,font,12,140,16);
  const [plain] = wrapPdfMath("Use the ratio here.",font,12,140,16);
  const text: { value: string; y: number | undefined }[] = [];
  const bars: { x: number; y: number; endX: number }[] = [];
  const page = {
    drawText(value, opts) { text.push({value,y:opts?.y}); },
    drawLine(opts) { if(opts) bars.push({x:opts.start.x,y:opts.start.y,endX:opts.end.x}); },
  } satisfies Pick<PDFPage,"drawText"|"drawLine">;
  row.draw(page as PDFPage,25,100-row.lift,rgb(0,0,0));
  assert.equal(bars.length,1);
  assert.ok(bars[0].endX>bars[0].x);
  assert.ok(text.find(part=>part.value==="2")!.y! > bars[0].y);
  assert.ok(text.find(part=>part.value==="7")!.y! < bars[0].y);
  assert.ok(row.advance > plain.advance);
  assert.ok(wrapPdfMath(String.raw`Work out \frac{2 + 3}{7 − 5} without a calculator.`.replace("−","-"),font,12,85,16).length>1);
});

test("Word solutions use native editable Office Math fractions", ()=>{
  const step = String.raw`Divide to give \frac{2 + 3}{7 - 5}.`;
  const docx = renderTopicPracticeWord({
    key:"example", title:"Example", chapter:"Algebra", spec:"AL2",
    worksheet:[{prompt:"Work out the ratio.",steps:[step]}], exam:[{prompt:"Other question",steps:["No answer leak"]}],
  }, "worksheet-solutions", new Uint8Array([137,80,78,71]));
  const doc = docx.toString("utf8");
  assert.match(doc,/xmlns:m="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/math"/);
  assert.match(doc,/<m:oMath><m:f><m:num><m:r><m:t xml:space="preserve">2 \+ 3<\/m:t><\/m:r><\/m:num><m:den><m:r><m:t xml:space="preserve">7 - 5<\/m:t><\/m:r><\/m:den><\/m:f><\/m:oMath>/);
  assert.doesNotMatch(doc,/No answer leak/);
});
