import type { CourseOverviewVariant } from "./model";

const pearson = "https://qualifications.pearson.com";
const languages = [
  ["Arabic", "arabic", "1AA0", "2017", "2017/specification-and-sample-assessments/specification-gcse2017-l12-arabic-issue5.pdf"],
  ["Greek", "greek", "1GK0", "2017", "2017/specification-and-sample-assessments/specification-gcse2017-l12-greek-issue5.pdf"],
  ["Gujarati", "gujarati", "1GU0", "2018", "2018/specification-and-sample-assessments/specification-gcse2017-l12-gujarati-iss4.pdf"],
  ["Japanese", "japanese", "1JA0", "2017", "2017/specification-and-sample-assessments/specification-gcse2017-l12-japanese-issue5.pdf"],
  ["Persian", "persian", "1PN0", "2018", "2017/Specification%20and%20Sample%20Assessment%20Material/specification-gcse2017-l12-persian-iss4.pdf"],
  ["Russian", "russian", "1RU0", "2017", "2017/specification-and-sample-assessments/specification-gcse2017-l12-russian-issue5.pdf"],
  ["Turkish", "turkish", "1TU0", "2018", "2018/Specification-and-sample-assessments/specification-gcse2017-l12-turkish-iss4.pdf"],
] as const;

function language(entry: typeof languages[number], higher: boolean): CourseOverviewVariant {
  const [name,slug,code,year,path]=entry;
  const tier=higher?"Higher":"Foundation", k=higher?"H":"F";
  const ids=["p1","p2","p3","p4"];
  return {
    id:k.toLowerCase(),name:`GCSE ${name} · ${tier}`,code,
    summary:"Four examinations, equally weighted: listening, speaking, reading and writing.",
    assessments:[
      {id:ids[0],label:"Listening and understanding",code:`${code}/1${k}`,minutes:higher?45:35,marks:50,weight:"25%",summary:"Listening comprehension using spoken passages. The published time includes five minutes’ reading time."},
      {id:ids[1],label:"Speaking",code:`${code}/2${k}`,marks:70,weight:"25%",summary:`Role play, conversation based on a picture and a general conversation. ${higher?"10–12":"7–9"} minutes once the assessment starts, plus 12 minutes of supervised preparation.`},
      {id:ids[2],label:"Reading and understanding",code:`${code}/3${k}`,minutes:higher?65:50,marks:50,weight:"25%",summary:"Read and interpret written texts and translate a short passage into English."},
      {id:ids[3],label:"Writing",code:`${code}/4${k}`,minutes:higher?85:80,marks:60,weight:"25%",summary:`Write responses for different purposes and translate from English into ${name}.`},
    ],
    topics:[
      {number:"1",title:"Identity and culture",assessedIn:ids,subtopics:["Who we are","Daily life","Cultural activities and celebrations"]},
      {number:"2",title:"Local area, holiday and travel",assessedIn:ids,subtopics:["Places and travel","Tourist information and experiences"]},
      {number:"3",title:"School",assessedIn:ids,subtopics:["School life and subjects","What schools are like"]},
      {number:"4",title:"Future aspirations, study and work",assessedIn:ids,subtopics:["Plans after school","Using languages beyond school","Careers and work"]},
      {number:"5",title:"International and global dimension",assessedIn:ids,subtopics:["International events","Environmental concerns"]},
    ],
    requirements:[
      {label:"One tier",text:"Take all four assessments at the same tier. Dictionaries are not allowed."},
      {label:"Speaking",text:"Your centre conducts and records the speaking exam; Pearson assesses the recording."},
    ],
    sources:[
      {label:"Official specification PDF",href:`${pearson}/content/dam/pdf/GCSE/${name}/${path}`},
      {label:"Pearson qualification page",href:`${pearson}/en/qualifications/edexcel-gcses/${slug}-${year}.html`},
    ],
  };
}

export const pearsonGcseMinorLanguages: Record<string,CourseOverviewVariant[]> = Object.fromEntries(languages.map(row=>[`gcse/${row[1]}/edexcel`,[language(row,false),language(row,true)]]));
