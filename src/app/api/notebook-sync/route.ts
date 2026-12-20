import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { decodeNotebookSync, nextNotebookSync, NOTEBOOK_SYNC_KEY, NOTEBOOK_SYNC_BYTES, type NotebookSyncCommand } from "@/lib/notebookSyncServer";
import { Prisma } from "@prisma/client";

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const unavailable = () => reply({ error: "Notebook sync is unavailable." }, 503);

async function sync(request: Request, remove = false) {
  if (!isClerkConfigured || !isDatabaseConfigured) return unavailable();
  try {
    const { userId } = await auth();
    if (!userId) return reply({ error: "Sign in to use Notebook sync." }, 401);
    if (request.headers.get("X-Notebook-Owner") !== userId) return reply({ error: "Notebook account changed." }, 403);
    let command: NotebookSyncCommand | undefined;
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site") return reply({ error: "Invalid origin." }, 403);
      if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") return reply({ error: "Send JSON." }, 415);
      if (Number(request.headers.get("content-length")) > NOTEBOOK_SYNC_BYTES) return reply({ error: "Notebook is too large to sync." }, 413);
      const reader = request.body?.getReader();
      if (!reader) return reply({ error: "Invalid Notebook sync request." }, 400);
      const decoder = new TextDecoder("utf-8", { fatal: true });
      let body: unknown, bytes = 0, text = "";
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > NOTEBOOK_SYNC_BYTES) { await reader.cancel().catch(() => undefined); return reply({ error: "Notebook is too large to sync." }, 413); }
          text += decoder.decode(value, { stream: true });
        }
        body = JSON.parse(text + decoder.decode());
      } catch { return reply({ error: "Invalid Notebook sync request." }, 400); }
      command = { body, remove };
    }
    const userId_key = { userId, key: NOTEBOOK_SYNC_KEY };
    const read = () => prisma.userStore.findUnique({ where: { userId_key }, select: { value: true } });
    const row = await read();
    const current = decodeNotebookSync(row?.value);
    if (!command) return reply(current);
    const attempt = nextNotebookSync(current, command);
    if ("error" in attempt) return reply(attempt.status === 409 ? current : { error: attempt.error }, attempt.status);
    if (attempt === current) return reply(current);
    const value = JSON.stringify(attempt);
    if (row) {
      // CAS compares the complete stored state, so two writers cannot commit from the same revision.
      const changed = await prisma.userStore.updateMany({ where: { ...userId_key, value: row.value }, data: { value } });
      if (!changed.count) return reply(decodeNotebookSync((await read())?.value), 409);
    } else {
      try { await prisma.userStore.create({ data: { ...userId_key, value } }); }
      catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
        return reply(decodeNotebookSync((await read())?.value), 409);
      }
    }
    return reply(attempt);
  } catch { return unavailable(); }
}
export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("availability") === "1")
    return reply({ available: isClerkConfigured && isDatabaseConfigured });
  return sync(request);
}
export async function PUT(request: Request) { return sync(request); }
export async function DELETE(request: Request) { return sync(request, true); }
