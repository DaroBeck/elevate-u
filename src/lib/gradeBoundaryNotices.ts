import internationalNotices from "./gradeBoundaryNotices/international.json";
import ualNotices from "./gradeBoundaryNotices/ual.json";

type GradeBoundaryNotice = {
  message: string;
  action: { label: string; href: string; external: boolean };
};

const madeForWales = "https://www.wjec.co.uk/home/qualifications-in-development/made-for-wales-wave-1-2/";
const incomingWjec = new Set([
  "core-cymraeg", "cymraeg-language-and-literature", "dance", "digital-media-and-film",
  "english-language-and-literature", "integrated-science-single-award", "mathematics-and-numeracy-double-award",
  "physical-education-and-health", "social-studies", "the-sciences-double-award",
]);
const eduqasSpecifications = new Set(["electronics", "film-studies", "geology", "latin", "sociology"]);

export function getGradeBoundaryNotice(level: string, subject: string, board: string): GradeBoundaryNotice | undefined {
  const ualNotice = (ualNotices as Readonly<Record<string, GradeBoundaryNotice>>)[`${level}/${subject}/${board}`];
  if (ualNotice) return ualNotice;
  const internationalNotice = (internationalNotices as Readonly<Record<string, GradeBoundaryNotice>>)[`${level}/${subject}/${board}`];
  if (internationalNotice) return internationalNotice;
  if (level === "level-3" && subject.startsWith("t-level-")) {
    return {
      message: "The overall T Level grade combines the Core and Occupational Specialism grades. Students must also complete the industry placement. A mark from one exam is not a cutoff for the full T Level.",
      action: { label: "View the Department for Education’s T Level grading table", href: "https://support.tlevels.gov.uk/hc/en-gb/articles/6433328028690-How-grades-are-calculated", external: true },
    };
  }
  if (level === "level-2" && board === "edexcel" && subject === "functional-skills-english") {
    return {
      message: "There is no single overall pass mark. You must pass Reading, Writing, and Speaking, Listening and Communicating separately. The Reading and Writing thresholds vary by test version.",
      action: { label: "View Pearson’s Functional Skills pass-mark guide", href: "https://qualifications.pearson.com/content/dam/pdf/Functional-skills/English/2019/specification-and-sample-assessments/functional-skills-pass-grade-boundaries-0821.pdf", external: true },
    };
  }
  if (level === "level-3" && board === "wjec" && subject === "art-and-design") {
    return {
      message: "The Foundation Diploma is graded against the qualification’s assessment criteria. UCAS tariff points are not grade boundaries.",
      action: { label: "View WJEC’s Foundation Diploma assessment criteria", href: "https://www.wjec.co.uk/media/p3mj3wmj/wjec-foundation-diploma-in-art-spec-from-2017-e.pdf", external: true },
    };
  }
  if (level === "level-3" && board === "wjec" && subject === "extended-project") {
    return {
      message: "A public final-grade table for this WJEC specification hasn’t been verified. Boundaries from another exam board do not apply.",
      action: { label: "Check WJEC’s official grade-boundary archive", href: "https://www.wjec.co.uk/home/administration/results-grade-boundaries-and-prs/grade-boundaries/", external: true },
    };
  }
  if (level === "ib") {
    return {
      message: "Check your detailed IB results or ask your school’s IB coordinator for the boundaries used in your examination session. The detailed results can show your scaled mark and the lower and upper boundaries for your grade.",
      action: { label: "Read the IB’s results and assessment FAQ", href: "https://www.ibo.org/programmes/diploma-programme/assessment-and-exams/getting-results/assessment-faq/", external: true },
    };
  }
  if (level === "ap" && board === "collegeboard") {
    return {
      message: "AP scores run from 1 to 5. The raw-score cutoffs can differ between versions of the same exam. Score distributions tell you how students scored, not what raw mark you need for a score.",
      action: { label: "How College Board sets AP scores", href: "https://apcentral.collegeboard.org/help-center/what-equating-processes-does-ap-use", external: true },
    };
  }
  if ((level === "as-level" || level === "a-level") && board === "wjec" && ["electronics", "film-studies", "geology"].includes(subject)) {
    return {
      message: "This is an Eduqas linear qualification. The WJEC uniform mark scale does not apply.",
      action: { label: "View Eduqas grade boundaries", href: `/${level}/${subject}/eduqas/grade-boundaries`, external: false },
    };
  }
  if ((level === "as-level" || level === "a-level") && board === "edexcel-ial" && subject === "computer-science") {
    return {
      message: "The first Pearson International Computer Science exams are in June 2027. No qualification grade boundaries are available yet.",
      action: { label: "Check Pearson’s official grade boundaries", href: "https://qualifications.pearson.com/en/support/support-topics/results-certification/grade-boundaries.html", external: true },
    };
  }
  if (level !== "gcse" || board !== "wjec") return undefined;
  if (eduqasSpecifications.has(subject)) {
    return {
      message: "This specification is an Eduqas qualification. Use the Eduqas boundaries for this course.",
      action: { label: "View Eduqas grade boundaries", href: `/gcse/${subject}/eduqas/grade-boundaries`, external: false },
    };
  }
  if (incomingWjec.has(subject)) {
    return {
      message: subject === "mathematics-and-numeracy-double-award"
        ? "The first award series is November 2026. WJEC has not yet published the qualification grade boundaries for that series."
        : "No qualification grade boundaries are available yet for this Made-for-Wales specification. Unit or sample marks are not the final qualification boundaries.",
      action: { label: "Check WJEC’s qualification information", href: madeForWales, external: true },
    };
  }
  return undefined;
}
