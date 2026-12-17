import { noteChapterMap, parseNoteNavigation } from "../src/lib/revisionNoteNavigation";
import assert from "node:assert/strict";
import test from "node:test";
import { canDownloadNotes } from "../src/lib/membership";
import { noteAssetAllowed, noteAssetNumber, parseNoteBundle } from "../src/lib/revisionNoteAssets";
import { canReadNote, revisionReaderData, type RevisionNotes } from "../src/lib/revisionNotes";
import { activeResourceChapter, documentResourceChapters, resourceChapters } from "../src/lib/resourceChapters";
import { buildBankOutline } from "../src/lib/questionBank";
import { getCourseOverview } from "../src/lib/courseOverview";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";
import { getSpecificationDocs } from "../src/lib/specifications";

const bundle = {id:"df1561b0-ccda-444e-a067-3af257115285",pages:2};
const notes: RevisionNotes = {topics:[{id:"c",title:"Cell biology",subtopics:[
  {id:"a",title:"Cell structure",html:"First page",bundle},
  {id:"b",title:"Cell division",html:"Members only",pdfUrl:"https://example.com/secret-original.pdf",bundle},
]}]};

test("revision preview access and original download checks are independent", () => {
  assert.equal(noteAssetAllowed("p2",2,true,false),true);
  assert.equal(noteAssetAllowed("p2",2,false,false),false);
  assert.equal(noteAssetAllowed("download",2,true,canDownloadNotes("novice")),false);
  assert.equal(noteAssetAllowed("download",2,true,canDownloadNotes("master",true)),false);
  assert.equal(noteAssetAllowed("download",2,true,canDownloadNotes("master")),true);
  for (const key of ["p0","p01","p3","p-1","../download","original.pdf"]) assert.equal(noteAssetNumber(key,2),null);
  assert.equal(parseNoteBundle({id:"../../foreign",pages:2}),undefined);
  assert.equal(parseNoteBundle({...bundle,pages:1000}),undefined);
});

test("page props never contain original note URLs or object keys and omit locked bodies", () => {
  const data = revisionReaderData(notes, "free");
  assert.deepEqual(data.map(({pages,html})=>({pages,html})),[{pages:2,html:"First page"},{pages:0,html:""}]);
  assert.doesNotMatch(JSON.stringify(data),/secret-original|df1561b0|Members only/);
});

test("the outline keeps nested syllabus chapters, maps an exact notes title and retains unmatched authored lessons", async () => {
  const chapters=resourceChapters([{id:"path",label:"Test",groups:[
    {id:"cb",title:"Cell biology",topics:[{id:"1",title:"Cell structure",children:[{id:"detail",title:"Cell size"}]}]},
  ]}],notes);
  const top = chapters[0].chapters[0];
  assert.equal(top.children?.[0].children?.[0].title,"Cell size");
  assert.equal(activeResourceChapter(chapters,undefined,0)?.title,"Cell structure");
  assert.equal(activeResourceChapter(chapters,undefined,1)?.title,"Cell division");
  assert.equal(chapters[1].label,"Additional notes");
  const actual=resourceChapters(buildBankOutline(getCourseOverview("gcse","biology","aqa"),"gcse","biology","aqa",await getBankSpecificationDetails("gcse","biology","aqa")));
  const cells = actual[0]?.chapters.find(x=>/cell biology/i.test(x.title));
  assert.equal(cells?.number,"1.0");
  assert.equal(cells?.children?.[0].number,"1.1");
});

test("the WJEC legacy Numeracy route has the direct PDF, and either unit can test each topic", () => {
  assert.ok(getSpecificationDocs("gcse","mathematics-numeracy","wjec").some(d => d.url.includes("4wjg3krk") && d.url.endsWith(".pdf")));
  const courses = getCourseOverview("gcse","mathematics-numeracy","wjec");
  assert.equal(courses?.length,3);
  for (const variant of courses ?? []) for (const topic of variant.topics ?? []) assert.deepEqual(topic.assessedIn,["u1","u2"]);
});

test("full course PDF is not the free taster and its cover and contents are not topics", () => {
  const chapters=noteChapterMap("1 | Front cover\n2 | Contents\n3 | Cells\n  4 | Membranes\n61 | Bad page",57);
  assert.deepEqual(chapters,[{title:"Cells",page:3,depth:0},{title:"Membranes",page:4,depth:1}]);
  const outline=documentResourceChapters(chapters,0);
  assert.equal(outline[0].chapters[0].documentPage,3);
  assert.equal(outline[0].chapters[0].children?.[0].documentPage,4);
  const full = {id:"full",title:"Full notes",html:"Locked notes",bundle:{...bundle,pages:57,courseReader:true as const,navigation:{pages:[],chapters}}};
  const authored = {topics:[{id:"course",title:"Course",subtopics:[full]}]};
  assert.equal(canReadNote(full,0,"free"),false);
  assert.equal(revisionReaderData(authored,"free")[0].navigation,undefined);
  assert.equal(revisionReaderData(authored,"free")[0].html,"");
  assert.equal(revisionReaderData(authored,"novice")[0].pages,57);
  assert.deepEqual(resourceChapters([],authored),[]);
});

test("only valid in-document link bounds and destinations survive saved metadata", () => {
  const valid={to:2,box:[0.1,0.2,0.3,0.4]};
  const data=parseNoteNavigation({pages:[{ratio:1.6,links:[valid,
    {to:3,box:[0,0,1,1]}, {to:1,box:[0.9,0.1,0.2,0.1]}, {to:1,box:[0,0,0,0]},
    {to:"javascript:alert(1)",box:[0,0,1,1]},
  ]}],chapters:[{title:"Table of contents",page:1,depth:0},{title:"First topic",page:2,depth:0}]},2);
  assert.deepEqual(data,{pages:[{ratio:1.6,links:[valid]}],chapters:[{title:"First topic",page:2,depth:0}]});
});
