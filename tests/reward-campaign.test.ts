import test from "node:test";
import assert from "node:assert/strict";
import {campaignDraftKey,campaignGaps,initialCampaign,parseCampaign,prizeIdeas,reviewChecks} from "../src/lib/rewardCampaign";
test("prize concepts never become live from saved data, even with all checks",()=>{
  const base=initialCampaign("2027-01");
  const review=Object.fromEntries(Object.keys(reviewChecks).map(key=>[key,true]));
  const parsed=parseCampaign(JSON.stringify({...base,status:"published",region:"UK",eligibility:"Reviewed",openAt:"2027-01-01",closeAt:"2027-01-29",delivery:"Agreed",rules:"Free entry rules",checks:review}),"2027-01");
  assert.equal(parsed.status,"draft");assert.equal(campaignGaps(parsed).length,0);assert.ok(prizeIdeas.some(p=>p.id==="gold-year"));
});
test("invalid quantity, unsupported rewards, duplicates and bad calendar dates are rejected",()=>{
  const d=parseCampaign(JSON.stringify({prizes:[{id:"gold-month",quantity:2},{id:"gold-month",quantity:3},{id:"paid-ticket",quantity:1},{id:"tuition",quantity:0}],openAt:"2027-02-31",closeAt:"2027-02-01",month:"wrong"}),"2027-01");
  assert.deepEqual(d.prizes,[{id:"gold-month",quantity:2}]);assert.equal(d.openAt,"");assert.equal(d.month,"2027-01");assert.ok(campaignGaps(d).length);assert.notEqual(campaignDraftKey("student-a"),campaignDraftKey("student-b"));
});
