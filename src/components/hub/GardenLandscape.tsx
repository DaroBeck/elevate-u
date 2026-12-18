import { useId } from "react";
import type { ReactNode } from "react";

type Props = { dusk: boolean; children: ReactNode };

const trees = [
  [45, 315, 1.42], [144, 260, .85], [231, 243, .64], [315, 222, .46], [375, 230, .41],
  [770, 230, .45], [832, 247, .65], [902, 217, .49], [951, 286, .86], [1064, 325, 1.46],
] as const;

const flowers = Array.from({ length: 58 }, (_, i) => {
  const x = (i * 137 + 24) % 1100;
  const y = 295 + ((i * 59) % 117);
  return { x, y, s: .5 + ((i * 29) % 70) / 100, pale: i % 4 !== 0 };
}).filter(({ x, y }) => Math.abs(x - 550) > 162 || y < 326);

export function GardenLandscape({ dusk, children }: Props) {
  const id = useId();
  const fill = (key: string) => `url(#${id}-${key})`;
  return <div className={`garden-landscape${dusk ? " garden-landscape-night" : ""}`}>
    <svg aria-hidden="true" className="garden-landscape-art" viewBox="0 0 1100 430" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}-sky`} x2="0%" y2="100%">
          <stop stopColor={dusk ? "#24254e" : "#c2d9d0"} />
          <stop offset="1" stopColor={dusk ? "#b189a3" : "#ffebc6"} />
        </linearGradient>
        <linearGradient id={`${id}-grass`} x2="0%" y2="100%">
          <stop stopColor={dusk ? "#535875" : "#91a876"} />
          <stop offset="1" stopColor={dusk ? "#253f43" : "#506d57"} />
        </linearGradient>
        <linearGradient id={`${id}-track`} x2="0%" y2="100%">
          <stop stopColor={dusk ? "#95828e" : "#edc89c"} />
          <stop offset="1" stopColor={dusk ? "#685264" : "#946b58"} />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop stopColor={dusk ? "#f7b5aa" : "#fff5c9"} stopOpacity=".8" />
          <stop offset="1" stopColor={dusk ? "#f7b5aa" : "#fff5c9"} stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-dots`} width="11" height="9" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="2" r=".65" fill="#fff" /><circle cx="7" cy="6" r=".55" fill="#252035" />
        </pattern>
      </defs>
      <path d="M0 0h1100v430H0z" fill={fill("sky")} />
      <circle cx="682" cy="117" r="130" fill={fill("glow")} />
      <circle cx="682" cy="117" r={dusk ? 24 : 37} fill={dusk ? "#ffe0c2" : "#fff1c7"} />
      {dusk ? Array.from({ length: 27 }, (_, i) => <circle key={i} cx={32 + (i * 151) % 1040} cy={18 + (i * 31) % 142} r={i % 4 === 0 ? 1.6 : .8} fill="#ffe5b7" opacity={.33 + (i % 5) / 9} />)
        : <g fill="none" stroke="#fffae1" strokeWidth="2" opacity=".66" strokeLinecap="round"><path d="M60 84q51-12 103 0m-76 11h112m580-17q53-13 150 0m-128 11h70M464 49q45-12 103 1" /><path d="M445 122q5-7 11-1 6-7 12 0m17-14q4-5 8 0 5-6 9-1" stroke="#6b7373" /></g>}
      <path d="M0 190 82 160 151 173 233 110 268 132 322 115 374 158 407 163 489 206 551 173 599 180 737 120 773 138 799 124 890 176 953 150 1100 193v96H0Z" fill={dusk ? "#67627e" : "#a6ae9f"} />
      <path d="M0 216q63-37 157-28 61-17 126-23 74 0 144 48 73 17 123 8 82-57 207-54 63-4 114 22 87-9 229 28v91H0Z" fill={dusk ? "#575773" : "#829583"} />
      <path d="M0 252q91-23 204-17 148-39 245 4 148 22 276-6 183-36 375 3v196H0Z" fill={fill("grass")} />
      <path d="M0 320q172-77 358-48m353 6q222-50 389 7M0 370q126-73 315-59m484 20q178-20 301 33" fill="none" stroke={dusk ? "#818194" : "#d1d8a6"} strokeWidth="2" opacity=".22" />
      <path d="M625 229q-83 27-53 49c33 21 106 35 74 68-35 36-160 32-157 84H313c16-63 183-65 246-89 48-19 2-39-15-54-23-20 20-43 81-58Z" fill={fill("track")} />
      <path d="M581 264c-25 26 100 44 80 79-23 35-126 36-153 69" fill="none" stroke="#fff1c7" strokeWidth="2" strokeDasharray="4 12" opacity=".45" />
      {trees.map(([x, y, s], i) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cy="0" rx="55" ry="12" fill="#253f3b" opacity=".3" />
        <path d="M-12 1Q-3-25-5-54l-20-28 8-4 18 20 9-31 7 4-6 44Q9-22 17 2Z" fill={dusk ? "#584557" : "#725a51"} />
        <path d="M-62-67q-14-25 16-42-2-23 30-30 20-24 49 1 28 0 40 26 20 17 3 41-9 18-32 16-19 15-43 3-42 12-63-15Z" fill={dusk ? (i % 3 ? "#354e57" : "#655172") : (i % 3 ? "#456d56" : "#8b6a85")} />
        <path d="M-61-68q-12-28 16-34 4-26 32-28 25-21 47-2 25 4 31 24-9 12-24 10-13 13-34 12-35 19-68 18Z" fill={dusk ? (i % 3 ? "#566b70" : "#96728c") : (i % 3 ? "#76906c" : "#b6869c")} />
        <path d="M-43-107q17 6 29-4m22-9q18 6 33-1M-20-69q20 2 36-6" fill="none" stroke={dusk ? "#ceb6b8" : "#e1d4a3"} strokeWidth="2" strokeLinecap="round" opacity=".45" />
      </g>)}
      <g transform="translate(296 277) scale(.82)" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="1" cy="11" rx="106" ry="21" fill="#23352f" opacity=".26" />
        <path d="m-72-74 58-44 85 32V4L-72 13Z" fill={dusk ? "#71545e" : "#b07c5e"} stroke="#56444a" strokeWidth="3" />
        <path d="M-74-73-9-105 25-72V7L-74 14Z" fill={dusk ? "#8d646b" : "#dca178"} stroke="#624b50" strokeWidth="3" />
        <path d="m-87-75 72-64 78 24 37 41-76 7-35-45-68 47Z" fill={dusk ? "#3b414e" : "#536561"} stroke="#37454a" strokeWidth="4" />
        <path d="m-11-127 68 20 24 27-59 4M-25-126l-49 47" stroke={dusk ? "#786875" : "#879385"} strokeWidth="3" fill="none" />
        <path d="M-48 11v-44q0-18 15-20 16 0 16 20V8Z" fill="#5b484e" />
        <path d="M-43 9v-41q0-11 10-13 10 0 11 12V8Z" fill="#a77b67" />
        <path d="M-35-1v-34m6 21h2M-64-51l9-1m-10 47 12-1M35-15l27-3m-27 10 27-3" stroke="#6f5355" strokeWidth="2" />
        <rect x="39" y="-57" width="22" height="24" rx="2" fill={dusk ? "#ffd791" : "#ffefb6"} stroke="#694b51" strokeWidth="3" />
        <path d="M50-55v20m-10-10h20" stroke="#8e655b" strokeWidth="2" />
      </g>
      <g transform="translate(550 350)">
        <ellipse rx="107" ry="26" fill="#263d35" opacity=".32" />
        <path d="M-111 1c8-34 197-44 224-3l-7 14c-32 25-173 24-209 2Z" fill={dusk ? "#746068" : "#9b7967"} />
        <ellipse rx="109" ry="31" cy="-5" fill={dusk ? "#a3908d" : "#dcc49f"} />
        <ellipse rx="95" ry="24" cy="-6" fill={dusk ? "#7a676f" : "#b39476"} />
        <ellipse rx="88" ry="21" cy="-6" fill={dusk ? "#484a57" : "#746050"} />
        <ellipse rx="99" ry="25" cy="-7" fill="none" stroke={dusk ? "#c4a0a8" : "#fff0c6"} strokeWidth="1.2" opacity=".65" strokeDasharray="2 6" />
      </g>
      {flowers.map(({ x, y, s, pale }) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`} opacity={dusk ? ".66" : ".92"}>
        <path d="M0 5V-6m0 7-6-7m6 8 6-6" fill="none" stroke={pale ? "#a4ad83" : "#628d71"} strokeWidth="1.5" />
        <circle cy="-8" r={pale ? 2.5 : 3.2} fill={pale ? "#f2d1a7" : "#dbaac7"} />
        {!pale && <circle cy="-8" r="1" fill="#fff2ad" />}
      </g>)}
      <rect width="1100" height="430" fill={fill("dots")} opacity=".15" />
    </svg>
    <div className="garden-landscape-plant">{children}</div>
  </div>;
}
