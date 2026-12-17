export type FsmqPracticeMetadata = {
  key:string; title:string; chapter:string; skill?:string; spec:string; exerciseCount:number;
};

export const practiceDocumentLabels = {
  worksheet:"Worksheet",
  "worksheet-solutions":"Worksheet worked solutions",
  exam:"Exam-style questions",
  "exam-solutions":"Exam-style worked solutions",
} as const;

export type PracticeKind = keyof typeof practiceDocumentLabels;
export type PracticeSolutionKind = Extract<PracticeKind, `${string}-solutions`>;
export const practiceDocumentGroups = [
  { questions:"worksheet", solutions:"worksheet-solutions" },
  { questions:"exam", solutions:"exam-solutions" },
] as const;

export function isPracticeKind(value: string): value is PracticeKind {
  return Object.hasOwn(practiceDocumentLabels,value);
}

export function isPracticeSolution(kind: PracticeKind): kind is PracticeSolutionKind {
  return kind === "worksheet-solutions" || kind === "exam-solutions";
}

export function practiceExerciseSet(kind: PracticeKind): "worksheet" | "exam" {
  return kind === "worksheet" || kind === "worksheet-solutions" ? "worksheet" : "exam";
}

export function practiceDocumentHref(key: string, kind: PracticeKind) {
  return "/api/topic-practice/fsmq/" + encodeURIComponent(key) + "/" + kind;
}
