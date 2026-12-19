"use client";

import { ArrowUpRight, Map as MapIcon, Search, Star, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { searchNotebookNotes, type NotebookState } from "@/lib/notebook";
import { buildNotebookGraph, notebookGraphPath, notebookMapPoints, notebookMentionCandidates, notebookNeighborhood, notebookQuickResults, NOTEBOOK_MAP_SIZE } from "@/lib/notebookDiscovery";
import styles from "./NotebookDiscovery.module.css";

type DiscoveryProps = { state: NotebookState; onOpenNote: (id: string) => void };
const mapLimit = 26;

export function NotebookGraph({ state, noteId, onOpenNote }: DiscoveryProps & { noteId?: string }) {
  const graph = useMemo(() => buildNotebookGraph(state), [state]);
  const [selected, setSelected] = useState<string>();
  const focus = selected && graph.notes.has(selected) ? selected : noteId && graph.notes.has(noteId) ? noteId : graph.notes.keys().next().value;
  const [scope, setScope] = useState<"global" | "local">("global");
  const [view, setView] = useState<"map" | "list">("map");
  const [hops, setHops] = useState(1);
  const [filter, setFilter] = useState("");
  const [notebook, setNotebook] = useState("");
  const [zoom, setZoom] = useState(100);
  const [destination, setDestination] = useState("");
  const [listLimit, setListLimit] = useState(28);
  const [mentionsChecked, setMentionsChecked] = useState<string>();
  const path = useMemo(() => focus && destination ? notebookGraphPath(graph, focus, destination) : [], [graph, focus, destination]);
  const pathMembers = new Set(path);
  const pathEdges = new Set<string>();
  for (let i = 1; i < path.length; i++) pathEdges.add([path[i - 1], path[i]].sort().join(":"));
  const matches = useMemo(() => {
    const neighborhood = scope === "local" && focus ? notebookNeighborhood(graph, focus, hops) : null;
    const notes = searchNotebookNotes(state, filter, notebook ? { notebookId: notebook } : {});
    return notes.filter(note => !neighborhood || neighborhood.has(note.id));
  }, [graph, state, filter, notebook, scope, focus, hops]);
  // Keep the selected page and route visible ahead of the bounded map’s other pages.
  const pinned = (id: string) => id === focus || pathMembers.has(id);
  const sorted = [...matches.filter(note => pinned(note.id)), ...matches.filter(note => !pinned(note.id))];
  const mapNotes = sorted.slice(0, mapLimit);
  const points = view === "map" ? notebookMapPoints(mapNotes.map(note => note.id), focus) : [];
  const positions = new Map(points.map(point => [point.id, point]));
  const visibleEdges = view === "map" ? graph.edges.filter(edge => positions.has(edge.a) && positions.has(edge.b)) : [];
  const current = focus ? graph.notes.get(focus) : undefined;
  const neighbors = useMemo(() => focus ? graph.edges.filter(edge => edge.a === focus || edge.b === focus) : [], [graph, focus]);
  const mentions = useMemo(() => focus && mentionsChecked === focus ? notebookMentionCandidates(graph, focus) : null, [graph, focus, mentionsChecked]);
  const heading = useId();
  const displayPoints = points.map(point => ({ ...point, note: graph.notes.get(point.id)! }));
  function pick(id: string) {
    if (focus !== id) {
      setSelected(id);
      setDestination("");
    }
  }

  if (!graph.notes.size) return <section className={styles.graph}><h3>Page connections</h3><p className={styles.hint}>Create a page and link to another page to start a map.</p></section>;

  return (
    <section className={styles.graph} aria-labelledby={heading}>
      <div className={styles.graphHeading}>
        <div><h3 id={heading}><MapIcon aria-hidden="true" size={18} /> Page connections</h3><p className={styles.hint}>{graph.notes.size} {graph.notes.size === 1 ? "page" : "pages"} · {graph.edges.length} {graph.edges.length === 1 ? "connection" : "connections"}</p></div>
        <div className={styles.segment} role="group" aria-label="View connections">
          <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Map</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        </div>
      </div>
      <div className={styles.filters}>
        <div className={styles.segment} role="group" aria-label="Connection scope">
          <button type="button" aria-pressed={scope === "global"} onClick={() => {setScope("global");setListLimit(28);}}>All pages</button>
          <button type="button" aria-pressed={scope === "local"} onClick={() => {setScope("local");setListLimit(28);}}>Around selected page</button>
        </div>
        {scope === "local" && <label>Distance<select value={hops} onChange={e => setHops(Number(e.target.value))}><option value={1}>Direct links</option><option value={2}>Two links away</option></select></label>}
        <label>Notebook<select value={notebook} onChange={e => {setNotebook(e.target.value);setListLimit(28);}}>
          <option value="">All notebooks</option>{state.notebooks.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label>
        <label className={styles.filterText}>Filter pages<input type="search" value={filter} placeholder="Title, words or #tag" onChange={e => {setFilter(e.target.value);setListLimit(28);}} /></label>
      </div>
      {!matches.length ? <p className={styles.empty} role="status">No pages match these filters.</p> : view === "map" ? <>
        <div className={styles.mapToolbar}>
          <p>Choose a page to see its links.</p>
          <div role="group" aria-label="Map zoom" className={styles.segment}>
            <button type="button" aria-label="Zoom out" disabled={zoom <= 70} onClick={() => setZoom(value => value - 15)}>−</button>
            <button type="button" aria-label="Reset zoom" onClick={() => setZoom(100)}>{zoom}%</button>
            <button type="button" aria-label="Zoom in" disabled={zoom >= 160} onClick={() => setZoom(value => Math.min(value + 15,160))}>+</button>
          </div>
        </div>
        <div className={styles.scroll} role="region" aria-label="Scrollable page map" tabIndex={0}>
          <div className={styles.map} style={{ width: Math.round(NOTEBOOK_MAP_SIZE.width * zoom / 100), height: Math.round(NOTEBOOK_MAP_SIZE.height * zoom / 100) }}>
            <svg viewBox={`0 0 ${NOTEBOOK_MAP_SIZE.width} ${NOTEBOOK_MAP_SIZE.height}`} aria-hidden="true">
              {visibleEdges.map(edge => {
                const a = positions.get(edge.a)!;
                const b = positions.get(edge.b)!;
                const key = edge.a + ":" + edge.b;
                return <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={pathEdges.has(key) ? styles.pathEdge : edge.a === focus || edge.b === focus ? styles.focusEdge : undefined} />;
              })}
            </svg>
            {displayPoints.map(({ id, x, y, note }) => <button type="button" key={id} aria-pressed={id === focus} title={note.title} className={styles.point}
              data-route={pathMembers.has(id) || undefined} onClick={() => pick(id)}
              style={{ left: `${100 * x / NOTEBOOK_MAP_SIZE.width}%`, top: `${100 * y / NOTEBOOK_MAP_SIZE.height}%` }}>
              {note.title}
            </button>)}
          </div>
        </div>
        {matches.length > mapLimit && <p className={styles.hint}>Showing {mapLimit} of {matches.length} pages. Filter to narrow the map or switch to List.</p>}
      </> : <>
        <ul className={styles.pageList} aria-label="Pages and connection counts">
          {matches.slice(0, listLimit).map(note => {
            const count = graph.peers.get(note.id)?.size ?? 0;
            return <li key={note.id}><button type="button" aria-pressed={note.id === focus} onClick={() => pick(note.id)}><strong>{note.title}</strong><small>{count} {count === 1 ? "connection" : "connections"}</small></button></li>;
          })}
        </ul>
        {matches.length > listLimit && <button className={styles.control} type="button" onClick={() => setListLimit(value => value + 28)}>Show more pages ({listLimit} of {matches.length})</button>}
      </>}
      {current && <div className={styles.inspector}>
        <div className={styles.graphHeading}>
          <div><p className={styles.hint}>Selected page</p><h4>{current.title}</h4></div>
          <button type="button" className={styles.control} onClick={() => onOpenNote(current.id)}>Open page <ArrowUpRight size={16} aria-hidden="true" /></button>
        </div>
        <div className={styles.detailGrid}>
          <div><h5>Direct connections</h5>
            {neighbors.length ? <ul className={styles.connections}>{neighbors.map(edge => {
              const otherId = edge.a === current.id ? edge.b : edge.a;
              const outgoing = edge.a === current.id ? edge.aToB : edge.bToA;
              const incoming = edge.a === current.id ? edge.bToA : edge.aToB;
              return <li key={otherId}><button type="button" className={styles.control} onClick={() => pick(otherId)}>{graph.notes.get(otherId)?.title}<small>{outgoing && incoming ? "Both ways" : outgoing ? "Links to" : "Linked from"}</small></button></li>;
            })}</ul> : <p className={styles.hint}>No links to other pages yet.</p>}
          </div>
          <div><h5>Find a path</h5><p className={styles.hint}>Find the shortest route along links in either direction.</p>
            <label className={styles.destination}>Destination page<select value={destination} onChange={e => setDestination(e.target.value)}>
              <option value="">Choose a page</option>
              {[...graph.notes.values()].filter(note => note.id !== current.id).sort((a, b) => a.title.localeCompare(b.title)).map(note => <option value={note.id} key={note.id}>{note.title}</option>)}
            </select></label>
            {destination && (path.length > 0 ? <ol className={styles.path} aria-label="Shortest path" aria-live="polite">
              {path.map(id => <li key={id}><button className={styles.control} type="button" onClick={() => onOpenNote(id)}>{graph.notes.get(id)?.title}</button></li>)}
            </ol> : <p className={styles.hint} role="status">There’s no linked path between these pages.</p>)}
          </div>
        </div>
        <details className={styles.mentions} onToggle={ev => {if (ev.currentTarget.open) setMentionsChecked(current.id);}} key={current.id}>
          <summary>Possible unlinked mentions</summary>
          <p className={styles.hint}>These pages contain this exact, unique title as text. Nothing is linked automatically.</p>
          {mentions?.length ? <ul className={styles.connections}>{mentions.map(note => <li key={note.id}><button className={styles.control} type="button" onClick={() => onOpenNote(note.id)}>{note.title}<ArrowUpRight size={14} aria-hidden="true" /></button></li>)}</ul> : mentions && <p className={styles.hint}>No unlinked matches, or this title is too general.</p>}
        </details>
      </div>}
    </section>
  );
}

export function NotebookQuickSwitcher({ state, recentNoteIds, onOpenNote, onClose }: DiscoveryProps & { recentNoteIds?: readonly string[]; onClose: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const headingId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rows = useMemo(() => notebookQuickResults(state, query, recentNoteIds), [state, query, recentNoteIds]);
  const sections = useMemo(() => new Map(state.sections.map(section => [section.id, section])), [state.sections]);
  const books = useMemo(() => new Map(state.notebooks.map(book => [book.id, book])), [state.notebooks]);
  const index = rows.length ? Math.min(active, rows.length - 1) : 0;

  useEffect(() => {
    const dialog = modal.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    input.current?.focus();
    return () => { if (dialog.open) dialog.close(); previous?.focus(); };
  }, []);

  function select(id?: string) {
    if (!id) return;
    onOpenNote(id);
    onClose();
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (!rows.length) return;
    if (event.key === "Enter") {
      event.preventDefault();
      select(rows[index].note.id);
      return;
    }
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const next = (index + rows.length + (event.key === "ArrowUp" ? -1 : 1)) % rows.length;
    setActive(next);
    document.getElementById(listId + "-" + next)?.scrollIntoView({ block: "nearest" });
  }
  return (
    <dialog ref={modal} className={styles.switcher} aria-labelledby={headingId} onCancel={event => {event.preventDefault();onClose();}}>
      <div className={styles.graphHeading}><h3 id={headingId}><Search size={18} aria-hidden="true" /> Open a page</h3>
        <button className={styles.control} type="button" aria-label="Close page switcher" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      </div>
      <label className={styles.searchLabel}>Search titles, notes and tags
        <input ref={input} type="text" value={query} role="combobox" autoComplete="off" spellCheck={false} aria-expanded={true}
          aria-autocomplete="list" aria-controls={listId} aria-activedescendant={rows.length ? listId + "-" + index : undefined}
          placeholder="Try circles or #revision" onKeyDown={keyDown} onChange={event => {setQuery(event.target.value);setActive(0);}} />
      </label>
      {!rows.length && <p className={styles.empty} role="status">{query.trim() ? "No pages match that search." : "There aren’t any notebook pages yet."}</p>}
      <ul id={listId} role="listbox" aria-label="Matching pages" className={styles.results}>
        {rows.map(({note, category}, i) => {
          const section = sections.get(note.sectionId);
          const lineage = [section && books.get(section.notebookId)?.title, section?.title].filter(Boolean).join(" / ");
          return <li id={listId + "-" + i} key={note.id} role="option" aria-selected={i === index}
            onPointerMove={() => setActive(i)} onPointerDown={event => event.preventDefault()} onClick={() => select(note.id)}>
            <span><strong>{note.title}</strong>{lineage && <small>{lineage}</small>}</span>
            <span className={styles.category}>{note.favorite && <Star size={13} aria-label="Starred" />}{category}</span>
          </li>;
        })}
      </ul>
      <p className={styles.hint}>Use ↑ or ↓ to browse, Enter to open, and Escape to close.</p>
    </dialog>
  );
}
