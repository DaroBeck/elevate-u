import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const h="https://qualifications.pearson.com";
const base=h+"/content/dam/pdf/";
const part=(id:string,label:string,code:string,minutes:number|undefined,marks:number,weight:string,summary:string):OverviewAssessment=>({id,label,code,minutes,marks,weight,summary});
const topic=(title:string,assessedIn:string[],subtopics?:string[],number?:string):OverviewTopic=>({title,assessedIn,subtopics,number});
const choices=(items:string[],codes?:string[])=>items.map((title,i)=>({title,code:codes?.[i]??String(i+1)}));
const subjectLink=(level:string,slug:string)=>({label:"Pearson qualification page",href:`${h}/en/qualifications/edexcel-${level}/${slug}.html`});
const pdf=(path:string)=>({label:"Official specification PDF",href:base+path});
const extern=[{label:"Assessment",text:"All components are externally assessed. There is no separately graded coursework."}];
function build(code:string,name:string,summary:string,assessments:OverviewAssessment[],topics:OverviewTopic[],sources:CourseOverviewVariant["sources"],requirements:CourseOverviewVariant["requirements"]=extern,options?:CourseOverviewVariant["options"]):CourseOverviewVariant{
 return {id:code.toLowerCase(),code,name,summary,assessments,topics,sources,requirements,options};
}
const businessThemes=[
 ["Marketing and people",["Customer needs and markets","Marketing mix and strategy","Managing people","Entrepreneurship and leadership"]],
 ["Managing business activities",["Raising finance","Financial planning and management","Resource management","External influences"]],
 ["Business decisions and strategy",["Business objectives and strategy","Growth and decision techniques","Competitiveness","Managing change"]],
 ["Global business",["Globalisation","Global markets and expansion","Global marketing","Multinational businesses"]],
] as const;
function business(as:boolean){
 const c=as?"8BS0":"9BS0";
 const ps=as?[part("p1","Marketing and people",c+"/01",90,80,"50%","Theme 1 is the main focus; the synoptic section can draw on Theme 2."),part("p2","Managing business activities",c+"/02",90,80,"50%","Theme 2 is the main focus; the synoptic section can draw on Theme 1.")]:[
 part("p1","Marketing, people and global businesses",c+"/01",120,100,"35%","Themes 1 and 4."),
 part("p2","Business activities, decisions and strategy",c+"/02",120,100,"35%","Themes 2 and 3."),
 part("p3","Investigating business in a competitive environment",c+"/03",120,100,"30%","Synoptic paper across all four themes; Pearson releases a context in advance."),
 ];
 return build(c,`Edexcel ${as?"AS":"A Level"} Business`,as?"Two equally weighted written papers.":"Three written papers, including a synoptic examination with pre-released context.",ps,businessThemes.slice(0,as?2:4).map(([n,s],i)=>topic(n,as?["p1","p2"]:[i===0||i===3?"p1":"p2","p3"],[...s],String(i+1))),[subjectLink("a-levels","business-2015"),pdf(`A%20Level/Business%20Studies/2015/specification-and-sample-assessment-materials/${as?"9781446912591_GCE2015_AS_BUS_WEB.PDF":"9781446914694-gce2015-a-bus-web.pdf"}`)]);
}
const psych=["Social psychology","Cognitive psychology","Biological psychology","Learning theories"];
const applications=["Criminological psychology","Child psychology","Health psychology"];
function psychology(as:boolean){
 const c=as?"8PS0":"9PS0";
 const a=as?[part("p1","Social and cognitive psychology",c+"/01",90,70,"50%","Social and cognitive topics, their investigations and a response linking the two."),part("p2","Biological psychology and learning theories",c+"/02",90,70,"50%","Biological psychology and learning theories, with a linking response.")]:[
 part("p1","Foundations in psychology",c+"/01",135,90,"35%","Four foundational topics plus issues and debates."),
 part("p2","Applications of psychology",c+"/02",135,90,"35%","Clinical psychology plus one optional application."),
 part("p3","Psychological skills",c+"/03",120,80,"30%","Research methods, classic studies from Topics 1–5, and issues and debates."),
 ];
 const t=psych.map((x,i)=>topic(x,as?[i<2?"p1":"p2"]:["p1","p3"],undefined,String(i+1)));
 if(!as)t.push(topic("Clinical psychology",["p2","p3"]),...applications.map(x=>topic(x,["p2"])),topic("Research methods, studies, issues and debates",["p1","p3"]));
 return build(c,`Edexcel ${as?"AS":"A Level"} Psychology`,as?"Two compulsory written papers.":"Three written examinations; choose one application alongside compulsory clinical psychology.",a,t,[subjectLink("a-levels","psychology-2015"),pdf(`A%20Level/Psychology/2015/specification-and-sample-assessments/${as?"as-specification-psychology.pdf":"al-specification-psychology.pdf"}`)],extern,as?undefined:[{label:"Applications · choose one",intro:"Clinical psychology is compulsory. Study one additional application.",choices:choices(applications)}]);
}
const ukPolitics=["Democracy and participation","Political parties","Electoral systems","Voting behaviour and the media"];
const ukGovernment=["The constitution","Parliament","Prime Minister and executive","Relations between the branches"];
const options=["Anarchism","Ecologism","Feminism","Multiculturalism","Nationalism"];
function politics(as:boolean){
 const c=as?"8PL0":"9PL0", w=as?"50%":"One third";
 const a=[
 part("p1","UK Politics",c+"/01",as?105:120,as?60:84,w,as?"Participation, political parties, elections, voting and media.":"UK politics and the three core political ideas."),
 part("p2","UK Government",c+"/02",as?105:120,as?60:84,w,as?"Constitution, Parliament, executive and relations between branches.":"UK government and one non-core political idea."),
 ...(!as?[part("p3","Comparative Politics",c+"/3A or 3B",120,84,w,"Choose comparative US politics or global politics.")]:[]),
 ];
 const t=[topic("UK Politics",["p1"],ukPolitics),topic("UK Government",["p2"],ukGovernment)];
 if(!as)t.push(topic("Core political ideas",["p1"],["Conservatism","Liberalism","Socialism"]),topic("Non-core political ideas",["p2"],options),topic("USA comparative route",["p3"],["Federalism and Constitution","Congress, presidency and Supreme Court","Rights, democracy and comparison"]),topic("Global comparative route",["p3"],["Sovereignty and globalisation","Global governance","Rights, environment and power","Regionalism"]));
 return build(c,`Edexcel ${as?"AS":"A Level"} Politics`,as?"Two exams on UK politics and UK government. This overview follows the specification for first assessment in 2027.":"Three written exams. This overview follows the new specification for first assessment in 2028.",a,t,[subjectLink("a-levels","politics-2017"),pdf(`A%20Level/Politics/2017/Specification%20and%20sample%20assessments/${as?"9781446933626-gce2017-as-politics-issue3.pdf":"9781446933602-gce2017-al-politics-issue4.pdf"}`)],extern,as?undefined:[{label:"Paper 2 · non-core idea",intro:"Choose one.",choices:choices(options)},{label:"Paper 3 · route",intro:"Take one of the two options.",choices:choices(["Comparative USA","Global politics"],["3A","3B"])}]);
}

const hist=build("1HI0","Edexcel GCSE History","Three written papers: thematic study and historic environment, period study and British depth study, and modern depth study.",[
 part("p1","Thematic study and historic environment","1HI0/10–13",80,52,"30%","Take the historic environment paired with your thematic option."),
 part("p2","Period study and British depth study","1HI0/2A–2W",110,64,"40%","A British depth study and a period study. Use Pearson’s entry option matrix to select the correct combined code."),
 part("p3","Modern depth study","1HI0/30–33",90,52,"30%","One modern depth study."),
],[
 topic("Thematic study and linked historic environment",["p1"]),
 topic("British depth study",["p2"]),topic("Period study",["p2"]),topic("Modern depth study",["p3"]),
],[subjectLink("gcses","history-2016"),pdf("GCSE/History/2016/specification-and-sample-assessments/gcse-9-1-history-specification.pdf")],[
 {label:"Entry combinations",text:"Check the official entry matrix for Paper 2. The component weighting is based on content marks; Papers 1 and 3 also carry marks for spelling, punctuation and grammar. No coursework."},
],[
 {label:"Paper 1",intro:"Choose a linked pair.",choices:choices(["Crime and punishment + Whitechapel","Medicine + the Western Front","Warfare and British society + London and the Second World War","Migrants in Britain + Notting Hill"],["10","11","12","13"])},
 {label:"Paper 2 · British depth",intro:"Choose a British depth study.",choices:choices(["Anglo-Saxon and Norman England","Richard I and King John","Henry VIII and his ministers","Early Elizabethan England"],["B1","B2","B3","B4"])},
 {label:"Paper 2 · period",intro:"Choose a period study and check the combined entry code.",choices:choices(["Spain and the New World","British America","The American West","Superpower relations and the Cold War","Conflict in the Middle East"],["P1","P2","P3","P4","P5"])},
 {label:"Paper 3",intro:"Choose a modern depth study.",choices:choices(["Russia and the Soviet Union","Weimar and Nazi Germany","Mao’s China","The USA, 1954–75"],["30","31","32","33"])},
]);
const religions=choices(["Catholic Christianity","Christianity","Islam","Buddhism","Hinduism","Judaism","Sikhism"],["A","B","C","D","E","F","G"]);
function religion(variant:"A"|"B"){
 const c="1R"+variant+"0", as=variant==="A";
 const a=as?[
 part("p1","Study of Religion",c+"/1A–1C",105,102,"50%","Beliefs, practices, sources of authority and forms of expression in Catholic Christianity, Christianity or Islam."),
 part("p2","Study of a Second Religion",c+"/2A–2G",50,51,"25%","Beliefs and practices of a different permitted religion."),
 part("p3","Philosophy and Ethics",c+"/3A–3C",50,51,"25% if chosen","Existence of God and relationships and families from the perspective of the Paper 1 religion."),
 part("p4","Textual Studies",c+"/4A or 4B",50,51,"25% if chosen","Study Jesus and discipleship in Mark’s Gospel, or beliefs and prophets in the Qur’an."),
 ]:[
 part("p1","Religion and Ethics",c+"/1A–1G",105,102,"50% if chosen","Beliefs, marriage and the family, living the religious life, and matters of life and death."),
 part("p2","Religion, Peace and Conflict",c+"/2A–2G",105,102,"50% if chosen","Beliefs, crime and punishment, living the religious life, and peace and conflict."),
 part("p3","Religion, Philosophy and Social Justice",c+"/3A–3G",105,102,"50% if chosen","Beliefs, philosophy of religion, living the religious life, and equality."),
 ];
 return build(c,`Edexcel GCSE Religious Studies ${variant}`,as?"Three exams: two studies of religion, plus either philosophy and ethics or textual studies.":"Two written examinations: choose two subject areas and different permitted religions.",a,a.map(x=>topic(x.label,[x.id],[x.summary])),[subjectLink("gcses","religious-studies-2016"),pdf(`GCSE/Religious%20Studies/2016/Specification%20and%20sample%20assessments/specification-gcse-l1-l2-religious-studies-${variant.toLowerCase()}-june-2016-draft-4.pdf`)],[{label:"Combination rules",text:"The two studies must not both be Christianity and Catholic Christianity. Check the official combinations table for which named religion and paper can be taken together."}],[{label:"Religion codes",intro:"These letters identify religions; only use combinations permitted for the selected paper.",choices:religions}]);
}

export const pearsonDomestic1450: Record<string,CourseOverviewVariant[]> = {
 "as-level/business/edexcel":[business(true)],"a-level/business/edexcel":[business(false)],
 "as-level/psychology/edexcel":[psychology(true)],"a-level/psychology/edexcel":[psychology(false)],
 "as-level/politics/edexcel":[politics(true)],"a-level/politics/edexcel":[politics(false)],
 "gcse/history/edexcel":[hist],"gcse/religious-studies/edexcel-a":[religion("A")],"gcse/religious-studies/edexcel-b":[religion("B")],
};

const artTitles=[["1AD0","Art, Craft and Design"],["1FA0","Fine Art"],["1GC0","Graphic Communication"],["1TE0","Textile Design"],["1TD0","Three-dimensional Design"],["1PY0","Photography"]];
pearsonDomestic1450["gcse/art-and-design/edexcel"]=artTitles.map(([c,title])=>build(c,`Edexcel GCSE ${title}`,"Two practical components, with no written examination.",[
 part("portfolio","Personal Portfolio",c+"/01",undefined,72,"60%","Develop a sustained portfolio of investigation and personal responses."),
 part("task","Externally Set Assignment",c+"/02",600,72,"40%","Research and develop an externally set theme before a ten-hour period of sustained focus."),
],[topic("Develop ideas and investigate sources",["portfolio","task"]),topic("Refine ideas through experimentation",["portfolio","task"]),topic("Record insights and observations",["portfolio","task"]),topic("Present a personal response",["portfolio","task"])],[subjectLink("gcses","art-and-design-2016"),pdf("GCSE/Art%20and%20Design/2016/specification-and-sample-assessments/specification-gcse-art-design-2016-spec.pdf")],[
 {label:"Coursework and moderation",text:"Both components are marked by the centre and moderated by Pearson."+ (c==="1AD0"?" The portfolio uses at least two endorsed areas; the externally set work uses at least one.":"")},
]));
pearsonDomestic1450["gcse/design-and-technology/edexcel"]=[build("1DT0","Edexcel GCSE Design and Technology","One written exam on core content and a specialist material or system, plus a design-and-make project.",[
 part("exam","Principles of Design and Technology","1DT0/1A–1F",105,100,"50%","40 marks on common content and 60 marks on one chosen material or system."),
 part("project","Independent Design and Make Project","1DT0/02",undefined,100,"50%","Investigate, design, make and evaluate a prototype and supporting portfolio in response to a Pearson context."),
],[topic("Core design and technology principles",["exam"],["Design and development","Materials and manufacturing","New technologies and sustainability"]),topic("Specialist material or system",["exam"]),topic("Investigating, designing, making and evaluating",["project"])],[subjectLink("gcses","design-and-technology-9-1-from-2017"),pdf("GCSE/design-and-technology/2017/specification-and-sample-assessments/Pearson_Edexcel_GCSE_9_to_1_in_Design_and_Technology_Specification_issue3.pdf")],[
 {label:"Coursework",text:"Your centre marks the project, and Pearson moderates it. Marks: investigate 16, design 42, make 36 and evaluate 6."},
],[{label:"Specialist written-paper option",intro:"Choose one.",choices:choices(["Metals","Papers and boards","Polymers","Systems","Textiles","Timbers"],["1A","1B","1C","1D","1E","1F"])}])];
pearsonDomestic1450["gcse/drama/edexcel"]=[build("1DR0","Edexcel GCSE Drama","Two practical components and one written paper.",[
 part("devise","Devising","1DR0/01",undefined,60,"40%","Devise a performance or design, and submit a portfolio worth 45 of the 60 marks."),
 part("text","Performance from Text","1DR0/02",undefined,48,"20%","Perform or design for two extracts from a contrasting performance text. Externally assessed."),
 part("written","Theatre Makers in Practice","1DR0/3A or 3B",105,60,"40%","Practical study of the prescribed text and evaluation of a live theatre performance."),
],[topic("Collaborative devising, analysis and evaluation",["devise"]),topic("Interpretation of two key extracts",["text"]),topic("Set text and live theatre evaluation",["written"])],[subjectLink("gcses","drama-2016"),pdf("GCSE/Drama/2016/Specification%20and%20sample%20assessments/gcse2016-l12-drama-issue-2-specification.pdf")],[
 {label:"Text choices",text:"The performance text must contrast with the written component text; students must experience live theatre for the evaluation."},
],[{label:"Written paper option",intro:"Use the option that matches your prescribed text.",choices:choices(["Pre-1954 text","Post-2000 text"],["3A","3B"])}])];
pearsonDomestic1450["gcse/music/edexcel"]=[build("1MU0","Edexcel GCSE Music","Performance and composition coursework plus one appraising examination.",[
 part("perform","Performing","1MU0/01",undefined,60,"30%","One solo and one ensemble performance, with at least four minutes combined."),
 part("compose","Composing","1MU0/02",undefined,60,"30%","One composition to a set brief and one free composition, with at least three minutes combined."),
 part("appraise","Appraising","1MU0/03",105,80,"40%","Set works, unseen listening, dictation and comparison."),
],[topic("Performing skills",["perform"]),topic("Composition technique",["compose"]),topic("Instrumental Music 1700–1820",["appraise"]),topic("Vocal Music",["appraise"]),topic("Stage and Screen",["appraise"]),topic("Fusions",["appraise"])],[subjectLink("gcses","music-2016"),pdf("GCSE/Music/2016/specification/pearson-edexcel-gcse-9-to-1-in-music-specification-issue4.pdf")],[
 {label:"Practical submissions",text:"Each performance or composition should last at least one minute. The centre assesses performances and compositions, and Pearson moderates them. The appraising paper draws on the eight prescribed works."},
])];

const revisedPolitics=pearsonDomestic1450["a-level/politics/edexcel"][0];
pearsonDomestic1450["a-level/politics/edexcel"]=[
 {
   ...revisedPolitics,id:"9pl0-through-2027",name:"Edexcel A Level Politics · through June 2027",
   summary:"Three written exams. This edition applies through June 2027 and shares the paper structure and headline choices with the revised edition.",
   requirements:[...extern,{label:"Use the correct edition",text:"Follow Issue 3 for the detailed topic content, electoral systems and political thinkers. The Issue 4 changes are first examined in 2028."}],
   sources:[subjectLink("a-levels","politics-2017"),
     {label:"Pearson-authored Issue 3 specification (school-hosted copy)",href:"https://www.warlinghamtlt.co.uk/_site/data/files/documents/curriculum/courses/specifications/908731671E13598162A3984C394F4617.pdf"},
     pdf("A%20Level/Politics/2017/Specification%20and%20sample%20assessments/a-level-politics-sample-assessment-materials.pdf")],
 },
 {...revisedPolitics,id:"9pl0-first-2028",name:"Edexcel A Level Politics · from June 2028"},
];
