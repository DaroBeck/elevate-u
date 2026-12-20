"use client";

import { Coffee, Moon, Sun } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { THEME_COOKIE, type SiteTheme } from "@/lib/siteTheme";

const modes = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "cozy", label: "Cozy", icon: Coffee },
] as const;

const ThemeContext = createContext<{ theme: SiteTheme; change: (next: SiteTheme) => void } | null>(null);

export function SiteThemeProvider({ initial, children }: { initial: SiteTheme; children: ReactNode }) {
  const [theme, setTheme] = useState(initial);
  function change(next: SiteTheme) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  }
  return <ThemeContext.Provider value={{ theme, change }}>{children}</ThemeContext.Provider>;
}

export function useSiteTheme(): SiteTheme {
  return useContext(ThemeContext)?.theme ?? "dark";
}

export function ThemePicker({ className = "" }: { className?: string }) {
  const state = useContext(ThemeContext);
  if (!state) return null;
  return <div role="group" aria-label="Colour theme" className={`site-theme-picker ${className}`}>
    {modes.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={state.theme === id} onClick={() => state.change(id)}>
      <Icon size={15} aria-hidden="true" /> {label}
    </button>)}
  </div>;
}
