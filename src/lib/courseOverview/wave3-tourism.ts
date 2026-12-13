import type {CourseOverviewVariant,OverviewAssessment} from "./model";
const tourL2Pdf="https://www.wjec.co.uk/media/rbsdfwb0/wjec-level-1-2-award-in-tourism-spec-from-2014-e-06-02-23.pdf";
const oldPage="https://www.wjec.co.uk/qualifications/level-3-tourism/";
const newPage="https://www.wjec.co.uk/qualifications/wjec-level-3-applied-extended-certificate-in-travel-and-tourism/";
const pdfs=[
 "https://www.wjec.co.uk/media/yizfaauw/wjec-l3-applied-tourism-certificate-specifica-v3.pdf",
 "https://www.wjec.co.uk/media/debf3eyd/wjec-l3-applied-tourism-ext-certificate-specation-v6.pdf",
 "https://www.wjec.co.uk/media/wqzbog05/wjec-level-3-applied-certificate-in-travel-and-tourism-specification.pdf",
 "https://www.wjec.co.uk/media/44bbdjie/wjec-level-3-applied-extended-certificate-31226.pdf",
];
const tourL2:CourseOverviewVariant={
 id:"wjec-9800a1",name:"WJEC Level 1/2 Vocational Award in Tourism",code:"9800A1",
 summary:"An outgoing Wales award: its last start date was 30 September 2026. The replacing VCSE in Travel and Tourism starts from September 2027 and is not this specification.",
 assessments:[
  {id:"unit-1",label:"Customer Experience",code:"980101 / 9801W1",weight:"25%",summary:"Centre-assessed task using a brief from the board model assignment."},
  {id:"unit-2",label:"The Business of Tourism",code:"980201 / 9802W1",minutes:75,marks:60,weight:"25%",summary:"External examination with applied scenarios and short and extended responses."},
  {id:"unit-3",label:"Developing UK Tourist Destinations",code:"980301 / 9803W1",weight:"50%",summary:"Centre-assessed task on developing a destination."},
 ],
 topics:[{title:"Customer experience",assessedIn:["unit-1"]},{title:"Tourism businesses and organisations",assessedIn:["unit-2"]},{title:"Developing UK tourist destinations",assessedIn:["unit-3"]}],
 requirements:[{label:"Unit pass requirement",text:"All three units must be passed. The weighting reflects the 1:1:2 contribution of the three unit grades in the award calculation."}],
 sources:[
  {label:"WJEC qualification codes and final start date",href:"https://www.wjec.co.uk/qualifications/tourism-level-12/"},
  {label:"Official specification · assessment",href:tourL2Pdf+"#page=8"},
  {label:"Official specification · relative contribution of units",href:tourL2Pdf+"#page=15"},
 ],
};
const oldOptions=[
 ["3","Managing the Customer Experience","18 hours"],
 ["4","Global Destinations","16 hours"],
 ["5","Planning, Co-ordinating and Running an Event","20 hours"],
 ["6","Digital Marketing for Tourism and Events","20 hours"],
 ["7","Employment in Tourism and Events","18 hours"],
 ["8","Adapting to Change in the Tourism Industry","16 hours"],
];
const newOptions=[
 ["4","Managing the Visitor Experience","15 hours + 1 hour 30 minutes research"],
 ["5","Planning, Co-ordinating and Running an Event","18 hours + 2 hours research"],
 ["6","Digital Marketing for Tourism and Events","18 hours + 1 hour 30 minutes research"],
 ["7","Employment in Tourism and Events","15 hours"],
 ["8","Adapting to Change in the Tourism Industry","14 hours + 3 hours research"],
];
function level3(future:boolean,extended:boolean,northernIreland:boolean):CourseOverviewVariant{
 const code=future?(extended?"4853QX / 4853CX":"4853QC / 4853CC"):(extended?"4803QX / 4803CX":"4803QC / 4803CC");
 const weight=future?(extended?"16⅔%":"33⅓%"):extended?"20%":"40%";
 const optionWeight=future?"16⅔%":extended?"15%":"30%";
 const optionCount=future?(extended?3:0):extended?4:2;
 const options=future?newOptions:oldOptions;
 const mandatoryRegion=future||extended;
 const region=northernIreland?"Northern Ireland":"Wales";
 const assessments:OverviewAssessment[]=[
  {id:"unit-1",label:"Unit 1 · The Global Tourism Industry",minutes:100,marks:100,weight,summary:"Externally assessed examination. Includes objective questions and short and extended answers in applied situations."},
  ...(mandatoryRegion?[{id:northernIreland?"unit-9":"unit-2",label:(northernIreland?"Unit 9 · Ireland":"Unit 2 · Wales")+" as a Tourist Destination",minutes:future?960:1080,marks:100,weight,summary:"Externally assessed assignment using the annual WJEC brief."+(future?" A further 3 hours are allowed for research.":"")}]:[]),
  ...(future?[{id:"unit-3",label:"Unit 3 · Global Destinations",minutes:900,marks:75,weight,summary:"Internally assessed assignment using the annual WJEC brief. Allow a further 3 hours for research."}]:[]),
  ...Array.from({length:optionCount},(_,i)=>({id:"optional-"+(i+1),label:"Chosen optional assignment "+(i+1),marks:75,weight:optionWeight,summary:"Internally assessed. See the list below for available unit numbers and each assignment's time."})),
 ];
 const next=future?(extended?2029:2028):extended?2025:2024;
 return {
  id:"wjec-"+code.split(" ")[0].toLowerCase()+(mandatoryRegion?(northernIreland?"-ni":"-wales"):""),
  name:(future?"Travel and Tourism from 2027":"Tourism from 2023")+" · "+(extended?"Extended Certificate":"Certificate")+(mandatoryRegion?" · "+region:""),code,
  summary:future?"Reformed specification for teaching from September 2027, first certification in "+next+".":"Specification for teaching from 2023 with first certification in "+next+". The separate Travel and Tourism qualification follows from September 2027.",
  assessments,
  topics:assessments.filter(a=>a.id.startsWith("unit-")).map(a=>({number:a.id.slice(-1),title:a.label.split(" · ")[1],assessedIn:[a.id]})),
  ...(optionCount?{options:[{label:"Take "+optionCount+" optional units",intro:"Each selected option contributes "+optionWeight+" of this award, with a maximum 75 raw marks.",choices:options.map(([i,title,time])=>({code:"Unit "+i,title:title+" ("+time+")"}))}]}:{}),
  requirements:[{label:"Your route",text:mandatoryRegion?"Study centres in "+region+" must enter "+(northernIreland?"Unit 9 (Ireland).":"Unit 2 (Wales)."):"Complete the common examination and two optional assignments."}],
  sources:[{label:future?"WJEC approved replacement qualification":"WJEC official 4803 qualification and transition",href:future?newPage:oldPage},{label:"Specification · assessment summary and weights",href:pdfs[(future?2:0)+(extended?1:0)]+"#page="+(future?8:extended?7:5)}],
 };
}
export const tourismOverviews:Record<string,CourseOverviewVariant[]>={
 "level-2/tourism-vocational-award/wjec":[tourL2],
 "level-3/tourism/wjec":[level3(false,false,false),level3(false,true,false),level3(false,true,true),level3(true,false,false),level3(true,false,true),level3(true,true,false),level3(true,true,true)],
};
