import { fsmqAlgebraPractice } from "./topicPracticeFsmqAlgebra";
import { fsmqAppliedPractice } from "./topicPracticeFsmqApplied";
import { extraFsmqPractice } from "./topicPracticeFsmqExtra";
import type { FsmqPracticeMetadata } from "./topicPracticeDocuments";

export type PracticeExercise = { prompt: string; steps: readonly string[]; marks?: number };
export type FsmqPracticePack = {
  key: string; title: string; chapter: string; skill?: string; spec: string;
  worksheet: readonly PracticeExercise[]; exam: readonly PracticeExercise[];
};

const chapter = "Algebraic manipulation";
const q = (prompt: string, ...steps: string[]): PracticeExercise => ({prompt, steps});
const e = (marks: number, prompt: string, ...steps: string[]): PracticeExercise => ({marks, prompt, steps});
const frac = "Algebraic fractions";
const surd = "Surds and rationalising denominators";
const notation = "Notation and rearranging expressions";

const chapterOnePractice: readonly FsmqPracticePack[] = [
  {
    key:"notation-and-substitution", title:"Algebraic vocabulary, notation and substitution", chapter, skill:notation, spec:"AL1",
    worksheet:[
      q("For 7x² − 5x + 9, give the coefficient of x and the constant term.", "The x term is −5x, so its coefficient is −5.", "The constant term is 9."),
      q("If f(t) = 2t² − 3t + 1, find f(−2).", "Substitute −2 into every t: 2(−2)² − 3(−2) + 1.", "This equals 8 + 6 + 1 = 15."),
      q("Simplify 3(2y − 1) − 2(y + 4).", "Expand both brackets: 6y − 3 − 2y − 8.", "Collect like terms: 4y − 11."),
      q("Decide which is an identity: 5(x − 2) = 5x − 10 or 5(x − 2) = 10. Explain.", "The first is an identity since expanding the left gives the right for every x.", "The second is an equation true only when x = 4."),
      q("For P = 3a − 2b, make a the subject.", "Add 2b: P + 2b = 3a.", "Divide by 3: a = (P + 2b)/3."),
    ],
    exam:[
      e(4,"A learner says that 4(2x − 3) − (x − 5) ≡ 7x − 17. Show that this is wrong, state the correct identity, and find the value of x for which the original left-hand expression equals 14.", "Distribute the subtraction: 8x − 12 − x + 5.", "Collect terms to get 7x − 7, so the proposed constant is wrong.", "7x − 7 = 14 gives 7x = 21, hence x = 3."),
      e(4,"Let g(x) = 3x² − x − 4. Work out g(−1) and express g(t + 1) as a polynomial in t.", "g(−1) = 3 + 1 − 4 = 0.", "g(t + 1) = 3(t + 1)² − (t + 1) − 4.", "Expand: 3t² + 6t + 3 − t − 1 − 4 = 3t² + 5t − 2."),
    ],
  },
  {
    key:"simplifying-algebraic-fractions", title:"Simplifying algebraic fractions", chapter, skill:frac, spec:"AL2",
    worksheet:[
      q("Simplify (x² − 25)/(x² + 5x), keeping the original restrictions.", "Factor to obtain ((x − 5)(x + 5))/(x(x + 5)).", "Cancel x + 5: (x − 5)/x, with x ≠ 0, −5."),
      q("Simplify (3x + 6)/(x² − 4), keeping the original restrictions.", "Factor to obtain 3(x + 2)/((x + 2)(x − 2)).", "This is 3/(x − 2), with x ≠ −2, 2."),
      q("Simplify 5/(x − 2) − 2/(x + 1).", "Use denominator (x − 2)(x + 1). The numerator is 5(x + 1) − 2(x − 2).", "It simplifies to (3x + 9)/((x − 2)(x + 1)), with x ≠ 2, −1."),
      q("Simplify 2/x + 3/(2x), stating the restriction.", "The common denominator is 2x, and 2/x = 4/(2x).", "Add numerators: 7/(2x), with x ≠ 0."),
      q("Simplify (x² − 16)/(x + 3) × (x + 3)/(x − 4).", "Factor x² − 16 = (x − 4)(x + 4).", "Cancel common factors to get x + 4; the original expression requires x ≠ −3, 4."),
      q("A student cancels x in (x + 6)/(2x) and gets 7/2. Explain the error and rewrite the expression as two terms.", "You can cancel common factors, not terms joined by addition. The numerator is not a multiple of x.", "Split the numerator to obtain x/(2x) + 6/(2x) = 1/2 + 3/x, for x ≠ 0."),
      q("Simplify (x² − 9)/(x² − x − 6) × (x + 2)/(x − 1). Keep every original restriction.", "Factor to get [(x − 3)(x + 3)/((x − 3)(x + 2))] × (x + 2)/(x − 1).", "Cancel common factors: (x + 3)/(x − 1). The original denominators rule out x = −2, 1 and 3."),
    ],
    exam:[
      e(5,"Show that 4/(x − 3) − 4/(x + 3) = k/(x² − 9) for all permitted x. Find k and state which x values are excluded.", "The common denominator is (x − 3)(x + 3) = x² − 9.", "The numerator is 4(x + 3) − 4(x − 3) = 24, so k = 24.", "Both original denominators must be non-zero, so x ≠ −3, 3."),
      e(5,"Simplify (2x² − 18)/(x² + x − 12) ÷ ((x + 3)/(x + 4)) as far as possible, and list all the original restrictions.", "Factor and multiply by the reciprocal: [2(x − 3)(x + 3)/((x + 4)(x − 3))] × (x + 4)/(x + 3).", "This equals 2. The denominators first exclude −4 and 3.", "The divisor must also be non-zero, so x ≠ −3."),
    ],
  },
  {
    key:"solving-fraction-equations", title:"Solving equations with algebraic fractions", chapter, skill:frac, spec:"AL2 and AL6",
    worksheet:[
      q("Solve 3/(x − 1) = 2.", "Exclude x = 1. Multiply by x − 1: 3 = 2x − 2.", "Solve 2x = 5 to get x = 5/2."),
      q("Solve (x + 4)/3 − (x − 2)/2 = 2.", "Multiply by 6: 2(x + 4) − 3(x − 2) = 12.", "Expand: −x + 14 = 12, so x = 2."),
      q("Solve 1/x + 2/(x + 2) = 0.", "Exclude x = 0, −2. Multiply by x(x + 2).", "x + 2 + 2x = 0 gives x = −2/3."),
      q("Solve 6/(x + 1) = x.", "Exclude x = −1. Multiply by x + 1: x² + x − 6 = 0.", "Factor (x + 3)(x − 2) = 0, giving x = −3 or 2."),
      q("Solve (x² − 4)/(x − 2) = 4.", "Exclude x = 2. Factoring and cancelling leaves x + 2 = 4.", "The only candidate is excluded, so there is no solution."),
    ],
    exam:[
      e(6,"Solve 2/(x − 1) + 3/(x + 1) = 5/(x² − 1), showing algebraic working.", "Exclude x = 1 and x = −1.", "Multiply by (x − 1)(x + 1) to obtain 2(x + 1) + 3(x − 1) = 5.", "So 5x − 1 = 5, giving x = 6/5, which is permitted."),
      e(6,"A positive number and its successor have reciprocals whose sum is 5/6. Form an equation and find the number.", "For x > 0 the equation is 1/x + 1/(x + 1) = 5/6.", "Clear denominators: 6(2x + 1) = 5x(x + 1), so 5x² − 7x − 6 = 0.", "Factor (5x + 3)(x − 2) = 0. Reject −3/5 because x > 0, giving x = 2."),
    ],
  },
  {
    key:"surds-and-indices", title:"Simplifying surds, indices and square roots", chapter, skill:surd, spec:"AL1 and AL2",
    worksheet:[
      q("Simplify √72.", "Write 72 as 36 × 2.", "Take the square factor outside: √72 = 6√2."),
      q("Simplify 3√12 − √75.", "3√12 = 6√3 and √75 = 5√3.", "Subtract coefficients to get √3."),
      q("Simplify (√7 + 2)(√7 − 2).", "Apply the difference of squares: (√7)² − 2².", "The result is 7 − 4 = 3."),
      q("Simplify a⁵ × a⁻² ÷ a for a ≠ 0.", "Add exponents when multiplying and subtract when dividing.", "The exponent is 5 − 2 − 1 = 2, so the answer is a²."),
      q("Evaluate 27^(2/3) and 16^(−3/4).", "Cube root 27 is 3: 27^(2/3) = 3² = 9.", "Fourth root 16 is 2: 16^(−3/4) = 1/2³ = 1/8."),
      q("Simplify √(48a²) when a < 0. Explain why the sign matters.", "Since √48 = 4√3 and √(a²) = |a|, the expression is 4√3 |a|.", "For negative a, |a| = −a, so the answer is −4a√3. It is positive, as a square root must be here."),
      q("For y > 0, write (y^(3/2) × y^(−1/4)) ÷ √y as one power of y.", "Write √y as y^(1/2).", "The exponent is 3/2 − 1/4 − 1/2 = 3/4, so the answer is y^(3/4)."),
    ],
    exam:[
      e(5,"Express (2√6 + √3)(√6 − √3) in the form a + b√2, where a and b are integers.", "Expand: 12 − 2√18 + √18 − 3.", "Combine terms and use √18 = 3√2.", "The result is 9 − 3√2."),
      e(5,"For x > 0, simplify (9x^6)^(1/2) ÷ (3x⁻²). Then solve (9x^6)^(1/2) ÷ (3x⁻²) = 32.", "The square root is 3x³ because x > 0.", "Divide: x^(3 − (−2)) = x⁵.", "Solve x⁵ = 32 to obtain x = 2."),
    ],
  },
  {
    key:"rationalising-denominators", title:"Rationalising single surds and binomial denominators", chapter, skill:surd, spec:"AL2",
    worksheet:[
      q("Rationalise the denominator of 8/√2.", "Multiply numerator and denominator by √2.", "8√2/2 = 4√2."),
      q("Rationalise 3/(2√5).", "Multiply numerator and denominator by √5.", "The result is 3√5/10."),
      q("Write 1/(3 + √5) with a rational denominator.", "Multiply numerator and denominator by the conjugate 3 − √5.", "The denominator is 9 − 5 = 4, giving (3 − √5)/4."),
      q("Write 2/(√7 − 2) with a rational denominator.", "Use the conjugate √7 + 2; the denominator is 7 − 4 = 3.", "The answer is (2√7 + 4)/3."),
      q("Simplify 1/(√5 + 1) + 1/(√5 − 1).", "Rationalise each using its conjugate: (√5 − 1)/4 + (√5 + 1)/4.", "The sum is √5/2."),
    ],
    exam:[
      e(5,"Write (√3 + 1)/(2 − √3) in the form a + b√3, where a and b are integers.", "Multiply by (2 + √3)/(2 + √3). The new denominator is 4 − 3 = 1.", "Expand the numerator: 2√3 + 3 + 2 + √3.", "The result is 5 + 3√3."),
      e(5,"A rectangle has area 10 cm² and width √6 + 2 cm. Find its length in the form a + b√6 and explain why the length is positive.", "Length = 10/(√6 + 2). Multiply by (√6 − 2)/(√6 − 2).", "The denominator is 6 − 4 = 2, so length = 5√6 − 10 cm.", "Since √6 > 2, 5√6 − 10 > 0."),
    ],
  },
  {
    key:"square-root-equations", title:"Solving square-root equations and checking roots", chapter, skill:surd, spec:"AL2 and AL6",
    worksheet:[
      q("Solve √(x + 4) = 5.", "Square to obtain x + 4 = 25.", "x = 21; substituting gives √25 = 5."),
      q("Solve 2√(3x − 2) = 8.", "Isolate the square root: √(3x − 2) = 4.", "Square: 3x − 2 = 16, so x = 6, which satisfies the original equation."),
      q("Explain why √(2x + 1) = −3 has no real solution.", "The principal square root is non-negative whenever defined.", "It cannot equal −3, so squaring would introduce a false candidate."),
      q("Solve √(x + 2) = x.", "The right side must satisfy x ≥ 0.", "Square to get x² − x − 2 = (x − 2)(x + 1) = 0.", "Only x = 2 is non-negative; substitution confirms it."),
      q("Solve √(2x + 9) = x + 1.", "Require x + 1 ≥ 0. Squaring gives 2x + 9 = x² + 2x + 1, so x² = 8.", "The candidates are ±2√2. Only 2√2 satisfies x ≥ −1 and the original equation."),
    ],
    exam:[
      e(5,"Solve √(x + 6) = x, explaining why any discarded candidate fails.", "Require x ≥ 0. Squaring gives x² − x − 6 = 0.", "Factor (x − 3)(x + 2) = 0 to get x = 3 or −2.", "−2 cannot equal a principal square root; x = 3 gives √9 = 3."),
      e(6,"Solve √(3x + 1) = x + 1. State how you know that there are no further solutions.", "Require x ≥ −1 and 3x + 1 ≥ 0.", "Square: 3x + 1 = x² + 2x + 1, so x(x − 1) = 0.", "Both x = 0 and x = 1 satisfy the original equation. Every original solution must solve the squared equation, which has only these two roots."),
    ],
  },
];

export const allFsmqPractice: readonly FsmqPracticePack[] = [...chapterOnePractice, ...extraFsmqPractice, ...fsmqAlgebraPractice, ...fsmqAppliedPractice];
export function getFsmqPractice(key: string) { return allFsmqPractice.find(pack => pack.key === key); }
export const fsmqPracticeMetadata: readonly FsmqPracticeMetadata[] = allFsmqPractice.map(({key,title,chapter,skill,spec,worksheet,exam}) => ({
  key,title,chapter,skill,spec,exerciseCount:worksheet.length+exam.length,
}));
