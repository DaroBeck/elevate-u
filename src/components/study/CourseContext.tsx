"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useStudy } from "./studyStorage";
import { exactSetupSpecification, studyTiers, studyFormats, type SetupSpecification } from "@/lib/studySubjectDefaults";
import { useSubjectDefaultOptions } from "./subjectDefaultOptions";

export function CourseContext({coursePath,specs}:{coursePath:string;specs:SetupSpecification[]}) {
  const query=useSearchParams(), pathname=usePathname();
  const saved=useStudy().subjects.find(subject=>subject.path===coursePath)?.defaults;
  const {options}=useSubjectDefaultOptions(coursePath);
  const urlTier=query.get("tier"), urlFormat=query.get("format"), urlCode=query.get("specCode");
  const tier=urlTier==="all"?undefined:(options?.tiers??studyTiers).find(value=>value.toLowerCase()===urlTier?.toLowerCase())??saved?.tier;
  const format=studyFormats.find(value=>value===urlFormat)??saved?.format??options?.formats.find(f=>f==="linear");
  const spec=exactSetupSpecification(specs,(urlCode || undefined) ?? (urlFormat || urlTier ? undefined : saved?.specCode),format,tier);
  if (!specs.length&&!options?.tiers.length&&!options?.formats.length&&!saved) return null;
  return <section aria-label="Course context" className="mt-3 rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm">
    <p><strong>Course context:</strong> {[spec?.code, tier, format&& (format==="linear"?"Linear":"Modular")].filter(Boolean).join(" · ") || "All available options"}</p>
    {(specs.length>1||!!options?.tiers.length||!!options?.formats.length) && <details className="mt-1">
      <summary className="min-h-10 w-fit cursor-pointer content-center rounded text-accent focus-visible:outline-2 focus-visible:outline-accent">Browse with different options</summary>
      <form key={query.toString()} method="get" action={pathname} className="mt-2 flex flex-wrap items-end gap-3">
        {[...query.entries()].filter(([key])=>!["tier","format","specCode","item","attempt","topicId","topic","spec","group","paper","session","q"].includes(key)).map(([key,value],i)=><input key={key+i} type="hidden" name={key} value={value} />)}
        {specs.length>1&&<label className="grid gap-1">Specification <select className="min-h-11 rounded bg-primary px-2" name="specCode" defaultValue={spec?.code??""}><option value="">Use the course default</option>{specs.map(s=><option key={s.code} value={s.code}>{s.code} · {s.name}</option>)}</select></label>}
        {!!options?.tiers.length&&<label className="grid gap-1">Tier <select className="min-h-11 rounded bg-primary px-2" name="tier" defaultValue={tier??"all"}><option value="all">All tiers</option>{options.tiers.map(t=><option key={t} value={t}>{t}</option>)}</select></label>}
        {!!options?.formats.length&&<label className="grid gap-1">Format <select className="min-h-11 rounded bg-primary px-2" name="format" defaultValue={format??""}><option value="">Use the course default</option>{options.formats.map(f=><option key={f} value={f}>{f==="linear"?"Linear":"Modular"}</option>)}</select></label>}
        <button className="min-h-11 rounded border border-accent px-3 font-semibold">Apply to browsing</button>
      </form>
      <p className="mt-2 text-xs text-secondary">These choices don’t change your saved defaults in My Subjects. Resource filters apply where the resource supports them.</p>
    </details>}
  </section>;
}
