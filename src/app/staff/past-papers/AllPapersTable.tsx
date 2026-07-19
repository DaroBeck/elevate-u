"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";

export type TablePaper = {
  id: string;
  level: string;
  subjectSlug: string;
  boardCode: string;
  year: number;
  group: string;
  title: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type SortKey = "edited" | "added" | "year" | "subject";
type StatusFilter = "all" | "published" | "draft";

const control =
  "rounded-lg border border-white/15 bg-primary px-3 py-1.5 text-sm text-foreground";

function isoDay(date: Date) {
  return new Date(date).toISOString().slice(0, 10);
}

function subjectName(level: string, slug: string) {
  return resolveSubjectForLevel(level as Level, slug) ?? slug;
}

function levelName(level: string) {
  return levelLabels[level as Level] ?? level;
}

export function AllPapersTable({ papers }: { papers: TablePaper[] }) {
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [boardFilter, setBoardFilter] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("edited");

  // Distinct levels/boards actually present, for the filter dropdowns.
  const levels = useMemo(
    () => [...new Set(papers.map((p) => p.level))].sort(),
    [papers],
  );
  const boards = useMemo(
    () => [...new Set(papers.map((p) => p.boardCode))].sort(),
    [papers],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = papers.filter((p) => {
      if (levelFilter && p.level !== levelFilter) return false;
      if (boardFilter && p.boardCode !== boardFilter) return false;
      if (status === "published" && !p.isPublished) return false;
      if (status === "draft" && p.isPublished) return false;
      if (q) {
        const hay =
          `${p.title} ${subjectName(p.level, p.subjectSlug)} ${p.group} ${p.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sort) {
        case "added":
          return +new Date(b.createdAt) - +new Date(a.createdAt);
        case "year":
          return b.year - a.year;
        case "subject":
          return subjectName(a.level, a.subjectSlug).localeCompare(
            subjectName(b.level, b.subjectSlug),
          );
        case "edited":
        default:
          return +new Date(b.updatedAt) - +new Date(a.updatedAt);
      }
    });
    return sorted;
  }, [papers, search, levelFilter, boardFilter, status, sort]);

  if (papers.length === 0) return null;

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-foreground">All papers</h2>
        <span className="text-sm text-secondary">
          {rows.length} of {papers.length}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, subject…"
          className={`${control} min-w-[12rem] flex-1`}
        />
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className={control}
          aria-label="Filter by level"
        >
          <option value="">All levels</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {levelName(l)}
            </option>
          ))}
        </select>
        <select
          value={boardFilter}
          onChange={(e) => setBoardFilter(e.target.value)}
          className={control}
          aria-label="Filter by board"
        >
          <option value="">All boards</option>
          {boards.map((b) => (
            <option key={b} value={b}>
              {b.toUpperCase()}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className={control}
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className={control}
          aria-label="Sort by"
        >
          <option value="edited">Recently edited</option>
          <option value="added">Recently added</option>
          <option value="year">Year (newest)</option>
          <option value="subject">Subject (A–Z)</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[52rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-secondary">
              <th className="px-3 py-2 font-semibold">Level</th>
              <th className="px-3 py-2 font-semibold">Subject</th>
              <th className="px-3 py-2 font-semibold">Board</th>
              <th className="px-3 py-2 font-semibold">Year</th>
              <th className="px-3 py-2 font-semibold">Paper / Unit</th>
              <th className="px-3 py-2 font-semibold">Title</th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 font-semibold">Updated</th>
              <th className="px-3 py-2 font-semibold" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-3 py-8 text-center text-secondary"
                >
                  No papers match these filters.
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-white/5 last:border-0 hover:bg-white/5"
                >
                  <td className="whitespace-nowrap px-3 py-2 text-secondary">
                    {levelName(p.level)}
                  </td>
                  <td className="px-3 py-2 font-medium text-foreground">
                    {subjectName(p.level, p.subjectSlug)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-secondary">
                    {p.boardCode.toUpperCase()}
                  </td>
                  <td className="px-3 py-2 text-secondary">{p.year}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-secondary">
                    {p.group}
                  </td>
                  <td className="px-3 py-2 text-foreground">{p.title}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.isPublished
                          ? "bg-accent/15 text-accent"
                          : "bg-gold/15 text-gold"
                      }`}
                    >
                      {p.isPublished ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-secondary/80">
                    {isoDay(p.updatedAt)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <Link
                      href={`/staff/past-papers?level=${p.level}&subject=${p.subjectSlug}&board=${p.boardCode}`}
                      className="font-semibold text-accent hover:underline"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
