"use client";

import { memo, useId } from "react";
import { roomStyles, type RoomPreferences } from "@/lib/studyRoom";

function WindowView({name, id}: {name: RoomPreferences["window"]; id: string}) {
  const night=name==="stars",rain=name==="rain",sea=name==="coast";
  return <g clipPath={`url(#${id}-glass)`}>
    <rect x="305" y="44" width="350" height="222" fill={`url(#${id}-sky)`}/>
    {!rain && <circle cx="580" cy="91" r={night?21:28} fill={night?"#f9ecc2":"#ffdea0"} opacity=".96"/>}
    {night && Array.from({length:24},(_,i)=><circle key={i} cx={318+(i*87)%320} cy={54+(i*47)%108} r={i%4===0?2:1} fill="#e9edff" opacity={.55+(i%4)*.13}/>)}
    {sea ? <>
      <path d="M305 150Q390 135 477 155T655 149V270H305Z" fill="#6dabae"/>
      <path d="M305 191Q430 176 505 194T655 185V267H305Z" fill="#5a959b"/>
      <path d="M299 230Q424 216 490 235T660 222V268H299Z" fill="#e9cfa3"/>
      <path d="M332 184q28-6 57 0m35 21q37-9 70-2m72-31q28-4 56 0" fill="none" stroke="#d8eee2" strokeWidth="3" strokeLinecap="round"/>
      <path d="M590 237l18-38 15 38Z" fill="#7b9889"/><path d="M608 201v45" stroke="#c6a27c" strokeWidth="2"/>
    </> : <>
      <path d="M300 185L374 103l71 89 74-109 100 96 37-52v146H300Z" fill={night?"#40496b":rain?"#8d9fa4":"#a5b9a0"}/>
      <path d="M305 208L382 153l99 75 77-66 98 40v66H305Z" fill={night?"#34475a":rain?"#738f90":"#7d9b87"}/>
      {Array.from({length:13},(_,i)=>{const x=314+i*27,y=219+(i*17)%33,h=38+(i*13)%35; return <g key={i}><path d={`M${x} ${y-h}l-${h*.31} ${h}h${h*.62}Z`} fill={night?"#263e48":rain?"#537776":i%2?"#557d64":"#456e58"}/><path d={`M${x} ${y-5}v15`} stroke="#5a5d4e" strokeWidth="3"/></g>;})}
      <path d="M305 251Q420 229 510 253T655 246v23H305Z" fill={night?"#263f41":rain?"#547675":"#5e8264"}/>
    </>}
    {rain && <g stroke="#d2eef7" strokeWidth="1.5" strokeLinecap="round" opacity=".64">{Array.from({length:33},(_,i)=>{const x=305+(i*59)%350,y=40+(i*43)%230;return <path key={i} d={`M${x} ${y}l-6 19`}/>})}</g>}
  </g>;
}

function Scene({room, now}: {room: RoomPreferences; now: number}) {
  const id=useId(), p=roomStyles[room.style], night=room.window==="stars", rain=room.window==="rain", sea=room.window==="coast";
  const bookColours=["#789b8b","#c5896d","#bdad72","#8f92b2","#7188a2","#a7ad80"];
  const d=new Date(now), mins=d.getMinutes(), hours=d.getHours()%12;
  return <svg aria-hidden="true" focusable="false" className="study-room-art" viewBox="0 0 840 440" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id={id+"-wall"} x1="0" x2="1" y2="1"><stop stopColor={p.wall}/><stop offset="1" stopColor={p.trim}/></linearGradient>
      <linearGradient id={id+"-sky"} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor={night?"#27314b":rain?"#849ba9":sea?"#89c4d1":"#b5d2c5"}/>
        <stop offset="1" stopColor={night?"#657194":rain?"#c0c7c4":sea?"#f8d9ab":"#ffe2af"}/>
      </linearGradient>
      <linearGradient id={id+"-desk"} x1="0" x2="1" y2=".6"><stop stopColor={p.shelf}/><stop offset="1" stopColor={p.wood}/></linearGradient>
      <radialGradient id={id+"-light"}><stop stopColor="#fff0a1" stopOpacity=".65"/><stop offset="1" stopColor="#ffe8a9" stopOpacity="0"/></radialGradient>
      <clipPath id={id+"-glass"}><rect x="305" y="44" width="350" height="222" rx="2"/></clipPath>
      <pattern id={id+"-paper"} width="8" height="9" patternUnits="userSpaceOnUse"><path d="M0 8.5h8" stroke="#b7c4b4" strokeWidth=".7"/></pattern>
    </defs>
    <rect width="840" height="440" fill={`url(#${id}-wall)`}/>
    <path d="M0 285h840v8H0z" fill={p.trim} opacity=".7"/><path d="M0 298h840v142H0z" fill={p.shade} opacity=".2"/>
    <path d="M0 25h840" stroke="white" opacity=".22" strokeWidth="2"/>
    {/* Original illustration: inset picture window and trim. */}
    <rect x="291" y="30" width="378" height="250" rx="9" fill="#382f31" opacity=".14" transform="translate(4 6)"/>
    <rect x="291" y="30" width="378" height="250" rx="9" fill={p.shelf}/>
    <WindowView name={room.window} id={id}/>
    <path d="M480 44v222M305 156h350" stroke={p.shelf} strokeWidth="9"/>
    <path d="M300 276h364" stroke={p.shade} strokeWidth="8" strokeLinecap="round"/>
    <path d="M285 23H675" stroke={p.shade} strokeWidth="5" strokeLinecap="round"/>
    <g fill={p.wall} stroke={p.trim} strokeWidth="1.5">
      <path d="M289 26h37q1 79-12 131-5 36 9 103h-47q18-89 8-143-8-48 5-91Z"/>
      <path d="M634 26h36q13 41 5 91-10 54 8 143h-47q14-67 9-103-13-52-11-131Z"/>
    </g>
    <path d="M280 168q19 5 34-4m331 0q14 8 33 4" fill="none" stroke={p.shade} strokeWidth="4" strokeLinecap="round"/>
    {/* Book rack, with selectable shelf styling. */}
    <rect x="42" y="75" width="213" height="163" rx="5" fill={p.shade} opacity=".17"/>
    <rect x="38" y="68" width="213" height="163" rx="5" fill={p.shelf}/>
    <rect x="49" y="79" width="191" height="141" rx="3" fill={p.shade} opacity=".2"/>
    <path d="M43 150h201" stroke={p.shelf} strokeWidth="10"/>
    {room.shelf==="books" ? <>
      {bookColours.map((c,i)=><g key={i} transform={`translate(${59+i*27} ${88+i%3*5}) rotate(${i===5?8:0} 10 60)`}><rect width={22} height={57-i%3*5} rx="2" fill={c}/><path d="M5 8h12M5 13h12M5 44h12" stroke="#fff4dd" strokeOpacity=".7" strokeWidth="2"/></g>)}
      {bookColours.slice(1,5).map((c,i)=><g key={i} transform={`translate(${58+i*30} ${164+i%2*6})`}><rect width="24" height={53-i%2*6} rx="2" fill={c}/><path d="M5 9h14M5 15h14M5 39h14" stroke="#fff4dd" strokeOpacity=".65" strokeWidth="2"/></g>)}
      <rect x="185" y="195" width="43" height="8" rx="2" fill="#9891a9"/><rect x="179" y="204" width="51" height="11" rx="2" fill="#e2dbbb"/>
    </> : room.shelf==="keepsakes" ? <>
      <rect x="62" y="92" width="70" height="51" rx="3" fill="#f9ead4" stroke={p.shade} strokeWidth="4"/>
      <path d="M69 135l22-27 15 19 9-9 11 17Z" fill="#85a58f"/><circle cx="114" cy="104" r="6" fill="#e9ae74"/>
      <path d="M175 115q-12 30 8 30h17q15 0 7-30Z" fill="#e0bb90"/><path d="M191 116q-11-21-10-29m10 29q13-23 19-27" stroke="#729c7f" strokeWidth="4" strokeLinecap="round"/>
      <path d="M69 192q-11-24 5-29 12-1 13 16 4-17 17-17 15 7 1 30l-18 18Z" fill="#ce8c80"/>
      <rect x="135" y="179" width="92" height="35" rx="5" fill="#818d9d"/><path d="M142 184h77v25h-77Z" fill="#e5dcbf"/><path d="M154 196h54" stroke="#958c7c" strokeWidth="2"/>
    </> : <><rect x="68" y="117" width="47" height="26" rx="4" fill="#e2d4b8"/><path d="M81 123h21m-21 6h21" stroke="#8f857a" strokeWidth="1.5"/><rect x="171" y="186" width="54" height="29" rx="3" fill="#899f91"/><path d="M180 201h36" stroke="#d9e1c5" strokeWidth="2"/></>}
    {/* Clock / optional wall accent. */}
    {room.clock ? <g transform="translate(745 99)">
      <circle r="43" fill={p.shade} opacity=".14" transform="translate(4 6)"/><circle r="43" fill={p.shelf}/><circle r="36" fill="#fff5df"/>
      {Array.from({length:12},(_,i)=><path key={i} d="M0 -31v5" transform={`rotate(${i*30})`} stroke="#8a8074" strokeWidth={i%3===0?2.3:1.4}/>)}
      <path d="M0 4V-21" transform={`rotate(${mins*6})`} stroke="#625d5a" strokeWidth="2" strokeLinecap="round"/><path d="M0 4V-15" transform={`rotate(${hours*30+mins/2})`} stroke="#625d5a" strokeWidth="3.4" strokeLinecap="round"/>
      <circle r="3" fill="#bd7866"/>
    </g> : <g><rect x="707" y="54" width="77" height="95" rx="3" fill={p.shelf}/><rect x="716" y="63" width="59" height="77" fill="#e5d7bb"/><path d="M744 122V83m0 17q-16-16-20-12 0 15 20 17m0 8q18-18 24-14-2 16-24 19" fill="none" stroke="#74917b" strokeWidth="2"/></g>}
    {/* Desk grain and legs. */}
    <ellipse cx="419" cy="411" rx="359" ry="16" fill="#2d302f" opacity=".12"/>
    <rect x="65" y="345" width="23" height="95" rx="3" fill={p.shade}/><rect x="752" y="345" width="24" height="95" rx="3" fill={p.shade}/>
    <path d="M82 358h677v12H82z" fill={p.shade}/>
    <path d="M45 303h750l33 35H12Z" fill={`url(#${id}-desk)`}/>
    <rect x="12" y="338" width="816" height="25" rx="6" fill={p.wood}/><path d="M26 352h786" stroke={p.shade} strokeWidth="2" opacity=".38" strokeLinecap="round"/>
    <path d="M180 311h109M455 310h135m-512 18h104m490 0h70" stroke={p.shade} strokeWidth="1.6" opacity=".17" strokeLinecap="round"/>
    {room.lamp&&<ellipse cx="204" cy="274" rx="158" ry="120" fill={`url(#${id}-light)`}/>}
    {/* Lamp. */}
    <ellipse cx="151" cy="327" rx="40" ry="6" fill={p.shade} opacity=".24"/><path d="M114 326q5-8 36-8t36 8z" fill={p.shade}/>
    <path d="M151 320v-91q0-24 26-29h18" fill="none" stroke={p.shade} strokeWidth="7" strokeLinecap="round"/>
    <path d="M182 205q5-26 23-28 29-2 40 48h-67z" fill={p.lamp} stroke={p.shade} strokeWidth="2"/>
    <ellipse cx="210" cy="225" rx="34" ry="5" fill={room.lamp?"#ffefae":"#b99677"}/>
    {/* Open notebook, pen, mug. */}
    <path d="M270 289l131 9 8 34-139-3-32-12z" fill="#6d7669" opacity=".26"/>
    <path d="M252 281l145 13 16 35-149-1-29-13z" fill="#6f9b8c"/>
    <path d="M255 277q82 0 141 14l12 34q-72-13-140-5l-26-9z" fill="#fff7e6"/>
    <path d="M396 291q70-17 132-14l36 35-28 12q-65-9-128 1Z" fill="#fff6e0"/>
    <path d="M275 285l117 11 7 24-122-4zM411 296l115-13 24 27-132 9z" fill={`url(#${id}-paper)`}/>
    <path d="M397 294l11 31" stroke="#c4b6a2" strokeWidth="2"/>
    <path d="M507 294l38-13" stroke="#a37c62" strokeWidth="5" strokeLinecap="round"/><path d="M545 281l6-1-4 4z" fill="#51453f"/>
    <ellipse cx="595" cy="327" rx="29" ry="5" fill={p.shade} opacity=".24"/>
    <path d="M606 293q23-1 20 13t-17 11" fill="none" stroke="#8bada5" strokeWidth="6"/>
    <path d="M570 288h43l-4 29q-3 7-17 7t-18-7Z" fill="#94b3aa"/><ellipse cx="591.5" cy="289" rx="21.5" ry="7" fill="#b5d0c4"/><ellipse cx="591.5" cy="289" rx="17" ry="4" fill="#77543d"/>
    {/* Plant on the right side, independent option. */}
    {room.plant!=="none"&&<g>
      <ellipse cx="733" cy="329" rx="38" ry="6" fill={p.shade} opacity=".23"/>
      {room.plant==="fern"?<>
        <path d="M733 285v-56m0 17q-27-42-45-20m45 17q30-45 46-23m-46 42q-33-20-42-14m42 15q32-30 46-15m-46-18q-12-35-3-49" fill="none" stroke="#527f63" strokeWidth="4" strokeLinecap="round"/>
        {[[-22,-24],[-31,-33],[24,-28],[36,-43],[-12,-44],[12,-49],[32,-16],[-28,-12]].map(([x,y],i)=><ellipse key={i} cx={733+x} cy={274+y} rx="12" ry="5.5" transform={`rotate(${x<0?"25":"-32"} ${733+x} ${274+y})`} fill={i%2?"#6b9b73":"#91ac77"}/>)}
      </>:room.plant==="cactus"?<>
        <path d="M730 286v-47q0-12 9-12t9 12v47m-19-15h-9q-10 0-10-12v-11m38 15h7q11 0 11-13v-10" stroke="#6a9e78" strokeWidth="15" fill="none" strokeLinecap="round"/>
        <path d="M737 237v42m-24-32v12m50-17v8" stroke="#a9c59a" strokeWidth="2" strokeLinecap="round"/>
      </>: <>
        <path d="M733 285v-72m0 46q-20-28-31-22m31 4q23-25 34-24" stroke="#789c74" strokeWidth="3" fill="none"/>
        {[[733,212],[704,235],[766,217]].map(([x,y],i)=><g key={i}>{Array.from({length:6},(_,j)=><ellipse key={j} cx={x} cy={y-8} rx="5" ry="8" fill={i%2?"#deb4ba":"#f1c5a5"} transform={`rotate(${j*60} ${x} ${y})`}/>)}<circle cx={x} cy={y} r="4" fill="#dba357"/></g>)}
      </>}
      <path d="M703 281h60l-7 39q-2 7-23 7t-23-7Z" fill="#d68f79"/><ellipse cx="733" cy="281" rx="30" ry="7" fill="#e4a891"/><ellipse cx="733" cy="281" rx="25" ry="4" fill="#76594a"/><path d="M713 302q20 8 40 0" stroke="#efc0a6" fill="none" strokeWidth="1.5"/>
    </g>}
    {/* Chair tucked beneath desk. */}
    <path d="M351 440l-17-50q-3-19 13-23 71-12 144 0 16 4 13 23l-17 50Z" fill={p.trim} stroke={p.shade} strokeWidth="3"/>
    <path d="M361 436l-15-46q-3-11 8-14 68-10 130 0 10 3 7 14l-15 46Z" fill={p.wall} opacity=".65"/>
  </svg>;
}

export const StudyRoomScene = memo(Scene);
