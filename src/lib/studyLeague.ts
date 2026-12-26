/** Public ranking is separate from browser-only personal XP. Server evidence is
 * limited to the two comparable core quests; no user can upload their own score. */
export type LeaguePeriod = "week" | "month";
export const LEAGUE_FOCUS_XP = 10;
export const LEAGUE_RECALL_XP = 10;
export const LEAGUE_MAX_DAY = LEAGUE_FOCUS_XP + LEAGUE_RECALL_XP;
const ukDate = new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",year:"numeric",month:"2-digit",day:"2-digit"});
export function leaguePeriod(now: number, period: LeaguePeriod) {
  const parts=Object.fromEntries(ukDate.formatToParts(new Date(now)).map(p=>[p.type,p.value]));
  const today=new Date(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day)));
  const start=new Date(today);
  if(period==="month")start.setUTCDate(1);else start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
  const end=new Date(start);
  if(period==="month")end.setUTCMonth(end.getUTCMonth()+1);else end.setUTCDate(end.getUTCDate()+7);
  const iso=(date:Date)=>date.toISOString().slice(0,10);
  return {start:iso(start),end:iso(end),today:iso(today)};
}
export type LeagueDay = { day:string; correct:number; seconds:number };
export function leagueDayXP(row: LeagueDay) {
  return (row.correct>=3?LEAGUE_RECALL_XP:0)+(row.seconds>=600?LEAGUE_FOCUS_XP:0);
}
export type LeagueRank = { alias:string; xp:number; rank:number; you:boolean };
export function rankLeague(rows:readonly {alias:string;xp:number;you:boolean}[]):LeagueRank[] {
  const sorted=rows.filter(r=>Number.isInteger(r.xp)&&r.xp>0).sort((a,b)=>b.xp-a.xp||a.alias.localeCompare(b.alias));
  let rank=0;return sorted.map((r,i)=>{if(i===0||r.xp!==sorted[i-1].xp)rank=i+1;return {...r,rank};});
}
export const leagueAliasPattern=/^(Fern|Willow|Maple|Iris|Moss|Cedar|Linden|Aster|Clover|Birch) [A-F0-9]{8}$/;
export function leagueAlias(randomHex:string) {
  if(!/^[a-f0-9]{16,}$/i.test(randomHex))throw new Error("Invalid alias entropy");
  const words=["Fern","Willow","Maple","Iris","Moss","Cedar","Linden","Aster","Clover","Birch"];
  return words[parseInt(randomHex.slice(0,2),16)%words.length]+" "+randomHex.slice(2,10).toUpperCase();
}
export type LeagueResponse={available:false;reason?:"setup"|"sign-in"}|{available:true;joined:boolean;alias?:string;rows:LeagueRank[];own?:LeagueRank;scope:ReturnType<typeof leaguePeriod>};
