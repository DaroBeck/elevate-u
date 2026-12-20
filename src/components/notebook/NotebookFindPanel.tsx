"use client";

import type { Editor } from "@tiptap/react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { findNotebookText, replaceNotebookMatches } from "./notebookFindEngine";
import { highlightNotebookFind, revealNotebookFind } from "./notebookFindHighlight";
import styles from "./NotebookEditor.module.css";

type Props = { editor: Editor; revision: number; editable: boolean; onClose: () => void };

export function NotebookFindPanel({ editor, editable, onClose }: Props) {
  const field = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [targeted, setTargeted] = useState(false);
  const [feedback, setFeedback] = useState("");
  const doc = editor.state.doc;
  const result = useMemo(() => findNotebookText(doc, term, caseSensitive), [doc, term, caseSensitive]);
  const activeIndex = Math.min(index, Math.max(result.matches.length - 1, 0));
  const selected = result.matches[activeIndex];

  useEffect(() => { field.current?.focus(); }, []);
  useEffect(() => { highlightNotebookFind(editor, result.matches, selected); }, [editor, result.matches, selected]);
  useEffect(() => () => { highlightNotebookFind(editor, []); }, [editor]);

  function go(direction: 1 | -1) {
    if (!result.matches.length) return;
    const next = (activeIndex + direction + result.matches.length) % result.matches.length;
    setIndex(next);
    setTargeted(true);
    setFeedback("");
    revealNotebookFind(editor, result.matches[next]);
  }
  function replace(all: boolean) {
    if (!editable || editor.isDestroyed || !selected || all && result.truncated) return;
    const ranges = all ? result.matches : [selected];
    const tr = replaceNotebookMatches(editor.state, ranges, replacement);
    if (!tr) {
      setFeedback("Nothing replaced. Try shortening the replacement or using fewer matches.");
      return;
    }
    editor.view.dispatch(tr);
    const remaining = findNotebookText(editor.state.doc, term, caseSensitive).matches;
    const at = all ? 0 : remaining.findIndex(match => match.from >= selected.from + replacement.length);
    setIndex(Math.max(0, at));
    setTargeted(remaining.length > 0 && !all);
    setFeedback(ranges.length === 1 ? "Replaced 1 match." : "Replaced " + ranges.length + " matches.");
    if (remaining.length && !all) revealNotebookFind(editor, remaining[Math.max(0, at)]);
  }

  const count = result.matches.length;
  const matchLabel = !term ? "Search this note" : !count ? "No matches" :
    result.truncated ? (activeIndex + 1) + " of first " + count + " matches" :
    (activeIndex + 1) + " of " + count + (count === 1 ? " match" : " matches");
  return <section className={styles.findPanel} aria-label="Find in note">
    <form onSubmit={event => {
      event.preventDefault();
      if (targeted) go(1);
      else if (selected) { revealNotebookFind(editor, selected); setTargeted(true); }
    }}>
      <label>Find
        <input ref={field} type="search" maxLength={180} value={term} placeholder="Search this note…" onChange={event => {
          setTerm(event.target.value); setIndex(0); setTargeted(false); setFeedback("");
        }} onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault(); go(event.key === "ArrowDown" ? 1 : -1);
          } else if (event.key === "Enter" && event.shiftKey) {
            event.preventDefault(); go(-1);
          }
        }} />
      </label>
      <span className={styles.findCount} role="status">{matchLabel}</span>
      <button type="button" className={styles.tool} aria-label="Previous match" disabled={!count} onClick={() => go(-1)}>
        <ChevronUp size={17} aria-hidden />
      </button>
      <button type="button" className={styles.tool} aria-label="Next match" disabled={!count} onClick={() => go(1)}>
        <ChevronDown size={17} aria-hidden />
      </button>
      <label className={styles.findCheck}><input type="checkbox" checked={caseSensitive} onChange={event => {
        setCaseSensitive(event.target.checked); setIndex(0); setTargeted(false); setFeedback("");
      }} /> Match case</label>
      {editable && <button type="button" className={styles.small} aria-expanded={replaceOpen} onClick={() => setReplaceOpen(value => !value)}>Replace</button>}
      <button type="button" className={styles.tool} aria-label="Close find" onClick={onClose}><X size={17} aria-hidden /></button>
    </form>
    {editable && replaceOpen && <form onSubmit={event => { event.preventDefault(); replace(false); }}>
      <label>Replace with
        <input type="text" maxLength={500} value={replacement} onChange={event => setReplacement(event.target.value)}
          placeholder="Leave empty to remove the match" />
      </label>
      <button type="submit" className={styles.small} disabled={!selected}>Replace current</button>
      <button type="button" className={styles.small} disabled={!selected || result.truncated} onClick={() => replace(true)}>Replace all</button>
      {result.truncated && <p className={styles.hint}>Narrow the search before replacing all matches.</p>}
    </form>}
    {feedback && <p className={styles.findCount} role="status">{feedback}</p>}
  </section>;
}
