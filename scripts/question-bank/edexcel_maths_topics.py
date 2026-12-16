"""ElevateU's topic codes for Pearson Edexcel A Level Mathematics (9MA0).

The codes are the leaves of the 9MA0 outline in
src/lib/questionBankSpecData/a-level.json: P1-P10 pure (in the specification's
order), S1-S5 statistics and M1-M4 mechanics, each numbered from 1 ("P8.5").

Each term is a regular expression matched, case-insensitively and on word
boundaries, against a question's text and its mark scheme; "term:3" weighs it 3.
"""

TOPICS = {
    # Proof
    "P1.1": ["prove:3", "proof:3", "show that .{0,40}for all:3", "deduction:4", "every (integer|positive):2", "odd:1", "even:1",
             "multiple of:2", "divisible by:3"],
    "P1.2": ["exhaustion:7", "consider(ing)? (each|all) (case|value)s?:4", "all possible:2"],
    "P1.3": ["counter-?example:7", "disprove:6", "not always true:4", "conjecture:3"],
    "P1.4": ["contradiction:7", "irrational:4", "infinitely many primes?:5", "assume .{0,20}(that )?there:3", "for the sake of:3"],
    # Algebra and functions
    "P2.1": ["indices:4", "index:2", "x\\^?-?\\d/\\d:2", "power of:2", "laws of indices:6"],
    "P2.2": ["surds?:6", "rationali[sz]e:6", "a ?\\+ ?b ?√:3", "simplest form:2", "exact (value|form):1"],
    "P2.3": ["quadratic:3", "discriminant:7", "b2 ?- ?4ac:7", "b² ?- ?4ac:7", "complete(d|ing)? the square:5", "real roots:3",
             "repeated root:4", "equal roots:4", "no real roots:4"],
    "P2.4": ["simultaneous(ly)?:6", "intersect(ion|s)?:2", "points? of intersection:3", "meets? the (line|curve):3"],
    "P2.5": ["inequalit(y|ies):6", "set notation:5", "region:2", "range of (possible )?values:4"],
    "P2.6": ["polynomials?:3", "factor theorem:7", "remainder:2", "cubic:3", "quartic:3", "f\\(-?\\d\\) ?= ?0:3", "algebraic division:6",
             "factorise( fully)?:3", "is a factor of:6"],
    "P2.7": ["sketch:3", "asymptotes?:5", "intercepts?:2", "cross(es)? the (x|y)-axis:2", "y ?= ?k/x:3", "proportional:3", "graph of y ?=:2"],
    "P2.8": ["transformations?:5", "translation:5", "stretch(es)?:5", "reflection:4", "y ?= ?f\\(:3", "y ?= ?\\d?f\\(x ?[-+]:5", "maps? onto:3"],
    "P2.9": ["domain:4", "range:2", "composite:6", "inverse function:7", "f ?-1:5", "f\\^?-1:5", "fg\\(x\\):6", "gf\\(x\\):6", "ff\\(:5",
             "one-to-one:5", "many-to-one:5"],
    "P2.10": ["modulus:7", "\\|x\\|:5", "\\|\\s*\\d?x\\s*[-+]\\s*\\d+\\s*\\|:5", "y ?= ?\\|:5"],
    "P2.11": ["partial fractions?:8"],
    # Co-ordinate geometry
    "P3.1": ["straight line:4", "gradient:2", "perpendicular:4", "parallel:3", "y ?- ?y1:5", "midpoint:3", "equation of the line:4",
             "line segment:3", "ax ?\\+ ?by ?\\+ ?c ?= ?0:5"],
    "P3.2": ["circles?:5", "centre:4", "radius:4", "tangent to the circle:6", "\\(x ?[-+] ?\\w+\\)2 ?\\+ ?\\(y:6", "chord:4", "diameter:3"],
    "P3.3": ["parametric:7", "parameter:5", "cartesian equation:6", "x ?= ?\\d*\\s*t\\b:3", "x ?= ?\\d*\\s*(cos|sin) ?[θt] .{0,20}y ?=:4"],
    # Sequences and series
    "P4.1": ["binomial expansion:4", "ascending powers:4", "\\(1 ?\\+ ?\\w+\\)\\^?\\d:2", "coefficient of x\\d*:4", "nCr:4", "Pascal:4",
             "first (three|four) terms:3"],
    "P4.2": ["arithmetic:7", "common difference:7", "sum of the first:3", "first term:2"],
    "P4.3": ["geometric:7", "common ratio:7", "sum to infinity:8", "S∞:8", "\\|r\\| ?< ?1:6"],
    "P4.4": ["recurrence:6", "u ?n ?\\+ ?1:5", "un\\+1:5", "periodic:4", "increasing sequence:4", "decreasing sequence:4", "sigma:4", "Σ:5",
             "sequence:2", "nth term:3"],
    "P4.5": ["valid(ity)? .{0,30}expansion|expansion .{0,30}valid:7", "\\|x\\| ?< ?:5", "\\(1 ?[-+] ?\\w+\\)\\^?-:5", "rational (power|index):6",
             "√\\(1 ?[-+]:5", "negative (power|index):4"],
    # Trigonometry
    "P5.1": ["sine rule:8", "cosine rule:8", "bearing:3", "triangle:1"],
    "P5.2": ["area of (the )?triangle:5", "1/2 ?ab ?sin:7", "½ ?ab ?sin:7"],
    "P5.3": ["exact value:3", "sin ?x:1", "cos ?x:1", "tan ?x:1", "graph of y ?= ?(sin|cos|tan):5", "period(ic)?:2", "unit circle:4"],
    "P5.4": ["identit(y|ies):5", "sin2 ?[θx] ?\\+ ?cos2:6", "tan ?[θx] ?≡:4", "≡:2"],
    "P5.5": ["0 ?(≤|<) ?[θx] ?(≤|<) ?(360|2π|π|180):5", "-?180 ?(≤|<) ?[θx]:5", "solve .{0,40}(sin|cos|tan|sec|cosec|cot):4",
             "trigonometric equation:5"],
    "P5.6": ["radians?:4", "arc length:7", "sector:6", "segment:3", "rθ:5", "small angle:8", "θ is small:7", "approximation .{0,30}(sin|cos|tan):4"],
    "P5.7": ["sec\\b:4", "cosec:5", "cot\\b:5", "arcsin|arccos|arctan:6", "sec ?2:4", "1 ?\\+ ?tan2:5", "1 ?\\+ ?cot2:5"],
    "P5.8": ["compound angle:7", "double angle:7", "sin ?\\(A ?[-+] ?B\\):6", "cos ?\\(A ?[-+] ?B\\):6", "sin ?2[θx]:4", "cos ?2[θx]:4",
             "tan ?2[θx]:4", "addition formula:6"],
    "P5.9": ["R ?cos ?\\([θx] ?[-+] ?α\\):8", "R ?sin ?\\([θx] ?[-+] ?α\\):8", "R ?> ?0:4", "0 ?< ?α ?< ?(90|π/2):5"],
    # Exponentials and logarithms
    "P6.1": ["e\\^?x:2", "exponential:4", "e\\^?-?\\d*[xt]:3", "y ?= ?a\\^?x:3", "gradient .{0,20}e\\^?k?x:4"],
    "P6.2": ["logarithms?:5", "log ?\\d* ?[a-z]:3", "laws of logarithms:6", "log ?a:3", "ln ?\\(:2", "ln ?x:2"],
    "P6.3": ["solve .{0,30}(ln|log|e\\^?|\\d\\^?x):4", "\\d+\\^?x ?=:3", "exact value of x:2", "ln ?\\d:2"],
    "P6.4": ["log ?y ?against:7", "ln ?y ?against:7", "log10:3", "straight line .{0,40}(ln|log):6", "y ?= ?ax\\^?n:4", "y ?= ?ab\\^?x:5",
             "log ?y ?=:4", "line of best fit .{0,40}log:4"],
    "P6.5": ["exponential (model|growth|decay):7", "model .{0,30}e\\^?-?k?t:4", "half-life:5", "initial value:3", "population .{0,40}e\\^?:4",
             "depreciat:4", "decay:3", "growth:2"],
    # Differentiation
    "P7.1": ["first principles:9", "f\\(x ?\\+ ?h\\):7", "h ?→ ?0:7", "δx ?→ ?0:7", "limit:3"],
    "P7.2": ["differentiate:3", "dy/dx:2", "f ?'\\(x\\):3", "derivative:3", "gradient function:4", "gradient of the curve:3"],
    "P7.3": ["tangent:3", "normal:3", "stationary points?:6", "turning points?:5", "maximum:2", "minimum:2", "point of inflection:6",
             "second derivative:5", "d2y/dx2:5", "increasing function:4", "decreasing function:4", "convex:5", "concave:5"],
    "P7.4": ["chain rule:7", "product rule:7", "quotient rule:7", "differentiate .{0,40}(ln|e\\^?|sin|cos|tan):4"],
    "P7.5": ["implicit(ly)?:7", "dy/dt:4", "dx/dt:4", "parametric(ally)?:3", "x2 ?\\+ ?xy:3", "d/dx ?\\(:3"],
    "P7.6": ["rate of (change|increase|decrease):6", "connected rates:7", "dV/dt:6", "dr/dt:6", "dh/dt:6", "rate at which:5"],
    # Integration
    "P8.1": ["integrate:3", "integral:3", "∫:2", "\\+ ?c\\b:2", "indefinite:4", "f ?\\(x\\) ?d ?x:2"],
    "P8.2": ["definite integral:5", "area under:5", "area (of the )?region:4", "exact area:4", "shaded region:3", "limits:2"],
    "P8.3": ["area between:6", "bounded by the (curve|line)s?:4", "region R:4", "finite region:4", "shaded region:3"],
    "P8.4": ["substitution:6", "using the substitution:8", "u ?= ?:2"],
    "P8.5": ["by parts:8", "integration by parts:9"],
    "P8.6": ["partial fractions?:3", "∫ .{0,20}\\(x ?[-+] ?\\d\\)\\(x:3"],
    "P8.7": ["trapezium rule:8", "trapezia:6", "strips:5", "differential equations?:7", "separat(e|ing) the variables:7", "general solution:4",
             "particular solution:5", "dy/dx ?= ?k?y:4", "proportional to .{0,40}rate:3", "volume of revolution:4"],
    # Numerical methods
    "P9.1": ["change of sign:7", "sign change:7", "root .{0,40}between:6", "interval \\[:5", "continuous:3", "locate:3"],
    "P9.2": ["iterat(ion|ive|e):7", "x ?n ?\\+ ?1:6", "xn\\+1:6", "cobweb:7", "staircase:7", "converge(s|nce)?:2"],
    "P9.3": ["Newton[–-]Raphson:9", "x1 ?= ?x0 ?-:6"],
    # Vectors
    "P10.1": ["vectors?:2", "i ?\\+ ?\\d*j\\b:3", "\\d+i ?[-+] ?\\d+j:4", "magnitude:4", "unit vector:5", "direction:2", "column vector:4"],
    "P10.2": ["position vector:6", "→:2", "OA:2", "AB ?=:2", "distance between:3", "midpoint:2"],
    "P10.3": ["resultant:3", "parallelogram:4", "collinear:5", "ratio .{0,20}(divides|line):3", "geometric(al)? problem:3"],
    "P10.4": ["k\\b:1", "\\d+i ?[-+] ?\\d+j ?[-+] ?\\d+k:7", "three dimensions:6", "3D:4", "\\(x, ?y, ?z\\):5"],
    # Statistics
    "S1.1": ["population:4", "sample:2", "census:6", "sampling frame:6", "sampling units?:6", "large data set:4"],
    "S1.2": ["random sampl(e|ing):5", "systematic sampl(e|ing):7", "stratified:7", "quota sampl(e|ing):7", "opportunity sampl(e|ing):7",
             "sampling method:5", "simple random:6"],
    "S2.1": ["histogram:6", "box plot:6", "cumulative frequency:6", "frequency density:6", "stem and leaf:5", "frequency polygon:5",
             "interpolat(e|ion):5", "grouped frequency:3", "class width:4"],
    "S2.2": ["mean:2", "median:3", "standard deviation:4", "variance:4", "interquartile range:4", "quartiles?:3", "Σx:4", "Σx2:5",
             "coding:5", "y ?= ?x ?- ?\\d+:2", "percentile:4", "\\bx̄:3"],
    "S2.3": ["outliers?:7", "anomal(y|ies|ous):5", "clean(ing)? (the )?data:7", "Q3 ?\\+ ?1\\.5:6", "Q1 ?- ?1\\.5:6"],
    "S2.4": ["correlation:5", "scatter (diagram|graph):6", "regression line:6", "explanatory variable:6", "response variable:6",
             "interpolation|extrapolation:4", "line of best fit:3"],
    "S3.1": ["mutually exclusive:7", "independent:4", "P\\(A ?∩ ?B\\):5", "P\\(A ?∪ ?B\\):5", "probability:1"],
    "S3.2": ["venn diagram:7", "tree diagram:7", "two-way table:5", "sample space:5"],
    "S3.3": ["conditional probability:8", "given that:4", "P\\(\\w ?\\| ?\\w\\):6", "P\\(A ?\\| ?B\\):6"],
    "S4.1": ["discrete random variable:6", "probability distribution:5", "discrete uniform:6", "P\\(X ?= ?x\\):5", "probability function:5",
             "cumulative distribution:3"],
    "S4.2": ["binomial:6", "B\\(\\s*\\d+:7", "X ?~ ?B:7", "independent trials:4", "fixed number of trials:5"],
    "S4.3": ["normal distribution:7", "Normally distributed:7", "N\\(\\s*\\d+:7", "X ?~ ?N:7", "z-?value:5", "standard normal:6", "σ:2", "μ:2",
             "points of inflection:3"],
    "S4.4": ["continuity correction:8", "approximat(e|ion) .{0,40}normal:6", "normal approximation:8"],
    "S5.1": ["hypothesis test:4", "H0:4", "H1:4", "null hypothesis:4", "alternative hypothesis:4", "significance level:4", "critical region:4",
             "p-value:4", "one-tail(ed)?:3", "two-tail(ed)?:3", "actual significance level:6", "evidence (to suggest|that):2"],
    "S5.2": ["binomial .{0,40}test:6", "proportion:2", "B\\(\\s*\\d+ ?, ?0\\.:3", "critical region:2", "X ?≤ ?\\d+:2"],
    "S5.3": ["(product[- ]moment|correlation) coefficient:6", "\\bρ\\b:7", "PMCC:7", "test .{0,30}correlation:7", "critical value:3",
             "r ?= ?-?0\\.\\d+:3"],
    "S5.4": ["sample mean:6", "X̄:6", "test .{0,30}mean:6", "μ ?= ?\\d:4", "population mean:5", "σ2/n|σ/√n:7"],
    # Mechanics
    "M1.1": ["SI units?:7", "units? of:3", "kg m s:5", "newtons?:1", "dimension:3"],
    "M1.2": ["modelling assumption:8", "model(led)? as a particle:6", "light inextensible:4", "smooth:2", "rough:1", "refine(ment)? .{0,20}model:6",
             "limitation of the model:7", "criticism:5", "light rod:3", "uniform rod:2"],
    "M1.3": ["scalar:5", "speed:1", "velocity vector:3", "magnitude of the velocity:4"],
    "M2.1": ["displacement:4", "velocity:2", "acceleration:2", "distance travelled:3", "at rest:2", "speed:1"],
    "M2.2": ["velocity[–-]time graph:7", "speed[–-]time graph:7", "displacement[–-]time graph:7", "distance[–-]time graph:7", "area under the graph:3",
             "gradient of the graph:3", "sketch .{0,30}graph:2"],
    "M2.3": ["constant acceleration:6", "suvat:7", "v2 ?= ?u2:6", "s ?= ?ut:6", "v ?= ?u ?\\+ ?at:6", "retardation|decelerat:4", "freely under gravity:5",
             "projected vertically:5"],
    "M2.4": ["v ?= ?\\d*t2:4", "a ?= ?dv/dt:6", "v ?= ?ds/dt:6", "variable acceleration:7", "v ?= ?.{0,20}t ?\\^?\\d:3", "differentiat:2", "integrat:2"],
    "M2.5": ["projectile:7", "projected .{0,40}angle:6", "angle of elevation:4", "horizontal distance:3", "range of the projectile:6",
             "trajectory:5", "time of flight:6", "greatest height:4"],
    "M3.1": ["force diagram:7", "weight:2", "reaction:2", "normal reaction:4", "tension:3", "thrust:3", "resultant force:4", "equilibrium:2"],
    "M3.2": ["Newton's (first|second|third) law:7", "F ?= ?ma:7", "mass of \\d+ ?kg:1", "lift:3", "driving force:4", "resistance:3"],
    "M3.3": ["connected particles?:7", "pulley:6", "light inextensible string:4", "tow(s|ing|bar)?:5", "car .{0,30}trailer:5", "string breaks:5",
             "particles? P and Q:3"],
    "M3.4": ["resolv(e|ing):5", "inclined plane:6", "plane inclined:6", "slope:2", "angle α:2", "tan ?α ?= ?:4", "components?:2",
             "i ?\\+ ?\\d*j\\) ?N:5", "rough (inclined )?plane:4"],
    "M3.5": ["coefficient of friction:8", "friction:5", "μ:3", "limiting equilibrium:6", "on the point of (sliding|slipping|moving):6", "F ?= ?μR:7"],
    "M4.1": ["moments?:5", "turning effect:5", "about (the point )?[A-Z]\\b:3", "lever:3"],
    "M4.2": ["rod:3", "beam:4", "plank:4", "ladder:6", "rests? on (two )?supports?:5", "about to tilt:7", "on the point of tilting:7", "hinge:4",
             "pivot:4", "centre of mass:3", "non-uniform:4", "uniform rod:4", "equilibrium:2"],
}

PURE = {f"P{n}" for n in range(1, 11)}
STATS = {f"S{n}" for n in range(1, 6)}
MECH = {f"M{n}" for n in range(1, 5)}
# Topics each component examines: Papers 1 and 2 pure, Paper 3 section A
# statistics, section B mechanics ("9MA0/3" is the specimen's single paper).
PAPER_TOPICS = {"9MA0/1": PURE, "9MA0/2": PURE, "9MA0/31": STATS, "9MA0/32": MECH, "9MA0/3": STATS | MECH}


def topic_of(key):
    """"P8" for "P8"."""
    return key
