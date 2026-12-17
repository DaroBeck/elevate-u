import assert from "node:assert/strict";
import test from "node:test";
import { mergeCourseStudyOptions, noteBrowsingChoice, noteChoiceParams, noteMatchesChoice, noteVariantFromLabel } from "../src/lib/noteVariants";
import { noteIndicesForChoice, parseRevisionTopics } from "../src/lib/revisionNotes";
import { resourceChapters } from "../src/lib/resourceChapters";
import type { SubjectDefaultOptions } from "../src/lib/studySubjectDefaults";

const options:SubjectDefaultOptions={formats:["linear","modular"],tiers:["Foundation","Higher"]};
test("Notes prefer the validated My Subjects choice unless this visit explicitly overrides it",()=>{
  const saved={format:"modular",tier:"Foundation"} as const;
  assert.deepEqual(noteBrowsingChoice(new URLSearchParams(),options,saved),saved);
  assert.deepEqual(noteBrowsingChoice(new URLSearchParams("format=linear&tier=higher"),options,saved),{format:"linear",tier:"Higher"});
  assert.deepEqual(noteBrowsingChoice(new URLSearchParams("format=bad&tier=all"),options,saved),saved);
  assert.deepEqual(noteBrowsingChoice(new URLSearchParams(),options),{format:"linear",tier:"Higher"});
  assert.deepEqual(noteBrowsingChoice(new URLSearchParams("format=modular"),{formats:[],tiers:[]},saved),{format:undefined,tier:undefined});
  assert.equal(noteChoiceParams(new URLSearchParams("tier=Higher&item=old&specCode=4CH1"),"format","modular").toString(),"tier=Higher&format=modular");
  assert.deepEqual(saved,{format:"modular",tier:"Foundation"});
});
test("supported syllabus variants can fill archive gaps without creating a control for an untiered course",()=>{
  assert.deepEqual(mergeCourseStudyOptions({formats:[],tiers:[]},[
    {id:"linear",name:"International GCSE Chemistry (Linear)"},{id:"modular",name:"International GCSE Chemistry (Modular)"},
  ]),{formats:["linear","modular"],tiers:[]});
  assert.deepEqual(mergeCourseStudyOptions({formats:[],tiers:[]},[{id:"history",name:"History"}]),{formats:[],tiers:[]});
  assert.equal(noteMatchesChoice(noteVariantFromLabel({id:"foundation",name:"Foundation tier"}),{tier:"Higher"}),false);
});
test("variant notes keep their original PDF indices and only replace matching shared notes",()=>{
  const notes={topics:parseRevisionTopics([{id:"t",title:"Matter",subtopics:[
    {id:"a",title:"Atoms",html:"shared"},
    {id:"b",title:"Atoms",html:"modular",variant:{format:"modular"}},
    {id:"c",title:"Bonds",html:"also shared"},
    {id:"d",title:"Higher extension",html:"higher",variant:{tier:"Higher"}},
  ]}])};
  assert.deepEqual(noteIndicesForChoice(notes,{format:"modular",tier:"Foundation"}),[1,2]);
  const indices=noteIndicesForChoice(notes,{format:"linear",tier:"Higher"});
  assert.deepEqual(indices,[0,2,3]);
  const sections=resourceChapters([],notes,new Set(indices));
  assert.deepEqual(sections[0].chapters[0].children?.map(x=>x.notesIndex),[0,2,3]);
});
