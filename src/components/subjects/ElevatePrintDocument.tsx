"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Printer } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./ElevatePrintDocument.module.css";

export function ElevatePrintDocument({ title, eyebrow, description, backHref, backLabel = "Back to subject", children }: {
  title: string;
  eyebrow: string;
  description?: string;
  backHref: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return <div className={styles.document} data-elevate-print>
    <nav className={styles.toolbar} aria-label="Print options">
      <Link href={backHref}><ArrowLeft size={16} aria-hidden="true" />{backLabel}</Link>
      <button type="button" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Print / Save as PDF</button>
    </nav>
    <header className={styles.title}>
      <Image src="/branding/logo.png" width={112} height={38} alt="ElevateU" className={styles.logo} />
      <p>{eyebrow}</p>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
    <div className={styles.watermark} aria-hidden="true">
      {Array.from({ length: 5 }, (_, row) => <div key={row} className={styles.watermarkRow}>
        {Array.from({ length: row % 2 ? 4 : 3 }, (_, column) => <div key={column} className={styles.watermarkTile}>
          <Image src="/branding/logo.png" width={112} height={38} alt="" loading="eager" />
          <span>ElevateU</span>
        </div>)}
      </div>)}
    </div>
    <div className={styles.content}>{children}</div>
  </div>;
}
