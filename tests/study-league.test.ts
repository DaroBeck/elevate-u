import test from "node:test";
import assert from "node:assert/strict";
import { leagueAlias, leagueAliasPattern, leaguePeriod, leagueDayXP, LEAGUE_MAX_DAY, rankLeague } from "../src/lib/studyLeague";
test("UK calendar month and week are consistent at BST boundary",()=>{
  assert.deepEqual(leaguePeriod(Date.parse("2027-06-30T23:30:00Z"),"month"),{start:"2027-07-01",end:"2027-08-01",today:"2027-07-01"});
  assert.deepEqual(leaguePeriod(Date.parse("2026-12-23T14:00:00Z"),"week"),{start:"2026-12-21",end:"2026-12-28",today:"2026-12-23"});
});
test("daily ranking score caps each verified quest; extra time never produces extra XP",()=>{
  assert.equal(leagueDayXP({day:"2026-12-23",correct:2,seconds:599}),0);
  assert.equal(leagueDayXP({day:"2026-12-23",correct:3,seconds:600}),LEAGUE_MAX_DAY);
  assert.equal(leagueDayXP({day:"2026-12-23",correct:999,seconds:1000000}),LEAGUE_MAX_DAY);
});
test("ties share ranks, anonymous alias is safe and user ID is not exposed",()=>{
  const result=rankLeague([{alias:"Willow",xp:60,you:false},{alias:"Fern",xp:60,you:true},{alias:"Oak",xp:20,you:false},{alias:"zero",xp:0,you:false}]);
  assert.deepEqual(result.map(row=>row.rank),[1,1,3]);assert.equal(result.find(row=>row.you)?.alias,"Fern");
  assert.match(leagueAlias("ab1234567890abcdef"),leagueAliasPattern);assert.throws(()=>leagueAlias("real name"));
});
