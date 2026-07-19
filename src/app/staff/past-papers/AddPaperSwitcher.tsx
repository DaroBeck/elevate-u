"use client";

import { useState } from "react";
import { BulkPaperForm } from "./BulkPaperForm";
import { PaperForm } from "./PaperForm";

export function AddPaperSwitcher({
  level,
  subjectSlug,
  boardCode,
  canPublish,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  canPublish: boolean;
}) {
  const [mode, setMode] = useState<"one" | "many">("one");

  return (
    <div className="mt-6">
      <div className="inline-flex rounded-full border border-white/15 bg-white/5 p-1">
        {(
          [
            { id: "one", label: "Add one" },
            { id: "many", label: "Add multiple" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMode(t.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              mode === t.id
                ? "bg-accent text-primary"
                : "text-secondary hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {mode === "one" ? (
        <PaperForm
          level={level}
          subjectSlug={subjectSlug}
          boardCode={boardCode}
          canPublish={canPublish}
        />
      ) : (
        <BulkPaperForm
          level={level}
          subjectSlug={subjectSlug}
          boardCode={boardCode}
          canPublish={canPublish}
        />
      )}
    </div>
  );
}
