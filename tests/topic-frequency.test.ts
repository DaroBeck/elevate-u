import assert from "node:assert/strict";
import test from "node:test";
import {buildTopicFrequency} from "../src/lib/topicFrequency";
import {buildBankOutline, bankLeafIds, type BankOutline} from "../src/lib/questionBank";
import {filterBankQuestionRefs, type BankQuestionFilter} from "../src/lib/questionBankIndex";
import {getCourseOverview} from "../src/lib/courseOverview";
import {getBankSpecificationDetails} from "../src/lib/questionBankSpecDetails";
import {getIndexedQuestionRefs} from "../src/lib/questionBankIndexed";
import {getPastPapers} from "../src/lib/paperCatalog";


test("counts unique entries and distinct real sittings with recognized tags, separating exact tiers",()=>{
  const outlines=[{id:"x",label:"Course",groups:[{id:"m",title:"Module",topics:[{id:"parent",title:"Topic",displayNumber:"1",children:[{id:"child",title:"Skill",displayNumber:"1.1"}]}]}]}];
  const base={year:2025,tier:"higher",codes:["1","1.1"]};
  const [scope]=buildTopicFrequency(outlines,[
    {...base,id:"q1",sitting:"June 2025"}, {...base,id:"q1",sitting:"june 2025"},
    {...base,id:"q2",sitting:"November 2025",tier:"foundation"},
    {...base,id:"q3",sitting:"October 2025",codes:["unknown"]},
    {...base,id:"q4",sitting:"Specimen June 2025"},
  ]);
  assert.deepEqual(scope.tiers[0].sittings,["November 2025","June 2025"]);
  assert.deepEqual(scope.tiers[0].topics[0].hits,[1,1]);
  assert.deepEqual(scope.tiers.find(t=>t.id==="higher")?.sittings,["June 2025"]);
  assert.deepEqual(buildTopicFrequency(outlines,[]),[]);
});


test("missing current archive sittings are explicit without treating legacy or specimens as missing",()=>{
  const outlines=[{id:"x",label:"Course",groups:[{id:"m",title:"Module",topics:[{id:"parent",title:"Topic",displayNumber:"1"}]}]}];
  const [scope]=buildTopicFrequency(outlines,[{id:"q",year:2025,tier:"higher",codes:["1"],sitting:"June 2025"}],[
    {session:"June 2025",year:2025,variant:"Higher"},
    {session:"June 2023",year:2023,variant:"Higher"},
    {session:"June 2024",year:2024,variant:"Foundation"},
    {session:"June 2016",year:2016,legacy:true},
    {session:"Specimen June 2025",year:2025},
  ]);
  assert.equal(scope.tiers[0].archiveSittings,3);
  assert.deepEqual(scope.tiers[0].missingSittings,["June 2024","June 2023"]);
  assert.deepEqual(scope.tiers.find(t=>t.id==="higher")?.missingSittings,["June 2023"]);
  assert.deepEqual(scope.tiers[0].topics.map(t=>[t.groupId,t.topicId,t.hits]),[["m","parent",[1]]]);
  assert.deepEqual(buildTopicFrequency(outlines,[],[{session:"June 2024",year:2024}])[0].tiers[0].missingSittings,["June 2024"]);
});
test("real Edexcel Chemistry Topic 7 is 30 question parts, with exact levels and paper counts",async()=>{
  const subject="chemistry", board="edexcel";
  const getOutline=async(level:string)=>buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,
    await getBankSpecificationDetails(level,subject,board));
  const [a,as]=await Promise.all([getOutline("a-level"),getOutline("as-level")]);
  const questions=["a-level","as-level"].flatMap(level=>getIndexedQuestionRefs(level,subject,board));
  const scopes=buildTopicFrequency(a,questions,getPastPapers("a-level",subject,board)?.papers,{asOutlines:as});
  for(const [examLevel,count] of [["all",30],["a-level",14],["as-level",16]] as const) {
    const outline=(examLevel==="as-level"?as:a)[0];
    const topic=outline.groups.find(g=>g.id==="7")!.topics.find(t=>t.displayNumber==="7A")!;
    const filters:BankQuestionFilter={examLevel,topicIds:new Set(bankLeafIds(topic)),tier:"all",paper:"all",sitting:"all",era:"current",
      formats:[],skills:[],skillMode:"include",bands:[],search:"",sort:"newest"};
    const expected=filterBankQuestionRefs(questions,outline,filters).length;
    const view=scopes.find(scope=>scope.examLevel===examLevel)!.tiers[0];
    const row=view.topics.find(t=>t.topicId===topic.id)!;
    assert.equal(expected,count);
    assert.equal(row.total,expected);
    if(examLevel==="all"){
      const leaf=view.topics.find(t=>t.topicId===topic.children?.[0].id)!;
      assert.equal(leaf.total,30);
      assert.equal(row.hits[view.sittings.indexOf("October 2020")],4);
      assert.equal(view.papers.filter(paper=>paper.sitting==="October 2020").length,5);
      assert.deepEqual(view.papers.flatMap((paper,i)=>paper.sitting==="October 2020" && row.paperHits[i] ? [[paper.label,row.paperHits[i]]] : []),
        [["8CH0/02",1],["9CH0/02",1],["9CH0/03",2]]);
      const highRes=view.topics.find(t=>t.groupId==="19" && t.title==="High-resolution mass spectrometry")!;
      assert.equal(highRes.total,0);
    }
  }
});

test("parents and nested rows share the bank's codes; broad tags do not double count",()=>{
  const outlines=[{id:"x",label:"Course",groups:[{id:"m",title:"Module",topics:[{id:"parent",title:"Topic",displayNumber:"1",
    children:[{id:"child",title:"Skill",displayNumber:"1.1",children:[{id:"leaf",title:"Example",displayNumber:"1.1.1"}]}]}]}]}];
  const base={year:2025,sitting:"Jun 2025",tier:"higher"};
  const [scope]=buildTopicFrequency(outlines,[
    {...base,id:"q1",paperCode:"1234/1H",codes:["1","1.1","1.1.1"]},
    {...base,id:"q1",paperCode:"1234/1H",codes:["1.1"]},
    {...base,id:"q2",paperCode:"1234/2H",codes:["1"]},
  ],[
    {year:2025,session:"June",code:"1234/1H",variant:"Higher"},
    {year:2025,session:"June",code:"1234/2H",variant:"Higher"},
    {year:2025,session:"June",code:"1234/3H",variant:"Higher"},
  ]);
  const {topics,papers,sittings}=scope.tiers[0];
  assert.deepEqual(sittings,["June 2025"]);
  assert.deepEqual(topics.map(t=>[t.title,t.total,t.hits,t.paperHits]),[
    ["Topic",2,[2],[1,1,0]],["Skill",2,[2],[1,1,0]],["Example",2,[2],[1,1,0]],
  ]);
  assert.deepEqual(papers.map(p=>[p.label,p.known]),[["1234/1H",true],["1234/2H",true],["1234/3H",false]]);
});

test("ambiguous common tags aren't copied into different specifications",()=>{
  const outlines:BankOutline[]= ["1111","2222"].map(id=>({id,label:id,groups:[{id:"g",title:"Section",topics:[{id:"t",title:"Topic",displayNumber:"1"}]}]}));
  const base={year:2025,sitting:"June 2025",codes:["1"]};
  const scopes=buildTopicFrequency(outlines,[
    {...base,id:"first",paperCode:"1111/01"},
    {...base,id:"other",paperCode:"2222/01"},
    {...base,id:"unknown",paperCode:"9999/01"},
  ]);
  assert.deepEqual(scopes.map(s=>s.tiers[0].topics[0].total),[1,1]);
});
