import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BossTrails } from "../src/components/arcade/BossTrails";
import { arcadePilotCourses,getArcadeQuestions } from "../src/lib/arcadeQuestions";
import { buildSubjectTrails } from "../src/lib/bossTrails";

test("each published pilot has a genuine authored three-difficulty boss",()=>{
  for(const course of arcadePilotCourses){
    const available=buildSubjectTrails(course.path,getArcadeQuestions(course.path));
    assert.ok(available.some(trail=>trail.full),"Missing authored boss for "+course.path);
    for(const trail of available.filter(t=>t.full)){
      assert.deepEqual(new Set(trail.checkpoints.map(checkpoint=>checkpoint.question.difficulty)),new Set([1,2,3]));
      assert.equal(trail.checkpoints.at(-1)?.boss,true);
      assert.equal(trail.checkpoints.at(-1)?.question.difficulty,3);
      assert.ok(trail.checkpoints.every(checkpoint=>getArcadeQuestions(course.path).some(q=>q.id===checkpoint.question.id)));
    }
  }
});
test("real course picker shows authored topic, exact level/board and honest coverage",()=>{
  const subject=arcadePilotCourses.find(c=>c.path==="/gcse/mathematics/aqa")!;
  const html=renderToStaticMarkup(createElement(BossTrails,{owner:"visitor",subjects:[subject]}));
  assert.match(html,/Boss battles &amp; subject trails/);
  assert.match(html,/Mathematics · AQA · GCSE/);
  assert.match(html,/Equations and inequalities/);
  assert.match(html,/Full boss trail/);
  assert.match(html,/Practice only · limited question coverage/);
  assert.match(html,/Begin trail/);
  assert.match(html,/In progress/);
  assert.match(html,/Boss routes/);
  assert.match(html,/Find a topic/);
  assert.match(html,/checkpoints to revisit/);
  assert.match(html,/Only topics with all three authored levels/);
});
