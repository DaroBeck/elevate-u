// A decorative row of book spines on a shelf, drawn in the theme's folder colours.
const tones = ["var(--desk-folder-a)", "var(--desk-folder-b)", "var(--desk-folder-c)", "var(--desk-folder-d)", "var(--academia-leather)"];

export function BookShelf({ books = 26, className = "" }: { books?: number; className?: string }) {
  const spines = Array.from({ length: books }, (_, i) => {
    // A fixed pattern, so the server and browser draw the same shelf.
    const seed = (i * 37 + 11) % 23;
    return {
      height: 62 + (seed % 7) * 5,
      width: 10 + (seed % 4) * 3,
      tone: tones[(i * 3 + (seed % 2)) % tones.length],
      leaning: i % 11 === 6,
      band: seed % 3 === 0,
    };
  });
  return (
    <div aria-hidden="true" className={"academia-shelf " + className}>
      <div className="academia-shelf-books">
        {spines.map((s, i) => <span key={i} className="academia-spine" data-lean={s.leaning || undefined} data-band={s.band || undefined}
          style={{ height: s.height + "%", width: s.width, background: s.tone }} />)}
      </div>
    </div>
  );
}
