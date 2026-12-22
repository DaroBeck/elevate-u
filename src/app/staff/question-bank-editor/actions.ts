"use server";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { parseQuestionCorrection,validateQuestionCorrection } from "@/lib/questionBankCorrection";
import { correctionTopicOptions,resolveBankCorrectionTarget } from "@/lib/questionBankCorrectionLookup";

export async function validateQuestionCorrectionDraft(raw:unknown):Promise<{ok:false;message:string}|{ok:true;json:string;message:string}> {
  await requireStaffResourceAdmin();
  const patch=parseQuestionCorrection(raw);
  if(!patch)return {ok:false,message:"Invalid draft. Reload the question and try again."};
  const question=resolveBankCorrectionTarget(patch.route,patch.id);
  if(!question)return {ok:false,message:"The exact indexed question is unavailable or ambiguous."};
  const options=await correctionTopicOptions(patch.route);
  const result=validateQuestionCorrection(patch.route,question,patch,new Set(options.map(x=>x.code)));
  if(!result.ok)return result;
  return {ok:true,json:JSON.stringify(result.patch,null,2),message:"Validated against the indexed source. Download for review and a repository release. Nothing is live yet."};
}
