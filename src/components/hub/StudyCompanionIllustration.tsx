"use client";
import {useId} from "react";
import {companionSpecies,type CompanionAccessory,type CompanionSpecies} from "@/lib/studyCompanion";
/** Original illustrations. All companions are calm, no expressions that shame a student for resting. */
export function CompanionIllustration({ species, stage = 0, accessory = "none", outfit, className }: { species: CompanionSpecies; stage?: number; accessory?: CompanionAccessory; outfit?: readonly CompanionAccessory[]; className?: string }) {
  const data = companionSpecies.find(s => s.id === species) ?? companionSpecies[0];
  const id = useId();
  const isFox = species === "ember", isHare = species === "cloud", isOwl=species==="bookowl", isCat=species==="slate", isOtter=species==="pebble", isAxolotl=species==="orchid", isBat=species==="dusk", isDragon=species==="aurora";
  const wearing=(id:CompanionAccessory)=>(outfit??[accessory]).includes(id);
  const scale = [0.78, 0.9, 1, 1.08, 1.13][Math.max(0, Math.min(4, stage))];
  return <svg viewBox="0 0 240 220" className={className} aria-hidden="true" fill="none">
    <defs>
      <linearGradient id={`${id}-fur`} x1="69" y1="62" x2="159" y2="180" gradientUnits="userSpaceOnUse"><stop stopColor={data.light} /><stop offset=".78" stopColor={data.body} /></linearGradient>
      <linearGradient id={`${id}-tail`} x1="149" y1="128" x2="208" y2="174" gradientUnits="userSpaceOnUse"><stop stopColor={data.body} /><stop offset="1" stopColor={data.dark} /></linearGradient>
    </defs>
    <ellipse cx="123" cy="191" rx="76" ry="10" fill="#496c56" opacity=".16"/>
    <g transform={`translate(120,187) scale(${scale}) translate(-120,-187)`}>
      {/* Tail peeks out behind the body. */}
      {isFox ? <path d="M163 153C190 126 202 123 216 145c-8 35-34 48-62 30Z" fill={`url(#${id}-tail)`} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/> : isHare ? <circle cx="171" cy="168" r="18" fill={data.light} stroke={data.dark} strokeWidth="2"/> : isCat ? <path d="M166 177q63 17 51-32-4-15-15-10-5 2-2 11 10 26-29 22Z" fill={data.body} stroke={data.dark} strokeWidth="2.5"/> : isOtter ? <path d="M160 173q37-9 47-38 13 21-12 43-12 9-36 2Z" fill={data.body} stroke={data.dark} strokeWidth="2.5"/> : isAxolotl ? <path d="M158 174q29-4 37-27 17 6 15 26-7 14-52 10Z" fill={data.cheeks} stroke={data.dark} strokeWidth="2"/> : isBat||isDragon ? <><path d="M72 139Q41 116 24 100q16 55 14 72 13-12 26 1 13-17 32-12Z" fill={data.dark} stroke={data.dark} strokeWidth="2"/><path d="M164 139q31-23 48-39-16 55-14 72-13-12-26 1-13-17-32-12Z" fill={data.dark} stroke={data.dark} strokeWidth="2"/><path d="M76 150 32 112m133 38 38-34" stroke={data.light} strokeOpacity=".7" strokeWidth="2"/>{isDragon&&<path d="M165 173q31 9 41-5l10 1-6 10q-17 14-45 4Z" fill={data.body} stroke={data.dark} strokeWidth="2"/>}</> : isOwl ? <><path d="M74 118q-25 18-24 49 14 8 33-9m90-40q25 18 24 49-14 8-33-9" fill={data.dark} stroke={data.dark} strokeWidth="2"/></> : <path d="M159 165q6-36 31-35 13 15-8 38l-19 7Z" fill={data.dark} stroke={data.dark} strokeWidth="2"/>}
      {isFox && <path d="M197 134q13-2 19 11-4 15-12 24-9-7-14-21Z" fill={data.light}/>}
      <ellipse cx="121" cy="149" rx="56" ry="43" fill={`url(#${id}-fur)`} stroke={data.dark} strokeWidth="2.5"/>
      <ellipse cx="122" cy="161" rx="30" ry="24" fill={data.light} opacity=".7" />
      {/* Ear shapes distinguish the characters. */}
      {isHare ? <>
        <path d="M79 77Q47 16 65 9Q90 2 109 67" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M137 65Q145 3 165 8q19 8-3 66" fill={data.body} stroke={data.dark} strokeWidth="2.5"/>
        <path d="M80 53Q59 21 68 19q11-1 24 37M149 52q7-36 14-35 8 3-4 37" fill={data.cheeks} opacity=".8"/>
      </> : isFox || isCat || isBat ? <>
        <path d="M68 88Q48 32 53 29q24 1 51 32M141 60q34-33 49-30 7 4-16 57" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/>
        <path d="M66 44q2 18 8 32l19-13ZM180 44q-5 21-12 32l-18-12Z" fill={data.light}/>
      </> : isOwl ? <path d="M62 88 56 40l35 20m59 0 34-20-7 48" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/> : isOtter ? <><circle cx="65" cy="70" r="21" fill={data.body} stroke={data.dark} strokeWidth="2.5"/><circle cx="176" cy="70" r="21" fill={data.body} stroke={data.dark} strokeWidth="2.5"/><circle cx="65" cy="70" r="11" fill={data.light}/><circle cx="176" cy="70" r="11" fill={data.light}/></> : isAxolotl ? <g stroke={data.dark} strokeLinecap="round" strokeWidth="3">{[0,1,2].map(i=><g key={i}><path d={`M66 ${76+i*13}q-19 -${25-i*7} -35 -${21-i*10}`} stroke={data.cheeks} strokeWidth="12"/><path d={`M176 ${76+i*13}q19 -${25-i*7} 35 -${21-i*10}`} stroke={data.cheeks} strokeWidth="12"/></g>)}</g> : isDragon ? <><path d="M75 64Q61 21 80 22q18 9 18 37m47 0q0-28 18-37 19-1 5 42" fill="#f8d7a3" stroke={data.dark} strokeWidth="2.5"/><path d="M113 53 122 35 132 53" fill={data.dark}/></> : <>
        <path d="M92 62Q65 53 66 27q28-5 41 30M139 61q22-40 42-31 4 27-29 41" fill={data.body} stroke={data.dark} strokeWidth="2.5" strokeLinejoin="round"/>
        <path d="M74 38q11 13 24 20M168 40q-8 13-20 21" stroke={data.light} strokeWidth="3" strokeLinecap="round"/>
      </>}
      <path d="M52 104C52 65 86 51 122 51s68 21 68 54c0 27-27 47-67 47-41 0-71-19-71-48Z" fill={`url(#${id}-fur)`} stroke={data.dark} strokeWidth="2.5" />
      {isFox && <path d="M62 111q24-13 47 6l13 10 14-11q24-18 45-5c-7 24-31 36-58 36-30 0-53-12-61-36Z" fill={data.light}/>}
      {isOwl && <path d="M69 95q4-25 27-25 16 0 26 20 10-20 26-20 23 0 27 25-6 32-28 31-16 0-25-14-9 14-25 14-22 1-28-31Z" fill={data.light} stroke={data.dark} strokeWidth="1.3"/>}
      {isOtter&&<ellipse cx="122" cy="114" rx="32" ry="20" fill={data.light}/>}
      {isCat&&<path d="M115 57l2 15m12-15-3 15M68 84l13 6m95-6-13 6" stroke={data.dark} strokeOpacity=".55" strokeWidth="4" strokeLinecap="round"/>}
      {isDragon&&<g fill={data.light}><path d="M98 71l4 4-4 4-4-4Zm19-6 4 4-4 4-4-4Zm20 6 4 4-4 4-4-4Z"/></g>}
      {!isFox && <path d="M98 71q13-10 35-4" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round"/>}
      <ellipse cx="81" cy="113" rx="10" ry="5" fill={data.cheeks} opacity=".9"/>
      <ellipse cx="163" cy="113" rx="10" ry="5" fill={data.cheeks} opacity=".9"/>
      <g fill="#35404c"><ellipse cx="96" cy="98" rx="5" ry="7"/><ellipse cx="149" cy="98" rx="5" ry="7"/></g>
      <g fill="white"><circle cx="97.5" cy="95.7" r="1.8"/><circle cx="150.5" cy="95.7" r="1.8"/></g>
      {isOwl ? <path d="m114 108 8-10 8 10-8 10Z" fill="#dba05b" stroke="#a67548" strokeWidth="1.1"/> : <><path d="M118 108q4-3 8 0l-4 4Z" fill="#35404c"/><path d="M122 111q-1 7-7 6m7-6q1 7 7 6" stroke="#35404c" strokeLinecap="round" strokeWidth="1.6"/></>}
      {(isCat||isOtter)&&<path d="M103 112 82 110m21 6-19 4m56-8 21-2m-21 6 19 4" stroke={data.dark} strokeWidth="1.2" strokeLinecap="round"/>}
      {isAxolotl&&<path d="M112 115q10 7 20 0" stroke={data.dark} strokeWidth="2" strokeLinecap="round"/>}
      <ellipse cx="85" cy="180" rx="20" ry="11" fill={data.body} stroke={data.dark} strokeWidth="2"/>
      <ellipse cx="158" cy="180" rx="20" ry="11" fill={data.body} stroke={data.dark} strokeWidth="2"/>
      <path d="M74 181h8m69 0h7" stroke={data.dark} strokeWidth="1.5" strokeLinecap="round" opacity=".5"/>
      <path d="M75 145q-11 8-6 22M168 145q12 8 6 22" stroke={data.dark} strokeWidth="2.3" strokeLinecap="round"/>
      {wearing("scarf") && <g><path d="M72 136q44 18 97 0l-5 12q-37 18-88 1Z" fill="#d47d79" stroke="#ad565f" strokeWidth="1.8"/><path d="M147 150l16 32 8-4-16-32" fill="#d47d79" stroke="#ad565f" strokeWidth="1.5"/><path d="M159 176l8-4" stroke="#f4bfad" strokeWidth="2"/></g>}
      {wearing("glasses") && <g stroke="#59617b" strokeWidth="2.6"><circle cx="96" cy="99" r="15" fill="#fff" fillOpacity=".13"/><circle cx="149" cy="99" r="15" fill="#fff" fillOpacity=".13"/><path d="M111 100q11-6 23 0M81 97l-16-5m99 5 16-5"/></g>}
      {wearing("satchel") && <g><path d="M84 139l55 38" stroke="#96623f" strokeWidth="8" strokeLinecap="round"/><rect x="125" y="159" width="31" height="24" rx="7" fill="#ae784f" stroke="#79553e" strokeWidth="1.5"/><path d="M127 164q13 8 27 0" stroke="#e4ae76" strokeWidth="2"/><circle cx="141" cy="170" r="2.5" fill="#f5d491"/></g>}
      {wearing("crown") && <g><path d="M85 61q39-13 75 1" stroke="#4c9274" strokeWidth="3.5" strokeLinecap="round"/>{[91,108,127,145].map((x,i)=><g key={x} transform={`translate(${x},${i%2?54:58})`}><path d="M0 4q-9 2-9-5 5-3 9 1 4-8 10-3 0 7-10 7Z" fill="#f6b5c9"/><circle cx="0" cy="0" r="3" fill="#ffe2a3"/></g>)}</g>}
      {wearing("star") && <g><path d="M76 141q44 36 91 0" stroke="#8d6aa2" strokeWidth="2"/><path d="m122 153 4 8 9 1-6 7 2 9-9-5-8 5 1-9-6-7 9-1Z" fill="#f3cc79" stroke="#b58a42" strokeWidth="1.4" strokeLinejoin="round"/></g>}
      {wearing("bow")&&<g><path d="M122 145q-20-15-24-2-5 15 24 3 24 15 27 1 5-14-27-2Z" fill="#e8aa9d" stroke="#b87779" strokeWidth="1.7"/><circle cx="122" cy="145" r="5" fill="#cc857e"/></g>}
      {wearing("beret")&&<g><path d="M80 63q-1-22 40-23 32-2 39 19l-12 10-65-2Z" fill="#8caf8a" stroke="#4d7c63" strokeWidth="2"/><path d="M119 40q-2-9 6-8" stroke="#4d7c63" strokeWidth="3" strokeLinecap="round"/></g>}
      {wearing("bookbag")&&<g transform="translate(135 150) rotate(8)"><rect width="32" height="35" rx="4" fill="#74a18a" stroke="#426d60" strokeWidth="1.5"/><path d="M5 5h23v26H5m5-21h13m-13 5h9" stroke="#e9f0d7" strokeWidth="2" strokeLinecap="round"/></g>}
      {wearing("rounds")&&<g stroke="#b79155" strokeWidth="2.8"><circle cx="96" cy="99" r="14" fill="white" fillOpacity=".13"/><circle cx="149" cy="99" r="14" fill="white" fillOpacity=".13"/><path d="M110 99q12-5 25 0m-53 0-14-5m95 5 14-5"/></g>}
      {wearing("rainhat")&&<g><path d="m90 58 12-24h42l13 25" fill="#e7c071" stroke="#b79354" strokeWidth="2"/><ellipse cx="123" cy="61" rx="45" ry="10" fill="#efcc7e" stroke="#b79354" strokeWidth="2"/><path d="m104 38 38 1" stroke="#fff0ba" strokeWidth="3" strokeLinecap="round"/></g>}
      {wearing("neckleaf")&&<g><path d="M76 137q45 16 93 0l-46 42Z" fill="#6f9b80" stroke="#4c795d" strokeWidth="2"/><path d="m120 166 4-13m-3 8-8-5m10 1 8-6" stroke="#c7dbb1" strokeWidth="1.5" strokeLinecap="round"/></g>}
      {wearing("strawbag")&&<g><path d="M135 163q-1-21 15-21t15 21" stroke="#9d7045" strokeWidth="3"/><path d="m132 160 38 0-5 23h-28Z" fill="#d9b77f" stroke="#9d7045" strokeWidth="2"/><path d="M137 168h29m-28 7h27m-21-13v19m13-19v19" stroke="#b88f5d" strokeWidth="1.4"/></g>}
      {wearing("headphones")&&<g><path d="M64 95q0-51 58-51 57 0 57 51" stroke="#637995" strokeWidth="6"/><rect x="59" y="92" width="14" height="28" rx="6" fill="#8da8c4" stroke="#637995" strokeWidth="2"/><rect x="171" y="92" width="14" height="28" rx="6" fill="#8da8c4" stroke="#637995" strokeWidth="2"/></g>}
      {wearing("nightcap")&&<g><path d="M87 65q4-32 33-44 16-6 40 22-31-5-19 19Z" fill="#9b8bb9" stroke="#6e608d" strokeWidth="2"/><path d="m84 61 62-3 4 10-63 5Z" fill="#d2c7e5" stroke="#6e608d" strokeWidth="1.6"/><circle cx="158" cy="43" r="7" fill="#f7e1a4"/></g>}
      {wearing("lanternbag")&&<g><path d="M150 157v-8q0-7 8-7t8 7v8" stroke="#967548" strokeWidth="2.7"/><rect x="146" y="156" width="24" height="28" rx="5" fill="#f6d897" stroke="#967548" strokeWidth="2"/><path d="M151 179h14m-9-18v16m5-16v16" stroke="#b78b46" strokeWidth="1.5"/></g>}
      {wearing("satintie")&&<g><path d="M82 144q39 17 81 0" stroke="#b59acc" strokeWidth="6" strokeLinecap="round"/><path d="m122 153-12 21 12-3 11 5-5-23" fill="#c3a7d9" stroke="#9274af" strokeWidth="1.5"/><circle cx="125" cy="153" r="5" fill="#a586bf"/></g>}
      {wearing("sunny")&&<g><path d="M81 93h31l-2 13q-14 12-26 0Zm53 0h31l-3 13q-12 12-26 0Z" fill="#667d84" stroke="#edbe77" strokeWidth="2.4"/><path d="M111 96h24M89 98l9 7m45-7 9 7" stroke="#edbe77" strokeWidth="2"/></g>}
      {wearing("stargazer")&&<g><path d="M80 62q43-13 86 0l-5 10H84Z" fill="#777da9" stroke="#4c577e" strokeWidth="2"/><path d="m99 58 15-29 30 7 9 24Z" fill="#899ac5" stroke="#4c577e" strokeWidth="2"/><path d="m124 39 3 6 6 1-5 4 1 7-5-3-6 3 1-7-4-4 6-1Z" fill="#fbdb93"/></g>}
      {wearing("telescope")&&<g transform="translate(144 159) rotate(24)"><rect x="-5" y="0" width="12" height="30" rx="4" fill="#9cb1bf" stroke="#5c7a8b" strokeWidth="2"/><rect x="-8" y="-3" width="18" height="8" rx="2" fill="#e0bd78" stroke="#a0804e" strokeWidth="1.5"/><path d="M-6 24H8" stroke="#e0bd78" strokeWidth="3"/></g>}
    </g>
    <path d="m36 91 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm166-38 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#e7be7b" opacity=".85"/>
  </svg>;
}
