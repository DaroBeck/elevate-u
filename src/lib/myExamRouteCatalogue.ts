import { aqaLiteraturePath, meiCodes } from "./myExamRoute";
import { aqaHistoryGroups, aqaHistoryPath, aqaHistorySource } from "./myExamRouteAqaHistory";
import type { CourseOverviewVariant, OverviewAssessment, OverviewLink } from "./courseOverview/model";

export type RouteChoiceGroup={id:string;label:string;note?:string;choices:{id:string;label:string}[]};
export type ExamRouteVariant={id:string;name:string;code:string;summary:string;assessments:OverviewAssessment[];groups:RouteChoiceGroup[];sources:OverviewLink[]};
const litSource="https://www.aqa.org.uk/subjects/english/gcse/english-8702/specification/subject-content/";
const group=(id:string,label:string,names:string[],note?:string):RouteChoiceGroup=>({
  id:"choice-"+id,label,note,choices:names.map((name,index)=>({id:"option-"+(index+1),label:name})),
});
export const englishTexts=[
  group("shakespeare","Shakespeare",["Macbeth","Romeo and Juliet","The Tempest","The Merchant of Venice","Much Ado About Nothing","Julius Caesar"],"Paper 1 · Section A"),
  group("novel","19th-century novel",["The Strange Case of Dr Jekyll and Mr Hyde","A Christmas Carol","Great Expectations (1867)","Jane Eyre","Frankenstein (1831)","Pride and Prejudice","The Sign of Four"],"Paper 1 · Section B"),
  group("modern","Modern text",["An Inspector Calls","Blood Brothers (musical version)","DNA","A Taste of Honey","Princess & The Hustler","Leave Taking","Lord of the Flies","Telling Tales","Animal Farm","Anita and Me","Pigeon English","My Name is Leon"],"Paper 2 · Section A · current examination choices"),
  group("poetry","Poetry cluster",["Love and Relationships","Power and Conflict","Worlds and Lives"],"Paper 2 · Section B"),
];
/** Only exact published options are offered. Generic catalogue options are saved
 * as study notes, not interpreted as eligibility or automatic paper exclusions. */
export function routeVariants(path:string,overviews:readonly CourseOverviewVariant[]|undefined) {
  return (overviews??[]).map((data,index):ExamRouteVariant=>{
    const isLit=path===aqaLiteraturePath && data.code==="8702";
    const isHistory=path===aqaHistoryPath && data.code==="8145";
    const id=meiCodes[path]?data.code.toLowerCase():(/^[a-zA-Z0-9:_./-]{1,100}$/.test(data.id)?data.id:"edition-"+(index+1));
    return {id,name:data.name,code:data.code,summary:data.summary,assessments:data.assessments,
      groups:isLit?englishTexts:isHistory?aqaHistoryGroups:meiCodes[path]?[]:(data.options??[]).filter(g=>g.choices.length).map((category,n)=>({
        id:"choice-board-"+(n+1),label:category.label,note:category.intro,choices:category.choices.map((option,m)=>({
          id:"option-"+(m+1),label:option.code?option.title+" ("+option.code+")":option.title,
        })),
      })),
      sources:isLit?[{label:"AQA Shakespeare and novel choices",href:litSource+"shakespeare-and-the-19th-century-novel"},
        {label:"AQA modern texts and poetry",href:litSource+"modern-texts-and-poetry"},...data.sources]:isHistory?[{label:"AQA History options",href:aqaHistorySource},...data.sources]:data.sources,
    };
  });
}
