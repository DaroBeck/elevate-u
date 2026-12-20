import type { FsmqPracticePack } from "./topicPracticeFsmq";

const q = (prompt: string, ...steps: string[]) => ({ prompt, steps });
const e = (marks: number, prompt: string, ...steps: string[]) => ({ marks, ...q(prompt, ...steps) });

export const fsmqAlgebraPractice: readonly FsmqPracticePack[] = [
  {
    key: "polynomial-long-division", title: "Divide polynomials by linear expressions",
    chapter: "Polynomials and functions", skill: "Polynomial operations and division", spec: "AL3",
    worksheet: [
      q("Divide x² + 7x + 8 by x + 2. State the quotient and remainder.", "The first quotient term is x. Subtract x(x + 2) to leave 5x + 8.", "The next term is 5. Subtract 5(x + 2) to leave −2.", "The quotient is x + 5 and the remainder is −2."),
      q("Divide 2x³ − 5x + 6 by x − 2. Remember the missing x² term.", "Write the dividend as 2x³ + 0x² − 5x + 6. Subtract 2x²(x − 2) to leave 4x² − 5x + 6.", "Subtract 4x(x − 2) to leave 3x + 6; subtract 3(x − 2) to leave 12.", "The quotient is 2x² + 4x + 3 and the remainder is 12."),
      q("Divide 6x² − 5x + 4 by 2x − 1.", "The leading term of the quotient is 3x. Subtraction leaves −2x + 4.", "Subtract −1(2x − 1) from this to leave 3.", "The quotient is 3x − 1 and the remainder is 3."),
    ],
    exam: [
      e(6, "Divide P(x) = 3x³ − 7x² + x + 11 by x − 3. Write P(x) in the form (x − 3)Q(x) + r, then use your result to find P(4) without expanding.", "Subtract 3x²(x − 3) to leave 2x² + x + 11.", "Subtract 2x(x − 3) to leave 7x + 11; subtract 7(x − 3) to leave 32.", "So P(x) = (x − 3)(3x² + 2x + 7) + 32.", "P(4) = (4 − 3)(48 + 8 + 7) + 32 = 95."),
    ],
  },
  {
    key: "complete-square-vertex", title: "Complete the square and identify the turning point",
    chapter: "Polynomials and functions", skill: "Completing the square", spec: "AL5; CG4",
    worksheet: [
      q("Write x² − 8x + 10 in completed-square form and find its minimum.", "Half the x-coefficient to get −4. (x − 4)² expands to x² − 8x + 16.", "Subtract 6: the expression equals (x − 4)² − 6. The minimum is −6 at x = 4."),
      q("Complete the square for 2x² + 12x + 7.", "Factor 2 out of the x terms: 2(x² + 6x) + 7.", "Use x² + 6x = (x + 3)² − 9, giving 2(x + 3)² − 11."),
      q("Find the maximum of −3x² + 12x − 7.", "Write −3(x² − 4x) − 7 = −3[(x − 2)² − 4] − 7.", "This is 5 − 3(x − 2)², so the maximum is 5 at x = 2."),
    ],
    exam: [
      e(6, "A curve has equation y = 2x² − 12x + 13. Complete the square, give its turning point, then find the exact coordinates where it meets y = 3.", "y = 2[(x − 3)² − 9] + 13 = 2(x − 3)² − 5.", "The square is smallest at x = 3, so the turning point is the minimum (3,−5).", "To meet y = 3, solve 2(x − 3)² − 5 = 3. Then (x − 3)² = 4 and x = 3 ± 2.", "The two intersections are (1,3) and (5,3)."),
    ],
  },
  {
    key: "linear-quadratic-simultaneous", title: "Solve simultaneous equations involving a line and a curve",
    chapter: "Equations and inequalities", skill: "Simultaneous equations", spec: "AL6",
    worksheet: [
      q("Solve y = x + 1 and y = x² − 1.", "Equate the expressions for y: x² − x − 2 = 0.", "Factor (x − 2)(x + 1) = 0. Then use y = x + 1 to obtain (2,3) and (−1,0)."),
      q("Solve y = 3 − x and x² + y = 9.", "Substitute for y: x² − x − 6 = 0.", "Factor (x − 3)(x + 2) = 0. Substitute back to obtain (3,0) and (−2,5)."),
      q("Find the intersections of y = x² and y = 2x − 1.", "Set x² = 2x − 1 and rearrange to (x − 1)² = 0.", "The repeated solution x = 1 gives one intersection at (1,1)."),
    ],
    exam: [
      e(6, "The line y = 2x + k meets the curve y = x² − 4x + 5 at exactly one point. Find k and the coordinates of that point.", "Equating the two equations gives x² − 6x + 5 − k = 0.", "Complete the square to get (x − 3)² = 4 + k. There is exactly one real solution only when the right-hand side is zero.", "So k = −4 and x = 3. The ordinate is 2(3) − 4 = 2, giving (3,2)."),
    ],
  },
  {
    key: "one-variable-signs", title: "Solve one-variable inequalities with signs and endpoints",
    chapter: "Equations and inequalities", skill: "Linear and quadratic inequalities in one variable", spec: "AL7–AL8",
    worksheet: [
      q("Solve −7 < 5 − 3x ≤ 14.", "Subtract 5 to obtain −12 < −3x ≤ 9.", "Divide by −3, reversing both inequality signs: 4 > x ≥ −3. Write −3 ≤ x < 4."),
      q("Solve (x − 4)(x + 2) < 0.", "The roots are −2 and 4. Between them the factors have opposite signs; outside they share a sign.", "The product is strictly negative for −2 < x < 4. Neither root is included."),
      q("Solve x² + x − 12 ≥ 0.", "Factor (x + 4)(x − 3). The parabola opens upward and the zeros are −4 and 3.", "The expression is non-negative outside the roots and at the roots: x ≤ −4 or x ≥ 3."),
    ],
    exam: [
      e(6, "Find all real x satisfying both x² − 5x + 6 ≤ 0 and 7 − 2x < 2. Hence give the integer solutions.", "Factor (x − 2)(x − 3). An upward-opening quadratic is non-positive between its roots, inclusive, so 2 ≤ x ≤ 3.", "From −2x < −5, divide by −2 and reverse the sign: x > 5/2.", "Intersecting the intervals gives 5/2 < x ≤ 3. The only integer solution is 3."),
    ],
  },
  {
    key: "midpoint-distance-coordinate", title: "Find lengths, midpoints and unknown coordinates",
    chapter: "Points, lines and circles", skill: "Distance and midpoint", spec: "CG1–CG2",
    worksheet: [
      q("Find the length and midpoint of the segment from A(−3,2) to B(5,8).", "The coordinate differences are 8 and 6, so AB = √(8² + 6²) = 10.", "Averaging the coordinates gives M((−3 + 5)/2,(2 + 8)/2) = (1,5)."),
      q("A(4,−3) and B have midpoint (−2,5). Find B.", "Write (4 + x_B)/2 = −2 and (−3 + y_B)/2 = 5.", "Therefore x_B = −8 and y_B = 13."),
      q("P lies on y = 4 at distance 5 from (1,1). Find both possible positions.", "The vertical change is 3, so (x − 1)² + 3² = 5².", "Then (x − 1)² = 16 and x = 1 ± 4. The points are (−3,4) and (5,4)."),
    ],
    exam: [
      e(6, "A(−2,1), B(6,7) and C(2,−2) form a triangle. Find the midpoint M of AB, find CM exactly, and decide whether CM is a perpendicular bisector of AB.", "M = ((−2 + 6)/2,(1 + 7)/2) = (2,4).", "CM is vertical, so its length is 4 − (−2) = 6.", "AB has gradient (7 − 1)/(6 − (−2)) = 3/4, not zero.", "A vertical line is perpendicular only to a horizontal line, so CM bisects AB but is not perpendicular to it."),
    ],
  },
  {
    key: "lines-gradients-equations", title: "Write equations of parallel and perpendicular lines",
    chapter: "Points, lines and circles", skill: "Gradient and equations of straight lines", spec: "CG5",
    worksheet: [
      q("Find the equation of the line through (2,−1) and (5,8).", "The gradient is (8 − (−1))/(5 − 2) = 3.", "Using y + 1 = 3(x − 2) gives y = 3x − 7."),
      q("Find the line through (−1,4) parallel to 2x + 3y = 12.", "Express the given line as y = −(2/3)x + 4. The parallel gradient is −2/3.", "Use y − 4 = −(2/3)(x + 1), giving 2x + 3y = 10."),
      q("Find the equation of the line through (5,2) perpendicular to y = 4x + 1.", "The negative reciprocal of 4 is −1/4.", "Use y − 2 = −(x − 5)/4, giving x + 4y = 13."),
    ],
    exam: [
      e(6, "A line through P(−2,5) and Q(4,−1) is perpendicular to another line through Q. Find both equations and the distance between their x-intercepts.", "The gradient of PQ is −6/6 = −1. Using Q gives y = −x + 3.", "The perpendicular gradient is 1. Through Q the equation is y = x − 5.", "Setting y = 0 gives intercepts (3,0) and (5,0). Their distance along the x-axis is 2 units."),
    ],
  },
  {
    key: "circle-centres-radii", title: "Use the centre-radius form of a circle",
    chapter: "Points, lines and circles", skill: "Circle equations, centres and radii", spec: "CG1–CG3",
    worksheet: [
      q("Give the centre and radius of (x + 2)² + (y − 5)² = 49.", "The form is (x − a)² + (y − b)² = r², so the centre is (−2,5). The radius is √49 = 7."),
      q("Write the equation of the circle centred at (3,−1) through (7,2).", "The displacement from the centre is (4,3), so r² = 4² + 3² = 25.", "The equation is (x − 3)² + (y + 1)² = 25."),
      q("Find the centre and radius of x² + y² − 6x + 4y − 12 = 0.", "Complete the squares: x² − 6x = (x − 3)² − 9, and y² + 4y = (y + 2)² − 4.", "Then (x − 3)² + (y + 2)² = 25. The centre is (3,−2) and the radius is 5."),
    ],
    exam: [
      e(6, "A circle has diameter endpoints A(−4,2) and B(2,10). Find its equation, then decide whether (3,6) is inside, on or outside the circle.", "The centre is the midpoint (−1,6). The displacement from it to B is (3,4), so r² = 25.", "Thus the equation is (x + 1)² + (y − 6)² = 25.", "For (3,6), the squared distance from the centre is 4² + 0² = 16.", "Since 16 < 25, the point is inside the circle."),
    ],
  },
  {
    key: "circle-line-tangents", title: "Find circle intersections and use a radius to find a tangent",
    chapter: "Points, lines and circles", skill: "Intersections and tangents", spec: "CG3; CG5",
    worksheet: [
      q("Find the intersection points of x² + y² = 25 and y = 3.", "Substitute y = 3 to get x² + 9 = 25.", "Then x = ±4, giving (−4,3) and (4,3)."),
      q("Find the tangent to x² + y² = 25 at (3,4).", "The radius from the origin has gradient 4/3, so the tangent gradient is −3/4.", "Use y − 4 = −(3/4)(x − 3) and rearrange to 3x + 4y = 25."),
      q("Find the tangent to (x − 2)² + (y + 1)² = 16 at (6,−1).", "The radius from (2,−1) to (6,−1) is horizontal.", "The perpendicular tangent is the vertical line x = 6."),
    ],
    exam: [
      e(6, "A circle has centre (1,−2) and passes through P(5,1). Find the equation of its tangent at P and the x-coordinate where the tangent meets the x-axis.", "The radius CP has direction (4,3), so its gradient is 3/4.", "The perpendicular tangent has gradient −4/3 and passes through P: y − 1 = −(4/3)(x − 5).", "Setting y = 0 gives −1 = −(4/3)(x − 5), so x = 5 + 3/4 = 23/4."),
    ],
  },
  {
    key: "polynomial-graph-features", title: "Sketch polynomial curves from roots and intercepts",
    chapter: "Graphs", skill: "Sketching and plotting functions", spec: "CG4",
    worksheet: [
      q("Give the x- and y-intercepts and end behaviour of y = (x − 1)(x + 2).", "The x-intercepts are (1,0) and (−2,0). At x = 0, y = −2.", "The leading term is x², so both ends rise."),
      q("For y = (x + 1)²(x − 3), state where the graph touches or crosses the x-axis.", "At x = −1 the squared factor does not change sign, and x − 3 is negative on either side, so the graph touches the axis from below.", "At x = 3 the factor x − 3 changes sign and the other factor is positive there, so the graph crosses."),
      q("Sketch y = 4 − (x − 2)² using its vertex and axis intercepts.", "The maximum is (2,4); the curve opens downwards.", "Setting y = 0 gives (x − 2)² = 4, hence x = 0 or 4. The origin is also the y-intercept."),
    ],
    exam: [
      e(6, "The graph of y = a(x + 3)(x − 2)² passes through (0,−12). Find a, then sketch the graph, showing its intercepts and whether it crosses or touches at each root. Label the end behaviour.", "At x = 0 the expression equals a(3)(4) = 12a, so a = −1.", "The x-intercepts are (−3,0) and (2,0), and the y-intercept is (0,−12).", "The simple root at −3 gives a crossing from positive to negative. The repeated root at 2 gives a touch from below.", "The leading term is −x³, so the left end rises and the right end falls."),
    ],
  },
  {
    key: "two-variable-inequality-graphs", title: "Draw inequality boundaries and shade the correct regions",
    chapter: "Linear inequalities", skill: "Sketching inequalities in two variables", spec: "AL9",
    worksheet: [
      q("Describe how to sketch and shade x + y < 5.", "Draw the dashed boundary x + y = 5 through (5,0) and (0,5). The strict inequality excludes the line.", "Test (0,0): 0 < 5 is true. Shade the side containing the origin."),
      q("Describe the graph of y ≥ 2x − 3.", "Draw the solid line y = 2x − 3 through (0,−3) and (2,1).", "For a fixed x, larger y-values are above the line. Shade above and include the boundary."),
      q("Describe the region 1 < x ≤ 4, with no restriction on y.", "Draw x = 1 dashed and x = 4 solid, both vertical.", "Shade the strip between them. Exclude the left boundary and include the right one."),
    ],
    exam: [
      e(6, "On the same axes show y ≥ x − 1, y ≤ 5 − x and x > 1. Find the corners of the bounded region and state which are included.", "The two sloping boundaries are solid, and the vertical boundary x = 1 is dashed.", "The two sloping lines meet where x − 1 = 5 − x, giving (3,2).", "At x = 1 the sloping lines have y = 0 and y = 4. These give apparent corners (1,0) and (1,4), both excluded because x > 1.", "Shade between the sloping lines to the right of x = 1, ending at (3,2). Only (3,2) is an included corner."),
    ],
  },
  {
    key: "constraints-feasible-regions", title: "Combine constraints and check feasible points",
    chapter: "Linear inequalities", skill: "Combining constraints and shading feasible regions", spec: "AL9; CG6–CG7",
    worksheet: [
      q("List the vertices for x ≥ 0, y ≥ 0 and 2x + y ≤ 8.", "The boundary meets the axes at (4,0) and (0,8). The origin satisfies the inequality.", "The first-quadrant feasible region is the triangle with vertices (0,0), (4,0), (0,8)."),
      q("For x ≥ 0, y ≥ 0, x + y ≤ 5 and x + 2y ≤ 8, check (1,4) and (2,3).", "At (1,4), the sums are 5 and 9; the second exceeds 8, so the point is not feasible.", "At (2,3), the sums are 5 and 8. Both inequalities hold, so this point is feasible."),
      q("Find where 2x + y = 12 and x + 2y = 9 meet, then check whether x + y ≤ 6 there.", "From the first equation, y = 12 − 2x. Substituting into the second gives x + 24 − 4x = 9.", "Solve for x = 5, then y = 2. The sum is 7, so the point fails x + y ≤ 6."),
    ],
    exam: [
      e(7, "A club can book at most 9 hours for rehearsals. It books x weekday hours and y weekend hours, costing £20 and £35 an hour respectively. The budget is £240 and it needs at least 2 weekend hours. Write the constraints, sketch the feasible region, and find all its vertices.", "Use x ≥ 0, y ≥ 2, x + y ≤ 9 and 20x + 35y ≤ 240. The budget simplifies to 4x + 7y ≤ 48.", "On x = 0 the endpoints are (0,2) and (0,48/7); the budget binds before y = 9.", "On y = 2 the maximum x is 7 from the time limit, giving (7,2), which is within budget.", "The two upper bounds meet at x + y = 9 and 4x + 7y = 48; subtract four times the first to obtain y = 4 and x = 5.", "All four boundaries are solid. Shade the quadrilateral (0,2), (7,2), (5,4), (0,48/7)."),
    ],
  },
];
