"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useActionState } from "react";
import { ArrowUpRight, Bug, CheckCircle, Flame, Lightbulb, Megaphone, Pin, Search, Sparkles, ThumbsUp, Wrench, Package } from "lucide-react";
import { updateCategories, type SiteUpdate, type UpdateCategory } from "@/lib/siteUpdates";
import { submitSuggestion, type SubmitSuggestionResult } from "@/lib/actions/suggestions";

const reactionsKey = "elevateu:update-reactions";
const categoryIcon: Record<UpdateCategory, typeof Sparkles> = { resources: Package, feature: Sparkles, improvement: Flame, fix: Wrench };
const categoryTone: Record<UpdateCategory, string> = {
  resources: "bg-cap/15 text-cap border-cap/30",
  feature: "bg-brain/15 text-brain border-brain/30",
  improvement: "bg-accent/15 text-accent border-accent/30",
  fix: "bg-diploma/15 text-diploma border-diploma/30",
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
}

function useReactions() {
  const [liked, setLiked] = useState<Set<string>>(new Set());
  useEffect(() => {
    const read = () => {
      try { setLiked(new Set(JSON.parse(localStorage.getItem(reactionsKey) ?? "[]") as string[])); } catch { setLiked(new Set()); }
    };
    read();
    const onStorage = (event: StorageEvent) => { if (event.key === reactionsKey) read(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const toggle = (id: string) => setLiked(previous => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    try { localStorage.setItem(reactionsKey, JSON.stringify([...next])); } catch { /* private mode */ }
    return next;
  });
  return { liked, toggle };
}

export function UpdatesBoard({ updates, launched }: { updates: SiteUpdate[]; launched: boolean }) {
  const [category, setCategory] = useState<UpdateCategory | "all">("all");
  const [query, setQuery] = useState("");
  const { liked, toggle } = useReactions();
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const update of updates) map.set(update.category, (map.get(update.category) ?? 0) + 1);
    return map;
  }, [updates]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return updates
      .filter(update => category === "all" || update.category === category)
      .filter(update => !q || [update.title, update.body, ...(update.tags ?? [])].join(" ").toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.date.localeCompare(a.date));
  }, [category, query, updates]);

  return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
    <div className="min-w-0">
      {!launched ? <p className="rounded-2xl border border-dashed border-[var(--surface-border)] p-8 text-sm text-secondary">Nothing has been published here yet.</p> : <>
      <div className="sticky top-32 z-10 -mx-1 flex flex-col gap-3 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 shadow-sm backdrop-blur sm:flex-row sm:items-center">
        <div role="group" aria-label="Filter updates" className="flex flex-wrap gap-1.5">
          <FilterChip active={category === "all"} onClick={() => setCategory("all")}>All <span className="tabular-nums opacity-70">{updates.length}</span></FilterChip>
          {(Object.keys(updateCategories) as UpdateCategory[]).map(key => <FilterChip key={key} active={category === key} onClick={() => setCategory(key)}>
            {updateCategories[key].plural} <span className="tabular-nums opacity-70">{counts.get(key) ?? 0}</span>
          </FilterChip>)}
        </div>
        <label className="flex min-h-10 flex-1 items-center gap-2 rounded-full border border-[var(--surface-border)] bg-primary px-3 sm:max-w-56 sm:ml-auto">
          <Search className="size-4 shrink-0 text-secondary" aria-hidden="true" />
          <span className="sr-only">Search updates</span>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search updates"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none" />
        </label>
      </div>

      <ol className="mt-5 space-y-3" aria-label="Updates">
        {shown.map(update => <UpdatePost key={update.id} update={update} liked={liked.has(update.id)} onLike={() => toggle(update.id)} />)}
        {!shown.length && <li className="rounded-2xl border border-dashed border-[var(--surface-border)] p-8 text-center text-sm text-secondary">No updates match. Try another word or category.</li>}
      </ol>
      </>}
    </div>

    <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start" aria-label="Get in touch">
      <FeedbackPanel />
      {launched && <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5">
        <h2 className="flex items-center gap-2 font-bold"><Megaphone className="size-4 text-brain" aria-hidden="true" />Never miss an update</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-secondary">Create a free account and we’ll show new resources for your subjects on My Desk as soon as they land.</p>
        <Link href="/sign-up" prefetch={false} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--site-action)] px-4 text-sm font-bold text-white hover:opacity-90">Create a free account</Link>
      </section>}
    </aside>
  </div>;
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick}
    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors ${active ? "border-accent bg-accent text-white" : "border-[var(--surface-border)] text-foreground hover:border-accent"}`}>
    {children}
  </button>;
}

function UpdatePost({ update, liked, onLike }: { update: SiteUpdate; liked: boolean; onLike: () => void }) {
  const Icon = categoryIcon[update.category];
  return <li>
    <article className={`group rounded-2xl border bg-[var(--surface)] p-5 transition-colors hover:border-[var(--surface-border-strong)] sm:p-6 ${update.pinned ? "border-accent/40" : "border-[var(--surface-border)]"}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <span className="flex size-9 items-center justify-center rounded-full bg-plum text-sm font-black text-diploma" aria-hidden="true">E</span>
        <span className="min-w-0">
          <span className="block font-bold text-foreground">ElevateU team</span>
          <time dateTime={update.date} className="text-secondary">{formatDate(update.date)}</time>
        </span>
        <span className={`ml-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${categoryTone[update.category]}`}>
          <Icon className="size-3.5" aria-hidden="true" />{updateCategories[update.category].label}
        </span>
        {update.pinned && <span className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] px-2.5 py-1 font-semibold text-secondary"><Pin className="size-3.5" aria-hidden="true" />Pinned</span>}
      </header>
      <h2 className="mt-4 text-lg font-bold leading-snug sm:text-xl">{update.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-secondary sm:text-[0.95rem]">{update.body}</p>
      <footer className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={liked} onClick={onLike}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${liked ? "border-accent bg-accent/15 text-accent" : "border-[var(--surface-border)] text-secondary hover:text-foreground"}`}>
          <ThumbsUp className="size-3.5" aria-hidden="true" />{liked ? "Helpful · thanks!" : "Helpful"}
        </button>
        {update.tags?.map(tag => <span key={tag} className="rounded-full bg-[var(--surface-strong)] px-2.5 py-1 text-xs text-secondary">#{tag.toLowerCase().replace(/\s+/g, "-")}</span>)}
        {update.link && <Link href={update.link.href} className="ml-auto inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-accent underline-offset-4 hover:underline">
          {update.link.label}<ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>}
      </footer>
    </article>
  </li>;
}

function FeedbackPanel() {
  const [kind, setKind] = useState<"idea" | "bug">("idea");
  const [state, action, pending] = useActionState(async (_: SubmitSuggestionResult | null, form: FormData) => {
    const page = String(form.get("page") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    if (kind === "bug" && message) form.set("message", `[Bug report]${page ? ` Page: ${page}\n` : "\n"}${message}`);
    return submitSuggestion(form);
  }, null);
  const field = "mt-1 block w-full rounded-xl border border-[var(--surface-border)] bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary focus:border-accent focus:outline-none";
  return <section id="feedback" className="scroll-mt-36 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5">
    <h2 className="font-bold">Have a suggestion or found a bug?</h2>
    <p className="mt-1 text-sm text-secondary">Tell us. The best ideas end up on this board.</p>
    <div role="tablist" aria-label="Feedback type" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-primary p-1">
      {([["idea", "Suggest an idea", Lightbulb], ["bug", "Report a bug", Bug]] as const).map(([id, label, Icon]) =>
        <button key={id} type="button" role="tab" aria-selected={kind === id} onClick={() => setKind(id)}
          className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${kind === id ? "bg-[var(--surface-strong)] text-foreground shadow-sm" : "text-secondary hover:text-foreground"}`}>
          <Icon className="size-3.5" aria-hidden="true" />{label}
        </button>)}
    </div>
    {state?.ok ? <p role="status" className="mt-4 flex items-start gap-2 text-sm"><CheckCircle className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />Thanks, we’ve got it. Keep an eye on this board.</p> : null}
    <form action={action} className="mt-3 space-y-3">
      {kind === "bug" && <label className="block text-sm font-semibold">Which page?<input name="page" className={field} placeholder="e.g. GCSE Biology past papers" maxLength={200} /></label>}
      <label className="block text-sm font-semibold">{kind === "bug" ? "What went wrong?" : "Your idea"}
        <textarea name="message" required rows={4} maxLength={2000} className={field}
          placeholder={kind === "bug" ? "What did you do, and what happened instead?" : "A resource, a tool, a subject… anything that would help."} />
      </label>
      <label className="block text-sm font-semibold">Email <span className="font-normal text-secondary">(optional, if you’d like a reply)</span><input name="email" type="email" className={field} maxLength={200} /></label>
      <button disabled={pending} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60">
        {pending ? "Sending…" : kind === "bug" ? "Send bug report" : "Send suggestion"}
      </button>
      {state && !state.ok && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
    </form>
  </section>;
}
