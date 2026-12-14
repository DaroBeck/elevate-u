import type { BankSpecDetails, BankSpecNode } from "./questionBank";

type Branches = Record<string, string>;

// Short learner-facing slices of the named OCR H645 specification outcomes.
// Kept under their actual papers (sections 2c–2k), not textbook chapters.
const core: Branches = {
  "proof": "Direct proof and counterexamples|Induction for sequences, series and matrices|Induction for divisibility|Proof by contradiction",
  "complex numbers": "Arithmetic and conjugates|Modulus, argument and Argand diagrams|Complex roots of real polynomials|Loci and regions|De Moivre’s theorem and trigonometry|Roots of unity",
  "matrices and transformations": "Matrix arithmetic|Linear transformations and invariant sets|Composition of transformations|Determinants and inverse matrices|Solving equations and interpreting intersecting planes",
  "vectors and 3 d space": "Scalar product and angles|Equations of planes|Equations of lines in three dimensions|Intersections and distances|Vector products",
  "algebra": "Roots and coefficients of polynomials|Transformations of polynomial roots",
  "series": "Standard sums|Method of differences|Partial fractions in sums|Maclaurin expansions",
  "calculus": "Derivatives and integrals involving inverse trigonometric functions|Improper integrals|Volumes of revolution|Mean value of a function",
  "polar coordinates": "Coordinates and conversion|Sketching polar curves|Areas in polar coordinates|Tangents to polar curves",
  "hyperbolic functions": "Definitions and identities|Inverse hyperbolic functions|Differentiation and integration",
  "differential equations": "First-order equations and integrating factors|Second-order equations with constant coefficients|Modelling oscillations and damping|Coupled differential equations",
};
const asCore: Branches = {
  "proof": "Direct proof and counterexamples|Induction for sequences, series and matrices",
  "complex numbers": "Arithmetic and conjugates|Modulus, argument and Argand diagrams|Complex roots of real polynomials|Loci and regions",
  "matrices and transformations": "Matrix arithmetic|Linear transformations and invariant sets|Composition of transformations|Determinants and inverse matrices|Solving systems of equations",
  "vectors and 3 d space": "Scalar product and angles|Equations of planes|Intersections of planes",
  "algebra": core.algebra,
  "series": "Standard sums|Method of differences",
};
const mechanics: Branches = {
  "dimensional analysis": "Dimensions and units|Testing dimensional consistency|Building a model using dimensions",
  "forces": "Resolving forces and force diagrams|Friction and limiting equilibrium|Moments and equilibrium of rigid bodies",
  "work energy and power": "Work done by a force|Kinetic and potential energy|Conservation of energy|Power",
  "momentum and impulse": "Impulse and conservation of momentum|Direct collisions and restitution|Repeated impacts and energy loss",
  "centre of mass": "Systems of particles and composite shapes|Suspension and toppling",
};
const statistics: Branches = {
  "sampling": "Populations and samples|Sampling methods and bias",
  "discrete random variables": "Probability functions, expectation and variance|Geometric and Poisson models|Sums of independent variables",
  "bivariate data": "Pearson and Spearman correlation|Testing for association|Regression lines and residuals",
  "chi squared tests": "Goodness of fit|Contingency tables and independence|Degrees of freedom and combining groups",
};
const algorithms: Branches = {
  "algorithms": "Tracing algorithms|Algorithm efficiency|Sorting and packing",
  "networks": "Graphs and network terminology|Minimum spanning trees|Shortest paths|Activity networks and critical paths|Network flows",
  "linear programming": "Variables, constraints and objectives|Graphical optimisation|The simplex method|Matching, allocation and transportation models",
};
const numerical: Branches = {
  "use of technology": "Iteration using technology|Spreadsheet formulas and calculations",
  "errors": "Absolute and relative errors|Rounding errors|Error propagation",
  "solution of equations": "Bracketing roots|Fixed-point iteration and convergence|Newton–Raphson iteration",
  "numerical differentiation": "Finite-difference estimates|Choosing a step size and controlling error",
  "numerical integration": "Trapezium rule|Midpoint and Simpson’s rules|Comparing numerical estimates",
  "approximation to functions": "Polynomial approximations|Interpolation|Accuracy of approximations",
};
const fullMei: Record<string, Branches> = {
  "core pure": core,
  "mechanics major": {
    ...mechanics,
    "momentum and impulse": mechanics["momentum and impulse"] + "|Oblique collisions",
    "centre of mass": mechanics["centre of mass"] + "|Centres of mass using integration",
    "circular motion": "Centripetal acceleration and force|Horizontal circles|Vertical circles",
    "hooke s law": "Elastic strings and springs|Elastic potential energy",
    "vectors and variable forces": "Vector motion and variable acceleration|Work with a variable force|Simple harmonic motion|Projectile motion",
  },
  "statistics major": {
    ...statistics,
    "continuous random variables": "Density and distribution functions|Mean and variance|Continuous uniform and exponential distributions",
    "inference": "Sampling distributions and the central limit theorem|Confidence intervals|Tests for means and the t-distribution|Non-parametric tests",
    "simulation": "Generating random outcomes|Estimating probabilities through simulation",
  },
  "mechanics minor": mechanics,
  "statistics minor": statistics,
  "modelling with algorithms": algorithms,
  "numerical methods": numerical,
  "extra pure": {
    "recurrence relations": "First-order recurrences|Second-order recurrences",
    "groups": "Operations and Cayley tables|Subgroups and cyclic groups|Isomorphisms and Lagrange’s theorem",
    "matrices": "Eigenvalues and eigenvectors|Diagonalising a matrix",
    "multivariable calculus": "Surfaces and contour plots|Partial derivatives|Stationary points of a function of two variables",
  },
  "further pure with technology": {
    "investigation of curves": "Families of curves|Exploring curves with graphing or algebra software",
    "exploring differential equations": "Numerical solutions|Investigating solution behaviour and accuracy",
    "number theory": "Divisibility and modular arithmetic|Algorithms for number-theory problems",
  },
};
const asMei: Record<string, Branches> = {
  "core pure": asCore, "mechanics a": mechanics, "statistics a": statistics,
  "modelling with algorithms": algorithms, "numerical methods": numerical,
};

function branchNodes(branches: Branches): BankSpecNode[] {
  return Object.entries(branches).map(([matchTitle, children]) => ({
    title: matchTitle, matchTitle, refineOnly: true, children: leaves(children),
  }));
}

function leaves(titles: string): BankSpecNode[] {
  return titles.split("|").map(title => ({ title }));
}

export function meiQuestionBankDetails(level: string, subject: string, board: string): BankSpecDetails {
  if (subject !== "further-mathematics" || board !== "ocr-b" || !["a-level", "as-level"].includes(level)) return {};
  const as = level === "as-level";
  const papers = as ? asMei : fullMei;
  const id = as ? "h635" : "h645";
  const source = as
    ? "https://www.ocr.org.uk/Images/308764-specification-accredited-as-level-gce-further-mathematics-b-mei-h635.pdf"
    : "https://www.ocr.org.uk/Images/308768-specification-accredited-a-level-gce-further-mathematics-b-mei-h645.pdf";
  const topics = Object.fromEntries(Object.entries(papers).map(([paper, branches]) => [
    paper, branchNodes(branches),
  ]));
  return { [id]: { source, topics } };
}

// Pearson keeps separate option papers even where their subject areas overlap.
// Headings follow the 8FM0 or 9FM0 specification for each, not one common list.
const pearsonFullOptions: Branches = {
  "further pure mathematics 1": "Trigonometric t-formulae|Further calculus and Taylor series|Further differential equations|Coordinate systems and conics|Vector products|Numerical methods|Inequalities",
  "further pure mathematics 2": "Groups|Further calculus|Matrix eigenvalues and eigenvectors|Further complex numbers|Number theory|Further sequences and series",
  "further statistics 1": "Discrete probability distributions|Poisson and binomial distributions|Geometric and negative binomial distributions|Hypothesis testing|Central limit theorem|Chi-squared tests|Probability generating functions|Quality of tests",
  "further statistics 2": "Linear regression|Continuous distributions|Correlation|Combinations of random variables|Estimation and confidence intervals|Further hypothesis tests",
  "further mechanics 1": "Momentum and impulse|Work, energy and power|Elastic strings, springs and energy|Collisions in one dimension|Collisions in two dimensions",
  "further mechanics 2": "Circular motion|Centres of mass of plane figures|Further centres of mass|Further dynamics|Further kinematics",
  "decision mathematics 1": "Algorithms and graph theory|Minimum spanning trees and shortest paths|Route inspection|Critical path analysis|Linear programming",
  "decision mathematics 2": "Transportation problems|Allocation|Network flows|Dynamic programming|Game theory|Recurrence relations|Decision analysis",
};
const pearsonAsOptions: Branches = {
  "further pure mathematics 1": "Trigonometric t-formulae|Coordinate systems|Further vectors|Numerical methods|Inequalities",
  "further pure mathematics 2": "Groups|Further matrix algebra|Further complex numbers|Number theory|Further sequences and series",
  "further statistics 1": "Discrete probability distributions|Poisson and binomial distributions|Chi-squared tests",
  "further statistics 2": "Linear regression|Continuous probability distributions|Correlation",
  "further mechanics 1": "Momentum and impulse|Work, energy and power|Collisions in one dimension",
  "further mechanics 2": "Circular motion|Centres of mass of plane figures|Further kinematics",
  "decision mathematics 1": "Algorithms and graph theory|Algorithms on graphs|Further graph algorithms|Critical path analysis|Linear programming",
  "decision mathematics 2": "Allocation|Network flows|Game theory|Recurrence relations",
};

// Short revision headings based on the official course outcomes. Do not borrow
// additional A-level material for a separately published AS specification.
const pearsonAsCore: Branches = {
  "proof": "Induction for series, divisibility and matrices",
  "complex numbers": "Arithmetic and conjugates|Argand diagrams and modulus-argument form|Roots of polynomials|Loci and regions",
  "matrices": "Arithmetic and inverses|Determinants|Linear transformations|Solving simultaneous equations",
  "further algebra and functions": "Relationships between roots and coefficients|Transformations of polynomial roots|Standard sums",
  "further calculus": "Volumes of revolution",
  "further vectors": "Vector equations of lines and planes|Angles using the scalar product|Intersections of lines and planes",
};
const pearsonFullCore: Branches = {
  ...pearsonAsCore,
  "complex numbers": pearsonAsCore["complex numbers"] + "|De Moivre’s theorem|Roots of unity",
  "further algebra and functions": pearsonAsCore["further algebra and functions"] + "|Method of differences|Maclaurin series",
  "further calculus": "Volumes of revolution|Improper integrals and mean values|Calculus with inverse trigonometric functions",
  "further vectors": pearsonAsCore["further vectors"] + "|Perpendicular and shortest distances",
  "polar coordinates": core["polar coordinates"],
  "hyperbolic functions": core["hyperbolic functions"],
  "differential equations": core["differential equations"],
};

const cambridge: Record<string, Branches> = {
  "further pure mathematics 1": {
    "polynomial roots": "Relations between roots and coefficients|New polynomials with transformed roots",
    "rational functions and graphs": "Asymptotes and sketching rational graphs|Using graphs to solve equations and inequalities",
    "summation of series": "Standard sums|Method of differences",
    "matrices": "Matrix algebra and inverses|Transformations|Invariant points and lines",
    "polar coordinates": "Coordinate conversion|Polar graphs|Area enclosed by a polar curve",
    "vectors": "Lines and planes in three dimensions|Scalar and vector products|Angles, intersections and distances",
    "proof by induction": "Induction for series and divisibility|Induction for matrix powers",
  },
  "further pure mathematics 2": {
    "hyperbolic functions": core["hyperbolic functions"],
    "matrices": "Eigenvalues and eigenvectors|Diagonalisation and powers of matrices",
    "differentiation": "Derivatives of inverse functions|Implicit and parametric second derivatives|Maclaurin expansions",
    "integration": "Trigonometric and hyperbolic substitutions|Reduction formulae|Arc length and surface area|Approximation by rectangles",
    "complex numbers": "De Moivre’s theorem|Roots and geometry of complex numbers",
    "differential equations": "First-order linear equations|Second-order equations with constant coefficients",
  },
  "further mechanics": {
    "projectile motion": "Resolving projectile velocity|Trajectory and range",
    "rigid body equilibrium": "Forces and moments|Friction and equilibrium",
    "circular motion": "Horizontal circles|Vertical circles",
    "hooke s law": "Elastic strings and springs|Work and elastic energy",
    "motion under a variable force": "Using Newton’s second law with a variable force|Work by integration",
    "momentum": "Conservation of momentum|Impacts and the coefficient of restitution",
  },
  "further probability and statistics": {
    "continuous random variables": "Densities and cumulative distributions|Expectation and variance",
    "inference with normal and t distributions": "Confidence intervals|Hypothesis tests using the normal or t-distribution",
    "chi squared tests": statistics["chi squared tests"],
    "non parametric tests": "Sign tests|Wilcoxon signed-rank tests|Wilcoxon rank-sum test",
    "probability generating functions": "Forming generating functions|Sums of independent variables|Finding moments",
  },
};

const ocrACoreAs: Branches = {
  "proof": "Induction with sums and divisibility|Induction with matrix powers",
  "complex numbers": pearsonAsCore["complex numbers"],
  "matrices": pearsonAsCore["matrices"],
  "further vectors": "Lines and planes|Scalar product and angles|Intersections",
  "further algebra": "Polynomial roots and coefficients|Algebraic methods and graphs",
};
const ocrACompulsory: Branches = {
  ...ocrACoreAs,
  "complex numbers": pearsonFullCore["complex numbers"],
  "series": "Standard sums|Method of differences|Series expansions",
  "hyperbolic functions": core["hyperbolic functions"],
  "further calculus": pearsonFullCore["further calculus"],
  "polar coordinates": core["polar coordinates"],
  "differential equations": core["differential equations"],
};

export function otherFurtherMathsDetails(level: string, subject: string, board: string): BankSpecDetails {
  if (subject !== "further-mathematics" || !["a-level", "as-level"].includes(level)) return {};
  const as = level === "as-level";
  if (board === "edexcel") {
    const id = as ? "8FM0" : "9FM0";
    const source = "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Mathematics/2017/specification-and-sample-assesment/"
      + (as ? "as-l3-further-mathematics-specification.pdf" : "a-level-l3-further-mathematics-specification.pdf");
    const topics = Object.fromEntries(Object.entries(as ? pearsonAsOptions : pearsonFullOptions).map(([k,v]) => [k, leaves(v)]));
    topics["core pure"] = branchNodes(as ? pearsonAsCore : pearsonFullCore);
    return { [id]: { source, topics } };
  }
  if (board === "cambridge") {
    const topics = Object.fromEntries(Object.entries(cambridge).map(([k,v]) => [k, branchNodes(v)]));
    const source = "https://www.cambridgeinternational.org/Images/697357-2026-2027-syllabus.pdf";
    return Object.fromEntries((as ? ["13", "14"] : ["1234"]).map(id => [id, { source, topics }]));
  }
  if (board === "wjec") {
    const topics = {
      "further pure mathematics a": branchNodes({
        "proof": "Induction for sums|Induction for divisibility",
        "complex numbers": "Arithmetic of complex numbers|Modulus and argument|Complex roots",
        "matrices": "Operations and inverses|Matrices for transformations",
      }),
      "further mechanics a": branchNodes({
        "momentum and impulse": "Impulse and momentum|Collisions and restitution",
        "circular motion": "Angular speed and acceleration|Horizontal and vertical circles",
        "differentiation and integration of vectors": "Differentiating position and velocity vectors|Integrating acceleration and velocity",
      }),
      "further pure mathematics b": branchNodes({
        "polar coordinates": "Polar coordinates and curve sketching|Areas in polar coordinates",
        "hyperbolic functions": "Identities and inverse functions|Calculus with hyperbolic functions",
        "differential equations": "First-order equations|Second-order equations",
      }),
      "further mechanics b": branchNodes({
        "moments and centre of mass": "Moments of forces|Centres of mass",
        "equilibrium of rigid bodies": "Force balance|Taking moments in equilibrium",
      }),
    };
    const source = "https://www.wjec.co.uk/media/hcpnsu41/wjec-gce-further-maths-spec-from-2017-e.pdf";
    return Object.fromEntries((as ? ["wjec-2305qs"] : ["wjec-1305qs-statistics-option", "wjec-1305qs-mechanics-option"]).map(id => [id, { source, topics }]));
  }
  if (board === "ocr-a") {
    const stem = as ? "h235" : "h245";
    const source = "https://www.ocr.org.uk/Images/" + (as ? "308750-specification-accredited-as-level-gce-further-mathematics-a-h235.pdf" : "308752-specification-accredited-a-level-gce-further-mathematics-a-h245.pdf");
    const topics = {
      "compulsory pure mathematics": branchNodes(as ? ocrACoreAs : ocrACompulsory),
      "statistics": branchNodes({ "chi squared tests": statistics["chi squared tests"], "correlation": "Pearson’s correlation coefficient|Tests for correlation", "linear regression": "Regression lines|Interpreting fitted models" }),
      "mechanics": branchNodes({ "dimensional analysis": mechanics["dimensional analysis"], "work energy and power": mechanics["work energy and power"], "impulse and momentum": "Impulse and conservation of momentum|Restitution and collisions", "motion in a circle": "Centripetal acceleration and force|Modelling motion in a circle" }),
      "discrete mathematics": branchNodes({ "graphs and networks": "Graph terminology and diagrams|Representing networks", "project management": "Activity networks|Critical paths", "graphical linear programming": "Objective functions and constraints|Feasible regions and optima" }),
      "additional pure mathematics": branchNodes({ "groups": "Group axioms and Cayley tables|Subgroups and cyclic groups", "number theory": "Divisibility and modular arithmetic|Euclid’s algorithm", "surfaces and partial differentiation": "Surfaces and level curves|Partial derivatives" }),
    };
    return Object.fromEntries(["12","13","14","23","24","34"].map(pair => [`ocr-${stem}-${pair}`, { source, topics }]));
  }
  return {};
}

// Skill groupings read against the common GCSE maths content in AQA 8300,
// Pearson 1MA1 and OCR J560. Their existing main section titles are kept.
export function gcseMathsQuestionBankDetails(level: string, subject: string, board: string): BankSpecDetails {
  if (level !== "gcse" || subject !== "mathematics") return {};
  const source =
    board === "aqa" ? "https://www.aqa.org.uk/subjects/mathematics/gcse/mathematics-8300/specification/subject-content"
    : board === "edexcel" ? "https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/specification-and-sample-assesment/gcse-maths-2015-specification.pdf"
    : board === "ocr" ? "https://www.ocr.org.uk/qualifications/gcse/mathematics-j560-from-2015/specification-at-a-glance/"
    : undefined;
  if (!source) return {};
  const branch = (title: string, text: string): BankSpecNode => ({ title, children: leaves(text) });
  const number = [
    branch("Structure and calculation", "Ordering and the four operations|Prime factors and multiples|Powers and roots|Indices and standard form|Exact calculations with fractions and surds"),
    branch("Fractions, decimals and percentages", "Converting between forms|Comparing quantities|Fractions and percentages as operators"),
    branch("Measures and accuracy", "Rounding and estimation|Units of measure|Limits of accuracy"),
  ];
  const algebra = [
    branch("Notation, vocabulary and manipulation","Algebraic notation and substitution|Expanding and factorising|Rearranging formulae and algebraic reasoning"),
    branch("Graphs","Coordinates and straight lines|Quadratic and other graphs|Transformations and real-life graphs"),
    branch("Solving equations and inequalities","Linear and quadratic equations|Simultaneous equations|Representing inequalities"),
    branch("Sequences","Term-to-term and position-to-term rules|Recognising sequences|Finding an nth term"),
  ];
  const topics = {
    "number": number, "number and calculation": number,
    "algebra": algebra, "algebra and graphs": algebra,
    "ratio proportion and rates of change": [
      branch("Ratio and scale", "Ratio notation and sharing|Scale drawings and maps|Comparing lengths, areas and volumes"),
      branch("Proportion and change", "Direct and inverse proportion|Percentage change|Growth and decay|Compound units and rates"),
    ],
    "geometry and measures": [
      branch("Properties and constructions","Angles and polygons|Constructions and loci|Congruence and similarity|Transformations and circle geometry"),
      branch("Mensuration and calculation","Perimeter and area|Volume and surface area|Pythagoras and trigonometry"),
      branch("Vectors","Vector notation and arithmetic|Geometric reasoning with vectors"),
    ],
    "probability": [
      branch("Probability models","The probability scale|Experimental and theoretical probability|Mutually exclusive outcomes"),
      branch("Combined events","Sample spaces and tables|Tree diagrams|Independent and dependent events"),
    ],
    "statistics": [
      branch("Collecting and displaying data","Sampling|Tables and frequency diagrams|Scatter graphs and correlation"),
      branch("Summarising data","Averages and spread|Comparing distributions|Interpreting grouped data"),
    ],
  };
  const ids = board === "aqa" ? ["aqa-8300"] : board === "edexcel" ? ["F", "H"] : ["foundation", "higher"];
  return Object.fromEntries(ids.map(id => [id, { source, topics }]));
}

export function fsmqQuestionBankDetails(level: string, subject: string, board: string): BankSpecDetails {
  if (level !== "level-3" || subject !== "additional-maths" || board !== "ocr") return {};
  return {
    "ocr-6993": {
      source: "https://www.ocr.org.uk/Images/457916-specification-from-2018-.pdf",
      topics: {
        "algebra": branchNodes({
          "algebraic manipulation": "Expanding, factorising and simplifying|Algebraic fractions|Remainder and factor theorems",
          "equations and inequalities": "Linear and quadratic equations|Simultaneous equations|Algebraic inequalities",
          "recurrence relationships": "Term-to-term rules|Generating sequences from recurrences",
        }),
        "enumeration": branchNodes({
          "binomial expansion": "Binomial coefficients|Expanding positive integer powers",
          "permutations and combinations": "Systematic counting|Permutations|Combinations",
        }),
        "coordinate geometry": branchNodes({
          "lines and circles": "Gradients and equations of straight lines|Equations of circles|Intersections and tangents",
          "graphs and linear programming": "Graphing linear inequalities|Feasible regions and optimisation",
        }),
        "calculus": branchNodes({
          "differentiation and integration": "Derivatives and stationary points|Tangents and normals|Antiderivatives and areas",
          "applications to motion": "Displacement, velocity and acceleration|Using integration to model motion",
        }),
      },
    },
  };
}
