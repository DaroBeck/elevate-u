export type AngleUnit = "deg" | "rad";

type Action = (context: { x?: number; ans?: number; unit: AngleUnit }) => number;

export function compileExpression(expression: string): Action {
  const source = expression.trim().replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-").replaceAll("π", "pi").replaceAll("**", "^");
  if (!source || source.length > 240) throw new Error("Enter an expression up to 240 characters.");
  const tokens: string[] = [];
  const matcher = /\s*(\d*\.\d+(?:e[+-]?\d+)?|\d+\.?\d*(?:e[+-]?\d+)?|[a-z]+|[+\-*/^()%!,])/iy;
  while (matcher.lastIndex < source.length) {
    const result = matcher.exec(source);
    if (!result) throw new Error("Unrecognized symbol.");
    tokens.push(result[1].toLowerCase());
  }
  let index = 0;
  const peek = () => tokens[index];
  const eat = (symbol: string) => peek() === symbol ? (++index, true) : false;
  const need = (symbol: string) => { if (!eat(symbol)) throw new Error("Expected " + symbol + "."); };
  const sum = (): Action => {
    let action = product();
    while (peek() === "+" || peek() === "-") {
      const left = action, op = tokens[index++], right = product();
      action = c => op === "+" ? left(c) + right(c) : left(c) - right(c);
    }
    return action;
  };
  const product = (): Action => {
    let action = unary();
    while (true) {
      const op = peek(), implicit = op === "(" || /^[a-z]/.test(op ?? "");
      if (op !== "*" && op !== "/" && !implicit) return action;
      if (!implicit) index++;
      const left = action, right = unary();
      action = c => op === "/" ? left(c) / right(c) : left(c) * right(c);
    }
  };
  const unary = (): Action => {
    if (eat("+")) return unary();
    if (eat("-")) { const action = unary(); return c => -action(c); }
    return power();
  };
  const power = (): Action => {
    let base = atom();
    while (peek() === "!" || peek() === "%") {
      const op = tokens[index++], inner = base;
      base = c => {
        const n = inner(c);
        if (op === "%") return n / 100;
        if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
        let value = 1;
        for (let i = 2; i <= n; i++) value *= i;
        return value;
      };
    }
    if (eat("^")) { const right = unary(), left = base; return c => left(c) ** right(c); }
    return base;
  };
  const atom = (): Action => {
    if (eat("(")) { const value = sum(); need(")"); return value; }
    const token = tokens[index++];
    if (/^(?:\d|\.\d)/.test(token ?? "")) return () => Number(token);
    if (token === "pi") return () => Math.PI;
    if (token === "e") return () => Math.E;
    if (token === "x") return c => c.x ?? NaN;
    if (token === "ans") return c => c.ans ?? 0;
    const functions: Record<string, (v: number, unit: AngleUnit) => number> = {
      sin: (v, u) => Math.sin(u === "deg" ? v * Math.PI / 180 : v),
      cos: (v, u) => Math.cos(u === "deg" ? v * Math.PI / 180 : v),
      tan: (v, u) => { const r = u === "deg" ? v * Math.PI / 180 : v; return Math.abs(Math.cos(r)) < 1e-12 ? NaN : Math.tan(r); },
      asin: (v, u) => Math.asin(v) * (u === "deg" ? 180 / Math.PI : 1),
      acos: (v, u) => Math.acos(v) * (u === "deg" ? 180 / Math.PI : 1),
      atan: (v, u) => Math.atan(v) * (u === "deg" ? 180 / Math.PI : 1),
      sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs,
    };
    if (!token || !Object.hasOwn(functions, token)) throw new Error(token ? "Unknown input: " + token + "." : "Incomplete expression.");
    need("("); const argument = sum(); need(")");
    return c => functions[token](argument(c), c.unit);
  };
  const expressionAction = sum();
  if (index !== tokens.length) throw new Error("Unexpected input: " + tokens[index] + ".");
  return expressionAction;
}

export function plotExpression(action: Action, unit: AngleUnit, span: number, ans = 0): { path: string; points: number } {
  let path = "", drawing = false, points = 0, lastY = 0;
  for (let i = 0; i <= 400; i++) {
    const x = (i / 200 - 1) * span;
    const y = action({ x, ans, unit });
    if (!Number.isFinite(y) || Math.abs(y) > span * 1.04) { drawing = false; continue; }
    const py = 100 - 100 * y / span;
    if (drawing && Math.abs(py - lastY) > 90) drawing = false;
    path += (drawing ? "L" : "M") + (i / 2).toFixed(2) + " " + py.toFixed(2) + " ";
    lastY = py;
    drawing = true;
    points++;
  }
  return { path, points };
}
