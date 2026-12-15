import "server-only";
import { cache } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isClerkConfigured } from "./clerk";
import { canAccessStaffResources, isStaffRole } from "./roles";
import { previewInboxActor, staffInboxPreviewRequest } from "./staffInboxPreviewAuth";
import { isStaffAdminMode, staffAdminModeCookie } from "./staffAdminMode";

export const getStaffActor = cache(async () => {
  if (!isClerkConfigured) return null;
  if (await staffInboxPreviewRequest()) return previewInboxActor();
  const user = await currentUser();
  if (!user) return null;
  const role = user.publicMetadata.role;
  return { id: user.id, firstName: user.firstName, lookupFailed: false,
    role: !user.banned && !user.locked && isStaffRole(role) ? role : null };
});

export const staffAdminModeActive = cache(async () => {
  const actor = await getStaffActor();
  return Boolean(actor && isStaffAdminMode(actor.role, actor.id, (await cookies()).get(staffAdminModeCookie)?.value));
});

export async function requireStaffResourceAdmin(forPage = false) {
  const actor = await getStaffActor();
  if (!actor || !canAccessStaffResources(actor.role)) notFound();
  if (!(await staffAdminModeActive())) {
    if (forPage) redirect("/staff");
    notFound();
  }
  return { userId: actor.id };
}
