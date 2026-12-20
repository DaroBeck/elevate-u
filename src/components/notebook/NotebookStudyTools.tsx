"use client";

import { BookOpen, FileText, FlaskConical, List, Network, NotebookPen, ScanLine, TriangleRight, X } from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { getNotebookOutline, notebookTemplates, type NotebookHeading, type NotebookTemplate } from "@/lib/notebookStudyTools";
import styles from "./NotebookStudyTools.module.css";

export type { NotebookHeading } from "@/lib/notebookStudyTools";

const icons = {
  blank: FileText,
  lesson: NotebookPen,
  cornell: BookOpen,
  "worked-example": TriangleRight,
  "paper-review": ScanLine,
  connections: Network,
  recall: List,
  practical: FlaskConical,
} satisfies Record<NotebookTemplate["id"], typeof FileText>;

export function NotebookTemplateChooser({
  onChoose,
  onCancel,
}: {
  onChoose: (content: JSONContent, title: string) => void;
  onCancel?: () => void;
}) {
  return (
    <section className={styles.chooser} aria-label="Choose a page template">
      <div className={styles.header}>
        <div>
          <h3>New page</h3>
          <p>Start blank or pick a layout for the way you’re studying.</p>
        </div>
        {onCancel && (
          <button type="button" className={styles.cancel} onClick={onCancel} aria-label="Close template chooser">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <ul className={styles.grid}>
        {notebookTemplates.map(template => {
          const Icon = icons[template.id];
          return (
            <li key={template.id}>
              <button type="button" className={styles.template} onClick={() => onChoose(template.create(), template.id === "blank" ? "Untitled page" : template.title)}>
                <span className={styles.icon}><Icon size={18} aria-hidden="true" /></span>
                <span><strong>{template.title}</strong><small>{template.description}</small></span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function NotebookOutline({
  content,
  onJump,
}: {
  content: JSONContent;
  onJump: (heading: NotebookHeading) => void;
}) {
  const entries = getNotebookOutline(content);
  const baseline = entries.length ? Math.min(...entries.map(entry => entry.level)) : 1;
  return (
    <section className={styles.outline} aria-label="Page outline">
      <h3><List size={16} aria-hidden="true" /> On this page</h3>
      {entries.length ? (
        <nav aria-label="Page headings">
          <ol>
            {entries.map(entry => (
              <li key={entry.index} style={{ paddingInlineStart: `${Math.min(3, Math.max(0, entry.level - baseline)) * 0.7}em` }}>
                <button type="button" className={styles.outlineLink} onClick={() => onJump(entry)}>
                  {entry.text}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      ) : (
        <p>Add headings to jump between sections of this page.</p>
      )}
    </section>
  );
}
