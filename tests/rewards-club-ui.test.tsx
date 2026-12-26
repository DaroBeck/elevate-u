import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RewardsClub } from "../src/components/rewards/RewardsClub";
import { StudyLeaguePanel } from "../src/components/rewards/StudyLeaguePanel";
const now=Date.parse("2026-12-23T14:00:00Z");
test("production rewards club never advertises a draft prize or entry",()=>{
  const markup=renderToStaticMarkup(createElement(RewardsClub,{now,preview:false}));
  assert.match(markup,/Rewards club/);assert.match(markup,/Not open/);assert.match(markup,/no entries, eligible winners or prize claims open/);
  assert.doesNotMatch(markup,/Gold membership|Add to wish list|Enter competition/);
  assert.match(markup,/leaderboard\?board=study/);
});
test("preview showcases prize concepts clearly separated from entries and billing",()=>{
  const markup=renderToStaticMarkup(createElement(RewardsClub,{now,preview:true}));
  assert.match(markup,/Concept preview/);assert.match(markup,/Gold membership/);assert.match(markup,/12 months/);assert.match(markup,/Tuition package/);assert.match(markup,/Resource fast-track/);assert.match(markup,/illustration only/);assert.doesNotMatch(markup,/Enter competition|Claim prize/);
});
test("league shows capped server-verified quests, not invented real rankings",()=>{
  const markup=renderToStaticMarkup(createElement(StudyLeaguePanel,{now,preview:true}));
  assert.match(markup,/Study World XP/);assert.match(markup,/Maximum 20 league XP per UK calendar day/);assert.match(markup,/never trusts edited browser totals/);assert.match(markup,/sample ranking/);assert.doesNotMatch(markup,/Fern A4D17B82/);
});
