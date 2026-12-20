import type { NotebookNote, NotebookState } from "./notebook";

export type NotebookDirection = -1 | 1;

function swapSiblings<Item extends { id: string }>(
  items: Item[], id: string, direction: NotebookDirection, isSibling: (item: Item, current: Item) => boolean,
): Item[] {
  if (direction !== -1 && direction !== 1) return items;
  const index = items.findIndex(item => item.id === id);
  if (index < 0) return items;
  const active = items[index];
  for (let target = index + direction; target >= 0 && target < items.length; target += direction) {
    if (!isSibling(items[target], active)) continue;
    const next = items.slice();
    next[index] = items[target];
    next[target] = active;
    return next;
  }
  return items;
}

/** A plain shelf uses the persisted manual order. Ranked search remains independent. */
export function orderedNotebookPages(state: NotebookState, sectionId: string | undefined) {
  return state.notes.filter(page => page.sectionId === sectionId && page.archivedAt === null);
}

export function orderedNotebookSiblings(
  state: NotebookState, sectionId: string | undefined, parentId?: string,
): NotebookNote[] {
  return orderedNotebookPages(state, sectionId).filter(page => page.parentId === parentId);
}

export function reorderNotebook(state: NotebookState, id: string, direction: NotebookDirection) {
  const notebooks = swapSiblings(state.notebooks, id, direction, () => true);
  return notebooks === state.notebooks ? state : { ...state, notebooks };
}

export function reorderNotebookSection(state: NotebookState, id: string, direction: NotebookDirection) {
  const sections = swapSiblings(state.sections, id, direction, (a, b) => a.notebookId === b.notebookId);
  return sections === state.sections ? state : { ...state, sections };
}

/**
 * Swaps only the two active sibling slots. Trashed pages and other branches keep
 * their saved positions; the displayed tree continues attaching descendants by ID.
 */
export function reorderNotebookPage(state: NotebookState, id: string, direction: NotebookDirection) {
  if (!state.notes.some(page => page.id === id && page.archivedAt === null)) return state;
  const notes = swapSiblings(state.notes, id, direction, (a, b) =>
    a.archivedAt === null && a.sectionId === b.sectionId && a.parentId === b.parentId,
  );
  return notes === state.notes ? state : { ...state, notes };
}

/** Rehomes the existing section at the end of the target shelf; no page or sidecar keys change. */
export function moveNotebookSection(state: NotebookState, sectionId: string, targetNotebookId: string) {
  const section = state.sections.find(item => item.id === sectionId);
  if (!section || section.notebookId === targetNotebookId || !state.notebooks.some(item => item.id === targetNotebookId)) return state;
  const sections = state.sections.filter(item => item.id !== section.id);
  let last = sections.length - 1;
  for (let i = 0; i < sections.length; i++) if (sections[i].notebookId === targetNotebookId) last = i;
  sections.splice(last + 1, 0, { ...section, notebookId: targetNotebookId });
  return { ...state, sections };
}

export function canDeleteEmptyNotebookSection(state: NotebookState, id: string) {
  return state.sections.some(section => section.id === id) && !state.notes.some(note => note.sectionId === id);
}
export function canDeleteEmptyNotebook(state: NotebookState, id: string) {
  return state.notebooks.some(notebook => notebook.id === id) && !state.sections.some(section => section.notebookId === id);
}

/** Never deletes notes, branches, trash or any sidecar data. Confirm in the caller first. */
export function deleteEmptyNotebookSection(state: NotebookState, id: string) {
  return canDeleteEmptyNotebookSection(state, id) ? { ...state, sections: state.sections.filter(section => section.id !== id) } : state;
}
/** Removing an empty notebook is a separate gesture from removing any of its sections. */
export function deleteEmptyNotebook(state: NotebookState, id: string) {
  return canDeleteEmptyNotebook(state, id) ? { ...state, notebooks: state.notebooks.filter(notebook => notebook.id !== id) } : state;
}
