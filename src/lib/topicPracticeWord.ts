import { storedZip } from "./storedZip.server";
import { mathPieces, mathSymbols, type MathPiece } from "./mathNotation";
import { practiceDocumentLabels, practiceExerciseSet, type PracticeSolutionKind } from "./topicPracticeDocuments";
import type { FsmqPracticePack } from "./topicPracticeFsmq";

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageNs = "http://schemas.openxmlformats.org/package/2006";
const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const officeMath = "http://schemas.openxmlformats.org/officeDocument/2006/math";
const drawing = "http://schemas.openxmlformats.org/drawingml/2006";
const labelColor = "653D8F";

function escape(value:string) {
  return value.replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char] ?? char));
}

function equation(piece: MathPiece, depth = 0): string {
  const mathRun = (text:string) => `<m:r><m:t xml:space="preserve">${escape(mathSymbols(text))}</m:t></m:r>`;
  if (piece.kind === "text") return mathRun(piece.text);
  const inner = (text:string) => depth < 5 ? mathPieces(text).map(p => equation(p, depth + 1)).join("") : mathRun(text);
  return `<m:f><m:num>${inner(piece.numerator)}</m:num><m:den>${inner(piece.denominator)}</m:den></m:f>`;
}

function paragraph(value:string,{size=22,color="262234",bold=false,keep=false,after=110,style=""}={}){
  const format = `<w:rPr>${bold?"<w:b/>":""}<w:color w:val="${color}"/><w:sz w:val="${size}"/></w:rPr>`;
  const runs = value.split("\n").map(line=>mathPieces(line).map(piece=>piece.kind === "text"
    ? `<w:r>${format}<w:t xml:space="preserve">${escape(mathSymbols(piece.text))}</w:t></w:r>`
    : `<m:oMath>${equation(piece)}</m:oMath>`).join("")).join("<w:r><w:br/></w:r>");
  return `<w:p><w:pPr>${style?`<w:pStyle w:val="${style}"/>`:""}${keep?"<w:keepNext/>":""}<w:spacing w:after="${after}"/></w:pPr>${runs}</w:p>`;
}

function relationships(items:readonly [string,string,string][]){
  return `${xml}<Relationships xmlns="${packageNs}/relationships">${items.map(([id,type,target])=>`<Relationship Id="${id}" Type="${office}/${type}" Target="${target}"/>`).join("")}</Relationships>`;
}

export function renderTopicPracticeWord(pack:FsmqPracticePack,kind:PracticeSolutionKind,logo:Uint8Array) {
  const label=practiceDocumentLabels[kind];
  const questions=pack[practiceExerciseSet(kind)];
  const logoWidth=366000, logoHeight=310500;
  const dims=`cx="${logoWidth}" cy="${logoHeight}"`;
  const brand=`<w:p><w:pPr><w:spacing w:after="170"/></w:pPr><w:r><w:drawing><wp:inline><wp:extent ${dims}/><wp:docPr id="1" name="ElevateU logo"/><a:graphic><a:graphicData uri="${drawing}/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="ElevateU logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${dims}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r><w:r><w:rPr><w:b/><w:color w:val="${labelColor}"/></w:rPr><w:t xml:space="preserve">  ElevateU · OCR Additional Mathematics (6993)</w:t></w:r></w:p>`;
  const body=brand
    +paragraph(pack.title,{size:36,bold:true,keep:true,style:"Title"})
    +paragraph(label,{size:28,bold:true,color:labelColor,keep:true})
    +paragraph("Specification reference: "+pack.spec,{size:19,color:"514A62",after:280})
    +questions.map((item,n)=>paragraph(`${n+1}. ${item.prompt}${item.marks ? ` [${item.marks} marks]` : ""}`,{bold:true,keep:true,style:"Heading1"})
      +item.steps.map((step,i)=>paragraph(step,{after:i===item.steps.length-1?260:95})).join("")).join("");
  const footer=`${xml}<w:ftr xmlns:w="${word}" xmlns:m="${officeMath}">${paragraph("© 2026 ElevateU · Original practice material · Not an official OCR paper.",{size:18,color:"514A62"})}</w:ftr>`;
  const doc=`${xml}<w:document xmlns:w="${word}" xmlns:m="${officeMath}" xmlns:r="${office}" xmlns:wp="${drawing}/wordprocessingDrawing" xmlns:a="${drawing}/main" xmlns:pic="${drawing}/picture"><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1100" w:bottom="1000" w:left="1100" w:header="400" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const types=`${xml}<Types xmlns="${packageNs}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
  const styles=`${xml}<w:styles xmlns:w="${word}"><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>`;
  const files={
    "[Content_Types].xml":types,
    "_rels/.rels":relationships([["rIdMain","officeDocument","word/document.xml"]]),
    "word/_rels/document.xml.rels":relationships([["rIdLogo","image","media/logo.png"],["rIdFooter","footer","footer.xml"],["rIdStyles","styles","styles.xml"]]),
    "word/document.xml":doc,
    "word/footer.xml":footer,
    "word/styles.xml":styles,
  };
  return Buffer.concat(storedZip([...Object.entries(files).map(([name,data])=>({name,data:Buffer.from(data)})),{name:"word/media/logo.png",data:logo}]));
}
