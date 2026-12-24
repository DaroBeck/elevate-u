/**
 * Portable, browser-local Idea Canvas format. Cards and arrows are user data;
 * view is only a camera, and never affects card coordinates.
 */
export const CANVAS_CARD = { width: 224, height: 124 } as const;
export const CANVAS_LIMIT = { cards: 120, arrows: 240, groups: 30, file: 1_000_000, world: 25_000 } as const;
export const CANVAS_ZOOM = { min: 0.35, max: 1.8 } as const;
export const CANVAS_COLORS = ["paper", "lavender", "rose", "mint", "amber", "blue"] as const;
export type CanvasColor = typeof CANVAS_COLORS[number];
export type CanvasPoint = {x:number;y:number};
export type CanvasCamera = CanvasPoint & {zoom:number};
export type CanvasCard = CanvasPoint & {id:string; title:string; body:string; color:CanvasColor; noteId?:string; width?:number; height?:number; groupId?:string};
export type CanvasArrow = {id:string;from:string;to:string;label:string; color?:CanvasColor; line?:"solid"|"dashed"; direction?:"forward"|"both"|"none"};
export type CanvasGroup={id:string;title:string;color:CanvasColor};
export type NotebookCanvasData = {version:1;cards:CanvasCard[];arrows:CanvasArrow[];view:CanvasCamera;snap:boolean;groups?:CanvasGroup[]};
export const canvasHome:CanvasCamera = {x:24,y:24,zoom:1};
export const emptyCanvas:NotebookCanvasData = {version:1,cards:[],arrows:[],view:canvasHome,snap:true};

const idPattern = /^[a-zA-Z0-9_-]{1,160}$/;
const isId = (id:unknown):id is string=>typeof id==="string"&&idPattern.test(id);
const clamp = (n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const finite = (n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n);
export const isCanvasColor = (value:unknown):value is CanvasColor=>typeof value==="string"&&CANVAS_COLORS.some(x=>x===value);
const safe = (value:unknown,max:number)=>typeof value==="string"?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").slice(0,max):"";
const obj=(value:unknown):Record<string,unknown>|null=>value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:null;

export const CANVAS_SIZES={minWidth:160,maxWidth:900,minHeight:96,maxHeight:800} as const;
export function canvasCardSize(card:{width?:number;height?:number}){
  return {width:finite(card.width)?clamp(Math.round(card.width),CANVAS_SIZES.minWidth,CANVAS_SIZES.maxWidth):CANVAS_CARD.width,height:finite(card.height)?clamp(Math.round(card.height),CANVAS_SIZES.minHeight,CANVAS_SIZES.maxHeight):CANVAS_CARD.height};
}

export function canvasPoint(point:CanvasPoint,snap=false):CanvasPoint{
  const coordinate=(n:number)=>clamp(Math.round(n/(snap?20:1))*(snap?20:1),-CANVAS_LIMIT.world,CANVAS_LIMIT.world);
  return {x:coordinate(point.x),y:coordinate(point.y)};
}

export function canvasCamera(value:unknown):CanvasCamera {
  const camera=obj(value);
  if(!camera||!finite(camera.x)||!finite(camera.y)||!finite(camera.zoom))return canvasHome;
  return {x:clamp(camera.x,-CANVAS_LIMIT.world*2,CANVAS_LIMIT.world*2),y:clamp(camera.y,-CANVAS_LIMIT.world*2,CANVAS_LIMIT.world*2),zoom:clamp(camera.zoom,CANVAS_ZOOM.min,CANVAS_ZOOM.max)};
}

/** Validate version, cardinality and identity; drop isolated malformed rows and dangling arrows. */
export function parseNotebookCanvas(raw:string|null):NotebookCanvasData | null {
  if(!raw||raw.length>CANVAS_LIMIT.file)return null;
  try{
    const src=obj(JSON.parse(raw));
    if(!src||src.version!==1||!Array.isArray(src.cards)||!Array.isArray(src.arrows)||src.cards.length>CANVAS_LIMIT.cards||src.arrows.length>CANVAS_LIMIT.arrows)return null;
    const groups:CanvasGroup[]=[],groupIds=new Set<string>();
    if(src.groups!==undefined){
      if(!Array.isArray(src.groups)||src.groups.length>CANVAS_LIMIT.groups)return null;
      for(const item of src.groups){const group=obj(item);if(!group||!isId(group.id)||groupIds.has(group.id))continue;
        groupIds.add(group.id);groups.push({id:group.id,title:safe(group.title,80)||"Untitled group",color:isCanvasColor(group.color)?group.color:"paper"});}
    }
    const ids=new Set<string>();
    const cards=src.cards.flatMap((value):CanvasCard[]=>{
      const card=obj(value);
      if(!card||!isId(card.id)||ids.has(card.id)||!finite(card.x)||!finite(card.y))return [];
      ids.add(card.id);
      return [{id:card.id,...canvasPoint({x:card.x,y:card.y}),title:safe(card.title,100),body:safe(card.body,1200),color:isCanvasColor(card.color)?card.color:"paper",...(isId(card.noteId)?{noteId:card.noteId}:{}),
        ...(finite(card.width)?{width:canvasCardSize({width:card.width}).width}:{}),...(finite(card.height)?{height:canvasCardSize({height:card.height}).height}:{}),
        ...(isId(card.groupId)&&groupIds.has(card.groupId)?{groupId:card.groupId}:{})}];
    });
    const arrowIds=new Set<string>(), pairs=new Set<string>();
    const arrows=src.arrows.flatMap((value):CanvasArrow[]=>{
      const edge=obj(value);
      if(!edge||!isId(edge.id)||arrowIds.has(edge.id)||!isId(edge.from)||!isId(edge.to)||edge.from===edge.to||!ids.has(edge.from)||!ids.has(edge.to))return [];
      const pair=edge.from+"|"+edge.to;
      if(pairs.has(pair))return [];
      pairs.add(pair);arrowIds.add(edge.id);
      return [{id:edge.id,from:edge.from,to:edge.to,label:safe(edge.label,60),...(isCanvasColor(edge.color)?{color:edge.color}:{}),
        ...(edge.line==="dashed"||edge.line==="solid"?{line:edge.line}:{}),...(edge.direction==="both"||edge.direction==="none"||edge.direction==="forward"?{direction:edge.direction}:{})}];
    });
    return {version:1,cards,arrows,view:canvasCamera(src.view),snap:src.snap!==false,...groups.length?{groups}:{}};
  }catch{return null;}
}

export function screenToCanvas(view:CanvasCamera,point:CanvasPoint):CanvasPoint{
  return {x:(point.x-view.x)/view.zoom,y:(point.y-view.y)/view.zoom};
}
export function zoomCanvas(view:CanvasCamera,zoom:number,anchor:CanvasPoint):CanvasCamera{
  const world=screenToCanvas(view,anchor), scale=clamp(zoom,CANVAS_ZOOM.min,CANVAS_ZOOM.max);
  return canvasCamera({x:anchor.x-world.x*scale,y:anchor.y-world.y*scale,zoom:scale});
}

export function fitNotebookCanvas(cards:readonly CanvasCard[],size:{width:number;height:number}):CanvasCamera{
  if(!cards.length)return canvasHome;
  const left=Math.min(...cards.map(card=>card.x)),top=Math.min(...cards.map(card=>card.y));
  const right=Math.max(...cards.map(card=>card.x+canvasCardSize(card).width)),bottom=Math.max(...cards.map(card=>card.y+canvasCardSize(card).height));
  const padding=Math.min(36,size.width*0.09,size.height*0.09);
  const zoom=clamp(Math.min((size.width-padding*2)/(right-left),(size.height-padding*2)/(bottom-top),1.05),CANVAS_ZOOM.min,CANVAS_ZOOM.max);
  return canvasCamera({zoom,x:(size.width-(right-left)*zoom)/2-left*zoom,y:(size.height-(bottom-top)*zoom)/2-top*zoom});
}

export function positionCanvasCard(data:NotebookCanvasData,position:CanvasPoint):CanvasPoint {
  const point=canvasPoint(position,data.snap);
  // Nearby placements are deterministic and don't stack new cards exactly.
  for(let index=0;index<CANVAS_LIMIT.cards;index++){
    const next=canvasPoint({x:point.x+(index%3)*60,y:point.y+Math.floor(index/3)*145},data.snap);
    if(data.cards.every(card=>card.x>=next.x+CANVAS_CARD.width+12||card.x+canvasCardSize(card).width+12<=next.x||card.y>=next.y+CANVAS_CARD.height+12||card.y+canvasCardSize(card).height+12<=next.y))return next;
  }
  return point;
}

export function addCanvasArrow(data:NotebookCanvasData,id:string,from:string,to:string):NotebookCanvasData {
  if(!isId(id)||from===to||data.arrows.length>=CANVAS_LIMIT.arrows||data.arrows.some(edge=>edge.id===id||edge.from===from&&edge.to===to)
    ||![from,to].every(id=>data.cards.some(card=>card.id===id)))return data;
  return {...data,arrows:[...data.arrows,{id,from,to,label:""}]};
}
export function removeCanvasCard(data:NotebookCanvasData,id:string):NotebookCanvasData {
  return {...data,cards:data.cards.filter(card=>card.id!==id),arrows:data.arrows.filter(edge=>edge.from!==id&&edge.to!==id)};
}
export function moveCanvasCard(data:NotebookCanvasData,id:string,point:CanvasPoint,snap=data.snap):NotebookCanvasData {
  const p=canvasPoint(point,snap);
  return {...data,cards:data.cards.map(card=>card.id===id?{...card,...p}:card)};
}

export function resizeCanvasCard(data:NotebookCanvasData,id:string,width:number,height:number):NotebookCanvasData {
  return {...data,cards:data.cards.map(card=>card.id===id?{...card,...canvasCardSize({width,height})}:card)};
}
export function canvasGroupBounds(cards:readonly CanvasCard[],groupId:string){
  const members=cards.filter(c=>c.groupId===groupId);
  if(!members.length)return null;
  const left=Math.min(...members.map(c=>c.x))-20,top=Math.min(...members.map(c=>c.y))-42;
  const right=Math.max(...members.map(c=>c.x+canvasCardSize(c).width))+20,bottom=Math.max(...members.map(c=>c.y+canvasCardSize(c).height))+20;
  return {x:left,y:top,width:right-left,height:bottom-top};
}
export function moveCanvasGroup(data:NotebookCanvasData,id:string,dx:number,dy:number):NotebookCanvasData{
  const members=data.cards.filter(c=>c.groupId===id);
  if(!members.length)return data;
  const minX=Math.min(...members.map(c=>c.x)),maxX=Math.max(...members.map(c=>c.x));
  const minY=Math.min(...members.map(c=>c.y)),maxY=Math.max(...members.map(c=>c.y));
  const offsetX=clamp(Math.round(dx),-CANVAS_LIMIT.world-minX,CANVAS_LIMIT.world-maxX),offsetY=clamp(Math.round(dy),-CANVAS_LIMIT.world-minY,CANVAS_LIMIT.world-maxY);
  return {...data,cards:data.cards.map(c=>c.groupId===id?{...c,x:c.x+offsetX,y:c.y+offsetY}:c)};
}
export function removeCanvasGroup(data:NotebookCanvasData,id:string):NotebookCanvasData{
  return {...data,groups:data.groups?.filter(g=>g.id!==id),cards:data.cards.map(card=>{
    if(card.groupId!==id)return card;
    const next={...card};delete next.groupId;return next;
  })};
}
/** Arrange related cards in separate contiguous rows. Preserve every card and connection. */
export function arrangeCanvasCards(data:NotebookCanvasData):NotebookCanvasData{
  if(!data.cards.length)return data;
  const groups=[...(data.groups?.map(g=>g.id)??[]),undefined], positions=new Map<string,CanvasPoint>();
  let y=40;
  for(const id of groups){
    const members=data.cards.filter(c=>c.groupId===id);
    for(let start=0;start<members.length;start+=3){
      const row=members.slice(start,start+3);let x=40;
      row.forEach(card=>{positions.set(card.id,{x,y});x+=canvasCardSize(card).width+40;});
      y+=Math.max(...row.map(c=>canvasCardSize(c).height))+36;
    }
    if(members.length)y+=54;
  }
  return {...data,cards:data.cards.map(card=>({...card,...positions.get(card.id)}))};
}
type CanvasRect=CanvasPoint & {width?:number;height?:number};
export function canvasArrowPath(from:CanvasRect,to:CanvasRect){
  const sizeA=canvasCardSize(from),sizeB=canvasCardSize(to);
  const center=(p:CanvasPoint,size:{width:number;height:number})=>({x:p.x+size.width/2,y:p.y+size.height/2});
  const a=center(from,sizeA),b=center(to,sizeB), dx=b.x-a.x,dy=b.y-a.y;
  const tips=(size:{width:number;height:number})=>Math.min((size.width/2+6)/Math.max(Math.abs(dx),.01),(size.height/2+6)/Math.max(Math.abs(dy),.01));
  const ta=tips(sizeA),tb=tips(sizeB);
  const horizontal=Math.abs(dx)/Math.max(sizeA.width,sizeB.width)>Math.abs(dy)/Math.max(sizeA.height,sizeB.height);
  if(ta+tb>=.96) {
    const xmax=Math.max(a.x+sizeA.width/2,b.x+sizeB.width/2)+48;
    const fromEnd={x:a.x+sizeA.width/2+3,y:a.y-12};
    const toEnd={x:b.x+sizeB.width/2+6,y:b.y+16};
    return {d:`M ${fromEnd.x} ${fromEnd.y} C ${xmax} ${fromEnd.y-35} ${xmax} ${toEnd.y+35} ${toEnd.x} ${toEnd.y}`,label:{x:xmax-10,y:(fromEnd.y+toEnd.y)/2-8}};
  }
  const first={x:a.x+dx*ta,y:a.y+dy*ta},last={x:b.x-dx*tb,y:b.y-dy*tb};
  const curve=Math.min(100,Math.max(30,Math.hypot(last.x-first.x,last.y-first.y)*.35));
  const sign=horizontal?Math.sign(dx):Math.sign(dy);
  const p=horizontal?{x:curve*sign,y:0}:{x:0,y:curve*sign};
  return {d:`M ${first.x} ${first.y} C ${first.x+p.x} ${first.y+p.y} ${last.x-p.x} ${last.y-p.y} ${last.x} ${last.y}`,label:{x:(first.x+last.x)/2,y:(first.y+last.y)/2-8}};
}
