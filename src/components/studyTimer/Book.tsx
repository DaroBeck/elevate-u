/** An open book (studying now) or a closed one, in a subject colour. */
export function Book({ open, colour, size = 44, title }: { open: boolean; colour: string; size?: number; title?: string }) {
  if (open) return (
    <svg width={size} height={size * 0.78} viewBox="0 0 56 44" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d="M28 8C22 3 12 2 3 4v34c9-2 19-1 25 4 6-5 16-6 25-4V4c-9-2-19-1-25 4Z" fill={colour} fillOpacity=".18" stroke={colour} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M28 8v34" stroke={colour} strokeWidth="2.2" />
      {[13, 19, 25].map(y => <g key={y} stroke={colour} strokeWidth="1.6" strokeLinecap="round" opacity=".75">
        <path d={`M9 ${y}c5-1 9-.6 13 .8`} /><path d={`M34 ${y + .8}c4-1.4 8-1.8 13-.8`} />
      </g>)}
    </svg>
  );
  return (
    <svg width={size} height={size * 0.78} viewBox="0 0 56 44" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <rect x="11" y="5" width="34" height="35" rx="3" fill="var(--surface-strong)" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" />
      <path d="M17 5v35" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
      <path d="M23 15h15M23 21h10" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** A book standing on a shelf; its height shows how long someone studied. */
export function ShelfBook({ height, colour, you }: { height: number; colour: string; you?: boolean }) {
  return <span aria-hidden="true" className="relative block w-7 rounded-t-[3px] border border-black/10 shadow-sm"
    style={{ height, background: `linear-gradient(90deg, ${colour}, ${colour}cc 70%, ${colour}99)`, outline: you ? "2px solid var(--color-accent)" : undefined, outlineOffset: 2 }}>
    <span className="absolute inset-x-1 top-2 h-0.5 rounded bg-white/50" />
    <span className="absolute inset-x-1 bottom-2 h-0.5 rounded bg-white/40" />
  </span>;
}
