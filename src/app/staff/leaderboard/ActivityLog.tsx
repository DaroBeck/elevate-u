"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActivityRow } from "@/lib/masteryStore";
import { deleteXpEntry } from "../actions";

function isoDay(date: Date) {
  return new Date(date).toISOString().slice(0, 16).replace("T", " ");
}

export function ActivityLog({
  rows,
  canDelete,
}: {
  rows: ActivityRow[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center text-sm text-secondary">
        No XP activity yet.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10">
      {msg && (
        <p className="border-b border-white/10 px-4 py-2 text-xs text-secondary">{msg}</p>
      )}
      <ul>
        {rows.map((row) => (
          <li
            key={`${row.kind}-${row.id}`}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-4 py-3 text-sm last:border-0"
          >
            <div className="min-w-0">
              <span className="font-medium text-foreground">{row.name}</span>
              <span className="text-secondary"> — {row.description}</span>
              <span className="block text-xs text-secondary/70">{isoDay(row.createdAt)}</span>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`font-semibold ${row.xp >= 0 ? "text-accent" : "text-red-400"}`}
              >
                {row.xp >= 0 ? "+" : ""}
                {row.xp} XP
              </span>
              {canDelete && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await deleteXpEntry(row.kind, row.id);
                      setMsg(res.message ?? "");
                      if (res.ok) router.refresh();
                    })
                  }
                  aria-label="Delete entry"
                  className="rounded-full p-1.5 text-secondary hover:bg-red-400/10 hover:text-red-400 disabled:opacity-60 transition-colors"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
