"use client";

import type { RoomDecor } from "@/lib/studyRoom";

type View = RoomDecor["window"];
export function roomSky(name:View):[string,string] {
  switch(name){
    case"stars":return["#27314b","#657194"];
    case"rain":return["#849ba9","#c0c7c4"];
    case"coast":return["#89c4d1","#f8d9ab"];
    case"city":return["#493e6d","#e69c87"];
    case"alpine":return["#8bb8d0","#ddecdf"];
    case"snow":return["#a9c6dd","#f3e5db"];
    case"autumn":return["#d1b990","#f3d79d"];
    case"meadow":return["#acd4d8","#f4e8a7"];
    case"sunrise":return["#cba3bf","#ffdb98"];
    default:return["#b5d2c5","#ffe2af"];
  }
}

/** All window scenes are original vector illustrations, no images or remote assets. */
export function RoomScenery({name,id}:{name:View;id:string}) {
  const night=name==="stars",rain=name==="rain",sea=name==="coast",city=name==="city",snow=name==="snow",alpine=name==="alpine",autumn=name==="autumn",meadow=name==="meadow",sunrise=name==="sunrise";
  return <g clipPath={`url(#${id}-glass)`}>
    <rect x="305" y="44" width="350" height="222" fill={`url(#${id}-sky)`}/>
    {!rain&&!snow && <circle cx={sunrise?480:580} cy={sunrise?162:91} r={night?21:sunrise?39:28} fill={night?"#f9ecc2":"#ffdea0"} opacity=".96"/>}
    {(night||city) && Array.from({length:24},(_,i)=><circle key={i} cx={318+(i*87)%320} cy={54+(i*47)%108} r={i%4===0?2:1} fill="#e9edff" opacity={.55+(i%4)*.13}/>)}
    {!rain&&!night&&!city&&<g fill="#fff9e8" opacity=".5"><path d="M333 86q12-14 26-4 18-24 40-1 18-11 27 7z"/><path d="M540 129q20-24 34-3 24-12 46 4z"/></g>}
    {city?<>
      {[0,1,2].map(layer=><g key={layer} transform={`translate(0 ${layer*13})`}>
        {Array.from({length:9},(_,i)=>{const x=305+i*43+(layer%2?17:0),h=45+((i*53+layer*37)%109),y=256-h;
          return <g key={i} fill={["#8b7c91","#655c7a","#433f60"][layer]}><rect x={x} y={y} width="36" height={h}/><path d={`M${x+12} ${y}v-12h12v12`}/>
            {Array.from({length:Math.floor(h/13)},(_,j)=><g key={j} fill="#ffd992" opacity={layer===2?.9:.45}><rect x={x+6} y={y+6+j*13} width="5" height="7"/>{(i+j)%3!==0&&<rect x={x+22} y={y+6+j*13} width="5" height="7"/>}</g>)}
          </g>;})}
      </g>)}
      <path d="M305 249h350v24H305Z" fill="#343d55"/><path d="M323 251h318" stroke="#dfbc89" strokeWidth="2" strokeDasharray="14 11"/>
    </>:sea ? <>
      <path d="M305 150Q390 135 477 155T655 149V270H305Z" fill="#6dabae"/>
      <path d="M305 191Q430 176 505 194T655 185V267H305Z" fill="#5a959b"/>
      <path d="M299 230Q424 216 490 235T660 222V268H299Z" fill="#e9cfa3"/>
      <path d="M332 184q28-6 57 0m35 21q37-9 70-2m72-31q28-4 56 0" fill="none" stroke="#d8eee2" strokeWidth="3" strokeLinecap="round"/>
      <path d="M590 237l18-38 15 38Z" fill="#7b9889"/><path d="M608 201v45" stroke="#c6a27c" strokeWidth="2"/>
      <path d="M375 172l6-19 8 19zM381 172v7" fill="#fff2d2" stroke="#e2dfc2" strokeWidth="1.2"/>
    </>:alpine||snow?<>
      <path d="M300 220l95-141 63 99 71-116 115 157 30-89v146H300Z" fill="#8298b1"/>
      <path d="M366 121l29-42 29 48-19-12-8 12-9-16-14 14ZM494 121l35-59 45 62-23-12-12 13-14-25-11 19Z" fill="#edf1f2"/>
      <path d="M305 232l100-76 107 68 57-65 87 75v35H305z" fill="#91b7be"/>
      <path d="M305 249q90-43 184-5t166-6v30H305Z" fill={snow?"#e4eff0":"#799d92"}/>
      {Array.from({length:8},(_,i)=>{const x=315+i*48,y=242+(i%3)*10;return <g key={i}><path d={`M${x} ${y-54}l-22 49h44Z`} fill="#527b78"/><path d={`M${x} ${y-54}l-12 26 12-6 12 6Z`} fill="#e5edf2"/><path d={`M${x} ${y-5}v9`} stroke="#788481" strokeWidth="4"/></g>;})}
      {snow&&Array.from({length:33},(_,i)=><circle key={i} cx={309+(i*83)%346} cy={46+(i*61)%207} r={1+(i%4)*.45} fill="#fff" opacity=".85"/>)}
    </>:meadow||sunrise?<>
      <path d="M305 176q58-43 111-15t119 0 122 6v100H305z" fill={sunrise?"#be977e":"#9cba88"}/>
      <path d="M305 205q102-49 177-4t175-10v80H305Z" fill={sunrise?"#b88471":"#79a37d"}/>
      <path d="M305 239q63-32 132-5 62 19 117 0t103-6v43H305Z" fill={sunrise?"#8f806d":"#5d936f"}/>
      <path d="M487 210q-23 26-14 60h47q-22-36-19-60z" fill="#c5ba8d"/>
      {Array.from({length:27},(_,i)=>{const x=310+((i*67)%335),y=219+(i*17)%44;return Math.abs(x-490)<24?null:<g key={i}><path d={`M${x} ${y}v12`} stroke="#537b61" strokeWidth="1.3"/><circle cx={x} cy={y} r={2+(i%3)*.45} fill={["#f2d281","#edbbbb","#eae2ef"][i%3]}/></g>;})}
      {sunrise&&<path d="M305 177h350" stroke="#f5d49d" opacity=".6" strokeWidth="2"/>}
    </>: <>
      <path d="M300 185L374 103l71 89 74-109 100 96 37-52v146H300Z" fill={night?"#40496b":rain?"#8d9fa4":autumn?"#c19b76":"#a5b9a0"}/>
      <path d="M305 208L382 153l99 75 77-66 98 40v66H305Z" fill={night?"#34475a":rain?"#738f90":autumn?"#b48463":"#7d9b87"}/>
      {Array.from({length:13},(_,i)=>{const x=314+i*27,y=219+(i*17)%33,h=38+(i*13)%35;return <g key={i}>
        {autumn?<><ellipse cx={x} cy={y-h/2} rx={h*.34} ry={h*.47} fill={["#bd7250","#dc9d58","#9f6c55","#c78b42"][i%4]}/><path d={`M${x} ${y-h*.4}v${h*.5}`} stroke="#745c49" strokeWidth="3"/></>:<><path d={`M${x} ${y-h}l-${h*.31} ${h}h${h*.62}Z`} fill={night?"#263e48":rain?"#537776":i%2?"#557d64":"#456e58"}/><path d={`M${x} ${y-5}v15`} stroke="#5a5d4e" strokeWidth="3"/></>}
      </g>;})}
      <path d="M305 251Q420 229 510 253T655 246v23H305Z" fill={night?"#263f41":rain?"#547675":autumn?"#b68850":"#5e8264"}/>
    </>}
    {rain && <g stroke="#d2eef7" strokeWidth="1.5" strokeLinecap="round" opacity=".64">{Array.from({length:33},(_,i)=>{const x=305+(i*59)%350,y=40+(i*43)%230;return <path key={i} d={`M${x} ${y}l-6 19`}/>})}</g>}
  </g>;
}

export function RoomKeepsake({item}:{item:RoomDecor["collectible"]}) {
  if(item==="none")return null;
  return <g transform="translate(704 190)">
    <path d="M-3 49h84v6H-3z" fill="#6a5345" opacity=".75"/>
    {item==="bookmark"?<g><rect x="13" y="19" width="16" height="28" rx="2" fill="#77a08b"/><rect x="31" y="13" width="17" height="34" rx="2" fill="#9a9cbc"/><path d="M50 47V11q8 0 15 18v18Z" fill="#e6c17f" stroke="#98754e" strokeWidth="2"/><path d="M18 24h8m10-5h8" stroke="#fff4dc" strokeWidth="2"/></g>
    :item==="sundial"?<g><rect x="16" y="2" width="49" height="6" rx="2" fill="#b98d61"/><rect x="16" y="43" width="49" height="6" rx="2" fill="#b98d61"/><path d="M24 8q2 13 16 18-14 5-16 17h34q-2-12-18-17 16-5 18-18Z" fill="#d5e8e7" stroke="#876f57"/><path d="M29 11h23l-12 12zM29 41l11-10 12 10Z" fill="#e9b76b"/><path d="M40 23v7" stroke="#e9b76b" strokeWidth="2"/></g>
    :item==="specimen"?<g><circle cx="39" cy="24" r="20" fill="#83b4b1" stroke="#d9c6a3" strokeWidth="3"/><path d="M28 7l-4 10 11 3-4 10 10 4 5-12-5-7 8-6zm22 27 7-4-2 9-7 4Z" fill="#78a17d"/><path d="M13 4q-11 34 25 42m0 0v4m-14 0h29" stroke="#aa865c" strokeWidth="3" fill="none" strokeLinecap="round"/></g>
    :item==="trophy"?<g><path d="M26 5h29l-3 19q-2 12-12 12t-12-12Z" fill="#edbe67"/><path d="M26 11H15q0 19 17 19m23-19h11q0 19-17 19" stroke="#dca854" fill="none" strokeWidth="4"/><path d="M40 33v11m-13 3h27" stroke="#e5b35e" strokeWidth="6" strokeLinecap="round"/><path d="M30 10h19" stroke="#ffe8aa" strokeWidth="2"/></g>
    :item==="crystal"?<g><path d="M18 47 10 22 28 8l16 12 10-20 15 17 3 30Z" fill="#a493c3"/><path d="M28 8 30 47 10 22ZM54 0 55 47 44 20Z" fill="#d5bee2"/><path d="M55 47l14-30 3 30" fill="#786eac"/><path d="M23 34l9-5m25-12 8-3" stroke="#efdcef" strokeWidth="1.8"/></g>
    :<g><path d="m20 46 22-20 11 20M42 26l3 21" stroke="#9b7957" strokeWidth="3.5" strokeLinecap="round"/><path d="m12 26 44-22 10 16-44 22z" fill="#7a999c" stroke="#d3b780" strokeWidth="3"/><path d="m15 25-6 3 11 18 5-3" fill="#d9c096"/><path d="m55 2 8-4 12 20-9 5" fill="#c1d0cb"/></g>}
  </g>;
}
