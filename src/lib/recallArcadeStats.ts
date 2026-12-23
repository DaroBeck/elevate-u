import { arcadeModes,type ArcadeMode } from "./recallArcade";
export type ArcadeRoundResult={id:string;mode:ArcadeMode;at:number;answered:number;correct:number;skipped:number};
export const arcadeStatsKey=(owner:string)=>`elevateu:recall-arcade:v1:${encodeURIComponent(owner)}`;
export type ArcadeStats={rounds:number;answered:number;correct:number;best:Partial<Record<ArcadeMode,number>>;recent:ArcadeRoundResult[]};
export const emptyArcadeStats:ArcadeStats={rounds:0,answered:0,correct:0,best:{},recent:[]};
const safeInt=(value:unknown,max=1_000_000_000):value is number=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<=max;
const mode=(v:unknown):v is ArcadeMode=>arcadeModes.some(item=>item.id===v);
function valid(value:unknown):value is ArcadeRoundResult{
  if(!value||typeof value!=="object")return false;
  const v=value as Partial<ArcadeRoundResult>;
  return typeof v.id==="string"&&/^[\w-]{1,100}$/.test(v.id)&&mode(v.mode)&&safeInt(v.at,253402300799999)&&safeInt(v.answered,12)&&safeInt(v.correct,12)&&v.correct<=v.answered&&safeInt(v.skipped,12)&&v.answered+v.skipped<=12;
}
export function parseArcadeStats(raw:string|null):ArcadeStats{
  if(!raw||raw.length>50_000)return emptyArcadeStats;
  try{
    const data=JSON.parse(raw),rounds=data?.rounds,answered=data?.answered,correct=data?.correct;
    if(!safeInt(rounds)||!safeInt(answered)||!safeInt(correct)||correct>answered)return emptyArcadeStats;
    const best:ArcadeStats["best"]={};for(const item of arcadeModes)if(safeInt(data.best?.[item.id],100))best[item.id]=data.best[item.id];
    const recent:ArcadeRoundResult[]=Array.isArray(data.recent)?data.recent.filter(valid).slice(0,30):[];
    return {rounds,answered,correct,best,recent};
  }catch{return emptyArcadeStats;}
}
export function arcadeRecordRound(stats:ArcadeStats,result:ArcadeRoundResult):ArcadeStats{
  if(!valid(result)||result.answered===0||stats.recent.some(item=>item.id===result.id))return stats;
  const accuracy=Math.round(result.correct/result.answered*100);
  return {...stats,rounds:stats.rounds+1,answered:stats.answered+result.answered,correct:stats.correct+result.correct,best:result.answered>=3?{...stats.best,[result.mode]:Math.max(stats.best[result.mode]??0,accuracy)}:stats.best,recent:[result,...stats.recent].slice(0,30)};
}
