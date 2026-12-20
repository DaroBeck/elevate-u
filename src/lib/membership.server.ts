import { currentUser } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { membershipFromMetadata, revisionDownloadAccess, type MembershipStatus, type MembershipTier } from "@/lib/membership";

// The signed-in user's membership tier (from Clerk public metadata), or "free"
// when signed out / not configured. Set publicMetadata.membership in Clerk.
export async function getMembershipTier(): Promise<MembershipTier> {
  if (!isClerkConfigured) return "free";
  const user = await currentUser();
  return membershipFromMetadata(user?.publicMetadata).tier;
}

// Tier plus trial state, for features (downloads) that a Gold trial doesn't include.
export async function getMembershipStatus(): Promise<MembershipStatus> {
  if (!isClerkConfigured) return { tier: "free", onTrial: false, seasonPass: false };
  const user = await currentUser();
  return membershipFromMetadata(user?.publicMetadata);
}


// The guest shelf is a convenience, not authorization for original files.
// Authorize against the signed-in, server-maintained subject selections.
export async function getRevisionNotesAccess(coursePath: string) {
  const user = isClerkConfigured ? await currentUser() : null;
  const membership = membershipFromMetadata(user?.publicMetadata);
  return {...membership,download:revisionDownloadAccess(membership,user?.publicMetadata.subjects,coursePath)};
}
