"use client";

import { memo, useId } from "react";
import { roomStyles, type RoomDecor } from "@/lib/studyRoom";
import {RoomScenery,RoomKeepsake,roomSky} from "./RoomScenery";

function Scene({room, now}: {room: RoomDecor; now: number}) {
  const id=useId(), p=roomStyles[room.style], sky=roomSky(room.window);
  const surfaces={matching:[p.shelf,p.wood,p.shade],oak:["#e0c392","#c59d67","#8e6946"],walnut:["#99795f","#73513c","#48362d"],slate:["#79808c","#535966","#343c46"],ivory:["#ffeed8","#e5d8c9","#b2a18d"]};
  const [desktop,wood,edge]=surfaces[room.desk];
  const glow=room.light==="white"?"#fffbed":room.light==="cool"?"#c8edff":room.light==="dim"?"#fcd4a0":"#fff0a1";
  const mug={jade:"#94b3aa",cream:"#d7c7ad",rose:"#d5a1ad",ink:"#768ba8",none:"#94b3aa"}[room.mug];
  const bookColours=["#789b8b","#c5896d","#bdad72","#8f92b2","#7188a2","#a7ad80"];
  const d=new Date(now), mins=d.getMinutes(), hours=d.getHours()%12;
  return <svg aria-hidden="true" focusable="false" className="study-room-art" viewBox="0 0 840 440" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id={id+"-wall"} x1="0" x2="1" y2="1"><stop stopColor={p.wall}/><stop offset="1" stopColor={p.trim}/></linearGradient>
      <linearGradient id={id+"-sky"} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor={sky[0]}/>
        <stop offset="1" stopColor={sky[1]}/>
      </linearGradient>
      <linearGradient id={id+"-desk"} x1="0" x2="1" y2=".6"><stop stopColor={desktop}/><stop offset="1" stopColor={wood}/></linearGradient>
      <radialGradient id={id+"-light"}><stop stopColor={glow} stopOpacity={room.light==="dim"?".36":".7"}/><stop offset="1" stopColor={glow} stopOpacity="0"/></radialGradient>
      <clipPath id={id+"-glass"}><rect x="305" y="44" width="350" height="222" rx="2"/></clipPath>
      <pattern id={id+"-paper"} width="8" height="9" patternUnits="userSpaceOnUse"><path d="M0 8.5h8" stroke="#b7c4b4" strokeWidth=".7"/></pattern>
    </defs>
    <rect width="840" height="440" fill={`url(#${id}-wall)`}/>
    <path d="M0 285h840v8H0z" fill={p.trim} opacity=".7"/><path d="M0 298h840v142H0z" fill={p.shade} opacity=".2"/>
    <path d="M0 25h840" stroke="white" opacity=".22" strokeWidth="2"/>
    {/* Original illustration: inset picture window and trim. */}
    <rect x="291" y="30" width="378" height="250" rx="9" fill="#382f31" opacity=".14" transform="translate(4 6)"/>
    <rect x="291" y="30" width="378" height="250" rx="9" fill={p.shelf}/>
    <RoomScenery name={room.window} id={id}/>
    <path d="M480 44v222M305 156h350" stroke={p.shelf} strokeWidth="9"/>
    <path d="M300 276h364" stroke={p.shade} strokeWidth="8" strokeLinecap="round"/>
    <path d="M285 23H675" stroke={p.shade} strokeWidth="5" strokeLinecap="round"/>
    {room.curtains==="blind"?<g fill={desktop} stroke={edge} strokeWidth="1"><rect x="302" y="44" width="356" height="22" rx="2"/>{Array.from({length:5},(_,i)=><path key={i} d={`M302 ${64+i*14}h356v10H302Z`} opacity=".92"/>)}<path d="M323 62v115" strokeWidth="2"/><circle cx="323" cy="177" r="3"/></g>:room.curtains==="open"?null:<><g fill={room.curtains==="velvet"?edge:p.wall} stroke={p.trim} strokeWidth="1.5">
      <path d="M289 26h37q1 79-12 131-5 36 9 103h-47q18-89 8-143-8-48 5-91Z"/>
      <path d="M634 26h36q13 41 5 91-10 54 8 143h-47q14-67 9-103-13-52-11-131Z"/>
    </g>
    <path d="M280 168q19 5 34-4m331 0q14 8 33 4" fill="none" stroke={p.shade} strokeWidth="4" strokeLinecap="round"/></>}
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
    </> : room.shelf==="science"?<>
      <g fill="#96bab3" stroke="#d7ece4" strokeWidth="1.5"><path d="M71 100h17v19l-12 18q-3 7 4 7h26q7 0 4-7l-14-18v-19"/><path d="M134 91h18v36q0 17-9 17t-9-17z"/></g>
      <path d="M78 135h28m32-15h11" stroke="#8bd5bb" strokeWidth="4"/>
      <circle cx="202" cy="110" r="19" fill="#859fa4" stroke="#d5c4a5" strokeWidth="2"/><path d="M188 102l7-7 9 8-5 8 13 8-8 9-11-4z" fill="#83a472"/><path d="M202 130v9h-14m14 0h13" stroke="#c9a47b" strokeWidth="3"/>
      <path d="M70 211h72m-44-3q-12-7-10-26l10-13h10v12h-8l-3 7 15 3 10-13 8 6-10 17H98Z" fill="#9aaab1" stroke="#e9d8b7" strokeWidth="2"/><rect x="165" y="171" width="55" height="46" rx="3" fill="#d3bd95"/><path d="M172 208q8-25 18-18t20-13M172 181v29h42" stroke="#7d997c" strokeWidth="2" fill="none"/>
    </>:room.shelf==="music"?<>
      {[0,1,2,3].map((_,i)=><g key={i}><rect x={61+i*39} y="91" width="36" height="50" rx="2" fill={bookColours[i]}/><circle cx={79+i*39} cy="114" r="12" fill="#424447"/><circle cx={79+i*39} cy="114" r="3" fill="#efbe83"/></g>)}
      <rect x="62" y="172" width="116" height="43" rx="4" fill="#b19783"/><rect x="71" y="178" width="98" height="30" rx="3" fill="#e1c5ab"/><circle cx="100" cy="193" r="14" fill="#42494c"/><circle cx="100" cy="193" r="4" fill="#dda1a4"/><path d="M155 181v8l-24 9" stroke="#738784" strokeWidth="3" fill="none"/><rect x="194" y="168" width="36" height="47" rx="3" fill="#776f83"/><circle cx="212" cy="184" r="9" fill="#424955"/><circle cx="212" cy="203" r="6" fill="#424955"/>
    </>:room.shelf==="tea"?<>
      {[0,1,2].map((_,i)=><g key={i}><rect x={64+i*59} y={103-i%2*8} width="45" height={40+i%2*8} rx="7" fill={["#a8b591","#d3b78c","#c58f85"][i]}/><rect x={62+i*59} y={99-i%2*8} width="49" height="8" rx="3" fill="#e2cc9e"/><path d={`M${72+i*59} 122h29`} stroke="#f2e0b7" strokeWidth="4"/></g>)}
      <path d="M82 198q0-22 26-22t26 22q0 18-26 18T82 198" fill="#a0b6ad"/><path d="M85 191q-13-15-18 5l17 10m49-16q23-18 22 8-2 13-23 8" fill="none" stroke="#a0b6ad" strokeWidth="7"/><path d="M99 176q9-8 18 0" stroke="#e4d2a9" strokeWidth="4"/><path d="M177 190h31l-4 22h-23z" fill="#e5c5b4"/><path d="M205 193q17-5 11 10-3 5-10 4" stroke="#e5c5b4" strokeWidth="4" fill="none"/>
    </>: <><rect x="68" y="117" width="47" height="26" rx="4" fill="#e2d4b8"/><path d="M81 123h21m-21 6h21" stroke="#8f857a" strokeWidth="1.5"/><rect x="171" y="186" width="54" height="29" rx="3" fill="#899f91"/><path d="M180 201h36" stroke="#d9e1c5" strokeWidth="2"/></>}
    {/* Clock / optional wall accent. */}
    {room.clock ? <g transform="translate(745 99)">
      <circle r="43" fill={p.shade} opacity=".14" transform="translate(4 6)"/><circle r="43" fill={p.shelf}/><circle r="36" fill="#fff5df"/>
      {Array.from({length:12},(_,i)=><path key={i} d="M0 -31v5" transform={`rotate(${i*30})`} stroke="#8a8074" strokeWidth={i%3===0?2.3:1.4}/>)}
      <path d="M0 4V-21" transform={`rotate(${mins*6})`} stroke="#625d5a" strokeWidth="2" strokeLinecap="round"/><path d="M0 4V-15" transform={`rotate(${hours*30+mins/2})`} stroke="#625d5a" strokeWidth="3.4" strokeLinecap="round"/>
      <circle r="3" fill="#bd7866"/>
    </g> : <g><rect x="707" y="54" width="77" height="95" rx="3" fill={p.shelf}/><rect x="716" y="63" width="59" height="77" fill="#e5d7bb"/><path d="M744 122V83m0 17q-16-16-20-12 0 15 20 17m0 8q18-18 24-14-2 16-24 19" fill="none" stroke="#74917b" strokeWidth="2"/></g>}
    <RoomKeepsake item={room.collectible}/>
    {/* Rug sits beneath the independent desk furniture. */}
    {room.rug==="round"?<g><ellipse cx="419" cy="405" rx="290" ry="28" fill="#d9c69f"/><ellipse cx="419" cy="405" rx="267" ry="22" fill="none" stroke="#978d6c" strokeWidth="2" strokeDasharray="5 5"/><ellipse cx="419" cy="405" rx="235" ry="16" fill="none" stroke="#b4a27c" strokeWidth="2"/></g>:room.rug==="patterned"?<g><path d="M190 375h460l52 51H137Z" fill="#af786e" stroke="#d6ac8d" strokeWidth="5"/><path d="M197 382h445l39 35H158Z" fill="#c59581" stroke="#f1d4ab" strokeWidth="2"/>{Array.from({length:7},(_,i)=><path key={i} d={`M${205+i*68} 399l24-12 24 12-24 12Z`} fill={i%2?"#a06c69":"#b3a794"} stroke="#ead2a7" strokeWidth="1.5"/>)}</g>:room.rug==="soft"?<path d="M130 409q-10-22 62-27 38-17 111-6 60-11 113-2 68-10 118 1 74-5 109 12 73 8 55 27-24 18-111 14-51 10-109 3-90 6-153-2-65 7-109-6-66 2-86-14Z" fill="#dfdbcf"/>:null}
    {/* Desk grain and legs. */}
    <ellipse cx="419" cy="411" rx="359" ry="16" fill="#2d302f" opacity=".12"/>
    <rect x="65" y="345" width="23" height="95" rx="3" fill={edge}/><rect x="752" y="345" width="24" height="95" rx="3" fill={edge}/>
    <path d="M82 358h677v12H82z" fill={edge}/>
    <path d="M45 303h750l33 35H12Z" fill={`url(#${id}-desk)`}/>
    <rect x="12" y="338" width="816" height="25" rx="6" fill={wood}/><path d="M26 352h786" stroke={edge} strokeWidth="2" opacity=".38" strokeLinecap="round"/>
    <path d="M180 311h109M455 310h135m-512 18h104m490 0h70" stroke={p.shade} strokeWidth="1.6" opacity=".17" strokeLinecap="round"/>
    {room.lamp&&<ellipse cx="204" cy="274" rx="158" ry="120" fill={`url(#${id}-light)`}/>}
    {/* Lamp. */}
    <ellipse cx="151" cy="327" rx="40" ry="6" fill={p.shade} opacity=".24"/><path d="M114 326q5-8 36-8t36 8z" fill={p.shade}/>
    <path d="M151 320v-91q0-24 26-29h18" fill="none" stroke={p.shade} strokeWidth="7" strokeLinecap="round"/>
    <path d="M182 205q5-26 23-28 29-2 40 48h-67z" fill={p.lamp} stroke={p.shade} strokeWidth="2"/>
    <ellipse cx="210" cy="225" rx="34" ry="5" fill={room.lamp?glow:"#b99677"}/>
    {/* Open notebook, pen, mug. */}
    {room.item==="notebook"?<>
    <path d="M270 289l131 9 8 34-139-3-32-12z" fill="#6d7669" opacity=".26"/>
    <path d="M252 281l145 13 16 35-149-1-29-13z" fill="#6f9b8c"/>
    <path d="M255 277q82 0 141 14l12 34q-72-13-140-5l-26-9z" fill="#fff7e6"/>
    <path d="M396 291q70-17 132-14l36 35-28 12q-65-9-128 1Z" fill="#fff6e0"/>
    <path d="M275 285l117 11 7 24-122-4zM411 296l115-13 24 27-132 9z" fill={`url(#${id}-paper)`}/>
    <path d="M397 294l11 31" stroke="#c4b6a2" strokeWidth="2"/>
    <path d="M507 294l38-13" stroke="#a37c62" strokeWidth="5" strokeLinecap="round"/><path d="M545 281l6-1-4 4z" fill="#51453f"/>
    </>:room.item==="laptop"?<g><path d="M305 240h210l16 74H290Z" fill="#5e6d75" stroke="#3e4957" strokeWidth="3"/><path d="M314 247h192l12 57H302Z" fill="#a7c2c4"/><path d="M302 295l54-31 42 19 45-23 70 36v7H302z" fill="#769e99"/><path d="M289 313h242l31 17H255Z" fill="#b4bbc0" stroke="#79888f" strokeWidth="2"/><path d="M325 318h171l9 4H314Z" fill="#69767d"/><path d="M383 324h55l6 4h-66z" fill="#dce1df"/></g>
    :room.item==="books"?<g><path d="M286 306l210 6 31 17H267Z" fill="#aa8c82"/><path d="M267 319h252v10H267z" fill="#e9dcc4"/><path d="M280 297l220 2 18 14H270z" fill="#899f9e"/><path d="M270 305h248v11H270z" fill="#f3e3c5"/><path d="M296 281l188-1 20 17H280Z" fill="#d2aa7d"/><path d="M280 290h224v10H280Z" fill="#e6dbc5"/><path d="M315 285h95" stroke="#f8e9c5" strokeWidth="2"/></g>
    :room.item==="sketch"?<g><path d="M279 283h230l39 39H247z" fill="#856c62"/><path d="M283 286h220l34 33H258Z" fill="#fff4da"/><path d="M300 309q35-23 61-3t72-9m-123 14 37-13 48 10" stroke="#829c8a" strokeWidth="1.8" fill="none"/><circle cx="476" cy="299" r="7" fill="#e4b379"/><path d="M509 290l32-11M510 296l38-7" stroke="#a67d64" strokeWidth="4" strokeLinecap="round"/></g>:null}
    {room.mug!=="none"&&<g><ellipse cx="595" cy="327" rx="29" ry="5" fill={p.shade} opacity=".24"/>
    <path d="M606 293q23-1 20 13t-17 11" fill="none" stroke={mug} strokeWidth="6"/>
    <path d="M570 288h43l-4 29q-3 7-17 7t-18-7Z" fill={mug}/><ellipse cx="591.5" cy="289" rx="21.5" ry="7" fill="#d5d5bf"/><ellipse cx="591.5" cy="289" rx="17" ry="4" fill="#77543d"/></g>}
    {/* Plant on the right side, independent option. */}
    {room.plant!=="none"&&<g>
      <ellipse cx="733" cy="329" rx="38" ry="6" fill={p.shade} opacity=".23"/>
      {room.plant==="fern"?<>
        <path d="M733 285v-56m0 17q-27-42-45-20m45 17q30-45 46-23m-46 42q-33-20-42-14m42 15q32-30 46-15m-46-18q-12-35-3-49" fill="none" stroke="#527f63" strokeWidth="4" strokeLinecap="round"/>
        {[[-22,-24],[-31,-33],[24,-28],[36,-43],[-12,-44],[12,-49],[32,-16],[-28,-12]].map(([x,y],i)=><ellipse key={i} cx={733+x} cy={274+y} rx="12" ry="5.5" transform={`rotate(${x<0?"25":"-32"} ${733+x} ${274+y})`} fill={i%2?"#6b9b73":"#91ac77"}/>)}
      </>:room.plant==="cactus"?<>
        <path d="M730 286v-47q0-12 9-12t9 12v47m-19-15h-9q-10 0-10-12v-11m38 15h7q11 0 11-13v-10" stroke="#6a9e78" strokeWidth="15" fill="none" strokeLinecap="round"/>
        <path d="M737 237v42m-24-32v12m50-17v8" stroke="#a9c59a" strokeWidth="2" strokeLinecap="round"/>
      </>:room.plant==="monstera"?<>
        <path d="M733 285q-4-62-30-73m30 73q4-80 33-80m-33 62-4-48m4 36 27-15" stroke="#47745e" strokeWidth="4" fill="none"/>
        {[[703,213,-20],[765,206,24],[729,216,-6],[762,239,30]].map(([x,y,angle],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}><path d="M0 15q-30-34-19-46 11-11 19 2 13-13 24 1 10 12-24 43Z" fill={i%2?"#5d8e6c":"#7ea180"}/><path d="M0 15v-43m0 16-10-8m10 18 13-11m-13 20-12-8" stroke="#c1d3a3" strokeWidth="1.5" fill="none"/></g>)}
      </>:room.plant==="bonsai"?<>
        <path d="M731 285q19-30-4-40 23-6 12-25" stroke="#9b7858" strokeWidth="10" fill="none" strokeLinecap="round"/><path d="M734 248l-21-14m25-13 18-10" stroke="#9b7858" strokeWidth="5"/>
        <ellipse cx="708" cy="234" rx="23" ry="11" fill="#6c9169"/><ellipse cx="756" cy="212" rx="25" ry="13" fill="#8ea96c"/><ellipse cx="738" cy="220" rx="20" ry="12" fill="#769d70"/>
      </>:room.plant==="lavender"?<>
        {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${714+i*10} ${220+(i%2)*8}) rotate(${i*7-14})`}><path d="M0 62V5" stroke="#7b9f72" strokeWidth="2.5"/>{Array.from({length:5},(_,j)=><g key={j}><ellipse cx="-3" cy={j*5} rx="5" ry="4" fill="#a18abb"/><ellipse cx="3" cy={j*5+2} rx="5" ry="4" fill="#b59acb"/></g>)}</g>)}
      </>: <>
        <path d="M733 285v-72m0 46q-20-28-31-22m31 4q23-25 34-24" stroke="#789c74" strokeWidth="3" fill="none"/>
        {[[733,212],[704,235],[766,217]].map(([x,y],i)=><g key={i}>{Array.from({length:6},(_,j)=><ellipse key={j} cx={x} cy={y-8} rx="5" ry="8" fill={i%2?"#deb4ba":"#f1c5a5"} transform={`rotate(${j*60} ${x} ${y})`}/>)}<circle cx={x} cy={y} r="4" fill="#dba357"/></g>)}
      </>}
      <path d="M703 281h60l-7 39q-2 7-23 7t-23-7Z" fill="#d68f79"/><ellipse cx="733" cy="281" rx="30" ry="7" fill="#e4a891"/><ellipse cx="733" cy="281" rx="25" ry="4" fill="#76594a"/><path d="M713 302q20 8 40 0" stroke="#efc0a6" fill="none" strokeWidth="1.5"/>
    </g>}
    {room.light==="dim"&&<rect width="840" height="440" fill="#443c63" opacity=".08" pointerEvents="none"/>}
    {/* Chair tucked beneath desk. */}
    <path d="M351 440l-17-50q-3-19 13-23 71-12 144 0 16 4 13 23l-17 50Z" fill={p.trim} stroke={p.shade} strokeWidth="3"/>
    <path d="M361 436l-15-46q-3-11 8-14 68-10 130 0 10 3 7 14l-15 46Z" fill={p.wall} opacity=".65"/>
  </svg>;
}

export const StudyRoomScene = memo(Scene);
