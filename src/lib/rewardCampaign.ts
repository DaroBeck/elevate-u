/** Future reward programmes are immutable drafts until a separate release and
 * terms review. They have no entry, drawing, membership, billing or claim API. */
export const prizeIdeas = [
  {id:"silver-month",title:"Silver membership",subtitle:"1 month",kind:"membership",icon:"🥈",detail:"A one-month membership gift, without automatic renewal or a payment requirement."},
  {id:"gold-month",title:"Gold membership",subtitle:"1 month",kind:"membership",icon:"🥇",detail:"One month of Gold access, with no payment or automatic renewal."},
  {id:"silver-year",title:"Silver membership",subtitle:"12 months",kind:"membership",icon:"🌟",detail:"A year of Silver access as a possible seasonal prize."},
  {id:"gold-year",title:"Gold membership",subtitle:"12 months",kind:"membership",icon:"🏆",detail:"A year of Gold access as a possible special prize."},
  {id:"resource-request",title:"Resource fast-track",subtitle:"1 eligible request",kind:"resource",icon:"📚",detail:"Nominate a missing worksheet, notes topic or exam resource for priority editorial review. Approval and timing depend on feasibility and rights."},
  {id:"tuition",title:"Tuition package",subtitle:"2 sessions",kind:"tuition",icon:"🎓",detail:"Two proposed tuition sessions, subject to teacher availability, safeguarding and age requirements."},
  {id:"study-planner",title:"Personal study clinic",subtitle:"1 session",kind:"tuition",icon:"🗓️",detail:"A possible planning session to help organise revision around school and exams."},
] as const;
export type PrizeId=typeof prizeIdeas[number]["id"];
export type RewardCampaign={status:"draft";month:string;title:string;prizes:{id:PrizeId;quantity:number}[];region:string;eligibility:string;openAt:string;closeAt:string;method:"free-draw"|"reviewed-request";delivery:string;rules:string;checks:Record<ReviewCheck,boolean>};
export const reviewChecks={budget:"Prize cost and availability approved",rules:"Full terms and dates reviewed",safeguarding:"Age, guardian and tutoring safeguards reviewed",privacy:"Data protection and winner notification reviewed",evidence:"Entry verification and fair selection reviewed"} as const;
export type ReviewCheck=keyof typeof reviewChecks;
const keys=Object.keys(reviewChecks) as ReviewCheck[];
const noChecks=()=>Object.fromEntries(keys.map(key=>[key,false])) as RewardCampaign["checks"];
export function initialCampaign(month:string):RewardCampaign{return {status:"draft",month,title:"Monthly study rewards",prizes:[{id:"silver-month",quantity:2},{id:"gold-month",quantity:1},{id:"resource-request",quantity:1}],region:"",eligibility:"",openAt:"",closeAt:"",method:"free-draw",delivery:"",rules:"",checks:noChecks()};}
const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").slice(0,max):"";
const monthValid=(v:unknown)=>typeof v==="string"&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(v);
const validDate=(v:unknown)=>typeof v==="string"&&/^20\d{2}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function parseCampaign(raw:string|null,fallbackMonth:string):RewardCampaign{
  const base=initialCampaign(fallbackMonth);
  try{const v=JSON.parse(raw??"null");if(!v||typeof v!=="object")return base;
    // A saved or imported JSON file cannot make this a live promotion.
    const seen=new Set<string>();const prizes=(Array.isArray(v.prizes)?v.prizes:[]).flatMap((p:unknown)=>{if(!p||typeof p!=="object")return [];const {id,quantity}=p as {id?:unknown;quantity?:unknown};if(typeof id!=="string"||!prizeIdeas.some(item=>item.id===id)||seen.has(id)||typeof quantity!=="number"||!Number.isInteger(quantity)||quantity<1||quantity>50)return [];seen.add(id);return [{id:id as PrizeId,quantity}];});
    return {status:"draft",month:monthValid(v.month)?v.month:base.month,title:clean(v.title,80)||base.title,prizes,region:clean(v.region,200),eligibility:clean(v.eligibility,600),openAt:validDate(v.openAt)?v.openAt:"",closeAt:validDate(v.closeAt)?v.closeAt:"",method:v.method==="reviewed-request"?"reviewed-request":"free-draw",delivery:clean(v.delivery,600),rules:clean(v.rules,3000),checks:Object.fromEntries(keys.map(key=>[key,v.checks?.[key]===true])) as RewardCampaign["checks"]};
  }catch{return base;}
}
export function campaignGaps(c:RewardCampaign){
  const gaps:string[]=[];
  if(!c.prizes.length)gaps.push("Choose at least one prize and its quantity.");
  if(!c.region.trim())gaps.push("Confirm eligible countries or regions.");
  if(!c.eligibility.trim())gaps.push("Specify ages, guardian consent where relevant and eligibility.");
  if(!validDate(c.openAt)||!validDate(c.closeAt)||c.closeAt<=c.openAt)gaps.push("Set a valid opening and closing date.");
  if(!c.delivery.trim())gaps.push("Set prize fulfilment timing and limitations.");
  if(!c.rules.trim())gaps.push("Draft full terms; use no purchase, no paid entries, and no extra odds for XP.");
  for(const key of keys)if(!c.checks[key])gaps.push(reviewChecks[key]);
  return gaps;
}
export function campaignDraftKey(owner:string){return "elevateu:reward-programme-draft:v1:"+encodeURIComponent(owner);}
export const prizeRules=["Free to enter, with no purchase or payment to claim a prize.","One entry per eligible person; XP and membership do not increase the chance of selection.","No public names, school names, personal notes or dates of birth in rankings.","A published set of terms, verified eligibility, safeguarding review and prize availability before opening.","No automatic subscription renewal, billing changes, draw or tuition booking from the website draft."] as const;
