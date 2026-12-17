import type { FsmqPracticePack } from "./topicPracticeFsmq";

export const extraFsmqPractice: readonly FsmqPracticePack[] = [
  {
    key: "factor-theorem", title: "Use the factor theorem to find a missing coefficient", chapter: "Polynomials and functions",
    skill: "Factors and the factor theorem", spec: "AL4",
    worksheet: [
      {prompt:"Show that x - 2 is a factor of f(x) = x^3 - 5x + 2.",steps:["f(2) = 8 - 10 + 2 = 0.","A zero at 2 means x - 2 is a factor."]},
      {prompt:"Find k if x + 3 is a factor of f(x) = x^2 + kx - 12.",steps:["Substitute -3, not 3, into f.","9 - 3k - 12 = 0, so k = -1."]},
      {prompt:"Find a if x - 4 is a factor of x^3 + ax^2 - 16.",steps:["Substitute x = 4: 64 + 16a - 16 = 0.","16a = -48, so a = -3."]},
    ],
    exam: [
      {prompt:"The polynomial f(x) = x^3 + ax^2 - 5x - 6 has factor x + 1. Find a, then factorise f(x) completely.",marks:5,steps:["f(-1) = -1 + a + 5 - 6 = 0, so a = 2.","Divide x^3 + 2x^2 - 5x - 6 by x + 1 to obtain x^2 + x - 6.","Factor the quadratic as (x + 3)(x - 2).","So f(x) = (x + 1)(x + 3)(x - 2)."]},
      {prompt:"Both x - 1 and x + 2 are factors of x^3 + ax^2 + bx + 4. Find a and b.",marks:5,steps:["Substitute x = 1: a + b = -5.","Substitute x = -2: 4a - 2b = 4, or 2a - b = 2.","Adding the equations gives 3a = -3, so a = -1 and b = -4."]},
    ],
  },
  {
    key: "recurrence-modelling", title: "Build and use a recurrence from a changing quantity", chapter: "Sequences and recurrence relationships",
    skill: "Modelling with recurrence relationships", spec: "AL10–AL11",
    worksheet: [
      {prompt:"A machine starts with 40 litres. Each hour 3 litres are used. Write a recurrence and find the amount after 4 hours.",steps:["Let V_n be litres after n hours. V_0 = 40 and V_(n+1) = V_n - 3 while sufficient liquid remains.","40, 37, 34, 31, 28, so V_4 = 28 litres."]},
      {prompt:"A fund starts with £100. At each year end, it grows by 5%, then £20 is deposited. Find its value after two years.",steps:["The multiplier is 1.05. Use B_(n+1) = 1.05 B_n + 20, with B_0 = 100.","B_1 = 125; B_2 = 1.05(125) + 20 = £151.25."]},
      {prompt:"A balance follows B_(n+1) = 0.9 B_n + 6. Find the opening balance that would never change.",steps:["An unchanged amount satisfies B = 0.9 B + 6.","Thus 0.1 B = 6 and the starting balance is 60."]},
    ],
    exam: [
      {prompt:"A store starts with 40 boxes. Every day it sells 25% of the stock, then receives 18 boxes. Write a recurrence and find the first day end when stock exceeds 55 boxes. Treat fractional stock as a modelling approximation.",marks:5,steps:["Let B_0 = 40 and B_(n+1) = 0.75 B_n + 18.","The first three values are 48, 54 and 58.5.","The first value strictly above 55 is B_3, so day 3."]},
      {prompt:"Explain what would have to change in that recurrence if the 18 boxes arrive before the daily sales. Find the new day-one stock.",marks:3,steps:["The sales now act on B_n + 18, so B_(n+1) = 0.75(B_n + 18).","After day 1 this gives 0.75(40 + 18) = 43.5 boxes in the model."]},
    ],
  },
  {
    key: "linear-programming-vertices", title: "Find a feasible region and optimise at its vertices", chapter: "Linear inequalities",
    skill: "Linear programming: finding and optimising the objective function", spec: "AL9; CG6–CG8",
    worksheet: [
      {prompt:"For x >= 0, y >= 0 and x + 2y <= 8, list the vertices of the feasible region.",steps:["The positively oriented axes and x + 2y = 8 enclose a triangle.","Put y = 0 and then x = 0 to find intercepts. The vertices are (0,0), (8,0), (0,4)."]},
      {prompt:"For x >= 0, y >= 0, x + y <= 7, x <= 4, find the greatest value of 3x + 2y.",steps:["The vertices are (0,0), (4,0), (4,3), (0,7).","The objective values are 0, 12, 18 and 14 respectively; the greatest is 18."]},
      {prompt:"Find the intersection of 2x + y = 12 and x + 2y = 12. Does it satisfy x + y <= 7?",steps:["Subtract to obtain x - y = 0, so x = y = 4.","Their sum is 8, so that vertex is excluded by x + y <= 7."]},
    ],
    exam: [
      {prompt:"A workshop makes x stools and y shelves. The constraints are x,y >= 0, 2x + y <= 14 and x + 2y <= 13. Each stool earns £24 and each shelf £20. Find the most profitable feasible mix using the vertices.",marks:6,steps:["The objective is P = 24x + 20y.","The axis vertices are (0,0), (7,0) and (0,6.5). The constraints meet at (5,4).","The respective returns are £0, £168, £130 and £200.","The maximum for the continuous region occurs at (5,4), which is also an integer mix."]},
      {prompt:"At the same workshop the owner wants at least 2 shelves. Does this affect the maximum profit? Explain without recalculating all the new vertices.",marks:2,steps:["The new region is a subset of the old one, so cannot exceed £200.","The existing maximiser (5,4) still satisfies y >= 2, so the highest profit remains £200."]},
    ],
  },
  {
    key: "trig-equations-interval", title: "Find every trigonometric solution in a stated interval", chapter: "Trigonometric functions",
    skill: "Trigonometric equations in a given interval", spec: "PT1; PT3–PT5",
    worksheet: [
      {prompt:"Solve sin x = 0.5 for 0 <= x < 360 degrees.",steps:["The reference angle is 30 degrees.","Sine is positive in quadrants I and II, giving 30 and 150 degrees."]},
      {prompt:"Solve tan x = -1 for 0 <= x < 360 degrees.",steps:["One angle is -45 degrees. Tangent has period 180 degrees.","Add 180 and 360 to obtain 135 and 315 degrees."]},
      {prompt:"Solve cos(2x) = 0.5 for 0 <= x <= 180 degrees.",steps:["Set u = 2x so that 0 <= u <= 360 degrees.","u is 60 or 300 degrees; divide by 2 to obtain x = 30 or 150 degrees."]},
    ],
    exam: [
      {prompt:"Use sin^2(x) + cos^2(x) = 1 to solve 2cos^2(x) + sin x - 2 = 0 for 0 <= x < 360 degrees.",marks:5,steps:["Replace cos^2(x) with 1 - sin^2(x). The equation becomes sin x(1 - 2sin x) = 0.","For sin x = 0, x = 0 or 180 degrees; 360 is outside the interval.","For sin x = 1/2, x = 30 or 150 degrees.","So x is 0, 30, 150 or 180 degrees."]},
      {prompt:"Solve tan(2x) = sqrt(3) for -45 <= x <= 180 degrees.",marks:4,steps:["Let u = 2x, so -90 <= u <= 360 degrees.","u = 60 + 180n degrees. Only u = 60 and 240 are in the interval.","Divide by two: x = 30 or 120 degrees."]},
    ],
  },
  {
    key: "binomial-at-least", title: "Use the complement to find an 'at least' probability", chapter: "Binomial expansion and distribution",
    skill: "Binomial probabilities", spec: "EN2; EN6",
    worksheet: [
      {prompt:"X follows a binomial distribution with n = 4, p = 0.25. Find P(X >= 1).",steps:["The only excluded case is X = 0.","P(X >= 1) = 1 - 0.75^4 = 0.68359375."]},
      {prompt:"X follows a binomial distribution with n = 5, p = 0.2. Find P(X >= 2) to 3 significant figures.",steps:["Exclude X = 0 and X = 1.","P(X = 0) = 0.8^5; P(X = 1) = 5(0.2)(0.8^4).","Subtract both from 1: 0.26272, or 0.263."]},
      {prompt:"Five independent attempts have chance 0.3 of success each. Find the probability of at least four successes.",steps:["Here it is shorter to add the two included cases.","P(X = 4) + P(X = 5) = 5(0.3^4)(0.7) + 0.3^5 = 0.03078."]},
    ],
    exam: [
      {prompt:"Each of six independently tested components has probability 0.12 of failing. An alert is triggered by at least two failures. Calculate the probability of an alert, to 3 significant figures.",marks:5,steps:["Let X be the failure count, with n = 6 and p = 0.12.","No alert means X = 0 or X = 1.","P(alert) = 1 - 0.88^6 - 6(0.12)(0.88^5) = 0.15562893312.","To 3 significant figures the probability is 0.156."]},
      {prompt:"A success has probability 0.15 on each independent attempt. Find the least number of attempts for the chance of at least one success to exceed 0.5.",marks:4,steps:["For n attempts the chance of at least one success is 1 - 0.85^n.","0.85^4 = 0.52200625, so four is not enough.","0.85^5 = 0.4437053125, so five is enough. The probability increases with n; the minimum is 5."]},
    ],
  },
  {
    key: "linearise-power-model", title: "Linearise a power model and recover its parameters", chapter: "Linearising relationships",
    skill: "Using logarithms to linearise exponential and power models", spec: "EL4–EL5",
    worksheet: [
      {prompt:"Write y = 5x^3 in straight-line form using common logs. State the horizontal and vertical variables.",steps:["Take log of both sides: log y = log 5 + 3 log x.","The horizontal variable is log x and the vertical variable is log y."]},
      {prompt:"A plot of log y against log x has gradient 1.5 and vertical intercept 2. Find k and n in y = kx^n.",steps:["Use log y = log k + n log x.","n = 1.5 and log k = 2, so k = 100."]},
      {prompt:"Explain why a straight-line plot of log y against x, with a non-zero gradient, suggests exponential rather than power dependence.",steps:["For y = ka^x, log y = log k + x log a.","For y = kx^n, the linear predictor would be log x, not x."]},
    ],
    exam: [
      {prompt:"A straight-line plot of common log y against common log x passes through (0,1.2) and (2,2.6). Find k and n in y = kx^n, and estimate y when x = 10.",marks:6,steps:["n = (2.6 - 1.2)/2 = 0.7.","log k = 1.2, so k = 10^1.2, approximately 15.85.","For x = 10, log x = 1, so log y = 1.9.","Then y = 10^1.9, approximately 79.4."]},
      {prompt:"A student reads a vertical intercept of -0.4 on a plot of common log y against log x and concludes that k = -0.4. Correct the error, giving k to 3 significant figures.",marks:2,steps:["The intercept is log k, not k.","k = 10^(-0.4) = 0.398 to 3 significant figures."]},
    ],
  },
  {
    key: "trapezium-estimate", title: "Apply and interpret the trapezium rule", chapter: "Estimating areas",
    skill: "The trapezium rule", spec: "NM7–NM9",
    worksheet: [
      {prompt:"At x = 0, 1, 2, 3 the ordinates are 2, 3, 5, 8. Use three trapezia to estimate the area.",steps:["The width is 1. Double only the internal ordinates.","Area is approximately (1/2)[2 + 2(3 + 5) + 8] = 13 square units."]},
      {prompt:"Use two trapezia for y = x^2 between x = 0 and x = 4. State whether this is an overestimate.",steps:["The width is 2, and the ordinates are 0, 4, 16.","Area is approximately (2/2)[0 + 2(4) + 16] = 24.","The secants lie above this convex curve, so the estimate is too large."]},
      {prompt:"A student uses a strip width of 1 to estimate an area from x = 1 to x = 7 with four equal strips. Correct the width.",steps:["Total interval length is 7 - 1 = 6.","Divide by the four strips, not the number of ordinates: h = 1.5."]},
    ],
    exam: [
      {prompt:"A cyclist has speeds 3, 6, 7, 9 and 8 m/s at times 0, 5, 10, 15 and 20 s. Estimate the distance travelled and interpret what a trapezium assumes between two readings.",marks:5,steps:["Distance is area under this non-negative speed-time graph.","Take h = 5 seconds. Estimate = (5/2)[3 + 2(6 + 7 + 9) + 8] = 137.5 m.","Each trapezium joins its endpoints with a straight line: the estimate treats speed as changing linearly in that interval."]},
      {prompt:"Explain why the speed readings alone do not establish whether the distance estimate in the previous question is too high or too low.",marks:2,steps:["The straight-line estimate could lie above or below the true speed between observations.","The readings alone do not show whether those errors cancel or which direction dominates."]},
    ],
  },
  {
    key: "stationary-points", title: "Locate and classify stationary points of a cubic", chapter: "Differentiation",
    skill: "Finding and classifying stationary points", spec: "CA5–CA6",
    worksheet: [
      {prompt:"Find and classify the stationary point of y = x^2 - 6x + 11.",steps:["dy/dx = 2x - 6, so x = 3 and y = 2.","The derivative changes from negative to positive; (3,2) is a local minimum."]},
      {prompt:"Find the x-coordinates of stationary points of y = x^3 - 12x.",steps:["dy/dx = 3x^2 - 12.","Set it to zero: x^2 = 4, so x = -2 or 2."]},
      {prompt:"Explain why the stationary point of y = x^3 at x = 0 is not a local minimum.",steps:["dy/dx = 3x^2, which is positive both before and after x = 0.","The graph continues increasing, so this is a stationary point of inflection."]},
    ],
    exam: [
      {prompt:"Find the coordinates and natures of the stationary points of y = 2x^3 - 3x^2 - 12x + 5.",marks:6,steps:["dy/dx = 6x^2 - 6x - 12 = 6(x - 2)(x + 1).","The stationary x-values are -1 and 2. Substitution gives y(-1) = 12 and y(2) = -15.","The derivative is positive to the left of -1, negative between -1 and 2, and positive to the right of 2.","So (-1,12) is a local maximum and (2,-15) a local minimum."]},
      {prompt:"A cubic has derivative 3(x - 1)^2. Find its stationary x-coordinate and explain what the sign of the derivative tells you.",marks:3,steps:["The derivative vanishes only at x = 1.","It is positive on both sides, so the curve rises before and after this point.","The point is a stationary point of inflection, not a maximum or minimum."]},
    ],
  },
  {
    key: "fixed-point-iteration", title: "Iterate a formula and interpret convergence", chapter: "Approximating roots",
    skill: "Fixed-point iteration", spec: "NM1–NM3",
    worksheet: [
      {prompt:"Starting at x_0 = 1, use x_(n+1) = sqrt(3 + x_n) to calculate x_1 and x_2 to 4 decimal places.",steps:["x_1 = sqrt(4) = 2.","x_2 = sqrt(5) = 2.2361 to 4 decimal places."]},
      {prompt:"Use the iteration x_(n+1) = (x_n + 6)/3 from x_0 = 0 to find its first three iterates. Find the fixed point algebraically.",steps:["The iterates are 2, 8/3 and 26/9.","Set x = (x + 6)/3; then 2x = 6 and the fixed point is 3."]},
      {prompt:"Give a starting value for which x_(n+1) = sqrt(2 - x_n) fails immediately over the reals.",steps:["To take the real square root, 2 - x_n must be non-negative.","Any start greater than 2 fails. For example, x_0 = 3 leads to sqrt(-1)."]},
    ],
    exam: [
      {prompt:"Show that f(x) = x^3 + x - 7 has a root between 1 and 2. Use x_(n+1) = cube root(7 - x_n) with x_0 = 1.5, and give an approximation to 2 decimal places. Check it with a sign-change bracket of width 0.01 or less.",marks:7,steps:["f(1) = -5 and f(2) = 3. The polynomial is continuous, so a root is between 1 and 2.","The rearrangement x^3 = 7 - x gives the given iteration.","The first four iterates are about 1.76517, 1.73633, 1.73952 and 1.73916. These suggest 1.74.","f(1.735) is negative while f(1.744) is positive; both endpoints round to 1.74, confirming the rounded value."]},
    ],
  },
  {
    key: "exponential-growth-decay", title: "Solve for time in a growth or decay model", chapter: "Solving equations",
    skill: "Modelling exponential growth and decay", spec: "EL6–EL7",
    worksheet: [
      {prompt:"A store's stock of spare parts grows by 6% each month from 250. Write a model for the number after t months.",steps:["Six percent growth multiplies the previous stock by 1.06 each month.","The model is N = 250(1.06)^t."]},
      {prompt:"A quantity starts at 80 and decreases by 10% of its current value each day. Find it after three days.",steps:["The decay multiplier is 0.9, not 0.1.","After three days it is 80(0.9)^3 = 58.32."]},
      {prompt:"Solve 5^t = 42 to 3 significant figures.",steps:["Taking logs gives t log 5 = log 42.","t = log 42 / log 5 = 2.32 to 3 significant figures."]},
    ],
    exam: [
      {prompt:"A sensor starts at 72 units and loses 8% of its reading each hour. Find the earliest whole hour when its reading is strictly below 20 units.",marks:5,steps:["The reading after t hours is 72(0.92)^t.","At exactly 20 units, t = log(20/72) / log(0.92), approximately 15.36.","Hourly readings decrease strictly, so the earliest whole hour below 20 is hour 16.","At 15 hours the model gives about 20.61; at 16 it gives about 18.96."]},
      {prompt:"A population doubles in eight years under a constant annual percentage growth model. Find its annual percentage growth to 2 decimal places.",marks:3,steps:["Let b be the multiplier. Then b^8 = 2.","b = 2^(1/8); the percentage growth is 100(b - 1), or 9.05%."]},
    ],
  },
  {
    key: "areas-between-curves", title: "Find intersections, then integrate upper minus lower", chapter: "Integration",
    skill: "Areas under curves and between curves", spec: "CA11–CA13",
    worksheet: [
      {prompt:"Find the area between y = x^2 and the x-axis for 1 <= x <= 3.",steps:["The function is non-negative in the interval.","Evaluate [x^3/3] from 1 to 3: (27 - 1)/3 = 26/3 square units."]},
      {prompt:"Find the crossing points of y = 2x and y = x^2, and decide which curve is higher between the crossings.",steps:["Set x^2 = 2x, giving x(x - 2) = 0; the crossing points are (0,0) and (2,4).","At x = 1 the line gives 2 and the parabola gives 1, so the line is higher in this interval."]},
      {prompt:"Find the area enclosed by those two curves.",steps:["Integrate 2x - x^2 from 0 to 2.","The antiderivative is x^2 - x^3/3; the area is 4 - 8/3 = 4/3 square units."]},
    ],
    exam: [
      {prompt:"Find the exact area enclosed by y = x^2 + 2 and y = 2x + 5. Show how you chose the bounds and the order of subtraction.",marks:6,steps:["At intersections, x^2 - 2x - 3 = 0, so x = -1 or 3.","At x = 0 the line gives 5 and the curve 2, so integrate -x^2 + 2x + 3 from -1 to 3.","Use F(x) = -x^3/3 + x^2 + 3x. F(3) = 9 and F(-1) = -5/3.","The exact area is 9 + 5/3 = 32/3 square units."]},
      {prompt:"Explain why a definite integral can give a negative result even though an enclosed area cannot be negative.",marks:2,steps:["A definite integral is signed: contributions below the x-axis are subtracted.","Geometric area is non-negative, so split at crossings and add the absolute contributions if needed."]},
    ],
  },
  {
    key: "kinematics-from-displacement", title: "Differentiate displacement to find velocity and acceleration", chapter: "Differentiation",
    skill: "Finding velocity and acceleration from displacement", spec: "CA14",
    worksheet: [
      {prompt:"A particle has displacement s = 2t^2 + 3t, in metres. Find its velocity and acceleration at t = 2 seconds.",steps:["v = ds/dt = 4t + 3; at t = 2, v = 11 m/s.","a = dv/dt = 4 m/s^2."]},
      {prompt:"Let s = t^3 - 6t^2 + 9t. Find the times when the particle is instantaneously at rest.",steps:["At rest, v = 3t^2 - 12t + 9 = 3(t - 1)(t - 3) = 0.","The rest times are t = 1 s and t = 3 s."]},
      {prompt:"For that particle, find acceleration at t = 1 s and t = 3 s. State whether either is zero.",steps:["a = 6t - 12, so the values are -6 and 6 m/s^2.","Neither is zero: instantaneously at rest means zero velocity, not zero acceleration."]},
    ],
    exam: [
      {prompt:"For 0 <= t <= 4, a particle moves with displacement s = t^3 - 6t^2 + 9t metres. Find its total distance travelled over those four seconds.",marks:6,steps:["v = 3(t - 1)(t - 3), so check the turning times t = 1 and t = 3 as well as endpoints.","The displacements in order at 0,1,3,4 seconds are 0,4,0,4 metres.","Velocity changes sign at both turning times; add absolute changes, 4 + 4 + 4, to obtain 12 metres."]},
      {prompt:"For the same motion, give the displacement after four seconds and explain why it is not the total distance.",marks:2,steps:["Displacement from the starting position is s(4) - s(0) = 4 metres.","Distance counts all travel, including the return leg, without cancelling directions."]},
    ],
  },
];
