import { getMembershipStatus } from "@/lib/membership.server";
import { canDownloadNotes, canViewSubtopic } from "@/lib/membership";
import { getDisplayRevisionNotes } from "@/lib/revisionNotesStore";
import { flattenSubtopics } from "@/lib/revisionNotes";
import { legacyNotesLink, noteAssetAllowed, noteAssetNumber } from "@/lib/revisionNoteAssets";
import { readNoteAsset } from "@/lib/revisionNoteStorage.server";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, slugify, type Level } from "@/lib/subjects";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"};

export async function GET(_request: Request, {params}: {params: Promise<{level: string; subject: string; board: string; item: string; asset: string}>}) {
  const {level, subject, board, item, asset} = await params;
  const missing = () => new Response(null, {status:404, headers});
  if (!Object.hasOwn(levelLabels, level) || !/^(0|[1-9]\d{0,4})$/.test(item)) return missing();
  const name = resolveSubjectForLevel(level as Level, subject);
  if (!name || slugify(name) !== subject || !examBoardsFor(level as Level, name).some(entry => entry.code === board)) return missing();
  const membership = await getMembershipStatus();
  const index = Number(item);
  const view = canViewSubtopic(index, membership.tier);
  const download = canDownloadNotes(membership.tier, membership.onTrial);
  if (!view || (asset === "download" && !download)) {
    return new Response(null, {status:403, headers});
  }
  const {sub} = flattenSubtopics(await getDisplayRevisionNotes(level, subject, board))[index] ?? {};
  if (!sub || !noteAssetAllowed(asset, sub.bundle?.pages ?? 0, view, download)) return missing();
  if (asset === "download" && !sub.bundle) {
    const href = legacyNotesLink(sub.pdfUrl);
    return href ? new Response(null, {status:302, headers: {...headers, Location:href}}) : missing();
  }
  if (!sub.bundle) return missing();
  const page = noteAssetNumber(asset, sub.bundle.pages);
  const body = await readNoteAsset(`${level}/${subject}/${board}`, sub.bundle.id, page ? `p${page}.webp` : "original.pdf");
  if (!body) return missing();
  return new Response(body, {headers:{
    ...headers,
    "Content-Type": page ? "image/webp" : "application/pdf",
    ...(page ? {} : {"Content-Disposition": 'attachment; filename="revision-notes.pdf"'}),
  }});
}
