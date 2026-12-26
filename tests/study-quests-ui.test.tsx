import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StudyQuests } from "../src/components/hub/StudyQuests";

const now=+new Date("2026-12-23T12:00:00");
test("My Desk quest page exposes level progression, all four periods, spotlight selection and connected destinations",()=>{
  const html=renderToStaticMarkup(createElement(StudyQuests,{owner:"visitor",rows:[],entries:[],mistakes:[],now}));
  assert.match(html,/Quests &amp; collections/);
  assert.match(html,/XP to next level/);
  assert.match(html,/Lifetime XP/);
  assert.match(html,/Season/);
  assert.match(html,/aria-label="Month quests completed"/);
  assert.match(html,/Personal spotlight/);
  assert.match(html,/Quest style/);
  assert.match(html,/Exam prep/);
  assert.match(html,/leaderboard\?board=study/);
  assert.match(html,/hub\?view=rewards/);
  assert.match(html,/Rest days never cost you XP or gifts/);
  assert.match(html,/Personal XP and gifts are saved in this browser/);
});
test("compact My Desk card links to full Quests page and exposes level progress",()=>{
  const html=renderToStaticMarkup(createElement(StudyQuests,{owner:"visitor",rows:[],entries:[],mistakes:[],now,compact:true}));
  assert.match(html,/Level 1/);
  assert.match(html,/XP to next level/);
  assert.match(html,/hub\?view=quests/);
  assert.match(html,/6 today/);
});
