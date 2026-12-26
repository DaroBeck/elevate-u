import test from "node:test";
import assert from "node:assert/strict";
import {arcadePilotCourses,getArcadeQuestions,isArcadeCourse} from "../src/lib/arcadeQuestions";
import {foundationMaths,advancedMaths,foundationBiology,advancedBiology,foundationChemistry,advancedChemistry,foundationPhysics,advancedPhysics} from "../src/lib/arcadeQuestionPacks";
const packs=[...foundationMaths,...advancedMaths,...foundationBiology,...advancedBiology,...foundationChemistry,...advancedChemistry,...foundationPhysics,...advancedPhysics];
test("original curated packs have three progressively staged questions with distinct choices and explicit explanations",()=>{
  assert.ok(packs.length>=20);
  for(const pack of packs){assert.equal(pack.questions.length,3,pack.id);for(const [prompt,correct,distractors,explanation,method] of pack.questions){assert.ok(prompt&&correct&&explanation);assert.equal(new Set([correct,...distractors].map(s=>s.trim().toLowerCase())).size,4);if(method){assert.equal(new Set([method[1],...method[2]].map(s=>s.toLowerCase())).size,4);assert.ok(method[3]);}}}
});
test("all advertised starter courses are valid exact course routes and have a complete trail",()=>{
  for(const course of arcadePilotCourses){assert.ok(isArcadeCourse(course.path),course.path);const questions=getArcadeQuestions(course.path);assert.ok(questions.length>=6);assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);const topics=[...new Set(questions.map(q=>q.topic))];assert.ok(topics.some(topic=>[1,2,3].every(difficulty=>questions.some(q=>q.topic===topic&&q.difficulty===difficulty))));for(const q of questions){assert.ok(q.id.startsWith(course.path.slice(1).replaceAll("/","-")));assert.equal(q.choices.length,4);assert.ok(q.choices[q.correctIndex]);if(q.method)assert.ok(q.method.choices[q.method.correctIndex]);}}
});
test("method-first maths includes actual correct intermediate operations and worked answers",()=>{
  const qs=getArcadeQuestions("/gcse/mathematics/aqa").filter(q=>q.topic==="Equations and inequalities");assert.equal(qs.length,3);assert.ok(qs.every(q=>q.method));assert.equal(qs[0].choices[qs[0].correctIndex],"x = 5");assert.equal(qs[2].choices[qs[2].correctIndex],"x = 6");assert.equal(qs[2].method!.choices[qs[2].method!.correctIndex],"5x − 13");
  const advanced=getArcadeQuestions("/a-level/mathematics/ocr-b").filter(q=>q.topic==="Integration");assert.equal(advanced[2].choices[advanced[2].correctIndex],"16/3");assert.equal(advanced[2].method!.choices[advanced[2].method!.correctIndex],"[4x − x³/3]₀²");
});
test("same course yields stable question ids and choices; unlisted routes get no generated questions",()=>{
  const a=getArcadeQuestions("/gcse/biology/aqa"),b=getArcadeQuestions("/gcse/biology/aqa");assert.deepEqual(a,b);assert.notDeepEqual(a.map(q=>q.id),getArcadeQuestions("/gcse/biology/edexcel").map(q=>q.id));assert.deepEqual(getArcadeQuestions("/gcse/biology/made-up"),[]);assert.deepEqual(getArcadeQuestions("/not-a-course/biology/aqa"),[]);
});
