"use client";

import { useId, useState } from "react";
import { extraTimeOptions, parseExtraTime } from "@/lib/paperPractice";

const field = "min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-primary px-2.5 text-base text-foreground";
const isPreset = (n: number) => extraTimeOptions.some(preset => preset === n);

export function ExtraTimePicker({ initial = 0, value, onChange, disabled }: {
  initial?: number; value: number | null; onChange: (value: number | null) => void; disabled?: boolean;
}) {
  const hint = useId();
  const [custom, setCustom] = useState(!isPreset(initial));
  const [text, setText] = useState(isPreset(initial) ? "" : String(initial));
  const invalid = Boolean(text.trim()) && value === null;
  return (
    <div className="space-y-2">
      <label className="grid gap-1 text-xs font-medium text-secondary">
        Extra time
        <select aria-label="Extra time" value={custom ? "custom" : value ?? 0} disabled={disabled} className={field}
          onChange={(event) => {
            const next = event.target.value;
            setCustom(next === "custom");
            onChange(next === "custom" ? parseExtraTime(text) : Number(next));
          }}>
          {extraTimeOptions.map(n => <option key={n} value={n}>{n ? `+${n}%` : "No extra time"}</option>)}
          <option value="custom">Custom percentage</option>
        </select>
      </label>
      {custom && <label className="grid gap-1 text-xs font-medium text-secondary">
        Custom extra time (%)
        <input aria-label="Custom extra time (%)" className={field} value={text} disabled={disabled}
          inputMode="decimal" maxLength={12} aria-invalid={invalid} aria-describedby={hint} placeholder="e.g. 37.5"
          onChange={(event) => { setText(event.target.value); onChange(parseExtraTime(event.target.value)); }} />
        <span id={hint} className={invalid ? "text-amber-400" : "text-secondary"}>Enter 0–200%. Decimals are fine.</span>
      </label>}
    </div>
  );
}
