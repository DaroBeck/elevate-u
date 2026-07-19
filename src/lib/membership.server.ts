import { currentUser } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { parseMembershipTier, type MembershipTier } from "@/lib/membership";

// The signed-in user's membership tier (from Clerk public metadata), or "free"
// when signed out / not configured. Set publicMetadata.membership in Clerk.
export async function getMembershipTier(): Promise<MembershipTier> {
  if (!isClerkConfigured) return "free";
  const user = await currentUser();
  return parseMembershipTier(user?.publicMetadata?.membership);
}
