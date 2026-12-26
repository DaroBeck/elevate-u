"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import type { HeaderLevelMenu } from "@/lib/navigation";
import { LevelSubjectsMenu } from "./LevelSubjectsMenu";

// GCSE and IGCSE share one subject flyout; AS/A and Scotland retain
// a level switch, initially on the qualification being browsed.
export function CombinedLevelMenu({ menu, stacked = false, onNavigate }: { menu: HeaderLevelMenu; stacked?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() ?? "";
  const current = menu.levels.find((level) => pathname === level.href || pathname.startsWith(level.href + "/"));
  const [chosen, setChosen] = useState(current?.href ?? menu.levels[0].href);
  const level = menu.levels.find((item) => item.href === chosen) ?? menu.levels[0];

  if (menu.levels[0]?.href === "/gcse" && menu.levels[1]?.href === "/igcse") {
    return <LevelSubjectsMenu levelHref="/gcse" levelLabel="GCSE & IGCSE" combinedGcse stacked={stacked} onNavigate={onNavigate} />;
  }
  if (menu.levels.length === 1) {
    return <LevelSubjectsMenu levelHref={level.href} levelLabel={level.label} stacked={stacked} onNavigate={onNavigate} />;
  }
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={`Choose ${menu.label}`} className={`flex ${stacked ? "w-full" : "w-72"} rounded-lg border border-white/10 bg-white/5 p-0.5`}>
        {menu.levels.map((item) => {
          const active = item.href === level.href;
          return (
            <button
              key={item.href}
              type="button"
              aria-pressed={active}
              onClick={() => setChosen(item.href)}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                active ? "bg-accent text-white" : "text-secondary hover:bg-white/5 hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <LevelSubjectsMenu key={level.href} levelHref={level.href} levelLabel={level.label} stacked={stacked} onNavigate={onNavigate} />
    </div>
  );
}
