import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MathText } from "../src/components/shared/MathText";
import { MathTextarea } from "../src/components/shared/MathTextarea";
import { mathPieces } from "../src/lib/mathNotation";

const render=(text:string)=>renderToStaticMarkup(createElement(MathText,{text}));

test("legacy sine and cosine, derivatives and real algebraic ratios become stacks",()=>{
  assert.deepEqual(mathPieces("Use tan θ = sin θ / cos θ, then find dy/dx."),[
    {kind:"text",text:"Use tan θ = "},{kind:"fraction",numerator:"sin θ",denominator:"cos θ"},
    {kind:"text",text:", then find "},{kind:"fraction",numerator:"dy",denominator:"dx"},{kind:"text",text:"."}
  ]);
  assert.match(render("(x² − 25)/(x² + 5x)"),/<mfrac>/);
  assert.match(render("1½"),/<mfrac>/);
  assert.match(render("P = 10.5/2.75."),/<mn>10\.5<\/mn>.*<mn>2\.75<\/mn>/);
});

test("authored formulas have semantic nested fractions, superscripts and roots",()=>{
  const html=render(String.raw`Use \(x^{\frac{1}{2}}=\sqrt{x}\), then \(\frac{\sin\theta}{\cos\theta}\).`);
  assert.match(html,/<msup>.*<mfrac>.*1.*2.*<\/msup>/);
  assert.match(html,/<msqrt>.*x.*<\/msqrt>/);
  assert.match(html,/<mfrac>.*sin.*θ.*cos.*θ/);
  assert.doesNotMatch(html,/\\frac|\\theta/);
});

test("dates, words with slashes, routes and untrusted text stay ordinary text",()=>{
  const text="Choose and/or, go to https://example.com/1/2, or use 12/06/2027.";
  assert.equal(render(text),text);
  assert.doesNotMatch(render(String.raw`\(<img src=x onerror=bad>\)`),/<img\b/);
  assert.doesNotMatch(render("<script>alert(1)</script>"),/<script\b/);
});

test("author fields expose an insert-fraction control and formatted preview without interpreting HTML",()=>{
  const html=renderToStaticMarkup(createElement(MathTextarea,{label:"Lesson objectives",value:"Show that 2/3 is less than 1.",onValue:()=>{},maxLength:350}));
  assert.match(html,/Insert fraction/);
  assert.match(html,/Formatting preview/);
  assert.match(html,/<mfrac>/);
  assert.match(html,/Show that 2\/3 is less than 1\.<\/textarea>/);
});
