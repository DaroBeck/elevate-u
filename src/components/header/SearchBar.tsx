"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchBar({ className = "" }: { className?: string }) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className={`flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 focus-within:border-accent transition-colors ${className}`}
    >
      <Search className="size-4 text-secondary shrink-0" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search subjects, topics..."
        aria-label="Search subjects and topics"
        className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none"
      />
    </form>
  );
}
