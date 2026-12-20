import type { CourseLesson, CourseResource } from "./course";
import { practiceDocumentHref } from "./topicPracticeDocuments";

const practice = (key:string, name:string):CourseResource[] => [
  {label:name+" worksheet",kind:"pdf",url:practiceDocumentHref(key,"worksheet")},
  {label:name+" worksheet solutions",kind:"pdf",url:practiceDocumentHref(key,"worksheet-solutions")},
  {label:name+" exam-style questions",kind:"pdf",url:practiceDocumentHref(key,"exam")},
  {label:name+" exam-style solutions",kind:"pdf",url:practiceDocumentHref(key,"exam-solutions")},
];

function lesson(chapter:number, number:number, title:string, objectives:string[], resources:CourseResource[]=[]):CourseLesson {
  return {id:`fsmq-c${chapter}-l${number}`,title:`${number} - ${title}`,objectives,resources};
}

export const fsmqLessonsByChapter: Readonly<Record<number,CourseLesson[]|undefined>> = {
  2: [
    lesson(2,1,"Quadratic Equations & Graphs",[
      "Solve quadratic equations by factorising, completing the square and using the quadratic formula.",
      "Use the discriminant b² − 4ac to distinguish two distinct real roots, one repeated real root and no real roots.",
      "Connect roots to x-intercepts and use completed-square form to identify the turning point.",
    ],practice("complete-square-vertex","Completing the square")),
    lesson(2,2,"Polynomial Operations",[
      "Define a polynomial and identify its degree, leading coefficient and other coefficients.",
      "Add, subtract, multiply and divide polynomials.",
      "Divide by a linear expression using long division and use synthetic division where appropriate.",
      "Use the remainder theorem to find the remainder on dividing by x − a; use the factor theorem to test and find linear factors.",
    ],[...practice("polynomial-long-division","Polynomial division"),...practice("factor-theorem","Factor and remainder theorems")]),
  ],
  3: [
    lesson(3,1,"Applications of Equations",[
      "Form and solve linear, quadratic and cubic equations in one unknown from a problem.",
      "Set up and solve simultaneous equations in two unknowns, including one linear and one quadratic equation.",
      "Check whether all solutions make sense in the original context.",
    ],practice("linear-quadratic-simultaneous","Simultaneous equations")),
    lesson(3,2,"Inequalities",[
      "Manipulate inequalities, reversing the inequality when multiplying or dividing by a negative number.",
      "Form and solve linear and quadratic inequalities algebraically and graphically.",
      "Show solution sets on a number line, with open and closed endpoints as appropriate.",
    ],practice("one-variable-signs","One-variable inequalities")),
  ],
  4: [lesson(4,1,"Sequences & Recurrence Relationships",[
    "Use recurrence notation and starting values to define a sequence and calculate successive terms.",
    "Build and interpret recurrence models, such as repeated addition, repeated growth and sequences using two previous terms.",
  ],practice("recurrence-modelling","Recurrence modelling"))],
  5: [
    lesson(5,1,"The Line Joining 2 Points",[
      "Calculate the gradient, distance and midpoint from two points.",
      "Use gradient–intercept, point–gradient and standard forms of a straight-line equation, including the vertical-line case.",
      "Identify parallel and perpendicular lines and find the equation of one passing through a given point.",
    ],[...practice("midpoint-distance-coordinate","Distance and midpoint"),...practice("lines-gradients-equations","Line equations")]),
    lesson(5,2,"Circle Geometry",[
      "Use \\(x^2 + y^2 = r^2\\) for a circle centred at the origin.",
      "Use \\((x-a)^2 + (y-b)^2 = r^2\\) for a circle with centre (a, b) and radius r.",
      "Identify the centre and radius from the equation, rearranging or completing the square where needed.",
    ],practice("circle-centres-radii","Circles")),
  ],
  6: [
    lesson(6,1,"Linear & Polynomial Functions",[
      "Sketch and plot linear functions using the gradient and y-intercept.",
      "Sketch quadratics using their turning point, intercepts and axis of symmetry; relate factors to the shape of a polynomial graph.",
    ],practice("polynomial-graph-features","Polynomial graphs")),
    lesson(6,2,"Trigonometric & Exponential Functions",[
      "Plot and interpret the graphs of sine, cosine and tangent in degrees.",
      "Plot exponential functions and distinguish growth from decay.",
      "Use gradients, intercepts, tangents and normals in coordinate-geometry problems involving equations and inequalities.",
    ],practice("exponential-growth-decay","Exponential graphs")),
  ],
  7: [
    lesson(7,1,"Illustrating Linear Inequalities in 2 Variables",[
      "Draw linear inequalities on the coordinate plane with suitable boundaries and shading.",
      "Express real situations as linear inequalities and identify the points that satisfy them.",
    ],practice("two-variable-inequality-graphs","Inequality graphs")),
    lesson(7,2,"Using Inequalities for Problem Solving",[
      "Translate a word problem into constraints in two variables.",
      "Find the common feasible region and interpret feasible solutions in context, including integer restrictions where needed.",
    ],practice("constraints-feasible-regions","Feasible regions")),
    lesson(7,3,"Linear Programming",[
      "Identify the constraints and the objective function in a two-variable maximisation or minimisation problem.",
      "Draw the feasible region, find its vertices and test them to determine an optimum.",
      "Interpret an optimal solution against the original constraints.",
    ],practice("linear-programming-vertices","Linear programming")),
  ],
  8: [
    lesson(8,1,"Trigonometric Functions & The Unit Circle",[
      "Use the unit circle to define \\(\\sin \\theta\\), \\(\\cos \\theta\\) and \\(\\tan \\theta\\) for angles in degrees, noting where tan θ is undefined.",
      "Sketch and interpret the graphs, periods and signs of sine, cosine and tangent.",
      "Use the CAST diagram or the unit circle to determine the sign of each ratio in all four quadrants.",
    ]),
    lesson(8,2,"Trigonometric Equations and Identities",[
      "Solve simple trigonometric equations over a stated interval, including all permitted solutions.",
      "Use \\(\\tan \\theta = \\frac{\\sin \\theta}{\\cos \\theta}\\) where \\(\\cos \\theta \\ne 0\\).",
      "Use \\(\\sin^2 \\theta + \\cos^2 \\theta = 1\\).",
    ],practice("trig-equations-interval","Trigonometric equations")),
    lesson(8,3,"Trigonometric Rules and Mixed Applications",[
      "Choose and use the sine and cosine rules to calculate missing sides and angles.",
      "Identify the ambiguous sine-rule case and check whether a second triangle is possible.",
    ],[...practice("ambiguous-sine-rule","Ambiguous sine rule"),...practice("cosine-rule-sides-and-angles","Cosine rule")]),
  ],
  9: [
    lesson(9,1,"Applications in Modelling",[
      "Represent a real situation with a diagram and apply Pythagoras’ theorem and trigonometry to the model.",
      "Select an appropriate method and interpret the answer in context.",
    ]),
    lesson(9,2,"Working in Three Dimensions",[
      "Use Pythagoras’ theorem and trigonometry in two- and three-dimensional problems.",
      "Find a suitable right triangle or projection to calculate lengths and angles, including an angle of greatest slope.",
    ],practice("three-dimensional-slope","Three-dimensional slope")),
  ],
  10: [
    lesson(10,1,"Probability Diagrams",[
      "Draw and use tree diagrams, two-way tables and Venn diagrams to represent outcomes and calculate probabilities.",
    ],practice("two-way-tables-outcomes","Two-way tables")),
    lesson(10,2,"Factorials & The Product Rule",[
      "Understand factorial notation, including 0! = 1.",
      "Use the product rule to count outcomes of choices made in stages.",
    ],practice("product-rule-and-factorials","Counting")),
    lesson(10,3,"Permutations and Combinations",[
      "Use \\({}^{n}P_{r}\\) to count ordered selections of r objects from n distinct objects.",
      "Use \\({}^{n}C_{r}\\) to count unordered selections of r objects from n distinct objects.",
      "Decide whether order matters and use the appropriate method in counting and probability problems.",
    ],[...practice("ordered-permutations","Permutations"),...practice("unordered-combinations","Combinations")]),
  ],
  11: [
    lesson(11,1,"Binomial Expansion - Pascal’s Triangle",[
      "Use Pascal’s triangle to identify the coefficients in a binomial expansion with a positive integer power.",
      "Expand binomials, applying the powers to both terms and tracking negative signs.",
    ]),
    lesson(11,2,"Binomial Expansion - nCr Function",[
      "Use \\({}^{n}C_{r}\\) to expand (a + b)ⁿ for positive integer n.",
      "Find a single term or coefficient without writing out the full expansion.",
    ],practice("binomial-coefficients","Binomial terms")),
    lesson(11,3,"The Binomial Distribution",[
      "Recognise a fixed number of independent success/failure trials with a constant success probability.",
      "Find exactly, at most and at least probabilities using the binomial distribution or a complement.",
    ],practice("binomial-at-least","Binomial probability")),
  ],
  12: [
    lesson(12,1,"Properties of the Exponential Function",[
      "Use \\(y = ka^x\\) and its graph for \\(a > 0\\); distinguish growth when a > 1 from decay when 0 < a < 1 in positive models.",
      "Interpret the initial value k and the multiplier a, and solve equations of the form \\(a^x = b\\) for x where the logarithm is defined.",
    ],practice("exponential-growth-decay","Growth and decay")),
    lesson(12,2,"Properties of Logarithms",[
      "Use \\(\\log_{a} x\\) as the inverse of \\(a^x\\) for a > 0, a ≠ 1 and x > 0.",
      "Apply the product, quotient and power laws of logarithms.",
      "Use logarithms to solve for an unknown exponent in growth or decay problems.",
    ]),
    lesson(12,3,"Reduction to Linear Form",[
      "Linearise \\(y = ka^x\\) and \\(y = kx^n\\) using logarithms where the logged terms are positive.",
      "Choose suitable axes and use the gradient and intercept to estimate k and a, or k and n.",
    ],practice("linearise-power-model","Reduction to linear form")),
  ],
  13: [
    lesson(13,1,"Locating & Improving Roots of Equations",[
      "Locate an approximate root using a sign change and continuity; recognise why a sign change across a discontinuity can mislead or why a repeated root can be missed.",
      "Improve a root estimate by interval bisection, decimal search or simple fixed-point iteration.",
      "Use a cobweb or staircase diagram to illustrate convergence or divergence.",
      "Recognise when a numerical method may fail and apply it with suitable checks in context.",
    ],practice("fixed-point-iteration","Fixed-point iteration")),
    lesson(13,2,"Gradients of Tangents & Area Under a Curve",[
      "Estimate a tangent gradient using a central or one-sided chord; refine the estimate and recognise when no unique tangent gradient exists.",
      "Use rectangular strips and the trapezium rule to estimate the area between a curve and the x-axis.",
      "Decide whether an estimate is an overestimate or underestimate and refine it with narrower strips where appropriate.",
    ],practice("trapezium-estimate","Trapezium rule")),
  ],
  14: [
    lesson(14,1,"Differentiation of Polynomials",[
      "Use derivative notation such as \\(\\frac{dy}{dx}\\), \\(f′(x)\\) and dot notation such as ẋ (for a derivative with respect to time).",
      "Interpret \\(\\frac{dy}{dx}\\) as the tangent gradient and the rate of change of y with respect to x.",
      "Find tangent and normal equations, including the normal to a horizontal tangent.",
      "Derive a simple polynomial derivative from first principles as an extension.",
      "Differentiate \\(kx^n\\) and sums of these terms for non-negative integers n.",
    ]),
    lesson(14,2,"Stationary Points",[
      "Find stationary points by setting the first derivative equal to zero.",
      "Classify them using sign changes in the first derivative or the second derivative where decisive.",
      "Use stationary points and other key features to sketch a curve.",
    ],practice("stationary-points","Stationary points")),
  ],
  15: [
    lesson(15,1,"Indefinite and Definite Integration",[
      "Understand integration as the reverse of differentiation.",
      "Integrate \\(kx^n\\) and sums of these terms for non-negative integers n.",
      "Distinguish indefinite integrals (including the constant of integration) from definite integrals; evaluate definite integrals using their bounds.",
    ]),
    lesson(15,2,"Area Between Curves and/or Axes",[
      "Find the area bounded by a curve, two ordinates and the x-axis, splitting at crossings when necessary.",
      "Find the area between two curves by integrating the upper curve minus the lower curve over each interval.",
    ],practice("areas-between-curves","Area between curves")),
  ],
  16: [
    lesson(16,1,"Constant Acceleration (SUVAT)",[
      "Recognise when acceleration is constant and when it is not.",
      "Choose and use a suitable constant-acceleration equation for displacement, initial and final velocity, acceleration and time.",
    ]),
    lesson(16,2,"Variable Acceleration (Calculus)",[
      "Differentiate displacement to find velocity and velocity to find acceleration, and integrate in the reverse direction using initial conditions.",
      "Solve straight-line motion problems with constant or variable acceleration.",
      "Interpret displacement–time and velocity–time graphs: use gradients for velocity or acceleration and the signed area under a velocity–time graph for displacement.",
    ],practice("kinematics-from-displacement","Calculus in kinematics")),
  ],
};
