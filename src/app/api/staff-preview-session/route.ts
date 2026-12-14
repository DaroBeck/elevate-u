import { NextResponse } from "next/server";
import { canopyPreviewIssuer, canopyPreviewOrigins } from "@/lib/canopyPreviewAuthConfig";
import { verifyCanopyPreviewSession } from "@/lib/canopyPreviewAuth";
import { staffInboxPreviewCookie, staffInboxPreviewPath } from "@/lib/staffInboxPreviewConfig";

const result=(value:object,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:Request){
  if(!canopyPreviewIssuer())return result({ok:false},404);
  const origin=req.headers.get("origin")??"";
  if(!canopyPreviewOrigins().includes(origin))return result({ok:false},403);
  const id=await verifyCanopyPreviewSession(req);
  const token=req.headers.get("authorization")?.slice(7);
  if(!id||!token)return result({ok:false},401);
  // This still carries only the Clerk-signed, short-lived session. The
  // inbox independently verifies that session and checks the live staff role.
  const reply=result({ok:true});
  reply.cookies.set(staffInboxPreviewCookie,token,{httpOnly:true,secure:true,sameSite:"strict",maxAge:45,path:staffInboxPreviewPath});
  return reply;
}


export async function DELETE(req:Request){
  if(!canopyPreviewIssuer())return result({ok:false},404);
  if(!canopyPreviewOrigins().includes(req.headers.get("origin")??""))return result({ok:false},403);
  const reply=result({ok:true});
  reply.cookies.set(staffInboxPreviewCookie,"",{httpOnly:true,secure:true,sameSite:"strict",maxAge:0,path:staffInboxPreviewPath});
  return reply;
}
