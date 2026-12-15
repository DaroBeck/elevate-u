import { canAccessStaffResources } from "./roles";

export const staffAdminModeCookie = "elevate-staff-admin-view";
export const staffAdminModePath = "/staff/admin-view";

export function isStaffAdminMode(role: unknown, userId: string, selection?: string): boolean {
  return canAccessStaffResources(role) && Boolean(userId) && selection === userId;
}
