"use server";

import { currentUser } from "@clerk/nextjs/server";
import {
  getMessages,
  listThreads,
  postMessage,
  setThreadStatus,
  type ChatMessageDTO,
  type ChatThreadDTO,
} from "@/lib/chatStore";
import { getStaffRole } from "@/lib/roles.server";

export async function staffFetchThreads(): Promise<ChatThreadDTO[]> {
  if (!(await getStaffRole())) return [];
  return listThreads();
}

export async function staffFetchMessages(
  threadId: string,
): Promise<ChatMessageDTO[]> {
  if (!(await getStaffRole())) return [];
  return getMessages(threadId);
}

export async function staffReply(
  threadId: string,
  body: string,
): Promise<{ ok: boolean; messages: ChatMessageDTO[] }> {
  if (!(await getStaffRole())) return { ok: false, messages: [] };
  const user = await currentUser();
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    "ElevateU Team";
  const text = body.trim().slice(0, 4000);
  if (!text) return { ok: true, messages: await getMessages(threadId) };
  await postMessage(threadId, "staff", text, user?.id ?? null, name);
  return { ok: true, messages: await getMessages(threadId) };
}

export async function staffSetChatStatus(
  threadId: string,
  status: "open" | "closed",
): Promise<{ ok: boolean }> {
  if (!(await getStaffRole())) return { ok: false };
  return { ok: await setThreadStatus(threadId, status) };
}
