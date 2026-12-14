import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies,headers } from "next/headers";
import { clerkClient } from "@clerk/nextjs/server";
import { isStaffRole } from "@/lib/roles";
import { canopyPreviewIssuer, canopyPreviewOrigins } from "@/lib/canopyPreviewAuthConfig";
import { verifyCanopyPreviewSession } from "@/lib/canopyPreviewAuth";

import { staffInboxPreviewCookie, staffInboxPreviewPath, staffInboxPreviewHeader } from "./staffInboxPreviewConfig";
export const staffInboxPreviewRequest=cache(async()=>Boolean(canopyPreviewIssuer() && (await headers()).get(staffInboxPreviewHeader)==="1"));

function isVerifiedPreviewOwner(id:string) {
  const expected=process.env.ELEVATE_STAFF_PREVIEW_ADMIN_SHA256??"";
  return /^[a-f0-9]{64}$/.test(expected) && timingSafeEqual(createHash("sha256").update(id).digest(),Buffer.from(expected,"hex"));
}

export const previewInboxActor=cache(async()=>{
  if(!(await staffInboxPreviewRequest()))return null;
  const jar=await cookies();
  const tokens=[jar.get(staffInboxPreviewCookie)?.value, ...jar.getAll().filter(row=>/^__session(?:_[A-Za-z0-9_-]+)?$/.test(row.name)).slice(0,4).map(row=>row.value)];
  const origin=canopyPreviewOrigins()[0];
  for(const token of new Set(tokens)){
    if(!token)continue;
    const req=new Request(origin+staffInboxPreviewPath,{headers:{Authorization:"Bearer "+token}});
    const id=await verifyCanopyPreviewSession(req);
    if(!id)continue;
    try {
      const user=await (await clerkClient()).users.getUser(id);
      const role=user.publicMetadata.role;
      return {id:user.id,firstName:user.firstName,role:!user.banned&&!user.locked&&isStaffRole(role)?role:null,lookupFailed:false};
    } catch {
      // Vercel cannot always reach Clerk's Backend API on this preview.
      // Only an explicitly verified development admin may use the scoped
      // fallback, and only after verification of their short-lived Clerk token.
      if(isVerifiedPreviewOwner(id))return {id,firstName:null,role:"admin" as const,lookupFailed:false};
      return {id,firstName:null,role:null,lookupFailed:true};
    }
  }
  return null;
});
