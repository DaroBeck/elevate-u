import { docFields, reportStates } from "./resourceInbox";

export const resourceChangesPath = "/staff/resource-changes";
export const changeFileFilters = [...docFields, ["attachments", "Inserts and other attachments"]] as const;
export const recentResourceLimit = 30;

export function changeFileFilter(input: unknown) {
  if (input === "attachments") return { startsWith: "extra-" };
  return docFields.find(([field]) => field === input)?.[0];
}

export function changeFileLabel(field: string) {
  return docFields.find(([id]) => field === id)?.[1] ?? "Paper attachment";
}

export function changeReportStatus(input: unknown) {
  return reportStates.find(([value]) => value === input);
}
