"use client";

import { ChevronDown } from "lucide-react";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";

// Lets items rendered inside a dropdown close it after a selection (e.g. once
// a subject's exam board is picked).
const NavDropdownCloseContext = createContext<() => void>(() => {});
export const useNavDropdownClose = () => useContext(NavDropdownCloseContext);

export function NavDropdown({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative"
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => {
        if (!open || e.key !== "Escape" || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }}>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="flex items-center gap-1 rounded-md px-1.5 xl:px-2 py-2 text-[0.8rem] xl:text-sm font-semibold tracking-wide text-foreground/90 hover:text-accent transition-colors whitespace-nowrap"
      >
        {label}
        <ChevronDown
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div id={panelId} className="absolute left-0 top-full z-40 mt-1 min-w-56 rounded-xl border border-white/10 bg-primary-light p-2 shadow-xl shadow-black/40">
          <NavDropdownCloseContext.Provider value={() => setOpen(false)}>
            {children}
          </NavDropdownCloseContext.Provider>
        </div>
      )}
    </div>
  );
}
