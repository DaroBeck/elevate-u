import assert from "node:assert/strict";
import { test } from "node:test";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import { byTime, byType, countTypes, isMcq, marksOf, mcqMarksFor, newMix, paperComponents, realPaper, enrichBankPaperMetadata, scopePaperRows, paperScopes, paperScopeKey, qualificationFormatOf, groupPaperParts, limitPaperParts, onTopics, completeEligiblePaperGroups, hasPartialSourceQuestions, type PaperScope } from "../src/lib/questionBankPaper";
import type { PastPaper } from "../src/lib/pastPapers";
import { searchTerms, type BankQuestionRef } from "../src/lib/questionBankIndex";

const rows = getIndexedQuestionRefs("a-level", "biology", "ocr-a");

test("components carry the exam's marks and time", () => {
  const parts = paperComponents(rows);
  assert.deepEqual(parts.map(p => [p.code, p.marks, p.minutes]), [
    ["H420/01", 100, 135], ["H420/02", 100, 135], ["H420/03", 70, 90],
  ]);
});

test("the real paper is every part of that sitting, multiple choice first", () => {
  const paper = realPaper(rows, "H420/01", "June 2025");
  assert.equal(marksOf(paper), 100);
  assert.equal(paper[0].ref, "1");
  assert.ok(paper.slice(0, 15).every(isMcq));
});

test("a new mix matches the exam total, with the real paper's multiple choice", () => {
  const pool = rows.filter(q => q.paperCode === "H420/01");
  for (const seed of [1, 2, 3]) {
    const paper = newMix(pool, 100, "both", seed, mcqMarksFor(rows, "H420/01"));
    assert.equal(marksOf(paper), 100);
    assert.equal(marksOf(paper.filter(isMcq)), 15);
    assert.equal(new Set(paper.map(q => q.id)).size, paper.length);
    const firstWritten = paper.findIndex(q => !isMcq(q));
    assert.ok(paper.slice(firstWritten).every(q => !isMcq(q)));
  }
  assert.ok(newMix(pool, 30, "mcq", 4).every(isMcq));
  assert.ok(newMix(pool, 30, "written", 4).every(q => !isMcq(q)));
  assert.notDeepEqual(newMix(pool, 100, "both", 1, 15).map(q => q.id), newMix(pool, 100, "both", 2, 15).map(q => q.id));
});

test("by time fills about a mark per 1.35 minutes; by type takes the counts asked for", () => {
  assert.equal(marksOf(byTime(rows, 45, "both", 9)), 33);
  const counts = { mcq: 3, one: 2, short: 4, medium: 1, long: 2 };
  const picked = byType(rows, counts, 5);
  assert.deepEqual(countTypes(picked), counts);
});

test("quoted search phrases stay together", () => {
  assert.deepEqual(searchTerms('osmosis "active transport"'), ["osmosis", "active transport"]);
});


test("explicit level, tier, era, component, sitting and qualification format never broaden", () => {
  const q = rows[0];
  const base: BankQuestionRef = { ...q, id:"higher", qualLevel:"a-level", tier:"higher", era:"current", qualificationFormat:"linear" };
  const other = [
    {...base, id:"foundation", tier:"foundation"},
    {...base, id:"as", qualLevel:"as-level" as const},
    {...base, id:"legacy", era:"legacy", legacySpec:"old"},
    {...base, id:"modular", qualificationFormat:"modular"},
    {...base, id:"paper2", paperId:"different"},
    {...base, id:"sitting", sitting:"June 2018"},
  ];
  const pool=[base,...other];
  const scope: PaperScope = {subjectPath:"/igcse/biology/edexcel", era:"current", tier:"higher", examLevel:"a-level", paperId:base.paperId, sitting:base.sitting, qualificationFormat:"linear"};
  assert.deepEqual(scopePaperRows(pool,scope).map(x => x.id), ["higher"]);
  assert.equal(paperScopes(pool,scope.subjectPath).length,5);
  assert.equal(scopePaperRows(pool,{...scope, qualificationFormat:"modular"}).length,1);
  assert.deepEqual(newMix(pool,50,"both",1), []);
  assert.deepEqual(byType(pool,{mcq:3,one:2,short:1,medium:1,long:1},1), []);
  assert.deepEqual(paperComponents(pool), []);
  assert.equal(paperScopeKey(base),paperScopeKey(other[4]));
  assert.notEqual(paperScopeKey(base),paperScopeKey(other[0]));
});

test("Pearson IGCSE course format uses qualification codes, never MCQ response style", () => {
  const q = {...rows[0],qualificationFormat:undefined};
  assert.equal(qualificationFormatOf({...q,paperCode:"4BI1/1B"},"/igcse/biology/edexcel"),"linear");
  assert.equal(qualificationFormatOf({...q,paperCode:"4WBI1/01"},"/igcse/biology/edexcel"),"modular");
  assert.equal(qualificationFormatOf({...q,paperCode:"UNKNOWN"},"/igcse/biology/edexcel"),undefined);
});

test("whole source groups remain intact and separate from other papers with the same component and sitting", () => {
  const base = {...rows[0], format:"structured", ref:"1(a)", marks:3, id:"first", questionPdf:"https://example.org/first.pdf"};
  const group = [base,{...base,id:"second",ref:"1(b)",marks:2}];
  const alternate = {...base,id:"other-paper",questionPdf:"https://example.org/other.pdf",marks:1};
  assert.deepEqual(groupPaperParts([...group,alternate],true).map(g=>g.map(q=>q.id)),[["first","second"],["other-paper"]]);
  assert.deepEqual(newMix(group,4,"written",2,0,true),[]);
  assert.equal(marksOf(newMix(group,5,"written",2,0,true)),5);
  assert.deepEqual(limitPaperParts([...group,alternate],1,true),[]);
});

test("published metadata comes from exact source and is not fabricated when absent", () => {
  const q = rows[0];
  const original: PastPaper = {code:q.paperCode,year:q.year,session:q.sitting,group:"Paper 1",title:"Original",questionPaper:q.questionPdf,durationMinutes:135,maxMarks:100};
  const [checked] = enrichBankPaperMetadata([q],[original,{...original,modified:true,maxMarks:999},{...original,legacy:true,maxMarks:888}],"/a-level/biology/ocr-a");
  assert.equal(checked.componentDurationMinutes,135);
  assert.equal(checked.componentMaxMarks,100);
  const [unknown] = enrichBankPaperMetadata([q],[{...original,session:"Different sitting"}],"/a-level/biology/ocr-a");
  assert.equal(unknown.componentDurationMinutes,undefined);
  const incomplete = paperComponents([{...checked,marks:5}])[0];
  assert.equal(incomplete.marks,100);
  assert.equal(incomplete.indexedMarks,5);
  assert.equal(incomplete.minutesSource,"official");
});

test("new A Level Biology banks use only the selected exact component and level", () => {
  const boards = ["aqa","edexcel-a","edexcel-b","ocr-b","wjec","eduqas","edexcel-ial","cambridge"];
  for (const board of boards) {
    const full = getIndexedQuestionRefs("a-level","biology",board);
    const as = getIndexedQuestionRefs("as-level","biology",board);
    assert.ok(full.length && as.length, board);
    const scope: PaperScope = {subjectPath:"/a-level/biology/"+board,era:"current",examLevel:"a-level",tier:"all",paperId:"all",sitting:"all"};
    const scoped=scopePaperRows([...full,...as],scope);
    assert.ok(scoped.length && scoped.every(q=>q.qualLevel==="a-level"&&!q.legacySpec),board);
    const variant=paperScopes(scoped,scope.subjectPath)[0];
    const oneScope=scoped.filter(q=>paperScopeKey(q,scope.subjectPath)===variant.key);
    const component=paperComponents(oneScope)[0];
    assert.ok(component,board);
    const selected=oneScope.filter(q=>q.paperCode===component.code);
    const mix=newMix(selected, Math.min(component.indexedMarks,35),"both",2,mcqMarksFor(selected,component.code));
    assert.ok(mix.length && mix.every(q=>q.paperCode===component.code && q.qualLevel==="a-level" && !q.legacySpec),board);
  }
});


test("whole-topic papers keep all eligible sibling parts, but never widen structural scope or filtered sets", () => {
  const base: BankQuestionRef = {...rows[0], id:"one-a", ref:"1(a)", marks:2, format:"structured", codes:["2.1"], questionPdf:"https://example.org/paper.pdf"};
  const sibling = {...base,id:"one-b",ref:"1(b)",marks:3,codes:["2.2"]};
  const otherPaper = {...base,id:"different",questionPdf:"https://example.org/different.pdf",codes:["2.1"]};
  const topic = {key:"2.2",number:"2.2",title:"Topic",module:"2",moduleTitle:"Module",codes:["2.2"]};
  assert.deepEqual(onTopics([base,sibling,otherPaper],[topic]).map(q=>q.id),["one-b"]);
  assert.deepEqual(onTopics([base,sibling,otherPaper],[topic],true).map(q=>q.id),["one-a","one-b"]);
  // A structural filter (such as school year) may exclude an indexed sibling:
  // whole generation must skip that question, not re-add the excluded part.
  const eligible = completeEligiblePaperGroups([sibling,otherPaper],[base,sibling,otherPaper]);
  assert.deepEqual(eligible.map(q=>q.id),["different"]);
  assert.deepEqual(onTopics(eligible,[topic],true),[]);
  // Filtered/fixed selections must preserve exactly what was requested.
  assert.deepEqual(limitPaperParts([sibling],150,true).map(q=>q.id),["one-b"]);
  assert.equal(hasPartialSourceQuestions([sibling],[base,sibling]),true);
  assert.equal(hasPartialSourceQuestions([base,sibling],[base,sibling,otherPaper]),false);
  const whole = onTopics([base,sibling,otherPaper],[topic],true);
  assert.deepEqual(newMix(whole,3,"written",1,0,true),[]);
  assert.equal(marksOf(newMix(whole,5,"written",1,0,true)),5);
});
