import { randomBytes } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { leagueAlias, leaguePeriod, LEAGUE_FOCUS_XP, LEAGUE_RECALL_XP, type LeaguePeriod, type LeagueRank, type LeagueResponse } from "@/lib/studyLeague";

const response=(value:object,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
const unavailable=(reason:"setup"|"sign-in")=>response({available:false,reason} satisfies LeagueResponse);
const enabled=()=>process.env.STUDY_LEAGUE_ENABLED==="1"&&isClerkConfigured&&isDatabaseConfigured;
async function tableReady(tx:Prisma.TransactionClient){
  const [row]=await tx.$queryRaw<{ready:boolean;canopy:boolean}[]>`SELECT to_regclass('"StudyLeagueProfile"') IS NOT NULL AS ready, to_regclass('"CanopyStudyLog"') IS NOT NULL AS canopy`;
  return row;
}
export async function GET(req:Request){
  if(!enabled())return unavailable("setup");
  const userId=(await auth()).userId;
  if(!userId)return unavailable("sign-in");
  const period:LeaguePeriod=new URL(req.url).searchParams.get("period")==="week"?"week":"month";
  const scope=leaguePeriod(Date.now(),period);
  try{return await prisma.$transaction(async tx=>{
    const status=await tableReady(tx);if(!status?.ready)return unavailable("setup");
    const [profile]=await tx.$queryRaw<{alias:string}[]>`SELECT "alias" FROM "StudyLeagueProfile" WHERE "userId"=${userId}`;
    // No viewing or ranking until explicit opt-in; the alias is generated, never a real name.
    if(!profile)return response({available:true,joined:false,rows:[],scope} satisfies LeagueResponse);
    const canopy=status.canopy?Prisma.sql`
      UNION ALL
      SELECT l."userId", (l."completedAt" AT TIME ZONE 'Europe/London')::date AS day, 0::bigint AS correct, sum(l."seconds")::bigint AS seconds
      FROM "CanopyStudyLog" l JOIN "StudyLeagueProfile" p ON p."userId"=l."userId"
      WHERE l."shared" AND l."source"='timer' AND l."completedAt" IS NOT NULL
        AND l."seconds">0 AND l."completedAt">=p."joinedAt" AND l."completedAt"<=now()
        AND (l."completedAt" AT TIME ZONE 'Europe/London')::date>=${scope.start}::date
        AND (l."completedAt" AT TIME ZONE 'Europe/London')::date<${scope.end}::date
      GROUP BY l."userId",day`:Prisma.empty;
    const rows=await tx.$queryRaw<(LeagueRank & {rank:number;xp:number})[]>`WITH measured AS (
      SELECT a."userId", ((a."updatedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/London')::date AS day,
        count(DISTINCT a."questionId")::bigint AS correct, 0::bigint AS seconds
      FROM "MasteryAnswer" a JOIN "StudyLeagueProfile" p ON p."userId"=a."userId"
      WHERE a."correct" AND a."xp"=10 AND (a."updatedAt" AT TIME ZONE 'UTC')>=p."joinedAt" AND (a."updatedAt" AT TIME ZONE 'UTC')<=now()
        AND ((a."updatedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/London')::date>=${scope.start}::date
        AND ((a."updatedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/London')::date<${scope.end}::date
      GROUP BY a."userId",day ${canopy}
    ), days AS (
      SELECT "userId",day,sum(correct) AS correct,sum(seconds) AS seconds FROM measured GROUP BY "userId",day
    ), totals AS (
      SELECT "userId",sum((CASE WHEN correct>=3 THEN ${LEAGUE_RECALL_XP} ELSE 0 END)+(CASE WHEN seconds>=600 THEN ${LEAGUE_FOCUS_XP} ELSE 0 END))::integer AS xp FROM days GROUP BY "userId"
    ), ranked AS (
      SELECT p."alias",p."userId"=${userId} AS you,t.xp,rank() OVER(ORDER BY t.xp DESC)::integer AS rank
      FROM totals t JOIN "StudyLeagueProfile" p ON p."userId"=t."userId" WHERE t.xp>0
    ), leading AS (SELECT "alias",you,xp,rank FROM ranked ORDER BY rank,"alias" LIMIT 20)
    SELECT * FROM leading UNION SELECT "alias",you,xp,rank FROM ranked WHERE you ORDER BY rank,"alias"`;
    const own=rows.find(row=>row.you);
    return response({available:true,joined:true,alias:profile.alias,rows:rows.filter(row=>row.rank<=20).slice(0,20),...(own?{own}:{}),scope} satisfies LeagueResponse);
  });}catch{return unavailable("setup");}
}
export async function POST(req:Request){
  if(!enabled())return unavailable("setup");
  if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return response({error:"Use Study League from ElevateU."},403);
  const userId=(await auth()).userId;
  if(!userId)return unavailable("sign-in");
  let action:unknown;try{const body=await req.text();if(body.length>100)return response({error:"Invalid update."},400);action=JSON.parse(body)?.action;}catch{return response({error:"Invalid update."},400);}
  if(action!=="join"&&action!=="leave")return response({error:"Choose whether to join or leave."},400);
  try{return await prisma.$transaction(async tx=>{
    if(!(await tableReady(tx))?.ready)return unavailable("setup");
    if(action==="leave")await tx.$executeRaw`DELETE FROM "StudyLeagueProfile" WHERE "userId"=${userId}`;
    else await tx.$executeRaw`INSERT INTO "StudyLeagueProfile" ("userId","alias") VALUES (${userId},${leagueAlias(randomBytes(16).toString("hex"))}) ON CONFLICT ("userId") DO NOTHING`;
    return response({saved:true});
  });}catch{return response({error:"Couldn’t save your choice. Please try again later."},503);}
}
