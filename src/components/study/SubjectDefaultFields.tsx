"use client";

import { useId, useEffect, useRef, useState } from "react";
import { exactSetupSpecification, type SetupSpecification, cleanSubjectDefaults, studyFormatLabels, type StudySubjectDefaults, type SubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import type { StudySubject } from "@/lib/studyWorkspace";

export function SubjectDefaultFields({ options, value, onChange }: {
  options: SubjectDefaultOptions; value?: StudySubjectDefaults; onChange: (value: StudySubjectDefaults | undefined) => void;
}) {
  const style = "mt-1 block min-h-11 w-full rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2 text-sm text-foreground";
  return <div className="grid gap-3 sm:grid-cols-2">
    {!!options.tiers.length && <label className="text-sm font-semibold">Which tier do you take?
      <select className={style} value={options.tiers.find(tier => tier === value?.tier) ?? ""} onChange={event => onChange(cleanSubjectDefaults({ ...value, tier: event.target.value }))}>
        <option value="">Any tier / decide later</option>
        {options.tiers.map(tier => <option key={tier} value={tier}>{tier}</option>)}
      </select>
    </label>}
    {!!options.formats.length && <label className="text-sm font-semibold">Which course format do you take?
      <select className={style} value={options.formats.find(format => format === value?.format) ?? ""} onChange={event => onChange(cleanSubjectDefaults({ ...value, format: event.target.value }))}>
        <option value="">Use the archive default / decide later</option>
        {options.formats.map(format => <option key={format} value={format}>{studyFormatLabels[format]}</option>)}
      </select>
    </label>}
  </div>;
}

export function SubjectDefaultsDialog({ subject, options, specs = [], editing = false, onSave, onClose }: {
  subject: StudySubject; options: SubjectDefaultOptions; specs?: SetupSpecification[]; editing?: boolean;
  onSave: (defaults: StudySubjectDefaults | undefined) => boolean; onClose: () => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(subject.defaults);
  const [error, setError] = useState("");
  const spec = exactSetupSpecification(specs, value?.specCode, value?.format, value?.tier);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    if (!dialog?.open) dialog?.showModal();
    return () => { dialog?.close(); if (previous instanceof HTMLElement) previous.focus(); };
  }, []);
  return <dialog ref={dialogRef} aria-labelledby={id} onCancel={event => { event.preventDefault(); onClose(); }}
    className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-[var(--surface-border-strong)] bg-primary-light p-5 text-foreground shadow-xl backdrop:bg-black/65">
    <form onSubmit={event => {
      event.preventDefault();
      const defaults = cleanSubjectDefaults({ tier: options.tiers.find(t => t === value?.tier), format: options.formats.find(f => f === value?.format),
        specCode: spec?.code ?? (specs.length ? undefined : value?.specCode) });
      if (onSave(defaults)) onClose();
      else setError("This browser couldn’t save that change.");
    }}>
      <h2 id={id} className="text-xl font-bold">{editing ? "Edit subject defaults" : "Set your subject defaults"}</h2>
      <p className="mt-1 text-sm font-semibold">{subject.name} · {subject.level} · {subject.board}</p>
      <p className="my-3 text-sm text-secondary">These choices only set the filters you start with. You can still browse any tier or format.</p>
      <SubjectDefaultFields options={options} value={value} onChange={next => setValue(cleanSubjectDefaults({ ...next, specCode: undefined }))} />
      {specs.length > 1 ? <label className="mt-3 block text-sm font-semibold">Specification
        <select className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2" value={spec?.code ?? ""} onChange={event => setValue(cleanSubjectDefaults({...value,specCode: event.target.value}))}>
          <option value="">Choose later</option>{specs.map(item => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
        </select>
      </label> : (spec ?? (value?.specCode ? {code:value.specCode} : undefined)) && <p className="mt-3 text-sm">Specification <strong>{spec?.code ?? value?.specCode}</strong></p>}
      {error && <p role="alert" className="mt-2 text-sm text-secondary">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm">Cancel</button>
        <button className="min-h-11 rounded-lg bg-accent/20 px-3 text-sm font-semibold">{editing ? "Save defaults" : "Add this subject"}</button>
      </div>
    </form>
  </dialog>;
}
