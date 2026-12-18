import type { Metadata } from "next";
import { getIndexedQuestionRefs } from "@/lib/questionBankIndexed";
import { GuidedMistakeReview } from "@/components/study/GuidedMistakeReview";

export const metadata: Metadata = { title: "Five-minute Mistake Bank review | ElevateU" };

export default function MistakeReviewPage() {
  const questions = getIndexedQuestionRefs("gcse", "biology", "aqa")
    .filter(q => q.images?.question.length && (q.images?.scheme.length || q.schemePdf))
    .map(({ id, ref, marks, sitting, paperCode, images, questionPdf, schemePdf }) => ({ id, ref, marks, sitting, paperCode, images, questionPdf, schemePdf }));
  return <GuidedMistakeReview questions={questions} />;
}
