const prefix = "Qualification suggestion: ";
const separator = "\n\nReason: ";

function valid(qualification: string, rationale: string) {
  return qualification.length >= 2 && qualification.length <= 120 &&
    rationale.length >= 3 && rationale.length <= 500;
}

/** Only the course and the reason are collected; catalogue changes are never automatic. */
export function qualificationSuggestionMessage(data: FormData): string | undefined {
  const name = data.get("qualification");
  const reason = data.get("rationale");
  if (typeof name !== "string" || typeof reason !== "string") return;
  const qualification = name.replace(/\s+/g, " ").trim();
  const rationale = reason.trim();
  if (!valid(qualification, rationale)) return;
  return prefix + qualification + separator + rationale;
}

/** Recognize existing output of the dedicated intake, rather than mining general feedback. */
export function parseQualificationSuggestion(message: string) {
  if (!message.startsWith(prefix)) return;
  const split = message.indexOf(separator, prefix.length);
  if (split < 0) return;
  const qualification = message.slice(prefix.length, split);
  const rationale = message.slice(split + separator.length);
  if (qualification !== qualification.replace(/\s+/g, " ").trim() || rationale !== rationale.trim() ||
      !valid(qualification, rationale)) return;
  return { qualification, rationale };
}
