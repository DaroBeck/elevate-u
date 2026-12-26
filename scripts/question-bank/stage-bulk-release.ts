// Validate an Admin View bundle against the CURRENT checkout, then stage files
// in a NEW directory. No secrets, remote requests, Git changes or live writes.
import { readFile, readdir, mkdir, writeFile, stat } from "node:fs/promises";
import { resolve, join, basename } from "node:path";
import { execFileSync } from "node:child_process";
import { getIndexedBankData } from "../../src/lib/questionBankIndexed";
import { bankDigest, digest, reviewBulkRelease, type BulkBank } from "../../src/lib/questionBankBulkRelease";
import { readValidatedZip } from "../../src/lib/questionBankBulkZip";
const mb=1024**2;
async function main(){
  const [, , source, output, approval]=process.argv;
  if(!source||!output||(approval!==undefined&&approval!=="--reviewed"))throw new Error("Usage: node --import tsx scripts/question-bank/stage-bulk-release.ts release.zip new-staging-directory [--reviewed]");
  if((await stat(source)).size>82*mb)throw new Error("Release bundle too large");
  const release=await readValidatedZip(new Uint8Array(await readFile(source)),name=>["release.json","index.json","new-images.zip"].includes(name),{archive:82*mb,expanded:81*mb,image:64*mb,files:3});
  const files=new Map(release.map(x=>[x.name,x.bytes]));
  const manifestBytes=files.get("release.json"),index=files.get("index.json"),zip=files.get("new-images.zip");
  if(files.size!==3||!manifestBytes||manifestBytes.length>4096||!index||index.length>16*mb||!zip)throw new Error("Invalid bundle manifest or file list");
  const decode=(b:Uint8Array)=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b)) as unknown;
  const manifest=decode(manifestBytes) as {format?:string;route?:string;baseline?:string;indexSHA256?:string;zipSHA256?:string};
  if(!manifest||manifest.format!=="elevateu-bank-release-v1"||typeof manifest.route!=="string"||!/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(manifest.route))throw new Error("Invalid release route");
  const baseline=getIndexedBankData(manifest.route) as BulkBank|undefined;
  if(!baseline||await bankDigest(baseline)!==manifest.baseline)throw new Error("Bank changed since review. Download the newest baseline and review again.");
  if(await digest(index)!==manifest.indexSHA256||await digest(zip)!==manifest.zipSHA256)throw new Error("Release checksums do not match");
  const candidate=decode(index),entries=await readValidatedZip(zip);
  const review=reviewBulkRelease(baseline,candidate,entries);
  if(review.issues.some(i=>i.severity==="block"))throw new Error("Blocked: "+JSON.stringify(review.issues.slice(0,10)));
  if(review.issues.some(i=>i.severity==="review")&&approval!=="--reviewed")throw new Error("Review these notes first, then rerun with --reviewed: "+JSON.stringify(review.issues.slice(0,10)));
  // Independently decode every image before staging, not merely its header.
  // Python/Pillow is already used by the official crop tooling.
  for(const entry of entries){
    execFileSync("python3",["-c","from PIL import Image; import io,sys; im=Image.open(io.BytesIO(sys.stdin.buffer.read())); assert im.format=='WEBP'; im.load(); assert not getattr(im,'is_animated',False)"],{input:entry.bytes,timeout:5000,stdio:["pipe","ignore","pipe"]});
  }
  // Find the exact existing tracked index file by route keys and canonical
  // baseline fingerprint; no source path is accepted from the uploaded bundle.
  const folder=resolve("src/lib/questionBankData");
  const matches:string[]=[];
  for(const name of await readdir(folder)){
    if(!/^[a-z0-9-]+\.json$/.test(name))continue;
    const json=JSON.parse(await readFile(join(folder,name),"utf8")) as BulkBank;
    if(Object.keys(json).length===Object.keys(baseline).length&&Object.keys(baseline).every(key=>Object.hasOwn(json,key))&&await bankDigest(json)===manifest.baseline)matches.push(name);
  }
  if(matches.length!==1)throw new Error("Cannot uniquely match existing index file");
  const out=resolve(output);
  await mkdir(out); // new directory only, never overwrite a release or checkout.
  await mkdir(join(out,"images"));
  await writeFile(join(out,basename(matches[0])),index,{flag:"wx"});
  for(const entry of entries)await writeFile(join(out,"images",entry.name),entry.bytes,{flag:"wx"});
  await writeFile(join(out,"release.json"),JSON.stringify({...manifest,prefix:Object.values(baseline)[0].prefix,indexFile:"src/lib/questionBankData/"+matches[0],validated:true,review},null,2),{flag:"wx"});
  console.log(`Staged ${entries.length} images, ${review.added} added and ${review.changed} changed questions to ${out}. Nothing published. Confirm exact crop hosting, validate preview and only then promote the index.`);
}
main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
