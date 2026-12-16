"use client";

import { noteUploadMaxPages } from "@/lib/revisionNoteAssets";

export async function renderNotePreview(
  file: File,
  upload: (page: number, blob: Blob) => Promise<void>,
  progress: (page: number, count: number) => void,
): Promise<number> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/api/revision-notes/renderer";
  const task = pdfjs.getDocument({data: new Uint8Array(await file.arrayBuffer()), useSystemFonts:true, stopAtErrors:true});
  const canvas = document.createElement("canvas");
  try {
    const pdf = await task.promise;
    if (pdf.numPages < 1 || pdf.numPages > noteUploadMaxPages) {
      throw new Error(`Upload up to ${noteUploadMaxPages} pages per subtopic. Split larger PDFs into smaller notes.`);
    }
    for (let n = 1; n <= pdf.numPages; n++) {
      progress(n, pdf.numPages);
      const page = await pdf.getPage(n);
      const size = page.getViewport({scale:1});
      const viewport = page.getViewport({scale: Math.min(2, 1500 / Math.max(size.width, size.height))});
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({canvas, viewport, background:"#fff"}).promise;
      const rendered = await new Promise<Blob>((resolve,reject) =>
        canvas.toBlob(blob => blob && blob.type === "image/webp" ? resolve(blob) : reject(new Error("Couldn’t make the preview. Try a current browser.")), "image/webp", 0.88));
      await upload(n, rendered);
      page.cleanup();
    }
    return pdf.numPages;
  } finally {
    canvas.width = canvas.height = 0;
    await task.destroy();
  }
}
