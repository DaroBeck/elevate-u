// Local browser/CLI validation. No archive paths are ever extracted before validation.
export const cropZipLimits = { archive: 64 * 1024 ** 2, expanded: 192 * 1024 ** 2, image: 8 * 1024 ** 2, files: 7_500 };
const table = Uint32Array.from({length:256}, (_, n) => {
  for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
});
export function crc32(data: Uint8Array) {
  let crc=0xffffffff;
  for (const b of data) crc=(crc>>>8)^table[(crc^b)&255];
  return (crc^0xffffffff)>>>0;
}
const namePattern = /^[0-9a-f]{16}\.webp$/;
const decoder = new TextDecoder("utf-8", { fatal: true });
export type ZipEntry = {name:string; bytes:Uint8Array<ArrayBuffer>};
type ZipLimit = {archive:number; expanded:number; image:number; files:number};
const fail = (message:string):never=>{throw new Error(message);};
async function inflated(data: Uint8Array<ArrayBuffer>, max: number) {
  // Stop as soon as the output exceeds the declared bounded size; never inflate a
  // bomb into a single unbounded ArrayBuffer.
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const out = new Uint8Array(max);
  let size = 0;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      if (!value || size + value.length > max) fail("ZIP data exceeds declared size");
      out.set(value, size);
      size += value.length;
    }
    if (size !== max) fail("ZIP expanded size does not match");
    return out;
  } finally {
    await reader.cancel().catch(()=>{});
  }
}
export async function readValidatedZip(bytes:Uint8Array<ArrayBuffer>, allowed=(name:string)=>namePattern.test(name), limit:ZipLimit=cropZipLimits):Promise<ZipEntry[]> {
  if (bytes.length<22 || bytes.length>limit.archive) fail("ZIP size is outside the supported limits");
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u16=(at:number)=>d.getUint16(at,true), u32=(at:number)=>d.getUint32(at,true);
  let end=-1;
  for (let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--) {
    if (u32(i)===0x06054b50 && i+22+u16(i+20)===bytes.length) {end=i;break;}
  }
  if(end<0 || u16(end+4) || u16(end+6) || u16(end+8)!==u16(end+10)) fail("Invalid or split ZIP archive");
  const n=u16(end+10), directory=u32(end+16), size=u32(end+12);
  if (n>limit.files || directory+size!==end || directory>end) fail("ZIP directory is invalid or too large");
  let cursor=directory, total=0;
  const names=new Set<string>(), out:ZipEntry[]=[], ranges:[number,number][]=[];
  for(let i=0;i<n;i++){
    if(cursor+46>end || u32(cursor)!==0x02014b50) fail("Invalid ZIP central directory");
    const flags=u16(cursor+8), method=u16(cursor+10), crc=u32(cursor+16), packed=u32(cursor+20), expanded=u32(cursor+24);
    const nameLength=u16(cursor+28), extra=u16(cursor+30), comment=u16(cursor+32), local=u32(cursor+42);
    if(cursor+46+nameLength+extra+comment>end || (flags&~0x080e)!==0 || ![0,8].includes(method) || u16(cursor+34)!==0) fail("Encrypted, unsupported or malformed ZIP entry");
    const name=decoder.decode(bytes.slice(cursor+46,cursor+46+nameLength));
    if(!allowed(name)||names.has(name)) fail("Unexpected or duplicated archive entry: "+name.slice(0,80));
    names.add(name);
    // Reject symbolic links, directories and special Unix file types.
    const attrs=u32(cursor+38), mode=(attrs>>>16)&0xf000;
    if ((attrs&0x10) || (mode && mode!==0x8000)) fail("ZIP entry is not a regular file");
    if(expanded>limit.image || !expanded || !packed || (total+=expanded)>limit.expanded || (method===0 && packed!==expanded)) fail("ZIP entry exceeds expansion limits");
    if(local+30>directory || u32(local)!==0x04034b50 || u16(local+6)!==flags || u16(local+8)!==method) fail("Invalid ZIP local header");
    if(!(flags&8) && (u32(local+14)!==crc || u32(local+18)!==packed || u32(local+22)!==expanded)) fail("ZIP header metadata does not match");
    const localName=u16(local+26),localExtra=u16(local+28),start=local+30+localName+localExtra;
    if(start+packed>directory || decoder.decode(bytes.slice(local+30,local+30+localName))!==name) fail("ZIP entry name or size does not match");
    let finish=start+packed;
    if(flags&8){
      const descriptor=finish+4<=directory && u32(finish)===0x08074b50 ? finish+4:finish;
      if(descriptor+12>directory||u32(descriptor)!==crc||u32(descriptor+4)!==packed||u32(descriptor+8)!==expanded) fail("Invalid ZIP data descriptor");
      finish=descriptor+12;
    }
    if(ranges.some(([a,b])=>local<b && finish>a)) fail("Overlapping ZIP entries");
    ranges.push([local,finish]);
    const compressed=bytes.slice(start,start+packed);
    const data=method===0?compressed:await inflated(compressed,expanded);
    if(crc32(data)!==crc) fail("ZIP checksum mismatch: "+name);
    out.push({name,bytes:data});
    cursor+=46+nameLength+extra+comment;
  }
  if(cursor!==end) fail("Unrecognised ZIP directory data");
  return out;
}
const ascii=(b:Uint8Array, offset:number, count:number)=>String.fromCharCode(...b.slice(offset,offset+count));
/** Parse actual dimensions and reject mismatched/non-WebP/animated files. */
export function webpSize(b:Uint8Array) : [number,number]|undefined {
  if(b.length<20||ascii(b,0,4)!=="RIFF"||ascii(b,8,4)!=="WEBP") return;
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(d.getUint32(4,true)+8!==b.length) return;
  let container:[number,number]|undefined, frame:[number,number]|undefined;
  for(let at=12;at+8<=b.length;){
    const name=ascii(b,at,4), size=d.getUint32(at+4,true), start=at+8;
    if(start+size+(size&1)>b.length) return;
    if(name==="VP8X"){
      if(size!==10||(b[start]&2)||container) return;
      container=[1+b[start+4]+(b[start+5]<<8)+(b[start+6]<<16),1+b[start+7]+(b[start+8]<<8)+(b[start+9]<<16)];
    }else if(name==="VP8 "){
      if(frame||size<10||b[start]&1||b[start+3]!==0x9d||b[start+4]!==0x01||b[start+5]!==0x2a)return;
      frame=[d.getUint16(start+6,true)&0x3fff,d.getUint16(start+8,true)&0x3fff];
    }else if(name==="VP8L"){
      if(frame||size<5||b[start]!==0x2f)return;
      const dimensions=d.getUint32(start+1,true); if(dimensions>>>29)return;
      frame=[1+(dimensions&0x3fff),1+((dimensions>>>14)&0x3fff)];
    }else if(name==="ANIM"||name==="ANMF")return;
    at=start+size+(size&1);
    if(at===b.length){
      if(!frame||!frame[0]||!frame[1]||(container&&(frame[0]!==container[0]||frame[1]!==container[1])))return;
      return frame;
    }
  }
}
/** A single downloadable, flat release bundle including original ZIP + index + manifest. */
export function createReleaseZip(entries:readonly ZipEntry[]) {
  let at=0, dirSize=0;
  const local:Uint8Array<ArrayBuffer>[]=[], central:Uint8Array<ArrayBuffer>[]=[];
  const enc=new TextEncoder();
  for(const {name,bytes} of entries){
    if(!/^[a-z][a-z0-9.-]+$/.test(name))fail("Invalid release entry");
    const path=enc.encode(name), crc=crc32(bytes), h=new Uint8Array(30), r=new Uint8Array(46);
    const hd=new DataView(h.buffer), rd=new DataView(r.buffer);
    hd.setUint32(0,0x04034b50,true);hd.setUint16(4,20,true);hd.setUint32(14,crc,true);
    hd.setUint32(18,bytes.length,true);hd.setUint32(22,bytes.length,true);hd.setUint16(26,path.length,true);
    rd.setUint32(0,0x02014b50,true);rd.setUint16(4,20,true);rd.setUint16(6,20,true);
    rd.setUint32(16,crc,true);rd.setUint32(20,bytes.length,true);rd.setUint32(24,bytes.length,true);rd.setUint16(28,path.length,true);rd.setUint32(42,at,true);
    local.push(h,path,bytes);central.push(r,path);at+=h.length+path.length+bytes.length;dirSize+=r.length+path.length;
  }
  const e=new Uint8Array(22), ed=new DataView(e.buffer);
  ed.setUint32(0,0x06054b50,true);ed.setUint16(8,entries.length,true);ed.setUint16(10,entries.length,true);ed.setUint32(12,dirSize,true);ed.setUint32(16,at,true);
  return new Blob([...local,...central,e],{type:"application/zip"});
}
