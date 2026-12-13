import { aeaMathematicsSource, aeaMathematicsSpecification } from "../aeaMathematics";
import type { CourseOverviewVariant } from "./model";

export const aeaMathematicsOverview: CourseOverviewVariant = {
  id: "9811",
  name: "Advanced Extension Award in Mathematics",
  code: "9811",
  summary: "Pearson Edexcel’s Advanced Extension Award is a separate qualification that tests the A Level Mathematics syllabus through more demanding problems.",
  assessments: [{
    id: "paper-1", label: "Paper 1 · Mathematics", code: "9811/01", minutes: 180, marks: 100, weight: "100%",
    summary: "One written exam. Any listed A Level Mathematics content can be assessed. Seven marks are for style and clarity of presentation.",
  }],
  topics: [
    {
      title: "Pure Mathematics", assessedIn: ["paper-1"],
      subtopics: ["Proof", "Algebra and functions", "Coordinate geometry in the (x, y) plane", "Sequences and series", "Trigonometry", "Exponentials and logarithms", "Differentiation", "Integration", "Numerical methods", "Vectors"],
    },
    {
      title: "Statistics", assessedIn: ["paper-1"],
      subtopics: ["Statistical sampling", "Data presentation and interpretation", "Probability", "Statistical distributions", "Statistical hypothesis testing"],
    },
    {
      title: "Mechanics", assessedIn: ["paper-1"],
      subtopics: ["Quantities and units in mechanics", "Kinematics", "Forces and Newton’s laws", "Moments"],
    },
  ],
  requirements: [
    { label: "Exam rules", text: "Answer all questions without a calculator. A formulae and statistical tables booklet is provided." },
    { label: "Options and coursework", text: "There are no optional papers or coursework. The award is graded Distinction, Merit or Unclassified." },
  ],
  sources: [
    { label: "Pearson Edexcel qualification page", href: aeaMathematicsSource },
    { label: "Official AEA Mathematics specification", href: aeaMathematicsSpecification },
  ],
};
