/** Limit rendered sibling rows, not the underlying search, selection or sort order. */
export const notebookPageBatch = 50;
export function notebookPageWindow<T extends {id:string}>(rows:readonly T[], requested:number, activePath:ReadonlySet<string>) {
  const count=Math.min(rows.length,Math.max(notebookPageBatch,Number.isFinite(requested)?Math.trunc(requested):notebookPageBatch));
  const shown=rows.slice(0,count);
  for(let i=count;i<rows.length;i++)if(activePath.has(rows[i].id))shown.push(rows[i]);
  return {shown,count,remaining:rows.length-shown.length};
}
