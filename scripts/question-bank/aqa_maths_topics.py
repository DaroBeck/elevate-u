"""ElevateU's GCSE Mathematics skills, as the bank's topic list shows them
(src/lib/questionBankFurtherMaths.ts, gcseMathsQuestionBankDetails), with the
words that file an AQA 8300 question under each.

Codes: N Number, A Algebra, R Ratio and proportion, G Geometry and measures,
P Probability, S Statistics; then the section and the skill ("G2.3").
Each term is a regular expression matched, case-insensitively and on word
boundaries, against a part's text and its mark scheme; "term:3" weighs it 3.
"""

TOPICS = {
    # Number
    "N1.1": ["order:2", "ascending:2", "descending:2", "place value:4", "negative numbers?:3", "BIDMAS|BODMAS|priority of operations:5",
             "brackets to make:5", "multiply:1", "divide:1", "subtract:1", "long multiplication:4", "temperature:2", "work out \\d+ ?[×÷]:3",
             "calculation:1", "column:1", "inverse operation:3", "£\\d:2", "costs?:2", "coins?:3", "pence|\\d+p\\b:2", "total cost:3",
             "how many .{0,30}(can|does|will|needed|need):2", "change from:4", "digit:3", "value of the digit:6", "answer to A:5",
             "two calculations:5", "write a number in the box:3", "tick .{0,20}statement:1"],
    "N1.2": ["prime:4", "factors?:2", "multiples?:3", "HCF|highest common factor:6", "LCM|lowest common multiple:6", "product of (its )?prime factors:7",
             "prime factor:6", "common factor:3", "divisible:2", "factor tree:5"],
    "N1.3": ["write down the value of \\d+:3", "work out the value of \\d+:2", "square roots?:4", "cube roots?:5", "squared:2", "cubed:2", "powers? of:2", "square numbers?:4", "cube numbers?:4", "√:2", "∛:4", "reciprocal:3"],
    "N1.4": ["standard form:7", "× ?10:3", "indices:4", "index:3", "power:1", "negative power:4", "fractional (index|power):6", "\\^\\(?-?\\d/\\d:4",
             "x\\d+ ?×:2", "laws of indices:6"],
    "N1.5": ["surds?:7", "rationali[sz]e:7", "exact (value|answer|form):3", "in terms of π:3", "a ?\\+ ?b ?√:4", "√\\d+ ?×:3", "simplest form:2"],
    "N2.1": ["recurring decimal:7", "terminating:5", "as a (fraction|decimal|percentage):5", "convert:2", "0\\.\\d+\\.?:1", "equivalent fractions?:4",
             "mixed number:4", "improper fraction:4", "simplest form:2", "fraction of:1"],
    "N2.2": ["which is (larger|greater|bigger|smaller):4", "compare:3", "better value:5", "best value:5", "order these:3", "largest:2", "smallest:2",
             "express .{0,20} as a (fraction|percentage) of:5", "as a percentage of:5"],
    "N2.3": ["\\d+(\\.\\d+)? ?% of:5", "percentage of:4", "% of:4", "fraction of:3", "discount:4", "VAT:4", "interest:3", "of the (students|people|cars|sweets):1", "remaining:1",
             "×\\s*\\d/\\d:2", "\\d/\\d of:3"],
    "N3.1": ["round(ed)?:3", "decimal places?:4", "significant figures?:5", "estimate:5", "approximate:3", "nearest (whole|integer|10|100):2", "truncat:5"],
    "N3.2": ["hours? (are there )?in|minutes in|length of time|between \\d+\\.\\d+ ?[ap]m:5", "stones?|pounds:2", "kilograms?:2", "measure the:4", "millimetres|centimetres:2", "convert:2", "cm:1", "mm:1", "km:1", "litres?:2", "ml:2", "grams?:1", "kg:1", "metres?:1", "units?:2", "hours? and minutes:3", "timetable:4",
             "minutes:1", "seconds:1", "metric:4", "imperial:5", "miles:2", "currency|exchange rate|euros?|dollars?:4", "cm2|cm²|m2|m²:1", "cm3|cm³:1"],
    "N3.3": ["lower bound:7", "upper bound:7", "bounds?:4", "error interval:8", "≤ ?x ?<:4", "minimum possible:4", "maximum possible:4", "to the nearest:3",
             "truncated:4", "accuracy:3"],
    # Algebra
    "A1.1": ["number machine:6", "input:3", "output:3", "algebra to the correct description|match the algebra:6", "substitut(e|ion):5", "expression:3", "simplify:3", "collect like terms|like terms:5", "formula:2", "n ?= ?-?\\d:2", "when [a-z] ?= ?-?\\d:4",
             "write an expression:5", "term:1", "identity:3", "≡:4", "equation, expression, formula|formula, identity:6"],
    "A1.2": ["expand:5", "factorise:6", "factorise fully:6", "brackets?:2", "difference of two squares:7", "\\(x ?[+-] ?\\d+\\)\\(x:3", "multiply out:5",
             "x2|x²:1", "simplify fully:3", "algebraic fractions?:6"],
    "A1.3": ["rearrange:6", "make [a-z] the subject:7", "subject of the formula:7", "show that:2", "prove:3", "proof:3", "algebraic(ally)?:2",
             "always (even|odd)|odd number|even number|consecutive:3", "change the subject:7", "function:2", "f\\(x\\):3", "fg\\(x\\)|gf\\(x\\)|f-1|f⁻¹|inverse function|composite:6"],
    "A2.1": ["cross the y ?axis|crosses the (x|y) ?axis:5", "gradient:5", "y ?= ?-?\\d*x ?[+-]:4", "straight line:4", "y-intercept|intercept:4", "coordinates?:3", "midpoint:5", "parallel:3",
             "perpendicular:4", "line L:3", "equation of the line:6", "y ?= ?mx ?\\+ ?c:6", "plot(ted)?:1", "axes:1", "\\(\\d+, ?-?\\d+\\):2"],
    "A2.2": ["quadratic graph:5", "graph of y ?= ?x2|graph of y ?= ?x²:5", "turning point:6", "roots?:3", "cubic:4", "reciprocal graph:5", "y ?= ?1/x:5",
             "exponential:4", "sketch:3", "curve:2", "circle .{0,20}centre:3", "x2 ?\\+ ?y2|x² ?\\+ ?y²:6", "tangent:3", "sin x|cos x|tan x:3",
             "graph of y ?=:2", "table of values:4", "draw the graph:3"],
    "A2.3": ["translat:3", "reflect:2", "y ?= ?f\\(x:6", "f\\(x ?[+-]:5", "-f\\(x\\)|f\\(-x\\):6", "distance-time:6", "velocity-time|speed-time:6",
             "conversion graph:6", "real-life graph:5", "area under:5", "rate of change:4", "graph shows:2", "acceleration:4", "travel graph:5"],
    "A3.1": ["solve:4", "equation:2", "quadratic formula:6", "complete the square|completing the square:6", "= ?0:2", "solutions?:2", "x ?= ?:1",
             "iteration|iterative|xn ?\\+ ?1|x[n₀₁₂]:6", "trial and improvement:5"],
    "A3.2": ["simultaneous equations?:8", "solve .{0,30}simultaneous:8", "two equations:3", "intersect(ion)?:3", "both equations:4"],
    "A3.3": ["inequalit(y|ies):7", "<:1", "≤:2", ">:1", "≥:2", "number line:5", "integer values?:4", "region:4", "shade:2", "set notation:3", "satisfy:3"],
    "A4.1": ["sequence:3", "term-to-term:7", "next term:6", "rule:2", "first term:3", "pattern:4", "patterns? (of|in):3", "nth term rule:3"],
    "A4.2": ["arithmetic sequence:6", "geometric (sequence|progression):7", "Fibonacci:7", "triangular numbers?:6", "quadratic sequence:6", "square numbers:2",
             "common ratio:6", "common difference:5"],
    "A4.3": ["nth term:7", "n ?th term:7", "\\d+n ?[+-]:4", "an2|an²:4", "term number:3", "is .{0,20} a term in:6", "in the sequence:2"],
    # Ratio, proportion and rates of change
    "R1.1": ["ratio:6", "share[ds]?:3", "\\d+ ?: ?\\d+:4", "in the ratio:7", "proportion:2", "for every:3", "simplest form:1", "parts:1"],
    "R1.2": ["scale drawing:7", "map:4", "scale:4", "bearing:5", "1 ?cm (represents|to):6", "cm on the map:6", "plan:2", "1 ?: ?\\d{3,}:5"],
    "R1.3": ["similar:4", "enlarge(d|ment)?:3", "scale factor:4", "area scale factor|volume scale factor:7", "areas? .{0,30}similar|similar .{0,30}(area|volume):5",
             "length ratio:4"],
    "R2.1": ["directly proportional:8", "inversely proportional:8", "proportional to:6", "∝:7", "varies (directly|inversely):7", "y ?= ?kx:5",
             "recipe:4", "best buy:4", "takes \\d+ (people|workers|machines):5", "how long would it take:4", "proportion:3"],
    "R2.2": ["increased by \\d+ ?%:6", "percentage (increase|decrease|change|profit|loss):7", "increase .{0,30}by \\d+ ?%:5", "decrease .{0,30}by \\d+ ?%:5", "original (price|value|amount):6",
             "reverse percentage:7", "multiplier:4", "profit:3", "%:1", "sale price:4", "reduced by:3"],
    "R2.3": ["compound interest:8", "depreciat(e|es|ion):7", "per annum:5", "each year:3", "growth:5", "decay:5", "simple interest:6", "after \\d+ years:4",
             "exponential:3", "half-life:5", "increases? by \\d+ ?% (each|every|per):6"],
    "R2.4": ["speed:5", "density:7", "pressure:7", "km/h|m/s|mph|miles per hour|kilometres per hour:5", "g/cm3|g/cm³|kg/m3|kg/m³:7", "N/m2|N/m²:7",
             "rate:3", "per hour:3", "flow:3", "average speed:6", "compound units?:7", "litres per:4", "per minute:3"],
    # Geometry and measures
    "G1.1": ["angles?:3", "polygon:5", "interior angle:7", "exterior angle:7", "parallel lines:5", "alternate|corresponding|co-interior:6", "isosceles:3",
             "angles? (on|in) a (straight line|triangle|quadrilateral):5", "regular (pentagon|hexagon|octagon|polygon):5", "sum of the angles:5",
             "vertically opposite:6", "x°:3", "\\d+°:1", "quadrilateral:2", "kite|rhombus|parallelogram|trapezium:2"],
    "G1.2": ["construct:7", "ruler and compasses:8", "compasses:4", "locus|loci:8", "perpendicular bisector:8", "bisect(or)?:5", "equidistant:6",
             "plan(s)? and elevations?|elevation:7", "nets?:4", "accurately:2"],
    "G1.3": ["congruent:8", "congruence:8", "similar triangles?:7", "SAS|ASA|RHS|SSS:5", "prove .{0,40}(congruent|similar):7", "mathematically similar:7",
             "similar:3"],
    "G1.4": ["reflect(ion)?:4", "rotat(e|ion):5", "translat(e|ion):4", "enlarge(ment)?:5", "centre of (rotation|enlargement):6", "column vector:2",
             "describe fully the single transformation:8", "transformation:6", "invariant:5", "line of symmetry|lines of symmetry|rotational symmetry:6",
             "circle theorem:8", "tangent:3", "chord:5", "cyclic quadrilateral:8", "angle at the centre|semicircle|alternate segment:7", "arc:2", "circumference:2"],
    "G2.1": ["area:3", "perimeter:6", "trapezium:3", "circumference:4", "sector:5", "arc length:6", "π:2", "radius|diameter:2", "semicircle:3",
             "rectangle:2", "triangle:1", "cm2|cm²|m2|m²:2", "compound shape:4"],
    "G2.2": ["volume:6", "surface area:7", "prism:5", "cylinder:5", "cone:6", "sphere:6", "pyramid:6", "frustum:7", "hemisphere:6", "cuboid:5", "cube:2",
             "cm3|cm³|m3|m³:4", "capacity:3", "litres?:1", "cross-section:4"],
    "G2.3": ["Pythagoras:7", "hypotenuse:5", "sin|cos|tan:4", "trigonometry:6", "sine rule:8", "cosine rule:8", "1/2 ?ab ?sin ?C|½ab sin C|area of triangle .{0,20}sin:7",
             "angle of elevation|angle of depression:6", "exact values? of (sin|cos|tan):7", "3D|three-dimensional|space diagonal:3", "right-angled:3", "bearing:2"],
    "G3.1": ["vectors?:4", "column vector:6", "\\(\\s*-?\\d+\\s+-?\\d+\\s*\\)", "a ?\\+ ?b:3", "2a|3b:2", "translates:2", "magnitude:4"],
    "G3.2": ["OA ?=|OB ?=|AB ?=|→:4", "parallel vectors|are parallel|collinear|straight line .{0,20}(vector|points):5", "in terms of a and b:7", "midpoint of:3",
             "vector:3", "prove that .{0,40}(parallel|straight line):5"],
    # Probability
    "P1.1": ["probability scale:8", "likely|unlikely|certain|impossible|evens:5", "even chance:5", "mark .{0,20} on the (probability )?scale:7",
             "probability:2", "0 ?≤ ?p:3"],
    "P1.2": ["relative frequency:8", "experimental probability:8", "expected (number|frequency):7", "estimate .{0,30}(number|times):4", "biased:6", "fair:4",
             "trials?:4", "experiment:3", "spinner:3", "dice|die:2", "frequency tree:7", "how many times would you expect:7"],
    "P1.3": ["mutually exclusive:8", "sum .{0,20}probabilities .{0,10}1|probabilities add up to 1:7", "not (red|blue|green|win):4", "P\\(not:5",
             "probability .{0,40}(red|blue|green|yellow|white|black):2", "either:2", "probability that:2"],
    "P2.1": ["how many .{0,30}(numbers|codes|ways|arrangements|combinations) can be made:7", "using these digits:5", "sample space:8", "list all (the )?(possible )?(outcomes|combinations):7", "possible outcomes:5", "two-way table:6", "Venn diagram:7", "ξ:6",
             "∩|∪:5", "outcomes?:3", "systematic(ally)?:5", "product rule|number of (ways|combinations|codes):6", "combinations:4"],
    "P2.2": ["tree diagram:8", "complete the tree:8", "branches:4"],
    "P2.3": ["independent:6", "dependent:5", "without replacement:7", "with replacement:6", "conditional:7", "given that:5", "and then:2", "both:2",
             "at least one:4", "P\\(A ?and ?B\\)|P\\(A ?∩:5", "second:1", "replaced:4", "does not replace:6"],
    # Statistics
    "S1.1": ["sample:6", "sampling:7", "population:5", "random(ly)?:2", "biased sample|bias:6", "survey:4", "questionnaire:5", "capture-recapture|capture recapture:8",
             "stratified:7", "representative:5", "limitations? of sampling:7"],
    "S1.2": ["frequency table:4", "bar chart:5", "pie chart:7", "pictogram:7", "frequency polygon:7", "histogram:7", "frequency density:8", "stem-and-leaf|stem and leaf:7",
             "line graph|time series|time-series:6", "tally:5", "composite bar|dual bar:6", "two-way table:3", "frequency diagram:5"],
    "S1.3": ["scatter (graph|diagram):8", "correlation:8", "line of best fit:8", "outlier:6", "positive|negative correlation:6", "relationship:2",
             "interpolat|extrapolat:5"],
    "S2.1": ["mean:5", "median:5", "mode|modal:5", "range:4", "average:4", "total of:1", "interquartile range|IQR:5", "quartile:4", "spread:3"],
    "S2.2": ["compare:4", "comparison:4", "box plot:7", "box-and-whisker|box and whisker:7", "consistent:4", "on average:4", "more consistent:6",
             "distributions?:5", "interquartile range:3"],
    "S2.3": ["grouped (frequency|data):7", "estimate (of )?the mean:7", "estimated mean:7", "class interval:6", "modal class:7", "midpoint:3",
             "cumulative frequency:8", "class:2", "group containing the median|interval .{0,30}median:6", "histogram:3"],
}

# A part that only asks for a calculation ("Work out 27 × 52", "Circle the answer to 5 – 7")
# and names no other topic is the four operations.
FALLBACK = ("N1.1", r"\b(work out|calculate|circle the (answer|value)|what is)\b")

# Parts whose wording names no topic keyword, filed by reading the question and its mark scheme.
TOPIC_OVERRIDES = {
    ("8300/1F", "November 2025", "6"): ["N1.1"],        # sharing out sweets
    ("8300/1F", "June 2025", "24"): ["N1.4"], ("8300/1H", "June 2025", "9"): ["N1.4"],      # y = x to a power
    ("8300/1F", "November 2025", "3"): ["G1.1"],                                            # angle and line types
    ("8300/3F", "June 2024", "15"): ["A1.1"],                                                # simplify expressions
    ("8300/1F", "June 2023", "9"): ["N2.1"],                                                # matching equal values
    ("8300/2H", "June 2022", "1"): ["N2.1"], ("8300/1F", "November 2022", "3"): ["N2.2"],
    ("8300/1F", "November 2022", "8"): ["N2.3"],                                            # the rest as a percentage
    ("8300/2F", "November 2022", "17"): ["N1.4"],                                           # 10^8 = 100 million
    ("8300/3F", "November 2022", "27"): ["R2.1"], ("8300/1H", "November 2017", "4"): ["R2.1"],
    ("8300/3F", "November 2021", "5"): ["N1.1"], ("8300/2F", "June 2019", "7"): ["N1.1"],  # bank statements
    ("8300/1H", "November 2020", "1"): ["N2.1"], ("8300/1H", "June 2019", "4"): ["N2.1"],
    ("8300/1H", "June 2019", "19"): ["N2.1"], ("8300/2H", "November 2017", "1"): ["N2.1"],
    ("8300/3F", "June 2019", "3"): ["N2.1"], ("8300/1F", "Sample assessment papers", "3"): ["N2.1"],
    ("8300/1F", "November 2019", "4"): ["N3.1"], ("8300/1H", "November 2019", "14"): ["N1.3"],
    ("8300/1H", "November 2018", "16"): ["N3.1"],                                           # estimating a cube
    ("8300/1F", "November 2019", "23"): ["S1.1"], ("8300/2F", "November 2017", "23"): ["S1.1"],  # discrete data
    ("8300/2H", "November 2019", "3"): ["N2.2"], ("8300/3F", "June 2017", "3"): ["N2.2"],
    ("8300/1F", "June 2018", "19"): ["N2.2"],
    ("8300/1F", "June 2018", "2"): ["N1.1"], ("8300/1F", "November 2017", "4"): ["N1.1"],
    ("8300/2F", "Sample assessment papers", "3"): ["N1.1"],                                  # negative numbers
    ("8300/3F", "June 2018", "18"): ["N1.2"],                                                # multiples of 6
    ("8300/3F", "November 2018", "7"): ["N1.1"], ("8300/2F", "November 2017", "9"): ["A1.3"],
}
