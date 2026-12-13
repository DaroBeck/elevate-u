import type { CourseOverviewVariant } from "./model";

type TopicRow=[number|string,string,1|2|"both"];
function twoPapers(code:string, url:string, name:string, summary:string, marks:number, papers:[[string,string],[string,string]], rows:TopicRow[], requirements:CourseOverviewVariant["requirements"]=[]):CourseOverviewVariant[] {
  const base="https://www.aqa.org.uk/subjects/"+url+"/specification/";
  return [{id:"aqa-"+code,name:"AQA GCSE "+name,code,summary,
    assessments:papers.map(([label,summary],i)=>({id:"paper-"+(i+1),label,minutes:105,marks,weight:"50%",summary})),
    topics:rows.map(([number,title,paper])=>({number:String(number),title,assessedIn:paper==="both"?["paper-1","paper-2"]:["paper-"+paper]})),
    requirements,
    sources:[{label:"AQA specification at a glance",href:base+"specification-at-a-glance"},{label:"AQA detailed subject content",href:base+"subject-content"}],
  }];
}
const linked={label:"Links across the course",text:"AQA can ask you to draw on knowledge from the rest of the course to deepen answers on the paper’s main topics."};
export const extraCourseOverviewsAqaGcse:Record<string,CourseOverviewVariant[]>={
"gcse/business/aqa":twoPapers("8132","business/gcse/business-8132","Business","Two written exams use case studies to test how business decisions work. The business environment and influences are common to both.",90,[
  ["Paper 1: Operations and human resources","Business in the real world, influences on business, operations and human resources."],
  ["Paper 2: Marketing and finance","Business in the real world, influences on business, marketing and finance."],
],[[1,"Business in the real world","both"],[2,"Influences on business","both"],[3,"Business operations",1],[4,"Human resources",1],[5,"Marketing",2],[6,"Finance",2]]),
"gcse/economics/aqa":twoPapers("8136","economics/gcse/economics-8136","Economics","Two written exams cover markets and the wider economy, with calculations and short and extended responses.",80,[
  ["Paper 1: How markets work","Economic foundations, resource allocation, prices, firms, competition and market failure."],
  ["Paper 2: How the economy works","The national economy, government objectives and policy, trade, money and financial markets."],
],[[1,"Economic foundations",1],[2,"Resource allocation",1],[3,"How prices are determined",1],[4,"Production, costs, revenue and profit",1],[5,"Competitive and concentrated markets",1],[6,"Market failure",1],[7,"Introduction to the national economy",2],[8,"Government objectives",2],[9,"How the government manages the economy",2],[10,"International trade and the global economy",2],[11,"Money and financial markets",2]],[linked]),
"gcse/psychology/aqa":twoPapers("8182","psychology/gcse/psychology-8182","Psychology","Two papers with four equally marked sections each. Both use multiple choice, short answers and extended writing.",100,[
  ["Paper 1: Cognition and behaviour","Memory, perception, development and research methods."],
  ["Paper 2: Social context and behaviour","Social influence; language, thought and communication; the brain; and psychological problems."],
],[[1,"Memory",1],[2,"Perception",1],[3,"Development",1],[4,"Research methods",1],[5,"Social influence",2],[6,"Language, thought and communication",2],[7,"Brain and neuropsychology",2],[8,"Psychological problems",2]],[linked]),
"gcse/sociology/aqa":twoPapers("8192","sociology/gcse/sociology-8192","Sociology","Two exams assess four topic areas. Sociological concepts, theories and research methods can be applied across both papers.",100,[
  ["Paper 1: Families and education","The sociology of families and education, including relevant theories and research methods."],
  ["Paper 2: Crime, deviance and stratification","The sociology of crime and deviance and of social stratification, including relevant theory and methodology."],
],[[1,"The sociological approach","both"],[2,"Social structures, processes and issues","both"],[3,"Families",1],[4,"Education",1],[5,"Crime and deviance",2],[6,"Social stratification",2],[7,"Sociological research methods","both"]],[linked]),
"gcse/statistics/aqa":twoPapers("8382","mathematics/gcse/mathematics-8382","Statistics","Both papers can assess any content from your tier. Both have a Statistical Enquiry Cycle question.",80,[
  ["Paper 1","Multiple choice, short answers and a Statistical Enquiry Cycle question."],
  ["Paper 2","Multiple choice, short answers and a Statistical Enquiry Cycle question."],
],[["A","Plan a statistical enquiry","both"],["B","Collect and select data","both"],["C","Visualise data","both"],["D","Calculate statistical measures","both"],["E","Interpret and evaluate statistical findings","both"]],[{label:"Tiers",text:"Foundation and Higher use the same paper structure. Take both papers at the same tier in the same series."}]),
};
