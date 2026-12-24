import { canvasCardSize, canvasGroupBounds, canvasArrowPath, type CanvasColor, type NotebookCanvasData } from "./notebookCanvas";

export const PNG_LIMIT = { edge:4096, area:12_000_000, idealScale:2 } as const;
const padding=36;
const theme:Record<CanvasColor,{paper:string;border:string}>={
  paper:{paper:"#f8fafc",border:"#bdc8d6"},lavender:{paper:"#f2ecff",border:"#b7a5e0"},
  rose:{paper:"#fcecf2",border:"#d7a0b6"},mint:{paper:"#eaf8f0",border:"#91bca4"},
  amber:{paper:"#fff6e7",border:"#d7b77d"},blue:{paper:"#edf6ff",border:"#90b9dc"},
};

function curveOf(path:string){
  // The only input is our own finite geometry helper, not imported SVG.
  return path.trim().split(/\s+/).filter(token=>token!=="M"&&token!=="C").map(Number) as [number,number,number,number,number,number,number,number];
}

function arrowsFor(data:NotebookCanvasData){
  const byId=new Map(data.cards.map(card=>[card.id,card]));
  return data.arrows.flatMap(arrow=>{
    const from=byId.get(arrow.from),to=byId.get(arrow.to);
    if(!from||!to)return [];
    const route=canvasArrowPath(from,to);
    return [{...route,curve:curveOf(route.d),text:arrow.label,line:arrow.line,direction:arrow.direction,color:arrow.color}];
  });
}

/** Saved world bounds, plus curve controls and label room; current camera is ignored. */
export function canvasPngGeometry(data:NotebookCanvasData){
  if(!data.cards.length)return null;
  const xs=data.cards.flatMap(card=>[card.x,card.x+canvasCardSize(card).width]),ys=data.cards.flatMap(card=>[card.y,card.y+canvasCardSize(card).height]);
  for(const group of data.groups??[]){const bounds=canvasGroupBounds(data.cards,group.id);if(bounds){xs.push(bounds.x,bounds.x+bounds.width);ys.push(bounds.y,bounds.y+bounds.height);}}
  for(const arrow of arrowsFor(data)){
    const [x0,y0,x1,y1,x2,y2,x3,y3]=arrow.curve;
    xs.push(x0,x1,x2,x3);ys.push(y0,y1,y2,y3);
    if(arrow.text){
      const radius=Math.min(220,[...arrow.text].length*8)+8;
      xs.push(arrow.label.x-radius,arrow.label.x+radius);ys.push(arrow.label.y-35,arrow.label.y+20);
    }
  }
  const left=Math.min(...xs)-padding,top=Math.min(...ys)-padding;
  const worldWidth=Math.max(...xs)+padding-left,worldHeight=Math.max(...ys)+padding-top;
  const scale=Math.min(PNG_LIMIT.idealScale,PNG_LIMIT.edge/worldWidth,PNG_LIMIT.edge/worldHeight,Math.sqrt(PNG_LIMIT.area/(worldWidth*worldHeight)));
  return {left,top,worldWidth,worldHeight,scale,width:Math.max(1,Math.floor(worldWidth*scale)),height:Math.max(1,Math.floor(worldHeight*scale))};
}

/** Preserve manual line breaks; wrap otherwise unbroken words and terminate an abbreviated block. */
export function wrapCanvasImageText(value:string,width:number,measure:(value:string)=>number,maxLines:number){
  if(!value||maxLines<1)return [];
  const lines:string[]=[];
  for(const para of value.replace(/\r\n?/g,"\n").split("\n")){
    if(!para.trim()){lines.push("");continue;}
    let pending="";
    for(const word of para.trim().split(/\s+/u)){
      const candidate=pending?pending+" "+word:word;
      if(measure(candidate)<=width){pending=candidate;continue;}
      if(pending){lines.push(pending);pending="";}
      if(measure(word)<=width){pending=word;continue;}
      for(const letter of [...word]){
        if(pending&&measure(pending+letter)>width){lines.push(pending);pending="";}
        pending+=letter;
      }
    }
    lines.push(pending);
  }
  if(lines.length<=maxLines)return lines;
  const shown=lines.slice(0,maxLines);
  const chars=[...shown[maxLines-1]];
  while(chars.length&&measure(chars.join("")+"…")>width)chars.pop();
  shown[maxLines-1]=chars.join("").trimEnd()+"…";
  return shown;
}

function writeLines(context:CanvasRenderingContext2D,source:string,x:number,y:number,width:number,step:number,maxLines:number){
  const lines=wrapCanvasImageText(source,width,line=>context.measureText(line).width,maxLines);
  for(let index=0;index<lines.length;index++) context.fillText(lines[index],x,y+index*step);
  return lines.length;
}
function rounded(context:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
  context.beginPath();context.moveTo(x+r,y);
  context.arcTo(x+w,y,x+w,y+h,r);context.arcTo(x+w,y+h,x,y+h,r);
  context.arcTo(x,y+h,x,y,r);context.arcTo(x,y,x+w,y,r);context.closePath();
}

/** Rasterize every card and direction arrow locally. No note body, file, or font is fetched. */
export async function exportNotebookCanvasPng(data:NotebookCanvasData,noteTitles:ReadonlyMap<string,string>):Promise<Blob>{
  const size=canvasPngGeometry(data);
  if(!size)throw new Error("Add a card before exporting an image.");
  const image=document.createElement("canvas");
  image.width=size.width;image.height=size.height;
  const context=image.getContext("2d",{alpha:false});
  if(!context)throw new Error("This browser couldn’t make an image.");
  context.fillStyle="#ffffff";context.fillRect(0,0,image.width,image.height);
  context.setTransform(size.scale,0,0,size.scale,-size.left*size.scale,-size.top*size.scale);
  context.lineCap="round";context.lineJoin="round";
  for(const group of data.groups??[]){
    const bounds=canvasGroupBounds(data.cards,group.id);
    if(!bounds)continue;
    const palette=theme[group.color]??theme.paper;
    rounded(context,bounds.x,bounds.y,bounds.width,bounds.height,15);
    context.fillStyle=palette.paper;context.fill();context.lineWidth=1.5;context.strokeStyle=palette.border;context.setLineDash([5,5]);context.stroke();context.setLineDash([]);
    context.fillStyle="#354359";context.font="700 14px system-ui, sans-serif";context.textBaseline="top";
    writeLines(context,group.title,bounds.x+12,bounds.y+10,bounds.width-24,16,1);
  }
  const edges=arrowsFor(data);
  for(const edge of edges){
    const [x0,y0,x1,y1,x2,y2,x3,y3]=edge.curve;
    const edgeInk:Record<CanvasColor,string>={paper:"#5d477d",lavender:"#765aba",rose:"#b55481",mint:"#25865a",amber:"#996319",blue:"#387ab4"};
    const color=edgeInk[edge.color??"paper"]??edgeInk.paper;
    context.strokeStyle=color;context.lineWidth=2.2;
    context.setLineDash(edge.line==="dashed"?[7,5]:[]);
    context.beginPath();context.moveTo(x0,y0);context.bezierCurveTo(x1,y1,x2,y2,x3,y3);context.stroke();context.setLineDash([]);
    const tip=(x:number,y:number,direction:number)=>{
      context.fillStyle=color;context.beginPath();context.moveTo(x,y);
      context.lineTo(x-9*Math.cos(direction-.48),y-9*Math.sin(direction-.48));
      context.lineTo(x-9*Math.cos(direction+.48),y-9*Math.sin(direction+.48));
      context.closePath();context.fill();
    };
    if(edge.direction!=="none")tip(x3,y3,Math.atan2(y3-y2,x3-x2));
    if(edge.direction==="both")tip(x0,y0,Math.atan2(y0-y1,x0-x1));
  }
  for(const card of data.cards){
    const palette=theme[card.color]??theme.paper;
    const cardSize=canvasCardSize(card);
    rounded(context,card.x,card.y,cardSize.width,cardSize.height,12);
    context.fillStyle=palette.paper;context.fill();context.lineWidth=1.5;context.strokeStyle=palette.border;context.stroke();
    context.font="600 10px system-ui, sans-serif";
    context.textBaseline="top";context.fillStyle="#3e4a5b";
    const linkedTitle=card.noteId?noteTitles.get(card.noteId):undefined;
    context.fillText(card.noteId?(linkedTitle?"LINKED NOTE":"LINKED NOTE · UNAVAILABLE"):"IDEA",card.x+12,card.y+12);
    context.font="700 15px system-ui, sans-serif";context.fillStyle="#172437";
    const titleLines=writeLines(context,card.title.trim()||linkedTitle?.trim()||"Untitled card",card.x+12,card.y+30,cardSize.width-24,17,2);
    context.font="400 12px system-ui, sans-serif";context.fillStyle="#354359";
    writeLines(context,card.body,card.x+12,card.y+34+titleLines*17,cardSize.width-24,14,Math.max(0,Math.floor((cardSize.height-44-titleLines*17)/14)));
  }
  // Labels above cards remain readable even when an edge crosses a tile.
  for(const edge of edges){
    if(!edge.text)continue;
    context.font="650 11px system-ui, sans-serif";context.textAlign="center";context.textBaseline="middle";
    const lines=wrapCanvasImageText(edge.text,204,line=>context.measureText(line).width,4);
    const longest=Math.max(...lines.map(line=>context.measureText(line).width));
    const h=lines.length*13+3,y=edge.label.y-7;
    rounded(context,edge.label.x-longest/2-5,y-h/2,longest+10,h,4);
    context.fillStyle="#ffffff";context.fill();context.strokeStyle="#e5dfec";context.lineWidth=1;context.stroke();
    context.fillStyle="#3f3252";
    lines.forEach((line,index)=>context.fillText(line,edge.label.x,y+(index-(lines.length-1)/2)*13));
  }
  const result=await new Promise<Blob|null>(resolve=>image.toBlob(resolve,"image/png"));
  // Release the backing buffer on engines that retain canvases until a GC cycle.
  image.width=1;image.height=1;
  if(!result)throw new Error("This browser couldn’t produce a PNG.");
  return result;
}
