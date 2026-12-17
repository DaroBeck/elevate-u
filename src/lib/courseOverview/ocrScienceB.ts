import type { CourseOverviewVariant } from "./model";
const base="https://www.ocr.org.uk/";
const data=[
 ["biology","Biology","J257","B","You and your genes|Keeping healthy|Living together – food and ecosystems|Using food and controlling growth|The human body – staying alive|Life on Earth – past, present and future"],
 ["chemistry","Chemistry","J258","C","Air and water|Chemical patterns|Chemicals of the natural environment|Material choices|Chemical analysis|Making useful chemicals"],
 ["physics","Physics","J259","P","Radiation and waves|Sustainable energy|Electric circuits|Explaining motion|Radioactive materials|Models of matter"],
] as const;
const path=(s:string,c:string)=>`qualifications/gcse/twenty-first-century-science-suite-${s}-b-${c.toLowerCase()}-from-2016/`;
const sources=(s:string,c:string)=>[{label:"OCR qualification and specification",href:base+path(s,c)},{label:"OCR assessment overview",href:base+path(s,c)+"specification-at-a-glance/"}];
const requirements=(n:number)=>[{label:"Required practical work",text:`Complete at least ${n} practical activities${n===16?" (five Biology, five Chemistry and six Physics)":""}. Practical skills contribute at least 15% of the written examination marks. There is no separately marked coursework.`},{label:"Tier",text:"Your centre enters you for Foundation or Higher. Take all papers at the same tier."}];
export const ocrScienceB:Record<string, CourseOverviewVariant[]>=Object.fromEntries(data.map(([s,name,code,letter,names])=>[`gcse/${s}/ocr-b`,[0,2].map(offset=>{
 const tier=offset?"Higher":"Foundation";
 return {id:tier.toLowerCase(),name:tier,code,summary:`Two ${tier} papers: Breadth and Depth. Both may assess all eight chapters.`,
 assessments:["Breadth","Depth"].map((label,i)=>({id:`p${i+1}`,label:`${label} in ${name}`,code:`${code}/0${offset+i+1}`,minutes:105,marks:90,weight:"50%",summary:i?"Structured and longer questions that develop ideas in depth.":"Short-answer and structured questions sampling across the course."})),
 topics:[...names.split("|"),"Ideas about science","Practical skills"].map((title,i)=>({number:letter+(i+1),title,assessedIn:["p1","p2"]})),requirements:requirements(8),sources:sources(s,code),
 };
})]));
ocrScienceB["gcse/combined-science/ocr-b"]=[0,4].map(offset=>{
 const tier=offset?"Higher":"Foundation";
 return {id:tier.toLowerCase(),name:tier,code:"J260",summary:`Four papers at ${tier}: Biology, Chemistry, Physics and a synoptic Combined Science paper. The latter can draw on any chapter.`,
 assessments:[...data.map(([,name,,letter],i)=>({id:letter,label:name,code:`J260/0${offset+i+1}`,minutes:105,marks:95,weight:"26.4%",summary:`Six ${name} chapters plus scientific ideas and practical skills.`})),{id:"all",label:"Combined Science",code:`J260/0${offset+4}`,minutes:105,marks:75,weight:"20.8%",summary:"Any content across Biology, Chemistry and Physics, including practical and scientific ideas."}],
 topics:[...data.flatMap(([, , , letter,names])=>names.split("|").map((title,i)=>({number:letter+(i+1),title,assessedIn:[letter,"all"]}))),{number:"BCP7",title:"Ideas about science",assessedIn:["B","C","P","all"]},{number:"BCP8",title:"Practical skills",assessedIn:["B","C","P","all"]}],
 requirements:requirements(16),sources:[...sources("combined-science","J260"),{label:"OCR specification · exact assessment weightings",href:base+"Images/234597-specification-accredited-gcse-twenty-first-century-science-suite-combined-science-b-j260.pdf#page=11"}],
 };
});
