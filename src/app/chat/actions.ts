"use server";

import { currentUser } from "@clerk/nextjs/server";
import {
  getMessages,
  getOrCreateThreadId,
  getUserThreadId,
  postMessage,
  type ChatMessageDTO,
} from "@/lib/chatStore";
import { isDatabaseConfigured } from "@/lib/prisma";

export type ChatResult = {
  ok: boolean;
  needsAuth?: boolean;
  unavailable?: boolean;
  messages: ChatMessageDTO[];
};

function displayName(user: {
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}): string {
  return (
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    "Student"
  );
}

// The signed-in user's chat history (creates nothing).
export async function getMyMessages(): Promise<ChatResult> {
  if (!isDatabaseConfigured) return { ok: false, unavailable: true, messages: [] };
  const user = await currentUser();
  if (!user) return { ok: false, needsAuth: true, messages: [] };
  const threadId = await getUserThreadId(user.id);
  const messages = threadId ? await getMessages(threadId) : [];
  return { ok: true, messages };
}

// Send a message as the signed-in user, returning the refreshed history.
export async function sendMyMessage(body: string): Promise<ChatResult> {
  if (!isDatabaseConfigured) return { ok: false, unavailable: true, messages: [] };
  const user = await currentUser();
  if (!user) return { ok: false, needsAuth: true, messages: [] };

  const text = body.trim().slice(0, 4000);
  if (!text) return { ok: true, messages: await getMyMessages().then((r) => r.messages) };

  const threadId = await getOrCreateThreadId(
    user.id,
    user.emailAddresses[0]?.emailAddress ?? null,
    displayName(user),
  );
  if (!threadId) return { ok: false, unavailable: true, messages: [] };

  await postMessage(threadId, "user", text, user.id, displayName(user));
  return { ok: true, messages: await getMessages(threadId) };
}
