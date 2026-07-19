"use client";

import { Bot, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getMyMessages, sendMyMessage } from "@/app/chat/actions";
import type { ChatMessageDTO } from "@/lib/chatStore";

type Status = "loading" | "needsAuth" | "unavailable" | "ready";

export function ChatWidget() {
  const [status, setStatus] = useState<Status>("loading");
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Initial load.
  useEffect(() => {
    let active = true;
    getMyMessages().then((res) => {
      if (!active) return;
      if (res.needsAuth) setStatus("needsAuth");
      else if (res.unavailable) setStatus("unavailable");
      else {
        setStatus("ready");
        setMessages(res.messages);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Poll for new messages (e.g. staff replies) while the chat is open.
  useEffect(() => {
    if (status !== "ready") return;
    const t = setInterval(async () => {
      const res = await getMyMessages();
      if (res.ok) setMessages(res.messages);
    }, 4000);
    return () => clearInterval(t);
  }, [status]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    // Optimistic append.
    const optimistic: ChatMessageDTO = {
      id: `tmp-${Date.now()}`,
      sender: "user",
      authorName: "You",
      body: text,
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setInput("");
    const res = await sendMyMessage(text);
    if (res.ok) setMessages(res.messages);
    setSending(false);
  }

  return (
    <div className="flex h-full flex-col rounded-3xl border border-white/10 bg-white/5">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <span className="flex size-9 items-center justify-center rounded-full bg-accent/15">
          <Bot className="size-4 text-accent" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-foreground">ElevateU Chat</p>
          <p className="text-xs text-secondary">
            {status === "ready"
              ? "We'll reply as soon as we're online"
              : "Live support"}
          </p>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-5 py-4"
      >
        {status === "loading" && (
          <p className="text-sm text-secondary">Loading…</p>
        )}

        {status === "needsAuth" && (
          <div className="rounded-2xl bg-primary px-4 py-3 text-sm text-secondary">
            <p>Sign in to start a live chat with our team.</p>
            <Link
              href="/sign-in"
              className="mt-3 inline-flex rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent/90"
            >
              Sign in
            </Link>
          </div>
        )}

        {status === "unavailable" && (
          <p className="rounded-2xl bg-primary px-4 py-3 text-sm text-secondary">
            Live chat isn&apos;t available right now — please use the contact
            form and we&apos;ll get back to you by email.
          </p>
        )}

        {status === "ready" && messages.length === 0 && (
          <p className="rounded-2xl bg-primary px-4 py-2 text-sm text-secondary">
            Hi! 👋 Send us a message and our team will get back to you here.
          </p>
        )}

        {status === "ready" &&
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                  message.sender === "user"
                    ? "bg-accent text-white"
                    : "bg-primary text-secondary"
                }`}
              >
                {message.sender === "staff" && message.authorName && (
                  <p className="mb-0.5 text-[11px] font-semibold text-accent">
                    {message.authorName}
                  </p>
                )}
                {message.body}
              </div>
            </div>
          ))}
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-white/10 p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={status !== "ready"}
          placeholder={
            status === "ready" ? "Type a message..." : "Sign in to chat"
          }
          aria-label="Type a chat message"
          className="w-full rounded-full border border-white/15 bg-primary px-4 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={status !== "ready" || sending}
          aria-label="Send message"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent/90 disabled:opacity-50"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
