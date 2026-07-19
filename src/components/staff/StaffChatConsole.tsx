"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  staffFetchMessages,
  staffFetchThreads,
  staffReply,
  staffSetChatStatus,
} from "@/app/staff/chat/actions";
import type { ChatMessageDTO, ChatThreadDTO } from "@/lib/chatStore";

export function StaffChatConsole({
  initialThreads,
}: {
  initialThreads: ChatThreadDTO[];
}) {
  const [threads, setThreads] = useState<ChatThreadDTO[]>(initialThreads);
  const [activeId, setActiveId] = useState<string | null>(
    initialThreads[0]?.id ?? null,
  );
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = threads.find((t) => t.id === activeId) ?? null;

  // Poll the thread list.
  useEffect(() => {
    const t = setInterval(async () => {
      setThreads(await staffFetchThreads());
    }, 5000);
    return () => clearInterval(t);
  }, []);

  // Load + poll the open conversation.
  useEffect(() => {
    if (!activeId) return;
    let alive = true;
    const load = async () => {
      const msgs = await staffFetchMessages(activeId);
      if (alive) setMessages(msgs);
    };
    load();
    const t = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !activeId || sending) return;
    setSending(true);
    setReply("");
    const res = await staffReply(activeId, text);
    if (res.ok) setMessages(res.messages);
    setThreads(await staffFetchThreads());
    setSending(false);
  }

  async function toggleStatus() {
    if (!active) return;
    await staffSetChatStatus(active.id, active.status === "open" ? "closed" : "open");
    setThreads(await staffFetchThreads());
  }

  if (threads.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-10 text-center text-sm text-secondary">
        No chats yet. Student messages from the Contact page will show up here.
      </p>
    );
  }

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[300px_1fr]">
      {/* Thread list */}
      <aside className="max-h-[32rem] overflow-y-auto rounded-2xl border border-white/10">
        {threads.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveId(t.id)}
            className={`flex w-full flex-col border-b border-white/10 px-4 py-3 text-left transition-colors last:border-b-0 ${
              t.id === activeId ? "bg-white/10" : "hover:bg-white/5"
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold text-foreground">
                {t.userName ?? t.userEmail ?? "Student"}
              </span>
              {t.status === "closed" ? (
                <span className="shrink-0 text-[10px] font-semibold uppercase text-secondary">
                  Closed
                </span>
              ) : (
                <span className="size-2 shrink-0 rounded-full bg-accent" />
              )}
            </span>
            <span className="truncate text-xs text-secondary">
              {t.lastSender === "staff" ? "You: " : ""}
              {t.lastMessage ?? "…"}
            </span>
          </button>
        ))}
      </aside>

      {/* Conversation */}
      <div className="flex h-[32rem] flex-col rounded-2xl border border-white/10 bg-white/5">
        {active ? (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">
                  {active.userName ?? "Student"}
                </p>
                <p className="truncate text-xs text-secondary">
                  {active.userEmail ?? ""}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleStatus}
                className="shrink-0 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:text-foreground"
              >
                {active.status === "open" ? "Mark closed" : "Reopen"}
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.length === 0 && (
                <p className="text-sm text-secondary">No messages yet.</p>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === "staff" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                      m.sender === "staff"
                        ? "bg-accent text-white"
                        : "bg-primary text-secondary"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={send}
              className="flex items-center gap-2 border-t border-white/10 p-3"
            >
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type your reply…"
                aria-label="Reply to student"
                className="w-full rounded-full border border-white/15 bg-primary px-4 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending}
                aria-label="Send reply"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent/90 disabled:opacity-50"
              >
                <Send className="size-4" aria-hidden="true" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-secondary">
            Select a conversation
          </div>
        )}
      </div>
    </div>
  );
}
