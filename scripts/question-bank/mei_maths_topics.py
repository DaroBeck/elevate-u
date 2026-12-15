"""ElevateU's subdivisions of OCR A Level Mathematics B (MEI) (H640/H630).

Keys are ElevateU's for the specification's topics, the same at AS and A level
(AS numbers its mechanics topics differently): P1-P11 pure, M1-M7 mechanics,
S1-S5 statistics. Each holds short learner-facing subdivisions, numbered from 1
("P9.3"). `python3 mei_maths_topics.py` writes the titles to
src/lib/questionBankMaths.ts.

Each term is a regular expression matched, case-insensitively and on word
boundaries, against a question's text and its mark scheme; "term:3" weighs it 3.
"""
import json
import sys

# key, the outline topic titles it matches, subdivisions
TOPICS_BY_KEY = [
    ("P1", ["Proof"], [
        ("Proof by deduction and exhaustion", ["prove:3", "proof:3", "show that .{0,40}for all:3", "deduction:3", "exhaustion:5", "every (integer|positive):2",
                                                "odd:1", "even:1", "multiple of:2", "divisible by:3"]),
        ("Disproof by counterexample", ["counter-?example:6", "disprove:5", "not always true:4", "conjecture:3", "false:1"]),
        ("Proof by contradiction", ["contradiction:6", "irrational:4", "infinitely many primes?:5", "assume .{0,20}(that )?there:3", "suppose:1"]),
    ]),
    ("P2", ["Algebra"], [
        ("Indices and surds", ["surds?:5", "rationali[sz]e:5", "indices:3", "√:1", "simplest form:2", "a ?\\+ ?b ?√:3", "exact (value|form):1"]),
        ("Quadratics and the discriminant", ["quadratic:3", "discriminant:6", "b2 ?- ?4ac:6", "b² ?- ?4ac:6", "complete(d|ing)? the square:5",
                                             "real roots:3", "repeated root:4", "no real roots:4", "turning point:1"]),
        ("Simultaneous equations and inequalities", ["simultaneous:5", "inequalit(y|ies):5", "set notation:4", "region:2", "intersect(ion)?:2", "solve .{0,20}<:2"]),
        ("Polynomials and the factor theorem", ["polynomials?:3", "factor theorem:6", "remainder:2", "cubic:3", "quartic:3", "f\\(-?\\d\\) ?= ?0:3",
                                                 "algebraic division:5", "factorise( fully)?:3"]),
        ("Partial fractions", ["partial fractions?:7"]),
        ("Binomial expansion", ["binomial expansion:6", "expand .{0,30}ascending powers:5", "ascending powers:5", "coefficient of x\\d*:4", "expansion:3", "nCr|\\(n r\\):3",
                                "valid(ity)? .{0,30}expansion|expansion .{0,30}valid:5", "\\(1 ?\\+ ?\\w+\\)\\^?-?\\d", "Pascal:4"]),
    ]),
    ("P3", ["Functions"], [
        ("Domain, range, composite and inverse functions", ["domain:4", "range:2", "composite:5", "inverse function:6", "f\\^?-1:5", "fg\\(x\\):5", "gf\\(x\\):5",
                                                            "one-to-one:5", "many-to-one:5", "mapping:3"]),
        ("The modulus function", ["modulus:7", "\\|x\\|:5", "\\|\\s*\\d?x\\s*[-+]\\s*\\d+\\s*\\|:5"]),
    ]),
    ("P4", ["Graphs"], [
        ("Sketching curves and asymptotes", ["sketch:3", "asymptotes?:5", "intercepts?:3", "graph of y ?=:2", "cubic graph:3", "reciprocal:3", "y ?= ?k/x:3"]),
        ("Transformations of graphs", ["transformations?:5", "translation:5", "stretch(es)?:5", "reflection:4", "scale factor:3", "f\\(x ?[-+] ?\\w\\):3", "af\\(x\\):3", "f\\(ax\\):3"]),
        ("Proportion and modelling with graphs", ["proportional:5", "inversely proportional:6", "∝:6", "directly proportional:6"]),
    ]),
    ("P5", ["Coordinate geometry"], [
        ("Straight lines", ["straight line:4", "gradient:2", "perpendicular:4", "parallel:3", "y ?- ?y1:5", "midpoint:3", "equation of the line:4", "line segment:2"]),
        ("Circles", ["circles?:5", "centre:4", "radius:4", "tangent to the circle:6", "\\(x ?[-+] ?\\w\\)2 ?\\+ ?\\(y:6", "chord:4", "diameter:3"]),
        ("Parametric equations", ["parametric:7", "parameter:5", "cartesian equation:6", "x ?= ?\\d*t:3", "x ?= ?\\d*\\s*cos ?θ .{0,20}y ?=:4"]),
    ]),
    ("P6", ["Sequences and series"], [
        ("Sequences, recurrence and sigma notation", ["sequences?:3", "recurrence:5", "u ?n ?\\+ ?1:5", "un\\+1:5", "periodic:4", "increasing sequence:4", "decreasing sequence:4",
                                                      "sigma:5", "Σ:5", "converge(s|nt)?:2", "diverge(s|nt)?:3", "nth term:3"]),
        ("Arithmetic sequences and series", ["arithmetic:7", "common difference:6", "first term:2", "sum of the first:3"]),
        ("Geometric sequences and series", ["geometric:7", "common ratio:6", "sum to infinity:7", "S∞:7", "\\|r\\| ?< ?1:6"]),
    ]),
    ("P7", ["Trigonometry"], [
        ("Sine and cosine rules and triangle area", ["sine rule:7", "cosine rule:7", "1/2 ?ab ?sin ?C:6", "½ab ?sin:6", "area of (the )?triangle:4", "bearing:3", "triangle:1"]),
        ("Radians, arcs and sectors", ["radians?:4", "arc length:7", "sector:6", "segment:3", "rθ:5", "½ ?r2 ?θ:6"]),
        ("Trigonometric graphs and equations", ["sin ?x:1", "cos ?x:1", "tan ?x:1", "0° ?(≤|<) ?[θx]:4", "0 ?(≤|<) ?[θx] ?(≤|<) ?(360|2π|π):4", "solve .{0,40}(sin|cos|tan):4",
                                                 "period(ic)?:2", "trigonometric equation:5", "arcsin|arccos|arctan:4"]),
        ("Identities, sec, cosec and cot", ["identit(y|ies):5", "sec\\b:4", "cosec:5", "cot\\b:5", "sin2 ?[θx] ?\\+ ?cos2:6", "sin ?2[θx]:4", "cos ?2[θx]:4", "double angle:6",
                                            "compound angle:6", "sin ?\\(A ?[-+] ?B\\):6", "tan2:3", "1 ?\\+ ?tan2:5"]),
        ("R cos(θ – α) and small angles", ["R ?cos ?\\([θx] ?[-+] ?α\\):8", "R ?sin ?\\([θx] ?[-+] ?α\\):8", "R ?> ?0:4", "small angle:8", "θ is small:7",
                                            "approximation .{0,30}(sin|cos|tan):4"]),
    ]),
    ("P8", ["Exponentials and logarithms"], [
        ("Exponential functions and e", ["e\\^?x:2", "ex:1", "exponential:4", "e\\^?-?\\d*[xt]:3", "natural logarithm:3", "ln ?x:2"]),
        ("Laws of logarithms and equations", ["logarithms?:5", "log ?\\d* ?[a-z]:3", "laws of logarithms:6", "log ?a:3", "ln ?\\(:2", "solve .{0,30}(ln|log|e\\^):4", "\\d+ ?x ?= ?\\d+:1"]),
        ("Exponential models and log graphs", ["exponential (model|growth|decay):7", "model .{0,30}e\\^?-?k?t:4", "half-life:5", "ln ?y ?against:7", "log ?y ?against:7",
                                               "straight line .{0,40}(ln|log):6", "y ?= ?ax\\^?n:4", "y ?= ?ab\\^?x:5", "y ?= ?k ?e:4", "initial value:3"]),
    ]),
    ("P9", ["Calculus"], [
        ("Differentiation from first principles", ["first principles:8", "f\\(x ?\\+ ?h\\):7", "limit:3", "δx:4", "h ?→ ?0:7"]),
        ("Differentiation: chain, product and quotient rules", ["chain rule:6", "product rule:6", "quotient rule:6", "differentiate:3", "dy/dx:2", "derivative:3",
                                                                "d/dx:3"]),
        ("Tangents, normals and stationary points", ["tangent:3", "normal:3", "stationary points?:6", "turning points?:5", "maximum:2", "minimum:2", "point of inflection:6",
                                                     "second derivative:5", "d2y/dx2:5", "increasing function:4", "decreasing function:4", "convex:5", "concave:5", "rate of change:3"]),
        ("Implicit and parametric differentiation", ["implicit(ly)?:7", "dy/dt:4", "dx/dt:4", "parametric(ally)?:3", "connected rates:6", "x2 ?\\+ ?xy:3"]),
        ("Integration and areas", ["integrate:3", "integral:3", "∫:2", "area (of the )?region:5", "area under:5", "area between:6", "definite integral:4", "indefinite integral:4",
                                   "shaded region:4", "\\+ ?c\\b:2"]),
        ("Integration by substitution and parts", ["substitution:6", "by parts:7", "u ?= ?:2", "integration by:5", "using the substitution:7"]),
        ("Differential equations", ["differential equation:8", "separat(e|ing) (the )?variables:7", "general solution:5", "particular solution:5", "dP/dt:5", "dv/dt:3", "dy/dx ?= ?k:4"]),
    ]),
    ("P10", ["Numerical methods"], [
        ("Locating roots by change of sign", ["change of sign:7", "sign change:7", "root lies between:6", "locate:3", "interval:2", "continuous:3"]),
        ("Iteration and Newton–Raphson", ["iteration:6", "iterative:6", "Newton[- ]Raphson:8", "x ?n ?\\+ ?1:5", "xn\\+1:5", "staircase:6", "cobweb:6", "converge:3", "fixed point:4"]),
        ("Numerical integration", ["trapezium rule:8", "strips:5", "ordinates:5", "over-?estimate:4", "under-?estimate:4", "midpoint rule:6"]),
    ]),
    ("P11", ["Vectors"], [
        ("Vectors in two and three dimensions", ["vectors?:3", "magnitude:3", "unit vector:5", "position vector:5", "i ?\\+ ?j:3", "column vector:4", "\\(\\s*-?\\d+\\s+-?\\d+\\s+-?\\d+\\s*\\):2"]),
        ("Vector geometry", ["parallelogram:5", "collinear:6", "ratio .{0,20}(divides|line segment):4", "OA:2", "AB→:3", "midpoint of:2"]),
    ]),
    ("M1", ["Models and quantities"], [
        ("Units, models and assumptions", ["modelling assumptions?:6", "particle:2", "light (and )?inextensible:4", "smooth:2", "units?:2", "dimensions:3", "model .{0,30}(refine|improve|limitation):4", "SI:2"]),
    ]),
    ("M2", ["Kinematics in one dimension"], [
        ("Displacement–time and velocity–time graphs", ["velocity-time graph:6", "velocity–time graph:6", "displacement-time:6", "speed-time:5", "area under .{0,30}velocity:5", "gradient .{0,20}velocity:3"]),
        ("Constant acceleration (suvat)", ["constant acceleration:6", "suvat:7", "uniform acceleration:6", "decelerat(es|ion):4", "starts from rest:3", "v ?= ?u ?\\+ ?at:6", "s ?= ?ut:6", "v2 ?= ?u2:6"]),
        ("Variable acceleration", ["variable acceleration:7", "v ?= ?\\d*t2:4", "a ?= ?dv/dt:6", "velocity .{0,20}t\\s*(seconds|s)\\b.{0,40}given by:4", "displacement .{0,40}t3:4"]),
    ]),
    ("M3", ["Kinematics in two dimensions"], [
        ("Motion with vectors", ["position vector:5", "velocity vector:5", "i ?\\+ ?j:3", "\\(\\s*-?\\d+\\s+-?\\d+\\s*\\) ?m ?s-1:4", "east and north:5", "unit vectors i and j:5", "speed of .{0,30}at time:3", "direction of motion:3"]),
    ]),
    ("M4", ["Projectiles"], [
        ("Projectile motion", ["projectiles?:7", "projected:6", "trajectory:6", "horizontal range:6", "maximum height:5", "angle of projection:7", "launched:4", "thrown:3", "kicked:4", "ball is hit:4"]),
    ]),
    ("M5", ["Forces"], [
        ("Resolving forces and equilibrium", ["resolv(e|ing):6", "equilibrium:5", "resultant (force)?:5", "components?:3", "force diagram:5", "in equilibrium:5", "N\\b:1"]),
        ("Friction", ["friction(al)?:6", "coefficient of friction:7", "μ:5", "limiting:5", "rough:4", "on the point of (sliding|moving):6"]),
        ("Weight, tension and normal reaction", ["tension:5", "normal reaction:6", "weight:3", "string:2", "rod:2", "thrust:4", "inextensible:3"]),
    ]),
    ("M6", ["Newton's laws of motion"], [
        ("Newton's second law", ["Newton'?s second law:7", "N2L:6", "F ?= ?ma:7", "driving force:5", "resistance:3", "mass of \\d+ ?kg:2", "accelerat(e|ion):1"]),
        ("Connected particles and pulleys", ["connected particles:7", "pulley:7", "towing|tows:5", "car .{0,20}trailer:6", "coupling:5", "tow-?bar:6", "lift:3", "over a .{0,20}pulley:6"]),
        ("Motion on a slope", ["inclined plane:7", "slope:5", "incline:5", "angle of the slope:6", "plane inclined:7"]),
    ]),
    ("M7", ["Rigid bodies"], [
        ("Moments and equilibrium of rigid bodies", ["moments?:7", "taking moments:7", "ladder:6", "beam:5", "rod .{0,30}(hinged|resting|supported):5", "pivot:5", "uniform (rod|beam|plank):5",
                                                     "centre of mass:5", "about to (tip|tilt):6", "hinge:5", "plank:5"]),
    ]),
    ("S1", ["Statistical sampling", "Sampling"], [
        ("Sampling methods and bias", ["sampl(e|ing):3", "random sample:4", "opportunity:5", "systematic:5", "stratified:6", "quota:6", "cluster:5", "self-selected:6", "population:2",
                                       "bias(ed)?:4", "census:5", "sampling frame:6", "representative:4"]),
    ]),
    ("S2", ["Data presentation and interpretation"], [
        ("Diagrams: histograms, box plots, cumulative frequency", ["histogram:6", "box plot:6", "box and whisker:6", "cumulative frequency:6", "frequency density:6", "stem and leaf:6",
                                                                   "scatter diagram:2", "pie chart:4", "bar chart:4", "frequency polygon:5"]),
        ("Averages, spread and outliers", ["mean:2", "median:3", "mode:2", "standard deviation:4", "variance:3", "interquartile range:5", "quartiles?:4", "outliers?:5",
                                           "skew(ed|ness)?:4", "Σx:4", "Σx2:5", "range:1", "summary statistics:4"]),
        ("Bivariate data and correlation", ["correlation:4", "scatter (diagram|graph|plot):5", "regression:5", "line of best fit:5", "bivariate:6", "association:4", "extrapolat:4", "interpolat:3"]),
        ("The large data set", ["large data set:8", "pre-release:6", "spreadsheet:3", "LDS:6"]),
    ]),
    ("S3", ["Probability"], [
        ("Venn diagrams, tree diagrams and combined events", ["Venn diagram:6", "tree diagram:6", "mutually exclusive:6", "P\\(A ?∪ ?B\\):5", "P\\(A ?∩ ?B\\):4", "two-way table:5",
                                                              "at least one:3", "probability:2", "outcomes:2"]),
        ("Conditional probability and independence", ["conditional probability:7", "P\\(A ?\\| ?B\\):7", "given that:4", "independent events?:6", "independence:6", "P\\(\\w ?\\| ?\\w\\):6"]),
    ]),
    ("S4", ["Probability distributions"], [
        ("Discrete random variables", ["discrete random variable:7", "probability distribution:5", "P\\(X ?= ?r\\):4", "E\\(X\\):5", "uniform distribution:5", "table .{0,30}P\\(X:4", "sum of the probabilities:4"]),
        ("The binomial distribution", ["binomial:6", "B\\(\\d+, ?0?\\.\\d+\\):7", "X ?~ ?B:7", "n ?= ?\\d+ ?(and|,) ?p:5", "successes:4", "trials:3"]),
        ("The normal distribution", ["normal distribution:7", "Normally distributed:7", "N\\(\\s*\\d+:7", "X ?~ ?N:7", "z-?value:5", "standard normal:6", "points of inflection:4",
                                     "normal curve:5", "σ:2", "μ:2", "continuity correction:5", "approximat(e|ion) .{0,30}normal:5"]),
    ]),
    ("S5", ["Statistical hypothesis testing"], [
        ("Hypothesis tests for a proportion (binomial)", ["hypothesis test:5", "H0:5", "H1:5", "null hypothesis:5", "alternative hypothesis:5", "significance level:5", "critical region:6",
                                                          "p-value:5", "one-tail(ed)?:4", "two-tail(ed)?:4", "binomial .{0,40}test:6", "evidence (to suggest|that):3"]),
        ("Hypothesis tests for a mean (normal)", ["sample mean:6", "X̄:6", "test .{0,30}mean:6", "μ ?= ?\\d:4", "population mean:5", "σ2/n|σ/√n:7"]),
        ("Hypothesis tests for correlation", ["(product[- ]moment|correlation) coefficient:6", "\\bρ\\b:6", "PMCC:7", "Spearman:7", "rank correlation:7", "test .{0,30}correlation:7", "critical value:3"]),
    ]),
]

SUBDIVISIONS = {key: subs for key, titles, subs in TOPICS_BY_KEY}
TITLES = {title: key for key, titles, subs in TOPICS_BY_KEY for title in titles}

# Topics each component examines: Paper 1 pure and mechanics, Paper 2 pure and
# statistics, Paper 3 pure (its comprehension section is left out of the bank).
PURE = {f"P{n}" for n in range(1, 12)}
PAPER_TOPICS = {
    "H640/01": PURE | {f"M{n}" for n in range(1, 8)},
    "H640/02": PURE | {f"S{n}" for n in range(1, 6)},
    "H640/03": PURE,
    "H630/01": PURE | {"M1", "M2", "M5", "M6"},
    "H630/02": PURE | {f"S{n}" for n in range(1, 6)},
}

TOPICS = {f"{key}.{i + 1}": terms for key, subs in SUBDIVISIONS.items() for i, (_, terms) in enumerate(subs)}


def topic_of(key):
    """"P9" for "P9"."""
    return key


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "src/lib/questionBankMaths.ts"
    keys = ",\n".join(f"  {json.dumps(t)}: {json.dumps(k)}" for k, titles, _ in TOPICS_BY_KEY for t in titles)
    rows = ",\n".join(f"  {json.dumps(k)}: {json.dumps([t for t, _ in subs], ensure_ascii=False)}" for k, subs in SUBDIVISIONS.items())
    open(out, "w").write(
        "// Short learner-facing subdivisions of OCR A Level Mathematics B (MEI) (H640/H630).\n"
        "// Topic keys (P9 Calculus, M4 Projectiles, S5 Hypothesis testing) and the numbered\n"
        "// children (\"P9.3\") are ElevateU's, the same at AS and A level.\n"
        "// Written by scripts/question-bank/mei_maths_topics.py: edit the titles there.\n"
        "export const meiMathsTopicKeys: Record<string, string> = {\n" + keys + ",\n};\n\n"
        "export const meiMathsSubdivisions: Record<string, readonly string[]> = {\n" + rows + ",\n};\n")
    print("wrote", out)
