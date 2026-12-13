import type { ExamEdition, ExamQuestion } from "./examDesk";
import { hasExamResponse, type ExamResponse, type ExamWork } from "./examDeskWork";

export async function verifiedOriginal(file: File, exam: ExamEdition): Promise<Uint8Array<ArrayBuffer>> {
  if (file.size < 1000 || file.size > 25_000_000) throw new Error("Choose the original question-paper PDF.");
  const data = new Uint8Array(await file.arrayBuffer());
  const sha = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)), x=>x.toString(16).padStart(2,"0")).join("");
  if (sha !== exam.sha256) throw new Error("That isn’t the matching original. Use the exact PDF from the Official PDF link.");
  return data;
}

function responseImages(question: ExamQuestion, response: ExamResponse) {
  const canvases: HTMLCanvasElement[] = [];
  let ctx: CanvasRenderingContext2D;
  let y = 0;
  function newPage(continued = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 1240; canvas.height = 1754;
    const drawing = canvas.getContext("2d");
    if (!drawing) throw new Error("PDF export needs canvas support.");
    ctx = drawing;
    canvases.push(canvas);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = "#18264b"; ctx.font = "bold 34px system-ui";
    ctx.fillText(`Question ${question.number} · Your work${continued ? " (continued)" : ""}`,62,98);
    y = 166;
  }
  function line(text: string) {
    if (y > 1650) newPage(true);
    ctx.font = "26px system-ui"; ctx.fillStyle = "#111827";
    ctx.fillText(text,62,y); y += 39;
  }
  newPage();
  if (response.answer) {
    const text = question.kind === "choice" ? "Your choice: " + response.answer : response.answer;
    for (const paragraph of text.split("\n")) {
      let pending = "";
      for (const char of paragraph) {
        ctx!.font = "26px system-ui";
        if (ctx!.measureText(pending + char).width > 1116) { line(pending); pending = ""; }
        pending += char;
      }
      line(pending);
    }
  }
  if (response.marks.length) {
    if (y + 800 > 1690) newPage(true);
    ctx!.save();
    ctx!.translate(61,y+15); ctx!.scale(1.1,1.1);
    ctx!.beginPath(); ctx!.rect(0,0,1000,680); ctx!.clip();
    ctx!.strokeStyle = "#d6deed"; ctx!.strokeRect(0,0,1000,680);
    for (const mark of response.marks) {
      if ("points" in mark) {
        ctx!.globalAlpha = mark.opacity; ctx!.strokeStyle = mark.color; ctx!.fillStyle = mark.color;
        ctx!.lineCap = "round";
        const points = mark.points;
        if (points.length === 1) {ctx!.beginPath();ctx!.arc(points[0].x,points[0].y,mark.width*(.45+1.1*points[0].p)/2,0,2*Math.PI);ctx!.fill();}
        for (let i=1;i<points.length;i++) {
          const prev=points[i-1], p=points[i];
          ctx!.lineWidth=mark.width*(.45+1.1*(prev.p+p.p)/2);
          ctx!.beginPath();ctx!.moveTo(prev.x,prev.y);ctx!.lineTo(p.x,p.y);ctx!.stroke();
        }
      } else {
        ctx!.globalAlpha=1; ctx!.fillStyle=mark.color;
        ctx!.font=mark.kind==="math" ? "21px Cambria Math, serif" : "21px system-ui";
        mark.text.split("\n").forEach((row,i)=>ctx!.fillText(row,mark.x,mark.y+i*23));
      }
    }
    ctx!.restore();
  }
  return canvases;
}

export async function makeExamWorkPdf(exam: ExamEdition, work: ExamWork, original?: Uint8Array) {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(`${exam.code} · ElevateU exam work`);
  const source = original ? await PDFDocument.load(original) : undefined;
  if (source && source.getPageCount() !== exam.pages) throw new Error("The original question paper has an unexpected page count.");
  async function writeResponses(questions: ExamQuestion[]) {
    for (const question of questions) {
      const response = work.responses[question.number];
      if (!hasExamResponse(response)) continue;
      for (const canvas of responseImages(question,response)) {
        const page = doc.addPage([595.28,841.89]);
        const image = await doc.embedJpg(canvas.toDataURL("image/jpeg",.85));
        page.drawImage(image, {x:0,y:0,width:page.getWidth(),height:page.getHeight()});
        canvas.width = 1; canvas.height = 1;
      }
    }
  }
  if (source) {
    const originals = await doc.copyPages(source, source.getPageIndices());
    for (let i=0;i<originals.length;i++) {
      doc.addPage(originals[i]);
      await writeResponses(exam.questions.filter(q=>q.endPage===i+1));
    }
  } else {
    await writeResponses(exam.questions);
  }
  if (!doc.getPageCount()) throw new Error("Add an answer before downloading your work.");
  return doc.save();
}
