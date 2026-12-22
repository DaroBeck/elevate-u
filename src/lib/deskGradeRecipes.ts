// Reviewed linear assessment structures. The source is the board's specification or
// published raw-component/overall qualification boundary table, not notional grades.
type Component = { code: string; max: number; factor: number };
export type CompleteGradeRecipe = {
  path: string; code: string; seriesCode: string; tier?: string; option?: string;
  format?: "linear"; source: string; firstYear: number; components: Component[];
};
const recipes: CompleteGradeRecipe[] = [];
const ocrGcse = "https://www.ocr.org.uk/Images/739514-gcse-grade-boundaries-june-2025.pdf";
const ocrGce = "https://www.ocr.org.uk/Images/739509-as-and-a-level-grade-boundaries-june-2025.pdf";
const pearsonGcse = "https://qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/grade-boundaries-june-2025-notional-component-gcse.pdf";
const pearsonGce = "https://qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/grade-boundaries-june-2025-notional-component-gce.pdf";
function add(path: string, code: string, source: string, firstYear: number, marks: number[], suffixes: string[], options: Partial<Pick<CompleteGradeRecipe,"seriesCode"|"tier"|"option"|"format">> = {}, factors?: number[]) {
  recipes.push({path,code,source,firstYear,seriesCode:code,...options,components:marks.map((max,i)=>({code:code+"/"+suffixes[i],max,factor:factors?.[i]??10000}))});
}
function aqa(level: string, subject: string, folder: string, code: string, marks: number[], tiered=false, firstYear=2018) {
  const actualFolder=folder==="science"?subject:folder;
  const source = "https://www.aqa.org.uk/subjects/"+actualFolder+"/"+level+"/"+(["statistics","english-language","english-literature"].includes(subject)?folder:subject)+"-"+code+"/specification/scheme-of-assessment";
  const path = "/"+level+"/"+subject+"/aqa";
  if (tiered) for (const [tier,suffix] of [["Foundation","F"],["Higher","H"]]) add(path,code,source,firstYear,marks,marks.map((_,i)=>String(i+1)+suffix),{tier});
  else add(path,code,source,firstYear,marks,marks.map((_,i)=>String(i+1)));
}
for (const [subject,code] of [["biology","8461"],["chemistry","8462"],["physics","8463"]]) aqa("gcse",subject,"science",code,[100,100],true);
aqa("gcse","mathematics","mathematics","8300",[80,80,80],true,2017);
aqa("gcse","statistics","mathematics","8382",[80,80],true,2019);
aqa("gcse","english-language","english","8700",[80,80],false,2017);
aqa("gcse","english-literature","english","8702",[64,96],false,2017);
aqa("gcse","business","business","8132",[90,90]);
aqa("gcse","economics","economics","8136",[80,80]);
aqa("gcse","psychology","psychology","8182",[100,100]);
aqa("gcse","sociology","sociology","8192",[100,100]);
aqa("gcse","citizenship-studies","citizenship-studies","8100",[80,80]);
aqa("gcse","geography","geography","8035",[88,88,76]);
for (const [tier,letter] of [["Foundation","F"],["Higher","H"]]) {
  add("/gcse/combined-science/aqa","8464","https://www.aqa.org.uk/subjects/science/gcse/science-8464/specification/scheme-of-assessment",2018,[70,70,70,70,70,70],["B1","B2","C1","C2","P1","P2"].map(s=>s+letter),{seriesCode:"8464 / 8465",tier,option:"Trilogy (8464)"});
  add("/gcse/combined-science/aqa","8465","https://www.aqa.org.uk/subjects/science/gcse/science-8465/specification/scheme-of-assessment",2018,[100,100,100,100],["1","2","3","4"].map(s=>s+letter),{seriesCode:"8464 / 8465",tier,option:"Synergy (8465)"});
}
for (const [level,subject,folder,code,marks] of [
 ["a-level","mathematics","mathematics","7357",[100,100,100]],
 ["a-level","biology","science","7402",[91,91,78]],
 ["a-level","chemistry","science","7405",[105,105,90]],
 ["a-level","economics","economics","7136",[80,80,80]],
 ["a-level","psychology","psychology","7182",[96,96,96]],
 ["a-level","sociology","sociology","7192",[80,80,80]],
 ["a-level","philosophy","philosophy","7172",[100,100]],
 ["as-level","mathematics","mathematics","7356",[80,80]],
 ["as-level","biology","science","7401",[75,75]],
 ["as-level","chemistry","science","7404",[80,80]],
 ["as-level","physics","science","7407",[70,70]],
 ["as-level","economics","economics","7135",[70,70]],
 ["as-level","psychology","psychology","7181",[72,72]],
 ["as-level","sociology","sociology","7191",[60,60]],
] as const) aqa(level,subject,folder,code,[...marks],false,2018);
for (const [letter,label] of [["A","Astrophysics"],["B","Medical physics"],["C","Engineering physics"],["D","Turning points in physics"],["E","Electronics"]]) add("/a-level/physics/aqa","7408","https://www.aqa.org.uk/subjects/physics/a-level/physics-7408/specification/scheme-of-assessment",2017,[85,85,45,35],["1","2","3A","3B"+letter],{option:label+" (7408"+letter+")"});
// OCR publishes raw maxima and the overall totals explicitly. Their sum must agree
// with each sitting's overall boundary row, and every full component must exist.
function ocr(level:string,subject:string,board:string,code:string,marks:number[],tiered=false) {
  const path="/"+level+"/"+subject+"/"+board;
  const source=level==="gcse"?ocrGcse:ocrGce;
  const numbers=(start:number)=>marks.map((_,i)=>String(start+i).padStart(2,"0"));
  if(tiered) for(const [tier,start] of [["Foundation",1],["Higher",marks.length+1]] as const) add(path,code,source,2018,marks,numbers(start),{tier});
  else add(path,code,source,2018,marks,numbers(1));
}
for(const [subject,a,b] of [["biology","J247","J257"],["chemistry","J248","J258"],["physics","J249","J259"]]){
  ocr("gcse",subject,"ocr-a",a,[90,90],true); ocr("gcse",subject,"ocr-b",b,[90,90],true);
}
ocr("gcse","mathematics","ocr","J560",[100,100,100],true);
ocr("gcse","combined-science","ocr-a","J250",[60,60,60,60,60,60],true);
ocr("gcse","combined-science","ocr-b","J260",[95,95,95,75],true);
for(const [subject,code,marks] of [
 ["computer-science","J277",[80,80]],["business","J204",[80,80]],["economics","J205",[80,80]],["psychology","J203",[90,90]],
 ["english-language","J351",[80,80]],["english-literature","J352",[80,80]],["citizenship-studies","J270",[50,100,50]],
] as const) ocr("gcse",subject,"ocr",code,[...marks]);
ocr("gcse","geography","ocr-a","J383",[60,60,80]); ocr("gcse","geography","ocr-b","J384",[70,70,60]);
for(const [subject,a,b] of [["biology","H420","H422"],["chemistry","H432","H433"],["physics","H556","H557"]]){
  ocr("a-level",subject,"ocr-a",a,[100,100,70]); ocr("a-level",subject,"ocr-b",b,[110,100,60]);
}
ocr("a-level","mathematics","ocr-a","H240",[100,100,100]); ocr("a-level","mathematics","ocr-b","H640",[100,100,75]);
for(const [subject,code,marks] of [["business","H431",[80,80,80]],["economics","H460",[80,80,80]],["psychology","H567",[90,105,105]],["sociology","H580",[90,105,105]]] as const) ocr("a-level",subject,"ocr",code,[...marks]);
for(const [subject,a,b] of [["biology","H020","H022"],["chemistry","H032","H033"],["physics","H156","H157"]]){
  ocr("as-level",subject,"ocr-a",a,[70,70]); ocr("as-level",subject,"ocr-b",b,[70,70]);
}
ocr("as-level","mathematics","ocr-a","H230",[75,75]); ocr("as-level","mathematics","ocr-b","H630",[70,70]);
for(const [subject,code,marks] of [["business","H031",[60,60]],["economics","H060",[60,60]],["computer-science","H046",[70,70]],["english-language","H070",[60,60]],["english-literature","H072",[60,60]],["psychology","H167",[75,75]],["sociology","H180",[75,75]],["geography","H081",[82,68]]] as const) ocr("as-level",subject,"ocr",code,[...marks]);

for (const [subject,code,marks] of [["mathematics","1MA1",[80,80,80]],["biology","1BI0",[100,100]],["chemistry","1CH0",[100,100]],["physics","1PH0",[100,100]],["statistics","1ST0",[80,80]]] as const) {
  for (const [tier,letter] of [["Foundation","F"],["Higher","H"]]) add("/gcse/"+subject+"/edexcel",code,pearsonGcse,2018,[...marks],marks.map((_,i)=>String(i+1)+letter),{tier});
}
for(const [subject,code,marks] of [["business","1BS0",[90,90]],["citizenship-studies","1CS0",[80,80]],["english-literature","1ET0",[80,80]]] as const) add("/gcse/"+subject+"/edexcel",code,pearsonGcse,2018,[...marks],["01","02"]);
for(const [level,subject,board,code,marks] of [
 ["a-level","chemistry","edexcel","9CH0",[90,90,120]],["a-level","physics","edexcel","9PH0",[90,90,120]],
 ["a-level","biology","edexcel-a","9BN0",[100,100,100]],["a-level","biology","edexcel-b","9BI0",[90,90,120]],
 ["as-level","chemistry","edexcel","8CH0",[80,80]],["as-level","physics","edexcel","8PH0",[80,80]],
 ["as-level","biology","edexcel-a","8BN0",[80,80]],["as-level","biology","edexcel-b","8BI0",[80,80]],
 ["as-level","business","edexcel","8BS0",[80,80]],["as-level","economics","edexcel-a","8EC0",[80,80]],
 ["as-level","psychology","edexcel","8PS0",[70,70]],["as-level","geography","edexcel","8GE0",[90,90]],
 ["as-level","english-language","edexcel","8EN0",[50,50]],["a-level","statistics","edexcel","9ST0",[80,80,80]],
] as const) add("/"+level+"/"+subject+"/"+board,code,pearsonGce,2018,[...marks],marks.map((_,i)=>String(i+1).padStart(2,"0")));
// Pearson publishes these exact decimal multipliers and uses the nearest integer
// for the summed scaled marks, not a grade conversion per paper.
for(const [subject,board,code,source] of [
 ["business","edexcel","9BS0","business/gce-business-assessment-support.html"],
 ["economics","edexcel-a","9EC0","economics/gce-economics-a-assessment-support.html"],
 ["economics","edexcel-b","9EB0","economics/gce-economics-b-assessment-support.html"],
]) add("/a-level/"+subject+"/"+board,code,"https://qualifications.pearson.com/en/news-policy/subject-updates/"+source,2018,[100,100,100],["01","02","03"],{},[11725,11725,10050]);
const international="https://qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/International-GCSE/2511-international-gcse-notional-component-grade-boundaries.pdf";
for(const [subject,letter] of [["biology","B"],["chemistry","C"],["physics","P"]]){
  const code="4"+letter+(letter==="B"?"I":"H")+"1";
  const seriesCode=code+" / "+code.replace("4","4X");
  for(const region of ["","R"]) {
    const suffixes=["1"+letter+region,"2"+letter+region];
    add("/igcse/"+subject+"/edexcel",code,international,2018,[110,70],suffixes,{seriesCode,option:"Linear ("+code+") · Papers "+suffixes.join(" "),format:"linear"});
  }
}
for(const [tier,letter] of [["Foundation","F"],["Higher","H"]]) for(const region of ["","R"]){
  const suffixes=["1"+letter+region,"2"+letter+region];
  add("/igcse/mathematics/edexcel-a","4MA1",international,2018,[100,100],suffixes,{seriesCode:"4MA1 / 4XMAF / 4XMAH",tier,option:"Linear (4MA1) · Papers "+suffixes.join(" "),format:"linear"});
}
for(const [subject,code,max,modular] of [["further-pure-mathematics","4PM1",100,false],["business","4BS1",80,false],["economics","4EC1",80,true],["commerce","4CM1",80,true],["human-biology","4HB1",90,false]] as const) for(const region of ["","R"]){
  const suffixes=["01"+region,"02"+region];
  add("/igcse/"+subject+"/edexcel",code,international,2018,[max,max],suffixes,{seriesCode:modular?code+" / "+code.replace("4","4X"):code,option:(modular?"Linear ("+code+") · ":"")+"Papers "+suffixes.join(" "),format:"linear"});
}
export const completeGradeRecipes = recipes;
