"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { compileExpression, plotExpression, type AngleUnit } from "@/lib/examCalculator";

const keys = [
  ["sin", "sin("], ["cos", "cos("], ["tan", "tan("], ["√", "sqrt("], ["xʸ", "^"],
  ["sin⁻¹", "asin("], ["cos⁻¹", "acos("], ["tan⁻¹", "atan("], ["log", "log("], ["ln", "ln("],
  ["(", "("], [")", ")"], ["π", "π"], ["e", "e"], ["x!", "!"],
  ["7", "7"], ["8", "8"], ["9", "9"], ["÷", "÷"], ["DEL", "delete"],
  ["4", "4"], ["5", "5"], ["6", "6"], ["×", "×"], ["AC", "clear"],
  ["1", "1"], ["2", "2"], ["3", "3"], ["−", "−"], ["Ans", "Ans"],
  ["0", "0"], [".", "."], ["%", "%"], ["+", "+"], ["=", "equals"],
] as const;

const button = "min-h-10 rounded-lg border border-[var(--surface-border)] px-2 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ExamCalculator() {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"scientific" | "graphing">("scientific");
  const [unit, setUnit] = useState<AngleUnit>("deg");
  const [expression, setExpression] = useState("");
  const [formula, setFormula] = useState("sin(x)");
  const [ans, setAns] = useState(0);
  const [output, setOutput] = useState("");
  const [notice, setNotice] = useState("");
  const [span, setSpan] = useState(10);
  const [plotted, setPlotted] = useState("sin(x)");
  const [graphUnit, setGraphUnit] = useState<AngleUnit>("rad");
  const [plottedAns, setPlottedAns] = useState(0);

  const graph = plotExpression(compileExpression(plotted), graphUnit, span, plottedAns);

  function calculate(value = expression) {
    try {
      const result = compileExpression(value)({ ans, unit });
      if (!Number.isFinite(result)) throw new Error("Result is undefined or outside the supported range.");
      setOutput(String(Number(result.toPrecision(12))));
      setAns(result);
      setNotice("");
    } catch (error) {
      setOutput("");
      setNotice(error instanceof Error ? error.message : "Check the expression.");
    }
  }

  function applyKey(key: string) {
    if (key === "equals") return calculate();
    if (key === "clear") { setExpression(""); setOutput(""); setNotice(""); return; }
    const field = input.current;
    const start = field?.selectionStart ?? expression.length;
    const end = field?.selectionEnd ?? expression.length;
    const from = key === "delete" && start === end ? Math.max(0, start - 1) : start;
    const inserted = key === "delete" ? "" : key;
    const value = expression.slice(0, from) + inserted + expression.slice(end);
    if (value.length > 240) return;
    setExpression(value);
    setNotice("");
    requestAnimationFrame(() => { field?.focus(); field?.setSelectionRange(from + inserted.length, from + inserted.length); });
  }

  function graphFormula(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const value = formula.replace(/^\s*y\s*=\s*/i, "");
      const compiled = compileExpression(value);
      if (!plotExpression(compiled, graphUnit, span, ans).points) throw new Error("No visible points in this window. Change the range or expression.");
      setPlotted(value);
      setPlottedAns(ans);
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Check the function.");
    }
  }

  return (
    <section aria-labelledby={id + "-title"} className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
      <div>
        <h3 id={id + "-title"} className="font-bold">Calculator</h3>
        <p className="mt-1 text-xs text-secondary">Practice tool. Check what your exam allows.</p>
      </div>
      <div role="group" aria-label="Calculator mode" className="grid grid-cols-2 gap-1.5">
        {(["scientific", "graphing"] as const).map(item => (
          <button key={item} type="button" aria-pressed={mode === item}
            className={button + (mode === item ? " border-accent/50 bg-accent/15" : "")}
            onClick={() => { setMode(item); setNotice(""); }}>
            {item === "scientific" ? "Scientific" : "Graphing"}
          </button>
        ))}
      </div>
      {mode === "scientific" ? (
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); calculate(); }}>
          <label htmlFor={id + "-expression"} className="block text-xs font-semibold">Expression</label>
          <input ref={input} id={id + "-expression"} value={expression} maxLength={240} onChange={event => { setExpression(event.target.value); setNotice(""); }}
            placeholder="e.g. sqrt(81) + 2^3" autoComplete="off" spellCheck={false} className="w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 font-mono text-base text-foreground" />
          <div className="flex min-h-8 items-center justify-between gap-2">
            <output htmlFor={id + "-expression"} aria-live="polite" className="min-w-0 break-all font-mono text-lg font-semibold">{output}</output>
            <label className="shrink-0 text-xs text-secondary">Angle{" "}
              <select value={unit} onChange={event => setUnit(event.target.value as AngleUnit)} className="rounded bg-primary p-1.5 text-foreground">
                <option value="deg">DEG</option><option value="rad">RAD</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {keys.map(([label, key]) => (
              <button key={key} type={key === "equals" ? "submit" : "button"}
                aria-label={key === "clear" ? "Clear expression" : key === "delete" ? "Delete" : key === "equals" ? "Calculate" : undefined}
                onClick={key === "equals" ? undefined : () => applyKey(key)}
                onPointerDown={key === "equals" ? undefined : event => { if (document.activeElement === input.current) event.preventDefault(); }}
                className={button + " min-w-0 px-0 " + (key === "equals" ? "border-accent/60 bg-accent/20" : "bg-primary")}>
                {label}
              </button>
            ))}
          </div>
        </form>
      ) : (
        <form className="space-y-2" onSubmit={graphFormula}>
          <label htmlFor={id + "-formula"} className="block text-xs font-semibold">Function (x)</label>
          <div className="flex gap-1.5">
            <input id={id + "-formula"} value={formula} maxLength={240} onChange={event => setFormula(event.target.value)}
              autoComplete="off" spellCheck={false} placeholder="x^2 - 3" className="min-w-0 flex-1 rounded-lg border border-[var(--surface-border)] bg-primary px-2 py-2 font-mono text-base text-foreground" />
            <button type="submit" className={button + " border-accent/50 bg-accent/15"}>Plot</button>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-secondary">
            <label>Window{" "}<select value={span} onChange={event => setSpan(Number(event.target.value))} className="rounded bg-primary p-1.5 text-foreground">
              {[2, 5, 10, 20, 50, 100, 360].map(range => <option key={range} value={range}>±{range}</option>)}
            </select></label>
            <label>Angle{" "}<select value={graphUnit} onChange={event => setGraphUnit(event.target.value as AngleUnit)} className="rounded bg-primary p-1.5 text-foreground">
              <option value="rad">RAD</option><option value="deg">DEG</option>
            </select></label>
          </div>
          <svg viewBox="0 0 200 200" role="img" aria-label={`Graph of y = ${plotted}; both axes from minus ${span} to ${span}`} className="block w-full rounded-lg border border-[var(--surface-border)] bg-primary">
            {[20, 40, 60, 80, 120, 140, 160, 180].map(line => (
              <path key={line} d={`M ${line} 0 V 200 M 0 ${line} H 200`} fill="none" stroke="currentColor" opacity=".12" />
            ))}
            <path d="M 100 0 V 200 M 0 100 H 200" fill="none" stroke="currentColor" opacity=".55" />
            <path d={graph.path} fill="none" stroke="var(--color-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <text x="190" y="94" fontSize="8" fill="currentColor">x</text>
            <text x="105" y="10" fontSize="8" fill="currentColor">y</text>
          </svg>
          <p className="break-words text-xs text-secondary">y = {plotted} · x and y: −{span} to {span}</p>
        </form>
      )}
      <p role="status" className={notice ? "rounded-lg border border-accent/30 px-2 py-1.5 text-xs text-foreground" : "sr-only"}>{notice}</p>
    </section>
  );
}

export default ExamCalculator;
