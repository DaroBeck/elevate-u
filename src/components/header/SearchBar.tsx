"use client";

import { RecentlyOpened } from "@/components/search/RecentlyOpened";
import Link from "next/link";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function SearchBar({ className = "" }: { className?: string }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActive(false);
    if (!query.trim()) { router.push("/search"); return; }
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      onFocus={() => setActive(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(false); }}
      onClick={event => { if ((event.target as Element).closest("a")) setActive(false); }}
      onKeyDown={event => { if (event.key === "Escape" && active && !query.trim()) { event.preventDefault(); event.stopPropagation(); inputRef.current?.focus(); setActive(false); } }}
      role="search"
      className={`relative flex items-center gap-2 rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface)] px-3 py-1.5 focus-within:border-accent transition-colors ${className}`}
    >
      <Search className="size-4 text-secondary shrink-0" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search subjects, topics..."
        aria-label="Search subjects and topics"
        className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none"
      />
      {active && !query.trim() && <div className="absolute left-0 top-full z-50 mt-2 w-full min-w-0 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-xl sm:w-72">
        <RecentlyOpened />
        <Link href="/search" className="block rounded-lg px-2 py-2 text-sm font-semibold text-accent hover:underline">Browse subjects and compare boards</Link>
      </div>}
    </form>
  );
}
