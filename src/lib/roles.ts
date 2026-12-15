// Client-safe role helpers (types, labels, capability checks). The server-only
// lookup of the current user's role lives in roles.server.ts.
//
// Staff roles are stored on the Clerk user's public metadata:
//   publicMetadata.role = "admin" | "editor" | "contributor"
// Set it in the Clerk dashboard (Users → pick a user → Metadata → Public) or
// via the Clerk backend API. Anyone without one of these values is treated as
// a normal (non-staff) user.
export type StaffRole = "admin" | "editor" | "contributor";

export const STAFF_ROLES: readonly StaffRole[] = [
  "admin",
  "editor",
  "contributor",
] as const;

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Admin",
  editor: "Editor",
  contributor: "Contributor",
};

export const ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  admin:
    "Full access — add, edit, publish and delete papers and content, and manage staff.",
  editor: "Add, edit and publish papers and content. Can't delete or manage staff.",
  contributor:
    "Submit papers and content as drafts for an editor or admin to review.",
};

const RANK: Record<StaffRole, number> = {
  contributor: 1,
  editor: 2,
  admin: 3,
};

export function isStaffRole(value: unknown): value is StaffRole {
  return (
    typeof value === "string" &&
    (STAFF_ROLES as readonly string[]).includes(value)
  );
}

// Capabilities each role has. "create" for a contributor means "submit a
// draft"; only editors/admins can "publish" it live. Only admins can delete.
export type Capability =
  | "view"
  | "create"
  | "edit"
  | "publish"
  | "delete"
  | "manageStaff";

const CAPABILITIES: Record<StaffRole, Capability[]> = {
  contributor: ["view", "create"],
  editor: ["view", "create", "edit", "publish"],
  admin: ["view", "create", "edit", "publish", "delete", "manageStaff"],
};

export function can(role: StaffRole | null, capability: Capability): boolean {
  return role != null && CAPABILITIES[role].includes(capability);
}

export function roleAtLeast(role: StaffRole | null, min: StaffRole): boolean {
  return role != null && RANK[role] >= RANK[min];
}

/** Resource reports and coverage are limited to the exact Admin role. */
export function canAccessStaffResources(role: unknown): role is "admin" {
  return role === "admin";
}
