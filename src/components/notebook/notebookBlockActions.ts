import { closeHistory } from "@tiptap/pm/history";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import {
  NodeSelection, TextSelection, type EditorState, type Selection, type Transaction,
} from "@tiptap/pm/state";

export type NotebookBlockAction = "move-up" | "move-down" | "duplicate" | "remove";
type BlockLocation = { node: ProseMirrorNode; start: number; index: number };
export type NotebookBlockDetails = {
  index: number; count: number; label: string; excerpt: string; canMoveUp: boolean; canMoveDown: boolean;
};

const labels: Record<string, string> = {
  paragraph: "Paragraph", heading: "Heading", bulletList: "Bulleted list", orderedList: "Numbered list",
  taskList: "Checklist", blockquote: "Quote", codeBlock: "Code block", horizontalRule: "Divider",
  table: "Table", notebookCallout: "Callout", notebookToggle: "Toggle",
};

function locateBlocks(doc: ProseMirrorNode) {
  const blocks: BlockLocation[] = [];
  doc.forEach((node, start, index) => blocks.push({ node, start, index }));
  return blocks;
}

function activeBlock(blocks: BlockLocation[], selection: Selection) {
  const from = selection.$from.depth > 0 ? selection.$from.before(1) : selection.from;
  const block = blocks.find(entry => entry.start === from) ?? (
    selection.from === selection.$from.doc.content.size ? blocks.at(-1) : undefined
  );
  return block && selection.to <= block.start + block.node.nodeSize ? block : null;
}

export function notebookBlockDetails(state: EditorState): NotebookBlockDetails | null {
  const blocks = locateBlocks(state.doc);
  const block = activeBlock(blocks, state.selection);
  if (!block) return null;
  const { node, index } = block;
  const title = node.type.name === "notebookToggle" ? String(node.attrs.title ?? "") : "";
  return {
    index, count: blocks.length, label: labels[node.type.name] ?? "Block",
    excerpt: (title || node.textContent).replace(/\s+/g, " ").trim().slice(0, 65),
    canMoveUp: index > 0, canMoveDown: index < blocks.length - 1,
  };
}

function retainSelection(tr: Transaction, selection: Selection, original: BlockLocation, newStart: number) {
  const size = tr.doc.content.size;
  if (selection instanceof NodeSelection && selection.from === original.start) {
    return tr.setSelection(NodeSelection.create(tr.doc, newStart));
  }
  const at = (pos: number) => tr.doc.resolve(Math.min(size, Math.max(0, pos - original.start + newStart)));
  const anchor = at(selection.anchor);
  const head = at(selection.head);
  return tr.setSelection(TextSelection.between(anchor, head, 1));
}

/** One transaction per action so Undo restores content and position together. */
export function notebookBlockTransaction(state: EditorState, action: NotebookBlockAction) {
  const blocks = locateBlocks(state.doc);
  const { selection } = state;
  const block = activeBlock(blocks, selection);
  if (!block) return null;
  const { node, start, index } = block;
  const end = start + node.nodeSize;
  const tr = closeHistory(state.tr);
  if (action === "duplicate") return retainSelection(tr.insert(end, node), selection, block, end);
  if (action === "remove") {
    if (blocks.length === 1) {
      const paragraph = state.schema.nodes.paragraph?.createAndFill();
      if (!paragraph) return null;
      return tr.replaceWith(start, end, paragraph).setSelection(TextSelection.create(tr.doc, 1));
    }
    tr.delete(start, end);
    const next = tr.doc.resolve(Math.min(start, tr.doc.content.size));
    return tr.setSelection(TextSelection.between(next, next, index === blocks.length - 1 ? -1 : 1));
  }
  if (action === "move-up") {
    const previous = blocks[index - 1];
    if (!previous) return null;
    return retainSelection(tr.replaceWith(previous.start, end, [node, previous.node]), selection, block, previous.start);
  }
  const next = blocks[index + 1];
  if (!next) return null;
  return retainSelection(
    tr.replaceWith(start, next.start + next.node.nodeSize, [next.node, node]),
    selection, block, start + next.node.nodeSize,
  );
}
