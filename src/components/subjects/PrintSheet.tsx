"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";

/**
 * Prints a clean, branded A4 sheet straight from the page the student is on:
 * the sheet is rendered off-screen under <body>, the print dialog opens, and
 * it is removed afterwards. No separate print page, no "Back" link.
 */
export function PrintSheetButton({ title, eyebrow, description, children, className, label = "Print / Save as PDF" }: {
  title: string;
  eyebrow: string;
  description?: string;
  children: () => ReactNode;
  className?: string;
  label?: string;
}) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done, { once: true });
    // Let the logo decode before the dialog snapshots the page.
    const timer = window.setTimeout(() => {
      try { window.print(); } catch { done(); }
    }, 150);
    return () => { window.clearTimeout(timer); window.removeEventListener("afterprint", done); };
  }, [printing]);
  return <>
    <button type="button" onClick={() => setPrinting(true)} className={className}>
      <Printer className="size-4" aria-hidden="true" />{label}
    </button>
    {printing && createPortal(<div className={styles.sheet} data-print-root>
      <header className={styles.header}>
        <Image src="/branding/logo.png" width={112} height={38} alt="ElevateU" loading="eager" className={styles.logo} />
        <div>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </header>
      <div className={styles.content}>{children()}</div>
      <footer className={styles.footer}>ElevateU · {typeof window === "undefined" ? "" : window.location.host + window.location.pathname}</footer>
    </div>, document.body)}
  </>;
}

export const printStyles = {
  amber: "ps-amber",
  box: "ps-box",
  bullets: "ps-bullets",
  content: "ps-content",
  description: "ps-description",
  eyebrow: "ps-eyebrow",
  footer: "ps-footer",
  green: "ps-green",
  group: "ps-group",
  header: "ps-header",
  keep: "ps-keep",
  logo: "ps-logo",
  muted: "ps-muted",
  notes: "ps-notes",
  red: "ps-red",
  sheet: "ps-sheet",
  sub: "ps-sub",
} as const;
const styles = printStyles;
