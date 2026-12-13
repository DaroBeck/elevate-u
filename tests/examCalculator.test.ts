import { strict as assert } from "node:assert";
import { test } from "node:test";
import { compileExpression, plotExpression } from "../src/lib/examCalculator";

const evaluate = (s: string) => compileExpression(s)({ unit: "deg", ans: 4 });
test("precedence, implicit products and standard notation", () => {
  assert.equal(evaluate("-2^2 + 2^3^2 + 2(3 + 1)"), 516);
  assert.equal(evaluate("1.2e3 ÷ 100 + 5! + 25% × Ans"), 133);
  assert.ok(Math.abs(evaluate("sin(30) + cos(60) + sqrt(4)") - 3) < 1e-9);
  assert.equal(evaluate("log(100)"), 2);
  assert.ok(Math.abs(compileExpression("sin(pi / 2)")({ unit: "rad" }) - 1) < 1e-9);
});
test("rejects invalid or executable expressions", () => {
  for (const expr of ["", "2+", "(3", "process.exit()", "constructor(1)", "x; 2", "2".repeat(241)]) {
    assert.throws(() => evaluate(expr));
  }
  assert.ok(Number.isNaN(evaluate("sqrt(-1)")));
  assert.ok(Number.isNaN(evaluate("tan(90)")));
});
test("draws actual curves and breaks at singularities", () => {
  assert.ok(plotExpression(compileExpression("x^2"), "rad", 10).path.includes("L"));
  assert.ok(plotExpression(compileExpression("1/x"), "rad", 10).path.match(/M/g)?.length === 2);
  assert.equal(plotExpression(compileExpression("sqrt(-1)"), "rad", 10).points, 0);
});
