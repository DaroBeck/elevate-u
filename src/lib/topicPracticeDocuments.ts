export type FsmqPracticeMetadata = {
  key:string; title:string; chapter:string; skill?:string; spec:string; exerciseCount:number;
};
export type PracticeKind = "worksheet" | "exam" | "solutions";
export const practiceDocumentLabels = {
  worksheet:"Worksheet", exam:"Exam-style questions", solutions:"Worked solutions",
} as const;
export function isPracticeKind(value: string): value is PracticeKind { return Object.hasOwn(practiceDocumentLabels,value); }
export function practiceDocumentHref(key: string, kind: PracticeKind) {
  return "/api/topic-practice/fsmq/" + encodeURIComponent(key) + "/" + kind;
}
