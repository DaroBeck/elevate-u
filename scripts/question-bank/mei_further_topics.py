"""ElevateU's subdivisions of OCR A Level Further Mathematics B (MEI) (H645/H635).

Keys are ElevateU's, shared by every component that examines the topic: C1-C10
core pure, M1-M8 mechanics, S1-S7 statistics, A1-A3 modelling with algorithms,
N1-N6 numerical methods, X1-X4 extra pure, T1-T3 further pure with technology.
Each holds short learner-facing subdivisions numbered from 1 ("C2.5"); a
question is tagged with those codes. `python3 mei_further_topics.py` writes the
titles, and which topics each component's outline shows, to
src/lib/questionBankFurtherMathsMei.ts.

Each term is a regular expression matched, case-insensitively and on word
boundaries, against a question's text and its mark scheme; "term:3" weighs it 3.
"""
import json
import sys

# key, topic title (as the course outline names it), subdivisions
TOPICS_BY_KEY = [
    # Core pure
    ("C1", "Proof", [
        ("Direct proof and counterexamples", ["prove:2", "show that .{0,40}for all:2", "counter-?example:6", "disprove:5"]),
        ("Induction for sequences, series and matrices", ["induction:5", "for all positive integers n:3", "n ?= ?k ?\\+ ?1:4", "assume .{0,30}true for n ?= ?k:4",
                                                         "true for n ?= ?1:4", "inductive:4"]),
        ("Induction for divisibility", ["divisible by:5", "multiple of:3", "factor of:2"]),
        ("Proof by contradiction", ["contradiction:7", "irrational:3", "suppose:1"]),
    ]),
    ("C2", "Complex numbers", [
        ("Arithmetic and conjugates", ["complex numbers?:2", "conjugate:4", "z\\*:4", "real part:3", "imaginary part:3", "x ?\\+ ?(i)?y ?i?:1", "re\\(z\\)|im\\(z\\):3",
                                       "\\d ?[+-] ?\\d?i\\b:1"]),
        ("Modulus, argument and Argand diagrams", ["modulus:4", "argument:4", "arg ?\\(?z:4", "argand:5", "\\|z\\|:3", "modulus-argument:6", "polar form:3", "r ?\\(cos:4"]),
        ("Complex roots of real polynomials", ["complex roots?:5", "real coefficients:5", "cubic equation:2", "quartic:3", "one root is:4", "root of the equation:2",
                                               "conjugate pairs?:4"]),
        ("Loci and regions", ["locus:6", "loci:6", "region:3", "shade:3", "\\|z ?- ?[^|]+\\| ?=:4", "arg ?\\(z ?-:4", "half-line:5", "perpendicular bisector:4", "circle:1"]),
        ("De Moivre’s theorem and trigonometry", ["de moivre:7", "cos ?n ?θ|cos ?nθ:4", "multiple angles?:4", "e\\^?i ?θ:3", "exponential form:4", "sin\\^?\\d ?θ:2",
                                                   "cos\\^?\\d ?θ:2", "e\\^?-?\\d*i ?θ:4", "cos ?\\d ?θ|sin ?\\d ?θ:3", "C ?\\+ ?(j|i) ?S|C and S:6", "z\\^?n ?\\+ ?(1/z\\^?n|z\\^?-n):5", "summation of series:3", "c ?\\+ ?i ?s:5"]),
        ("Roots of unity", ["roots of unity:8", "nth roots?:5", "z\\^?\\d ?= ?1\\b:4", "regular polygon:5", "fifth roots|cube roots|sixth roots:4", "ω:3"]),
    ]),
    ("C3", "Matrices and transformations", [
        ("Matrix arithmetic", ["matri(x|ces):2", "matrix multiplication:4", "commutative:3", "associative:2", "order of the matrix|conformable:4", "AB ?= ?BA:4"]),
        ("Linear transformations and invariant sets", ["transformation:3", "invariant:6", "line of invariant points|invariant lines?:6", "reflection:4", "rotation:4",
                                                       "enlargement:4", "shear:5", "stretch:4", "unit square:4", "image of:2"]),
        ("Composition of transformations", ["followed by:5", "composite transformation|composition:5", "single transformation:4", "combined transformation:5"]),
        ("Determinants and inverse matrices", ["determinant:5", "det ?\\(?\\w:4", "inverse:4", "singular:5", "non-singular:5", "area scale factor:5", "volume scale factor:5",
                                               "\\w\\^?-1:2"]),
        ("Solving equations and interpreting intersecting planes", ["simultaneous equations:4", "three planes:6", "sheaf:7", "prism:5", "unique solution:4", "consistent:4",
                                                                    "inconsistent:4", "system of equations:4", "planes? meet:4", "geometrical(ly)? interpret:5"]),
    ]),
    ("C4", "Vectors and 3-D space", [
        ("Scalar product and angles", ["scalar product:6", "angle between:4", "perpendicular:3", "dot product:5", "\\.\\s?b\\b:1", "acute angle:3"]),
        ("Equations of planes", ["plane:3", "normal:4", "cartesian equation of the plane|equation of the plane:6", "r ?\\. ?n:4", "ax ?\\+ ?by ?\\+ ?cz:5"]),
        ("Equations of lines in three dimensions", ["line:1", "vector equation:5", "cartesian equation of the line|equation of the line:4", "r ?= ?\\(?[a-z0-9]+\\)? ?\\+ ?λ:5",
                                                    "direction vector:5", "λ:2", "μ:2"]),
        ("Intersections and distances", ["intersect(ion)?:3", "shortest distance:7", "distance (of|from) .{0,30}(plane|line):5", "skew:7", "point of intersection:4",
                                         "foot of the perpendicular:5", "meet:2"]),
        ("Vector products", ["vector product:8", "cross product:6", "× ?b|a ?×:3", "area of (the )?triangle:2", "volume of (the )?(tetrahedron|parallelepiped):5"]),
    ]),
    ("C5", "Algebra", [
        ("Roots and coefficients of polynomials", ["roots?:1", "α ?\\+ ?β:5", "αβ:5", "α\\^?2 ?\\+ ?β\\^?2:5", "sum of the roots|product of the roots:5", "coefficients:2",
                                                   "αβγ:5", "Σ ?α:5"]),
        ("Transformations of polynomial roots", ["whose roots are:7", "roots? (are )?2α|roots α ?\\+ ?\\d|α ?\\+ ?1:5", "substitution:2", "new equation:4"]),
    ]),
    ("C6", "Series", [
        ("Standard sums", ["Σ:2", "sum of the first n:4", "standard (results|formulae|summation):5", "r\\^?2|r\\^?3:2", "∑:2", "summation:3"]),
        ("Method of differences", ["method of differences:8", "differences:3", "telescop:6", "cancel:2", "f\\(r\\) ?- ?f\\(r ?\\+ ?1\\):5"]),
        ("Partial fractions in sums", ["partial fractions?:6", "1/r\\(r ?\\+ ?1\\):5", "r\\(r ?\\+ ?\\d\\):3"]),
        ("Maclaurin expansions", ["maclaurin:8", "series expansion:5", "first (three|four|two) (non-zero )?terms:4", "ascending powers:4", "approximation:2", "valid:2"]),
    ]),
    ("C7", "Calculus", [
        ("Derivatives and integrals involving inverse trigonometric functions", ["arcsin:5", "arccos:5", "arctan:5", "sin\\^?-1:5", "tan\\^?-1:5", "cos\\^?-1:5",
                                                                                 "1/√\\(?1 ?- ?x:3", "a\\^?2 ?\\+ ?x\\^?2:3", "inverse trigonometric:6"]),
        ("Improper integrals", ["improper:8", "∞:3", "infinity:3", "converge:4", "diverge:4", "limit:2"]),
        ("Volumes of revolution", ["volume of revolution|volume of the solid:7", "rotated (through )?(2π|360|four right angles):6", "about the (x|y)-axis:4", "solid of revolution:6",
                                   "π ?∫:4"]),
        ("Mean value of a function", ["mean value:8", "average value:5"]),
    ]),
    ("C8", "Polar coordinates", [
        ("Coordinates and conversion", ["polar coordinates?:4", "cartesian equation:3", "r ?cos ?θ|x ?= ?r:3", "pole:3", "initial line:4"]),
        ("Sketching polar curves", ["sketch:2", "curve with polar equation|polar equation:5", "r ?= ?\\w*\\(?\\d? ?[+-]? ?(sin|cos):4", "loop:3", "petals?:5", "cardioid:5", "spiral:5"]),
        ("Areas in polar coordinates", ["area:3", "½ ?∫ ?r\\^?2|1/2 ∫ r|r\\^?2 ?dθ:6", "region .{0,40}polar|enclosed by the curve:4"]),
        ("Tangents to polar curves", ["tangent .{0,20}(parallel|perpendicular) to the initial line:7", "dy ?/ ?dθ|dx ?/ ?dθ:4", "maximum value of r:3"]),
    ]),
    ("C9", "Hyperbolic functions", [
        ("Definitions and identities", ["cosh:4", "sinh:4", "tanh:4", "hyperbolic:4", "osborn:6", "e\\^?x ?[+-] ?e\\^?-x:5", "identity:2"]),
        ("Inverse hyperbolic functions", ["arcosh|arsinh|artanh:7", "arcsinh|arccosh|arctanh:7", "cosh\\^?-1|sinh\\^?-1|tanh\\^?-1:6", "logarithmic form|ln ?\\(x ?\\+ ?√:5"]),
        ("Differentiation and integration", ["d/dx ?\\(?(sinh|cosh|tanh):5", "∫ ?.{0,10}(sinh|cosh|tanh):4", "1/√\\(?x\\^?2 ?[+-] ?\\d:4", "differentiate:2", "integrat:2"]),
    ]),
    ("C10", "Differential equations", [
        ("First-order equations and integrating factors", ["integrating factor:8", "first[- ]order:4", "dy ?/ ?dx ?\\+ ?\\w* ?y:4", "separat(e|ing) (the )?variables:4",
                                                            "differential equation:3", "general solution:2"]),
        ("Second-order equations with constant coefficients", ["second[- ]order:4", "auxiliary equation:7", "complementary function:7", "particular integral:7",
                                                               "d\\^?2 ?y ?/ ?dx\\^?2:4", "d²y:4"]),
        ("Modelling oscillations and damping", ["damp(ed|ing)?:7", "simple harmonic|shm:5", "oscillat:5", "critical(ly)? damp:7", "over-?damp|under-?damp:7", "period:2", "spring:2"]),
        ("Coupled differential equations", ["coupled:8", "simultaneous differential equations:7", "predator|prey:5", "dx ?/ ?dt ?= .{0,30}dy ?/ ?dt:5", "eliminat:2"]),
    ]),
    # Mechanics
    ("M1", "Dimensional analysis", [
        ("Dimensions and units", ["dimensions?:5", "\\[[MLT]\\]:5", "M ?L ?T\\^?-?\\d:6", "units:2", "MLT:6", "dimensionless:6"]),
        ("Testing dimensional consistency", ["dimensionally consistent|dimensional consistency:8", "check .{0,20}dimension:5", "dimensional analysis:4"]),
        ("Building a model using dimensions", ["α, ?β|α ?, ?β ?and ?γ:5", "find (the values of )?α:4", "proportional to .{0,40}(power|\\^):4", "k ?m\\^?α:5", "formula for:2"]),
    ]),
    ("M2", "Forces", [
        ("Resolving forces and force diagrams", ["resolv:5", "force diagram:5", "triangle of forces|closed figure|forces acting:5", "equilibrium:3", "tension:2", "normal reaction:3", "inclined:2", "component:2", "resultant:3"]),
        ("Friction and limiting equilibrium", ["friction:5", "limiting:5", "μ:3", "coefficient of friction:6", "on the point of slipping|about to slip|about to slide:6", "rough:3"]),
        ("Moments and equilibrium of rigid bodies", ["moments?:5", "rod:3", "ladder:6", "hinge|hinged:5", "uniform beam|beam:3", "about (A|B|O|P):3", "toppl:3", "lamina:2",
                                                      "rigid body:5", "couple:5"]),
    ]),
    ("M3", "Work, energy and power", [
        ("Work done by a force", ["work done:6", "work-energy|work energy principle:6", "against resistance:3"]),
        ("Kinetic and potential energy", ["kinetic energy:5", "potential energy:5", "gpe|ke\\b:4", "energy:2"]),
        ("Conservation of energy", ["conservation of (mechanical )?energy:7", "energy is conserved:6", "loss of energy|energy lost:3"]),
        ("Power", ["power:6", "watts?|kW:5", "maximum speed:3", "driving force:5", "engine:4", "rate of working:7"]),
    ]),
    ("M4", "Momentum and impulse", [
        ("Impulse and conservation of momentum", ["impulse:6", "momentum:5", "N ?s\\b:3", "conservation of (linear )?momentum:6", "coalesce:4", "jerk:2"]),
        ("Direct collisions and restitution", ["coefficient of restitution:7", "restitution:6", "collid(e|es)|collision:4", "newton'?s experimental law|NEL:7", "rebound:4", "\\be ?=:2"]),
        ("Repeated impacts and energy loss", ["second collision|subsequent collision|further collision|collides again:7", "loss (in|of) kinetic energy:5", "kinetic energy lost:5",
                                              "wall:3", "bounce:3", "three spheres|three particles:4"]),
        ("Oblique collisions", ["oblique:8", "angle .{0,30}(to|with) the (wall|line of centres):5", "line of centres:7", "smooth spheres?:3", "direction of motion .{0,20}after:3"]),
    ]),
    ("M5", "Centre of mass", [
        ("Systems of particles and composite shapes", ["centre of mass:5", "composite:4", "lamina:4", "particles .{0,30}(attached|placed) at:3", "x̄|ȳ:4", "uniform:1"]),
        ("Suspension and toppling", ["suspended:6", "hangs? (freely|in equilibrium):6", "topple:7", "point of toppling|on the point of toppling:7", "angle .{0,30}vertical:3"]),
        ("Centres of mass using integration", ["∫ ?x ?y ?dx|∫ ?xy:6", "solid of revolution|uniform solid formed:5", "integration:3", "region .{0,30}bounded:3", "π ?∫ ?x ?y\\^?2:6"]),
    ]),
    ("M6", "Circular motion", [
        ("Centripetal acceleration and force", ["centripetal:7", "angular speed|angular velocity:6", "rad ?s\\^?-1:5", "rω\\^?2|v\\^?2 ?/ ?r:5", "radial acceleration:5"]),
        ("Horizontal circles", ["horizontal circle:8", "conical pendulum:8", "banked:6", "rotates? .{0,30}horizontal:4", "turntable:5"]),
        ("Vertical circles", ["vertical circle:8", "complete (the )?circle:6", "highest point:4", "lowest point:3", "loses contact|leaves the surface:6", "string becomes slack:5"]),
    ]),
    ("M7", "Hooke’s law", [
        ("Elastic strings and springs", ["hooke'?s law|hooke’s law:7", "elastic string:6", "spring:3", "natural length:6", "stiffness:5", "modulus of elasticity:6",
                                         "extension:4", "compression:3"]),
        ("Elastic potential energy", ["elastic (potential )?energy|epe:7", "½ ?k ?x\\^?2|1/2 ?k ?x:5", "energy stored:5"]),
    ]),
    ("M8", "Vectors and variable forces", [
        ("Vector motion and variable acceleration", ["position vector:4", "velocity vector:4", "i ?\\+ ?j|\\bi\\b.{0,10}\\bj\\b:2", "differentiat:2", "acceleration .{0,30}function of (t|time):5",
                                                     "dv ?/ ?dt:3", "variable acceleration:6"]),
        ("Work with a variable force", ["variable force:7", "∫ ?F ?dx:7", "force .{0,30}(varies|proportional to|depends on):4", "v ?dv ?/ ?dx:6", "resistance proportional to:5"]),
        ("Simple harmonic motion", ["simple harmonic:8", "shm:7", "amplitude:5", "period of (the )?oscillation|period:3", "oscillat:4", "x ?= ?a ?(cos|sin):5"]),
        ("Projectile motion", ["projectile:7", "projected:5", "trajectory:6", "range:3", "time of flight:5", "greatest height:4", "angle of projection:6"]),
    ]),
    # Statistics
    ("S1", "Sampling", [
        ("Populations and samples", ["population:4", "sample:2", "census:5", "sampling frame:6", "parameter:2"]),
        ("Sampling methods and bias", ["random sample:4", "opportunity sample|systematic|stratified|cluster|quota:6", "bias(ed)?:5", "representative:5", "sampling method:6"]),
    ]),
    ("S2", "Discrete random variables", [
        ("Probability functions, expectation and variance", ["P\\(X ?= ?[rx]\\) ?=:5", "probability distribution:4", "expectation:4", "E\\(X\\)|Var\\(X\\):4", "discrete random variable:5",
                                                              "uniform distribution:4", "variance:2"]),
        ("Geometric and Poisson models", ["poisson:7", "geometric:7", "first (success|time)|until .{0,30}first:4", "successful:2", "binomial:4", "B\\(\\d+:4", "Po\\(:6", "Geo\\(:6", "rate:2", "independently:2"]),
        ("Sums of independent variables", ["X ?\\+ ?Y|X1 ?\\+ ?X2|sum of .{0,30}(independent|variables):6", "aX ?\\+ ?b|E\\(aX:4", "independent random variables:5", "total (mass|weight|time):3"]),
    ]),
    ("S3", "Bivariate data", [
        ("Pearson and Spearman correlation", ["product moment correlation|pmcc:7", "spearman'?s?|rank correlation:7", "correlation coefficient:5", "\\br ?=:2", "\\brs\\b:4", "ranks?:3"]),
        ("Testing for association", ["association:5", "correlation:3", "critical value:3", "significance level:2", "bivariate normal:6", "hypothes:2"]),
        ("Regression lines and residuals", ["regression line:7", "least squares:6", "residuals?:6", "y on x|x on y:5", "predict:3", "extrapolat|interpolat:4", "equation of the regression:7"]),
    ]),
    ("S4", "Chi-squared tests", [
        ("Goodness of fit", ["goodness of fit:8", "fits? the (data|model)|good fit:5", "expected frequenc:4", "χ ?2|chi-squared|χ²:3"]),
        ("Contingency tables and independence", ["contingency table:8", "test (for|of) independence|association between:5", "independent of the:2", "\\d ?× ?\\d table:5", "(row|column) totals?:3"]),
        ("Degrees of freedom and combining groups", ["degrees of freedom:6", "combine(d)?:4", "expected frequenc(y|ies) (is|are) (less than|below) 5:7", "merge|pool:4"]),
    ]),
    ("S5", "Continuous random variables", [
        ("Density and distribution functions", ["probability density function|pdf:7", "cumulative distribution function|cdf:7", "f\\(x\\) ?=:2", "F\\(x\\):3", "median:3",
                                                "continuous random variable:5", "percentile|quartile:3"]),
        ("Mean and variance", ["E\\(X\\)|Var\\(X\\):3", "mean:2", "variance:3", "∫ ?x ?f\\(x\\):6"]),
        ("Continuous uniform and exponential distributions", ["exponential distribution:8", "rectangular distribution|continuous uniform:8", "λ ?e\\^?-λ:6", "U\\(\\d|U\\[\\d:5"]),
    ]),
    ("S6", "Inference", [
        ("Sampling distributions and the central limit theorem", ["central limit theorem:8", "distribution of (the )?sample mean:6", "X̄:4", "sampling distribution:6", "approximately normal:4"]),
        ("Confidence intervals", ["confidence interval:8", "\\d+% confidence:7", "interval:2"]),
        ("Tests for means and the t-distribution", ["t-?distribution|t ?test|t-test:7", "test for (the )?(population )?mean:5", "normal distribution:2", "paired:5", "test statistic:3",
                                                    "\\bμ\\b:2"]),
        ("Non-parametric tests", ["wilcoxon:8", "signed rank:7", "rank sum:7", "non-parametric:7", "median:2", "sign test:7"]),
    ]),
    ("S7", "Simulation", [
        ("Generating random outcomes", ["simulat:6", "random numbers?:5", "spreadsheet:3", "RAND\\(\\):6", "generate:3"]),
        ("Estimating probabilities through simulation", ["estimate .{0,30}probability:4", "simulation:5", "number of (trials|runs|simulations):5", "relative frequency:4"]),
    ]),
    # Modelling with algorithms
    ("A1", "Algorithms", [
        ("Tracing algorithms", ["algorithm:3", "trace|run the algorithm|apply the algorithm:5", "step \\d:3", "flowchart|pseudo-?code:5", "output:2", "iteration:2"]),
        ("Algorithm efficiency", ["complexity:7", "efficiency:6", "order of (the )?algorithm|O\\(n:7", "quadratic|cubic order:4", "number of (comparisons|operations):5"]),
        ("Sorting and packing", ["bubble sort|shuttle sort|quick ?sort:8", "sort:4", "bin packing|first[- ]fit|first[- ]fit decreasing|next[- ]fit:8", "bins?:3"]),
    ]),
    ("A2", "Networks", [
        ("Graphs and network terminology", ["graph:2", "vertex|vertices:3", "arcs?|edges?:2", "planar:6", "eulerian|semi-eulerian:6", "simple graph:5", "bipartite:5", "degree:3",
                                            "isomorphic:5", "complete graph|K\\d:4", "tree:2", "adjacency matrix:5"]),
        ("Minimum spanning trees", ["minimum (connector|spanning tree):8", "prim'?s|kruskal'?s:8", "spanning tree:6"]),
        ("Shortest paths", ["dijkstra'?s?:8", "shortest (path|route):6", "floyd'?s?:7"]),
        ("Activity networks and critical paths", ["activity network:7", "critical (path|activities):7", "precedence:6", "float:5", "earliest (start|event)|latest (finish|event):6",
                                                  "cascade chart|gantt:6", "duration:3", "project:3", "resource|workers:3"]),
        ("Network flows", ["flow:4", "cut:3", "capacity:4", "max(imum)?[- ]flow:7", "min(imum)?[- ]cut:7", "source|sink:4", "supersource|supersink:7"]),
    ]),
    ("A3", "Linear programming", [
        ("Variables, constraints and objectives", ["linear programm(e|ing)|LP\\b:6", "constraint:5", "objective:5", "formulate:5", "maximi[sz]e|minimi[sz]e:3", "decision variables?:5"]),
        ("Graphical optimisation", ["feasible region:7", "graphical(ly)?:5", "vertex|vertices of the feasible:5", "objective line|ruler method:6", "integer solution:4"]),
        ("The simplex method", ["simplex:8", "tableau:7", "pivot:6", "slack variable:6", "basic variables?:4"]),
        ("Matching, allocation and transportation models", ["LP software|software output:4", "allocation:6", "matching:5", "transportation:6", "assign:3", "network LP|flow LP:4"]),
    ]),
    # Numerical methods
    ("N1", "Use of technology", [
        ("Iteration using technology", ["spreadsheet:3", "iteration:2", "technology|calculator:2", "column:2"]),
        ("Spreadsheet formulas and calculations", ["formula (in|for) cell|cell [A-Z]\\d:7", "spreadsheet:4", "=\\$?[A-Z]\\$?\\d:6"]),
    ]),
    ("N2", "Errors", [
        ("Absolute and relative errors", ["absolute error:7", "relative error:7", "error:2"]),
        ("Rounding errors", ["round(ing|ed):4", "chop(ped|ping)?:6", "significant figures:2", "decimal places:2"]),
        ("Error propagation", ["propagat:7", "errors? in .{0,30}(product|sum|quotient):5", "subtraction of (nearly|almost) equal:7", "magnif:4"]),
    ]),
    ("N3", "Solution of equations", [
        ("Bracketing roots", ["bisection:8", "false position:8", "change of sign:5", "sign change:5", "interval:2", "bracket:5"]),
        ("Fixed-point iteration and convergence", ["fixed[- ]point:7", "x\\s?r ?\\+ ?1 ?= ?g:5", "convergen(ce|t):4", "staircase|cobweb:6", "order of convergence:6", "rearrangement:4",
                                                   "relax(ation|ed)( iteration)?:7", "g'\\(x\\):4"]),
        ("Newton–Raphson iteration", ["newton[–-]raphson:8", "secant:7", "f'\\(x\\):3", "tangent:2"]),
    ]),
    ("N4", "Numerical differentiation", [
        ("Finite-difference estimates", ["forward difference:7", "central difference:7", "backward difference:7", "estimate .{0,30}(derivative|f'|gradient):5", "numerical differentiation:7"]),
        ("Choosing a step size and controlling error", ["step size|value of h:5", "h ?= ?0\\.\\d:4", "ratio of differences:5", "extrapolat:4"]),
    ]),
    ("N5", "Numerical integration", [
        ("Trapezium rule", ["trapezium rule:8", "T\\d\\b|T\\s?n:3"]),
        ("Midpoint and Simpson’s rules", ["simpson'?s?|simpson’s:8", "mid-?point rule:8", "M\\d\\b|S\\d\\b:3"]),
        ("Comparing numerical estimates", ["ratio of differences:5", "converg:3", "accura(te|cy):3", "extrapolat:4", "romberg:6"]),
    ]),
    ("N6", "Approximation to functions", [
        ("Polynomial approximations", ["approximating polynomial|polynomial approximation:7", "quadratic approximation:5"]),
        ("Interpolation", ["lagrange:8", "newton'?s? forward difference:8", "interpolat:6", "difference table:7"]),
        ("Accuracy of approximations", ["error in (the )?approximation:5", "accuracy:3", "compare .{0,30}(approximation|true value):4"]),
    ]),
    # Extra pure
    ("X1", "Recurrence relations", [
        ("First-order recurrences", ["recurrence relation:5", "u\\s?n ?\\+ ?1 ?=|un\\+1:5", "first[- ]order:4", "fixed point:4", "limit of the sequence|converge:3"]),
        ("Second-order recurrences", ["second[- ]order:5", "u\\s?n ?\\+ ?2:6", "auxiliary equation:6", "characteristic:4", "fibonacci:4"]),
    ]),
    ("X2", "Groups", [
        ("Operations and Cayley tables", ["cayley table|composition table:8", "binary operation:6", "closure|closed:4", "associativ:4", "identity:3", "inverse:2", "group:2", "modulo:3"]),
        ("Subgroups and cyclic groups", ["subgroup:7", "cyclic:7", "generator:6", "order of (the )?element|order \\d:5", "proper subgroup:7"]),
        ("Isomorphisms and Lagrange’s theorem", ["isomorph:8", "lagrange:8", "klein:5", "abelian:4"]),
    ]),
    ("X3", "Matrices", [
        ("Eigenvalues and eigenvectors", ["eigenvalues?:7", "eigenvectors?:7", "characteristic equation:6", "cayley[- ]hamilton:7"]),
        ("Diagonalising a matrix", ["diagonal(ise|ize)?:7", "M ?= ?P ?D ?P\\^?-1|PDP:7", "M\\^?n:3", "invariant line:3"]),
    ]),
    ("X4", "Multivariable calculus", [
        ("Surfaces and contour plots", ["surface:5", "contour:6", "section:4", "z ?= ?f\\(x, ?y\\):5", "level curve:6"]),
        ("Partial derivatives", ["partial(ly)?:5", "∂:7", "tangent plane:7", "normal (line|vector) to the surface:6", "grad|∇:6"]),
        ("Stationary points of a function of two variables", ["stationary points?:5", "saddle:7", "maximum|minimum:2"]),
    ]),
    # Further pure with technology
    ("T1", "Investigation of curves", [
        ("Families of curves", ["famil(y|ies) of curves:7", "parameter a|value of a:4", "as a varies|different values of a:6", "conic:4", "parametric:4", "polar:3", "asymptote:3"]),
        ("Exploring curves with graphing or algebra software", ["graphing (software|tool)|software:5", "slider:6", "sketch:2", "CAS|computer algebra:6", "curve:2", "cusp|loop:4"]),
    ]),
    ("T2", "Exploring differential equations", [
        ("Numerical solutions", ["euler'?s method:7", "runge[- ]kutta|RK4|modified euler:8", "step length:5", "numerical (solution|method):5", "spreadsheet:3"]),
        ("Investigating solution behaviour and accuracy", ["tangent field|direction field|slope field:8", "solution curve:5", "differential equation:4", "isoclines?:7", "behaviour:3"]),
    ]),
    ("T3", "Number theory", [
        ("Divisibility and modular arithmetic", ["mod(ulo)?\\b:5", "congruen:6", "divisib:4", "prime:3", "fermat:6", "pell:6", "diophantine:6", "gcd|hcf|highest common factor:4",
                                                 "residue:5", "≡:6", "pythagorean triples?:7", "integers?:1"]),
        ("Algorithms for number-theory problems", ["euclid(ean)? algorithm|euclid's:7", "triangular numbers?:5", "program:5", "code:4", "loop:3", "algorithm:3", "for n ?= ?1 to:6"]),
    ]),
]

SUBDIVISIONS = {key: subs for key, title, subs in TOPICS_BY_KEY}
TITLE = {key: title for key, title, subs in TOPICS_BY_KEY}
TOPICS = {f"{key}.{i + 1}": terms for key, subs in SUBDIVISIONS.items() for i, (_, terms) in enumerate(subs)}


def family(letter, *keys):
    return {c for c in TOPICS if c.split(".")[0][0] == letter and (not keys or c.split(".")[0] in keys)}


# The subdivisions each component examines (the AS components and the minor options
# take only part of a topic: their specifications stop earlier).
AS_CORE = {"C1.1", "C1.2", "C2.1", "C2.2", "C2.3", "C2.4", "C3.1", "C3.2", "C3.3", "C3.4", "C3.5",
           "C4.1", "C4.2", "C4.4", "C5.1", "C5.2", "C6.1", "C6.2"}
MINOR_MECH = family("M", "M1", "M2", "M3", "M4", "M5") - {"M4.4", "M5.3"}
MINOR_STATS = family("S", "S1", "S2", "S3", "S4")
PAPER_TOPICS = {
    "Y420/01": family("C"), "Y410/01": AS_CORE,
    "Y421/01": family("M"), "Y431/01": MINOR_MECH, "Y411/01": MINOR_MECH,
    "Y415/01": family("M"),
    "Y422/01": family("S"), "Y432/01": MINOR_STATS, "Y412/01": MINOR_STATS,
    "Y416/01": family("S"),
    "Y433/01": family("A"), "Y413/01": family("A"),
    "Y434/01": family("N"), "Y414/01": family("N"),
    "Y435/01": family("X"),
    "Y436/01": family("T"),
}

# Each outline group (component) and the topics it lists, in order.
OUTLINE = {
    "h645": {
        "core pure": [f"C{n}" for n in range(1, 11)],
        "mechanics major": ["M1", "M2", "M3", "M4", "M6", "M7", "M5", "M8"],
        "statistics major": [f"S{n}" for n in range(1, 8)],
        "mechanics minor": ["M1", "M2", "M3", "M4", "M5"],
        "statistics minor": ["S1", "S2", "S3", "S4"],
        "modelling with algorithms": ["A1", "A2", "A3"],
        "numerical methods": [f"N{n}" for n in range(1, 7)],
        "extra pure": ["X1", "X2", "X3", "X4"],
        "further pure with technology": ["T1", "T2", "T3"],
    },
    "h635": {
        "core pure": [f"C{n}" for n in range(1, 7)],
        "mechanics a": ["M1", "M2", "M3", "M4", "M5"],
        "statistics a": ["S1", "S2", "S3", "S4"],
        "modelling with algorithms": ["A1", "A2", "A3"],
        "numerical methods": [f"N{n}" for n in range(1, 7)],
        # Withdrawn options, still in the bank: the topics their questions examine.
        "mechanics b": ["M2", "M4", "M5", "M6", "M7", "M8"],
        "statistics b": ["S1", "S2", "S3", "S5", "S6", "S7"],
    },
}
# The subdivisions a group lists: what its paper examines.
GROUP_PAPER = {
    ("h645", "core pure"): "Y420/01", ("h645", "mechanics major"): "Y421/01", ("h645", "statistics major"): "Y422/01",
    ("h645", "mechanics minor"): "Y431/01", ("h645", "statistics minor"): "Y432/01", ("h645", "modelling with algorithms"): "Y433/01",
    ("h645", "numerical methods"): "Y434/01", ("h645", "extra pure"): "Y435/01", ("h645", "further pure with technology"): "Y436/01",
    ("h635", "core pure"): "Y410/01", ("h635", "mechanics a"): "Y411/01", ("h635", "statistics a"): "Y412/01",
    ("h635", "modelling with algorithms"): "Y413/01", ("h635", "numerical methods"): "Y414/01",
    ("h635", "mechanics b"): "Y415/01", ("h635", "statistics b"): "Y416/01",
}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "src/lib/questionBankFurtherMathsMei.ts"
    titles = {code: SUBDIVISIONS[code.split(".")[0]][int(code.split(".")[1]) - 1][0] for code in TOPICS}
    outline = {spec: {group: [[TITLE[k], [c for c in sorted(TOPICS, key=lambda c: int(c.split(".")[1])) if c.split(".")[0] == k
                                         and c in PAPER_TOPICS[GROUP_PAPER[spec, group]]]] for k in keys]
                      for group, keys in groups.items()} for spec, groups in OUTLINE.items()}
    open(out, "w").write(
        "// ElevateU's subdivisions of OCR A Level Further Mathematics B (MEI) (H645/H635).\n"
        "// Codes (C2.5, M4.2, S6.3) are ElevateU's, shared by every component that examines\n"
        "// the topic; questions are tagged with them. Each component's outline lists the\n"
        "// topics and subdivisions its paper examines.\n"
        "// Written by scripts/question-bank/mei_further_topics.py: edit the titles there.\n"
        "export const meiFurtherTitles: Record<string, string> = " + json.dumps(titles, ensure_ascii=False, indent=2) + ";\n\n"
        "export const meiFurtherOutline: Record<string, Record<string, [string, string[]][]>> = "
        + json.dumps(outline, ensure_ascii=False, indent=2) + ";\n")
    print("wrote", out)
