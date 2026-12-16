import { type Block, BLOCK_LABELS } from "./contentOverview";

function blockLabel(block: Block): string {
  const name = block.type === "heading" ? block.text : block.type === "image" ? block.alt : "";
  return name.trim() ? `${BLOCK_LABELS[block.type]}: ${name.trim().slice(0, 100)}` : BLOCK_LABELS[block.type];
}

export function overviewDiff(before: Block[], after: Block[]) {
  // Match each occurrence separately so duplicated legacy IDs never hide a change.
  function keyBlocks(blocks: Block[]) {
    const counts = new Map<string, number>();
    return new Map(blocks.map(block => {
      const count = (counts.get(block.id) ?? 0) + 1;
      counts.set(block.id, count);
      return [JSON.stringify([block.id, count]), block];
    }));
  }
  const former = keyBlocks(before);
  const next = keyBlocks(after);
  const added = [...next].filter(([id]) => !former.has(id)).map(([, block]) => blockLabel(block));
  const removed = [...former].filter(([id]) => !next.has(id)).map(([, block]) => blockLabel(block));
  const edited = [...next].filter(([id, block]) => former.has(id) && JSON.stringify(former.get(id)) !== JSON.stringify(block)).map(([, block]) => blockLabel(block));
  const previousOrder = [...former.keys()].filter(key => next.has(key));
  const currentOrder = [...next.keys()].filter(key => former.has(key));
  const reordered = previousOrder.some((key, index) => key !== currentOrder[index]);
  return { added, removed, edited, reordered };
}

export function overviewVersion(row?: { id: string; updatedAt: Date } | null) {
  return row ? `${row.id}:${row.updatedAt.toISOString()}` : "unpublished";
}
