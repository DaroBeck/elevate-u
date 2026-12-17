import { practiceDocumentHref as worksheet } from "./topicPracticeDocuments";
import type { Course, CourseSubtopic, CourseTopic } from "./course";

export const fsmqFullCourseKey = "level-3/additional-maths/ocr";
export const ocrFsmqSpecificationPdf = "https://www.ocr.org.uk/Images/457916-specification-from-2018-.pdf";

const chapter = (n: number, title: string, objectives: string[]): CourseSubtopic => ({
  id: `fsmq-chapter-${n}`, title: `${n} - ${title}`, objectives, lessons: [],
});
const section = (n: number, title: string, subtopics: CourseSubtopic[]): CourseTopic => ({
  id: `fsmq-section-${n}`, title: `${n} - ${title}`, subtopics,
});

const algebraicManipulation = chapter(1, "Algebraic Manipulation", [
  "Distinguish equations, identities and expressions, and use algebraic notation accurately.",
  "Simplify algebraic fractions and square roots, and solve equations involving algebraic fractions.",
]);
algebraicManipulation.lessons = [
  {
    id: "fsmq-algebraic-fractions", title: "1 - Simplifying Algebraic Fractions",
    description: "Factor first, keep track of values excluded from the original expression, and check any solutions in the original equation.",
    objectives: [
      "Know and use algebraic vocabulary and notation.",
      "Simplify algebraic fractions by factoring and using common denominators.",
      "Solve equations involving algebraic fractions and check that each solution is allowed by the original denominators.",
    ],
    resources: [
      {label: "Lesson slides", kind: "pdf", url: "/api/fsmq-course-preview/slides/algebraic-fractions"},
      {label: "Practice worksheet", kind: "pdf", url: worksheet("simplifying-algebraic-fractions", "worksheet")},
      {label: "Exam-style questions", kind: "pdf", url: worksheet("simplifying-algebraic-fractions", "exam")},
      {label: "Worksheet worked solutions", kind: "pdf", url: worksheet("simplifying-algebraic-fractions", "worksheet-solutions")},
      {label: "Exam-style worked solutions", kind: "pdf", url: worksheet("simplifying-algebraic-fractions", "exam-solutions")},
    ],
  },
  {
    id: "fsmq-surds-and-indices", title: "2 - Surds, Indices & Square Roots",
    description: "Keep answers exact while simplifying powers and radicals. When you square both sides of an equation, check for extra roots.",
    objectives: [
      "Recognise and apply index laws and rules for manipulating surds.",
      "Simplify expressions with indices and square roots, and rationalise denominators where useful.",
      "Solve equations involving algebraic expressions and square roots, and exclude solutions that fail the original equation.",
    ],
    resources: [
      {label: "Lesson slides", kind: "pdf", url: "/api/fsmq-course-preview/slides/surds-and-indices"},
      {label: "Practice worksheet", kind: "pdf", url: worksheet("surds-and-indices", "worksheet")},
      {label: "Exam-style questions", kind: "pdf", url: worksheet("surds-and-indices", "exam")},
      {label: "Worksheet worked solutions", kind: "pdf", url: worksheet("surds-and-indices", "worksheet-solutions")},
      {label: "Exam-style worked solutions", kind: "pdf", url: worksheet("surds-and-indices", "exam-solutions")},
    ],
  },
];

const previewCourse: Course = {
  description: "Welcome to OCR Level 3 FSMQ Additional Maths (6993). This course builds on Higher GCSE Mathematics and gives you a first look at the methods you’ll use in AS and A Level Maths. Start with algebraic manipulation, then work through geometry, trigonometry, counting, numerical techniques and calculus. Use the lesson objectives to check what you should be able to do, then try the worksheet and exam-style questions before opening the worked solutions.",
  topics: [
    section(1, "Algebraic Manipulation", [
      algebraicManipulation,
      chapter(2, "Polynomials & Functions", ["Add, subtract, multiply and divide polynomials.", "Find linear factors using the factor theorem; connect a division remainder to the value of a polynomial.", "Complete the square and interpret quadratic graphs and their roots."]),
      chapter(3, "Equations & Inequalities", ["Form and solve linear, quadratic and cubic equations, plus simultaneous equations in two unknowns.", "Manipulate inequalities and solve linear or quadratic inequalities algebraically and graphically."]),
      chapter(4, "Sequences & Recurrence Relationships", ["Use recurrence notation to define and generate sequences.", "Build and interpret a recurrence model, such as repeated growth."]),
    ]),
    section(2, "Geometry", [
      chapter(5, "Points, Lines & Circles", ["Find distances, midpoints, gradients, line intersections and equations of straight lines.", "Use the gradient conditions for parallel or perpendicular lines.", "Interpret and form a circle equation from its centre and radius."]),
      chapter(6, "Graphs", ["Plot and sketch linear, polynomial, trigonometric and exponential graphs.", "Identify intercepts and turning points where relevant; interpret tangents and normals."]),
      chapter(7, "Linear Inequalities", ["Draw boundaries and shade the correct side for linear inequalities in two variables.", "Translate a situation into constraints and identify its feasible region.", "Construct an objective function and use the feasible region to find a maximum or minimum."]),
    ]),
    section(3, "Trigonometry", [
      chapter(8, "Trigonometric Functions", ["Interpret sine, cosine and tangent for angles in degrees, using graphs and exact values.", "Apply tan θ = sin θ / cos θ and sin² θ + cos² θ = 1.", "Find all solutions of a simple trigonometric equation in the given interval."]),
      chapter(9, "Applications of Trigonometry", ["Choose between right-triangle methods, the sine rule and the cosine rule; handle the ambiguous sine-rule case.", "Find a triangle’s area from two sides and the included angle.", "Apply Pythagoras and trigonometry to two- and three-dimensional problems, including angles between a line and a plane."]),
    ]),
    section(4, "Selections", [
      chapter(10, "Permutations & Combinations", ["Represent outcomes with diagrams or tables and count them using the product rule.", "Recognise when order matters and use permutations or combinations accordingly.", "Apply counting to probability problems and avoid counting the same outcome twice."]),
      chapter(11, "Binomials", ["Expand a binomial raised to a positive integer power and find a specified term or coefficient.", "Use the binomial distribution to calculate probabilities for a fixed number of independent trials with constant success probability."]),
    ]),
    section(5, "Exponentials & Numerical Methods", [
      chapter(12, "Exponentials & Logarithms", ["Sketch and interpret exponential models and use logarithms as inverses of exponentiation.", "Use logarithm laws to solve equations and linearise exponential or power relationships.", "Estimate parameters from straight-line graphs and model growth or decay."]),
      chapter(13, "Numerical Methods", ["Find approximate roots by sign changes or simple iteration, and recognise when a method can fail.", "Estimate a tangent’s gradient with a chord and refine the estimate.", "Use rectangular strips or the trapezium rule to estimate area and assess the likely error."]),
    ]),
    section(6, "Calculus", [
      chapter(14, "Differentiation", ["Differentiate polynomials and interpret the gradient function as a rate of change.", "Find tangent and normal equations, and locate and classify stationary points.", "Sketch curves and solve problems involving rates of change or optimisation."]),
      chapter(15, "Integration", ["Reverse differentiation to find indefinite integrals of polynomials.", "Evaluate definite integrals and distinguish signed integrals from geometric area.", "Find bounded areas, including areas between curves."]),
      chapter(16, "Kinematics", ["Model straight-line motion with the constant-acceleration formulae when applicable.", "Connect displacement, velocity and acceleration by differentiation and integration, including variable acceleration."]),
    ]),
  ],
};

export function isFsmqFullCoursePreview(courseKey: string, vercelEnv = process.env.VERCEL_ENV, nodeEnv = process.env.NODE_ENV) {
  return courseKey === fsmqFullCourseKey && vercelEnv !== "production" &&
    (vercelEnv === "preview" || nodeEnv === "development");
}

export function getFsmqFullCoursePreview(courseKey: string) {
  return isFsmqFullCoursePreview(courseKey) ? previewCourse : undefined;
}

// Import only the user-authored plan and learning objectives. Demo attachment
// routes are deliberately ephemeral and must never be persisted into live data.
export function getFsmqCourseStarter(courseKey: string): Course | undefined {
  if (courseKey !== fsmqFullCourseKey) return;
  return {
    ...previewCourse,
    topics: previewCourse.topics.map(topic => ({...topic, subtopics: topic.subtopics.map(chapter => ({
      ...chapter, lessons: chapter.lessons.map(lesson => ({ ...lesson, resources: [] })),
    }))})),
  };
}
