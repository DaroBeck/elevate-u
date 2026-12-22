/** Prepare a reviewed correction for a normal repository release. No network,
 * DB write, or Git push. Dry-run unless --write is explicit. */
import { readFileSync,writeFileSync,renameSync,statSync } from "node:fs";
import { parseQuestionCorrection,validateQuestionCorrection,type QuestionCorrection } from "../../src/lib/questionBankCorrection";
import { correctionTopicOptions,resolveBankCorrectionTarget } from "../../src/lib/questionBankCorrectionLookup";
const destination="src/lib/questionBankData/published-corrections.json";
async function main(){
  const args=process.argv.slice(2),files=args.filter(arg=>arg!=="--write");
  if(files.length!==1||args.some(arg=>arg.startsWith("--")&&arg!=="--write"))throw new Error("Usage: node --import tsx scripts/question-bank/apply-correction.ts correction.json [--write]");
  if(statSync(files[0]).size>150_000)throw new Error("Correction package too large.");
  const draft=parseQuestionCorrection(JSON.parse(readFileSync(files[0],"utf8")));
  if(!draft)throw new Error("Invalid correction package.");
  const target=resolveBankCorrectionTarget(draft.route,draft.id);
  if(!target)throw new Error("Indexed source not found uniquely.");
  const topics=await correctionTopicOptions(draft.route);
  const result=validateQuestionCorrection(draft.route,target,draft,new Set(topics.map(option=>option.code)));
  if(!result.ok)throw new Error(result.message);
  console.log(JSON.stringify({route:draft.route,id:draft.id,reason:draft.reason,before:draft.before,after:draft.changes},null,2));
  if(!args.includes("--write")){console.log("Dry run passed. Inspect before/after, then use --write to stage for a normal reviewed deployment.");return;}
  const payload=JSON.parse(readFileSync(destination,"utf8")) as Record<string,QuestionCorrection[]>;
  (payload[draft.route]??=[]).push(result.patch);
  // No deployment happens here; version-control review is the publication barrier.
  const temp=destination+".tmp";
  writeFileSync(temp,JSON.stringify(payload,null,2)+"\n",{flag:"wx"});renameSync(temp,destination);
  console.log("Correction staged in "+destination+". Review the git diff and run the Question Bank quality checker before committing. No live changes made.");
}
main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
