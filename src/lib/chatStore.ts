import "server-only";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export type ChatMessageDTO = {
  id: string;
  sender: "user" | "staff";
  authorName: string | null;
  body: string;
  createdAt: number;
};

export type ChatThreadDTO = {
  id: string;
  userId: string;
  userEmail: string | null;
  userName: string | null;
  status: string;
  lastMessageAt: number;
  lastMessage: string | null;
  lastSender: "user" | "staff" | null;
};

function toMessage(m: {
  id: string;
  sender: string;
  authorName: string | null;
  body: string;
  createdAt: Date;
}): ChatMessageDTO {
  return {
    id: m.id,
    sender: m.sender === "staff" ? "staff" : "user",
    authorName: m.authorName,
    body: m.body,
    createdAt: m.createdAt.getTime(),
  };
}

// Look up a user's thread without creating one.
export async function getUserThreadId(userId: string): Promise<string | null> {
  if (!isDatabaseConfigured) return null;
  try {
    const t = await prisma.chatThread.findUnique({ where: { userId } });
    return t?.id ?? null;
  } catch {
    return null;
  }
}

export async function getOrCreateThreadId(
  userId: string,
  userEmail: string | null,
  userName: string | null,
): Promise<string | null> {
  if (!isDatabaseConfigured) return null;
  try {
    const t = await prisma.chatThread.upsert({
      where: { userId },
      update: { userEmail, userName },
      create: { userId, userEmail, userName },
    });
    return t.id;
  } catch {
    return null;
  }
}

// Recent messages for a thread (oldest first). The client replaces its list on
// each poll, so we just return the latest slice.
export async function getMessages(
  threadId: string,
  limit = 200,
): Promise<ChatMessageDTO[]> {
  if (!isDatabaseConfigured) return [];
  try {
    const rows = await prisma.chatMessage.findMany({
      where: { threadId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.reverse().map(toMessage);
  } catch {
    return [];
  }
}

export async function postMessage(
  threadId: string,
  sender: "user" | "staff",
  body: string,
  authorId: string | null,
  authorName: string | null,
): Promise<ChatMessageDTO | null> {
  if (!isDatabaseConfigured) return null;
  try {
    const [msg] = await prisma.$transaction([
      prisma.chatMessage.create({
        data: { threadId, sender, body, authorId, authorName },
      }),
      prisma.chatThread.update({
        where: { id: threadId },
        data: { lastMessageAt: new Date(), status: "open" },
      }),
    ]);
    return toMessage(msg);
  } catch {
    return null;
  }
}

export async function listThreads(): Promise<ChatThreadDTO[]> {
  if (!isDatabaseConfigured) return [];
  try {
    const rows = await prisma.chatThread.findMany({
      orderBy: { lastMessageAt: "desc" },
      take: 100,
      include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    return rows.map((t) => ({
      id: t.id,
      userId: t.userId,
      userEmail: t.userEmail,
      userName: t.userName,
      status: t.status,
      lastMessageAt: t.lastMessageAt.getTime(),
      lastMessage: t.messages[0]?.body ?? null,
      lastSender: t.messages[0]
        ? t.messages[0].sender === "staff"
          ? "staff"
          : "user"
        : null,
    }));
  } catch {
    return [];
  }
}

export async function setThreadStatus(
  threadId: string,
  status: "open" | "closed",
): Promise<boolean> {
  if (!isDatabaseConfigured) return false;
  try {
    await prisma.chatThread.update({ where: { id: threadId }, data: { status } });
    return true;
  } catch {
    return false;
  }
}
