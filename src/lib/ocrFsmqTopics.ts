// OCR 6993 specification §2c, grouped for revision. Both student views use this order.
export const ocrFsmqSpecification = "https://www.ocr.org.uk/Images/457916-specification-from-2018-.pdf";

export const ocrFsmqTopics = [
  { title: "Algebra", topics: [
    { title: "Algebraic manipulation", skills: ["Notation and rearranging expressions", "Algebraic fractions", "Surds and rationalising denominators"] },
    { title: "Polynomials and functions", skills: ["Polynomial operations and division", "Factors and the factor theorem", "Completing the square"] },
    { title: "Equations and inequalities", skills: ["Linear, quadratic and cubic equations", "Simultaneous equations", "Linear and quadratic inequalities in one variable"] },
    { title: "Sequences and recurrence relationships", skills: ["Generating sequences from recurrence rules", "Modelling with recurrence relationships"] },
  ] },
  { title: "Geometry", topics: [
    { title: "Points, lines and circles", skills: ["Distance and midpoint", "Gradient and equations of straight lines", "Circle equations, centres and radii", "Intersections and tangents"] },
    { title: "Graphs", skills: ["Sketching and plotting functions", "Interpreting gradients and intercepts"] },
    { title: "Linear inequalities", skills: ["Sketching inequalities in two variables", "Combining constraints and shading feasible regions", "Linear programming: finding and optimising the objective function"] },
  ] },
  { title: "Trigonometry", topics: [
    { title: "Trigonometric functions", skills: ["Sine, cosine and tangent graphs in degrees", "Trigonometric identities", "Trigonometric equations in a given interval"] },
    { title: "Applications of trigonometry", skills: ["Sine rule and the ambiguous case", "Cosine rule", "Pythagoras and trigonometry in two and three dimensions"] },
  ] },
  { title: "Selections", topics: [
    { title: "Permutations and combinations", skills: ["The product rule and factorials", "Ordered selections and permutations", "Unordered selections and combinations", "Counting with trees, two-way tables and Venn diagrams"] },
    { title: "Binomial expansion and distribution", skills: ["Binomial coefficients and positive integer powers", "Binomial probabilities", "Probability problems involving combined outcomes"] },
  ] },
  { title: "Exponentials and logarithms", topics: [
    { title: "Exponential and logarithmic functions", skills: ["Exponential functions and their graphs", "Logarithms as inverses and the laws of logarithms"] },
    { title: "Linearising relationships", skills: ["Using logarithms to linearise exponential and power models", "Estimating parameters from a straight-line graph"] },
    { title: "Solving equations", skills: ["Solving exponential equations with logarithms", "Modelling exponential growth and decay"] },
  ] },
  { title: "Numerical Methods", topics: [
    { title: "Approximating roots", skills: ["Locating roots by a change of sign", "Fixed-point iteration", "Recognising when a method can fail"] },
    { title: "Estimating gradients", skills: ["Using a chord to estimate a tangent gradient", "Improving a gradient estimate"] },
    { title: "Estimating areas", skills: ["Rectangular strips", "The trapezium rule", "Overestimates, underestimates and refinement"] },
    { title: "Numerical methods in context", skills: ["Estimating velocity from a displacement–time graph", "Interpreting numerical estimates in context"] },
  ] },
  { title: "Calculus", topics: [
    { title: "Differentiation", skills: ["Differentiating polynomials and interpreting rates of change", "Tangents and normals", "Finding and classifying stationary points", "Sketching curves using stationary points", "Finding velocity and acceleration from displacement"] },
    { title: "Integration", skills: ["Antiderivatives and the constant of integration", "Evaluating definite integrals", "Areas under curves and between curves", "Finding velocity and displacement by integration", "Recognising when constant-acceleration formulae apply"] },
  ] },
];
