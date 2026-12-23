import type {ArcadeCard} from "./recallArcade";
export const arcadeDiagramFileLimit=10*1024*1024;
export type ArcadeDiagramMarker={key:string;prompt:string;answer:string;x:number;y:number;number:number};
export type ArcadeDiagramMarkers=Readonly<Record<string,ArcadeDiagramMarker>>;
export function diagramFileType(bytes:Uint8Array,mime:string,size:number){
  if(size<12||size>arcadeDiagramFileLimit)return false;
  const png=bytes.length>=8&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);
  const jpeg=bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  const webp=bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
  return mime==="image/png"?png:mime==="image/jpeg"?jpeg:mime==="image/webp"?webp:false;
}
export function diagramDimensionsAllowed(width:number,height:number){return Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=8192&&height<=8192&&width*height<=25_000_000;}
export function diagramPosition(x:number,y:number){return {x:Number.isFinite(x)?Math.max(0,Math.min(100,Math.round(x*10)/10)):50,y:Number.isFinite(y)?Math.max(0,Math.min(100,Math.round(y*10)/10)):50};}
export function placeArcadeMarker(markers:ArcadeDiagramMarkers,source:ArcadeCard,x:number,y:number):ArcadeDiagramMarkers{
  const number=markers[source.key]?.number??Math.max(0,...Object.values(markers).map(marker=>marker.number))+1;
  return {...markers,[source.key]:{key:source.key,prompt:source.card.prompt,answer:source.card.answer,number,...diagramPosition(x,y)}};
}
export function removeArcadeMarker(markers:ArcadeDiagramMarkers,key:string){const next={...markers};delete next[key];return next;}
export function findArcadeMarker(markers:ArcadeDiagramMarkers,source:ArcadeCard){const marker=markers[source.key];return marker&&marker.prompt===source.card.prompt&&marker.answer===source.card.answer?marker:undefined;}
