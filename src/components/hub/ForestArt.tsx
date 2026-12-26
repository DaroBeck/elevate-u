const palette = [
  { leaf: "#3f9b5f", light: "#6cc285", trunk: "#7a5236" }, // Oak
  { leaf: "#ec8fb2", light: "#f8bfd3", trunk: "#6e4535" }, // Cherry
  { leaf: "#2f7a5b", light: "#4fa47c", trunk: "#5b3d2b" }, // Pine
  { leaf: "#dc7a3a", light: "#f2a65a", trunk: "#6e4535" }, // Maple
  { leaf: "#5aa69a", light: "#8fd0c1", trunk: "#6b4a34" }, // Willow
  { leaf: "#a8c95a", light: "#cfe58a", trunk: "#e9e3d6" }, // Birch
];
const together = { leaf: "#7c6fd6", light: "#ab9ff0", trunk: "#5a4370" };

export function TreeShape({ species, size, x, y, friends }: { species: number; size: number; x: number; y: number; friends?: boolean }) {
  const c = friends ? together : palette[species] ?? palette[0];
  const s = [0, .5, .66, .84][size];
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="0" rx="11" ry="4.5" fill="#000" opacity=".16" />
    <rect x="-2.2" y="-17" width="4.4" height="17" rx="1.5" fill={c.trunk} />
    {species === 2 && !friends ? <>
      <path d="M0 -48 15 -22H-15Z" fill={c.leaf} /><path d="M0 -40 12 -15H-12Z" fill={c.light} opacity=".55" /><path d="M0 -36 17 -12H-17Z" fill={c.leaf} />
    </> : species === 4 && !friends ? <>
      <path d="M-15 -18Q-17 -44 0 -45 17 -44 15 -18Q8 -24 6 -14 0 -22-6 -14-8 -24-15 -18Z" fill={c.leaf} /><path d="M-8 -36Q0 -44 8 -36" stroke={c.light} strokeWidth="3" fill="none" strokeLinecap="round" />
    </> : species === 5 && !friends ? <>
      <path d="M-1.5 -12h3M-1.5 -6h3" stroke="#3c3c3c" strokeWidth="1" /><ellipse cx="0" cy="-32" rx="11" ry="17" fill={c.leaf} /><ellipse cx="-3" cy="-37" rx="5" ry="8" fill={c.light} opacity=".7" />
    </> : <>
      <circle cx="-8" cy="-24" r="10" fill={c.leaf} /><circle cx="8" cy="-25" r="10" fill={c.leaf} /><circle cx="0" cy="-35" r="12" fill={c.leaf} />
      <circle cx="-3" cy="-37" r="6" fill={c.light} opacity=".75" />
      {species === 1 && !friends && [[-9, -27], [7, -31], [1, -41], [10, -21]].map(([a, b]) => <circle key={a + "" + b} cx={a} cy={b} r="2" fill="#fff" opacity=".8" />)}
    </>}
  </g>;
}
