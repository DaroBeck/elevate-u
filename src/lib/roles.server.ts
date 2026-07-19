import { currentUser } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { isStaffRole, type StaffRole } from "@/lib/roles";

// The current signed-in user's staff role, or null if they aren't staff.
// Server-only (reads Clerk's backend), kept separate from the client-safe
// helpers in roles.ts.
export async function getStaffRole(): Promise<StaffRole | null> {
  if (!isClerkConfigured) return null;
  const user = await currentUser();
  const role = user?.publicMetadata?.role;
  return isStaffRole(role) ? role : null;
}
