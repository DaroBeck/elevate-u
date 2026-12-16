/** Only the course and the reason are collected; catalogue changes are never automatic. */
export function qualificationSuggestionMessage(data: FormData): string | undefined {
  const name = data.get("qualification");
  const reason = data.get("rationale");
  if (typeof name !== "string" || typeof reason !== "string") return;
  const qualification = name.replace(/\s+/g, " ").trim();
  const rationale = reason.trim();
  if (qualification.length < 2 || qualification.length > 120 || rationale.length < 3 || rationale.length > 500) return;
  return `Qualification suggestion: ${qualification}\n\nReason: ${rationale}`;
}
