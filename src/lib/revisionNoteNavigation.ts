export type NoteJump = {
  to: number;
  box: [number, number, number, number]; // x, y, width, height as fractions of the rendered page
};
export type NotePageLayout = { ratio: number; links: NoteJump[] };
export type NoteChapter = { title: string; page: number; depth: number };
export type NoteNavigation = { pages: NotePageLayout[]; chapters: NoteChapter[] };

export function isFrontMatter(title: string) {
  return /^(?:(?:front\s+)?cover(?:\s+page)?|(?:table of )?contents|cover (?:and|&) (?:table of )?contents)[\s.!:]*$/i.test(title.trim());
}

export function noteChapterMap(text: string, total: number): NoteChapter[] {
  return text.split(/\r?\n/).slice(0, 160).flatMap((row) => {
    const match = /^(\s*)(\d+)\s*[|:]\s*(.+?)\s*$/.exec(row);
    if (!match) return [];
    const page = Number(match[2]);
    const title = match[3].trim().slice(0, 160);
    return page >= 1 && page <= total && title && !isFrontMatter(title)
      ? [{title, page, depth:Math.min(4, Math.floor(match[1].replace(/\t/g,"  ").length/2))}] : [];
  });
}

export function parseNoteNavigation(raw: unknown, total: number): NoteNavigation | undefined {
  if (!raw || typeof raw !== "object") return;
  const input = raw as Partial<NoteNavigation>;
  const pages = (Array.isArray(input.pages) ? input.pages : []).slice(0,total).map((page): NotePageLayout => ({
    ratio: Number.isFinite(page?.ratio) && page.ratio>=0.1 && page.ratio<=10 ? page.ratio : 0.707,
    links: (Array.isArray(page?.links) ? page.links : []).slice(0,80).filter(link =>
      Number.isInteger(link?.to) && link.to>=1 && link.to<=total && Array.isArray(link.box) && link.box.length===4 &&
      link.box.every(n=>Number.isFinite(n) && n>=0 && n<=1) && link.box[2]>0 && link.box[3]>0 &&
      link.box[0]+link.box[2]<=1.00001 && link.box[1]+link.box[3]<=1.00001
    ).map(({to,box})=>({to,box})),
  }));
  const chapters = (Array.isArray(input.chapters) ? input.chapters : []).slice(0,160).flatMap(chapter=>{
    if (typeof chapter?.title!=="string" || !Number.isInteger(chapter.page) ||
        chapter.page<1 || chapter.page>total) return [];
    const title=chapter.title.trim().slice(0,160);
    return title && !isFrontMatter(title) ? [{ title, page:chapter.page,
      depth:Number.isInteger(chapter.depth) ? Math.max(0,Math.min(4,chapter.depth)) : 0 }] : [];
  });
  return {pages,chapters};
}
