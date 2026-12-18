// The only bundled past-paper assets. Keep this narrower than a general
// same-origin URL check so the ZIP service never fetches arbitrary routes.
const pathPattern = /^\/past-papers\/ocr-fsmq\/legacy\/june-20(?:0[3-9]|1[0-8])-(?:question-paper|mark-scheme|examiners-report|printed-answer-book)\.pdf$/;
export const legacyFsmqPdfOrigin = "https://elevate-u-one.vercel.app";
export function legacyFsmqPdfPath(value: unknown): string | undefined {
  return typeof value === "string" && pathPattern.test(value) ? value : undefined;
}
