"use client";

import type { NoteChapter, NoteNavigation } from "@/lib/revisionNoteNavigation";
import { noteUploadMaxPages } from "@/lib/revisionNoteAssets";

export async function renderNotePreview(
  file: File,
  upload: (page: number, blob: Blob) => Promise<void>,
  progress: (page: number, count: number) => void,
): Promise<{pages:number; navigation:NoteNavigation}> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/api/revision-notes/renderer";
  const task = pdfjs.getDocument({data: new Uint8Array(await file.arrayBuffer()), useSystemFonts:true, stopAtErrors:true});
  const canvas = document.createElement("canvas");
  try {
    const pdf = await task.promise;
    if (pdf.numPages < 1 || pdf.numPages > noteUploadMaxPages) {
      throw new Error(`Upload up to ${noteUploadMaxPages} pages per subtopic. Split larger PDFs into smaller notes.`);
    }
    const navigation: NoteNavigation = {pages:[],chapters:[]};
    async function target(destination: unknown): Promise<number | null> {
      try {
        const resolved = typeof destination === "string" ? await pdf.getDestination(destination) : destination;
        if (!Array.isArray(resolved)) return null;
        const first=resolved[0];
        const page=typeof first === "number" ? first+1 :
          first && typeof first === "object" ? await pdf.getPageIndex(first)+1 : 0;
        return Number.isInteger(page) && page>0 && page<=pdf.numPages ? page : null;
      } catch { return null; }
    }
    type Outline = NonNullable<Awaited<ReturnType<typeof pdf.getOutline>>>;
    async function outline(items: Outline, depth=0) {
      for (const item of items.slice(0,160)) {
        if (navigation.chapters.length>=160) break;
        const page=await target(item.dest);
        if (page) navigation.chapters.push({title:item.title, page, depth} satisfies NoteChapter);
        if (depth<4) await outline(item.items, page ? depth+1 : depth);
      }
    }
    try { await outline(await pdf.getOutline() ?? []); } catch { /* malformed bookmarks must not block rendering */ }
    for (let n = 1; n <= pdf.numPages; n++) {
      progress(n, pdf.numPages);
      const page = await pdf.getPage(n);
      const size = page.getViewport({scale:1});
      const viewport = page.getViewport({scale: Math.min(2, 1500 / Math.max(size.width, size.height))});
      const layout: NoteNavigation["pages"][number] = {ratio:viewport.width/viewport.height,links:[]};
      const annotations = await page.getAnnotations({intent:"display"}).catch(()=>[]);
      for (const annotation of annotations.filter(a=>a.subtype==="Link").slice(0,80)) {
        if (!annotation.dest || !Array.isArray(annotation.rect) || annotation.rect.length!==4) continue;
        const to=await target(annotation.dest);
        if (!to) continue;
        const [left,bottom,right,top]=annotation.rect;
        const [x1,y1]=viewport.convertToViewportPoint(left,bottom);
        const [x2,y2]=viewport.convertToViewportPoint(right,top);
        const clamp=(x:number)=>Math.max(0,Math.min(1,x));
        const x=clamp(Math.min(x1,x2)/viewport.width), y=clamp(Math.min(y1,y2)/viewport.height);
        const w=clamp(Math.max(x1,x2)/viewport.width)-x, h=clamp(Math.max(y1,y2)/viewport.height)-y;
        if (w>0 && h>0) layout.links.push({to,box:[x,y,w,h]});
      }
      navigation.pages.push(layout);
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({canvas, viewport, background:"#fff"}).promise;
      const rendered = await new Promise<Blob>((resolve,reject) =>
        canvas.toBlob(blob => blob && blob.type === "image/webp" ? resolve(blob) : reject(new Error("Couldn’t make the preview. Try a current browser.")), "image/webp", 0.88));
      await upload(n, rendered);
      page.cleanup();
    }
    return {pages:pdf.numPages,navigation};
  } finally {
    canvas.width = canvas.height = 0;
    await task.destroy();
  }
}
