import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { degrees, PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { isPracticeSolution, practiceDocumentLabels, practiceExerciseSet, type PracticeKind } from "./topicPracticeDocuments";
import type { FsmqPracticePack, PracticeExercise } from "./topicPracticeFsmq";
import { wrapPdfMath } from "./pdfMathLayout";

const size:[number,number]=[595.28,841.89];
const margin=46, width=size[0]-2*margin;
const ink=rgb(.09,.08,.17), grey=rgb(.35,.32,.43), rule=rgb(.84,.82,.88);
const plum=rgb(.43,.25,.60), pink=rgb(.70,.27,.44), blue=rgb(.23,.45,.85);
const root=process.cwd();
const asset=(file:string)=>readFile(path.join(/*turbopackIgnore: true*/ root,file));
let assetCache: ReturnType<typeof readAssets> | undefined;
function readAssets() {
  return Promise.all([asset("src/lib/studySheets/fonts/DejaVuSans.ttf"),asset("src/lib/studySheets/fonts/DejaVuSans-Bold.ttf"),asset("public/branding/logo.png")]);
}

function wrap(text:string,font:PDFFont,fontSize:number,available:number) {
  const lines:string[]=[];
  for(const paragraph of text.split("\n")){
    let line="";
    for(const word of paragraph.split(" ")){
      const next=line?line+" "+word:word;
      if(line&&font.widthOfTextAtSize(next,fontSize)>available){ lines.push(line);line=word; }
      else line=next;
    }
    lines.push(line);
  }
  return lines;
}

export async function renderTopicPracticePdf(pack:FsmqPracticePack,kind:PracticeKind) {
  const doc=await PDFDocument.create();
  const label=practiceDocumentLabels[kind];
  const fullTitle=pack.title+" · "+label;
  doc.setTitle(fullTitle);doc.setAuthor("ElevateU");doc.setCreator("ElevateU");
  doc.registerFontkit(fontkit);
  const [fontBytes,boldBytes,imageBytes]=await (assetCache??=readAssets().catch(err=>{assetCache=undefined;throw err;}));
  const [font,bold,logo]=await Promise.all([doc.embedFont(fontBytes,{subset:true}),doc.embedFont(boldBytes,{subset:true}),doc.embedPng(imageBytes)]);
  const pages:PDFPage[]=[];
  let page:PDFPage;
  let y=0;
  const line=(at:number,color=rule)=>page.drawLine({start:{x:margin,y:at},end:{x:size[0]-margin,y:at},thickness:.55,color});
  const text=(value:string,x:number,at:number,point=10,strong=false,color=ink)=>page.drawText(value,{x,y:at,size:point,font:strong?bold:font,color});
  function newPage(first=false){
    page=doc.addPage(size); pages.push(page);
    page.drawRectangle({x:margin,y:792,width:width/2,height:2,color:pink});
    page.drawRectangle({x:margin+width/2,y:792,width:width/2,height:2,color:blue});
    const h=27, w=h*logo.width/logo.height;
    page.drawImage(logo,{x:margin,y:800,width:w,height:h});
    text("ElevateU",margin+w+7,809,13,true);
    const kicker="OCR ADDITIONAL MATHEMATICS   ·   6993";
    text(kicker,size[0]-margin-bold.widthOfTextAtSize(kicker,8),810,8,true,grey);
    y=764;
    if(first){
      text(label.toUpperCase(),margin,y,10,true,plum);
      y-=29;
      for(const row of wrap(pack.title,bold,21,width)){text(row,margin,y,21,true);y-=25;}
      text("Specification reference: "+pack.spec,margin,y+1,9,false,grey);
      y-=23;
    } else {
      for(const row of wrap(fullTitle,bold,9,width)){text(row,margin,y,9,true,grey);y-=14;}
      y-=5;
    }
  }
  const ensure=(height:number)=>{if(y-height<72)newPage();};
  const section=(title:string)=>{
    ensure(67);
    page.drawRectangle({x:margin,y:y-6,width,height:24,color:rgb(.96,.94,.98)});
    text(title,margin+9,y+2,11,true,plum);
    y-=27;
  };
  function exercise(item:PracticeExercise,index:number,showSolutions:boolean) {
    const right=item.marks ? "["+item.marks+" marks]" : "";
    const prompts=wrapPdfMath(item.prompt,font,11,width-32-(right?65:0),16);
    const steps=showSolutions?item.steps.map(step=>wrapPdfMath(step,font,10,width-44,14)):[];
    const answerLines=showSolutions?0:Math.max(2,Math.min(item.marks??2,6));
    ensure(30+prompts.reduce((sum,row)=>sum+row.advance,0)+steps.reduce((sum,lines)=>sum+lines.reduce((n,row)=>n+row.advance,0)+4,0)+answerLines*16);
    text(String(index+1)+".",margin,y,11,true,plum);
    if(right)text(right,size[0]-margin-bold.widthOfTextAtSize(right,9),y,9,true,grey);
    for(const row of prompts){row.draw(page,margin+25,y-row.lift,ink);y-=row.advance;}
    if(showSolutions){
      for(const rows of steps){for(const row of rows){row.draw(page,margin+32,y-row.lift,grey);y-=row.advance;}y-=3;}
    } else {
      for(let row=0;row<answerLines;row++){line(y);y-=16;}
    }
    y-=13;
  }
  newPage(true);
  const set=practiceExerciseSet(kind);
  const selected=pack[set];
  const showSolutions=isPracticeSolution(kind);
  const marks=selected.reduce((sum,item)=>sum+(item.marks??0),0);
  section(showSolutions
    ? (set==="worksheet"?"Worked solutions · worksheet":"Worked solutions · exam-style questions")
    : (set==="worksheet"?"Skill practice · show your working":"Exam practice · "+marks+" marks"));
  selected.forEach((item,n)=>exercise(item,n,showSolutions));
  pages.forEach((p,i)=>{
    page=p;
    const w=88,h=w*logo.height/logo.width;
    for(let row=0;row<4;row++) for(let col=0;col<3;col++){
      const x=75+166*col+(row%2===0?0:-27), at=145+165*row;
      p.drawImage(logo,{x,y:at,width:w,height:h,opacity:.045});
      p.drawText("ElevateU",{x:x+12,y:at+35,size:14,font:bold,color:plum,opacity:.06,rotate:degrees(18)});
    }
    line(53);
    text("© 2026 ElevateU · Original practice material · Not an official OCR paper.",margin,38,8,false,grey);
    const number=(i+1)+" / "+pages.length;
    text(number,size[0]-margin-bold.widthOfTextAtSize(number,8),38,8,true,plum);
  });
  return doc.save();
}
