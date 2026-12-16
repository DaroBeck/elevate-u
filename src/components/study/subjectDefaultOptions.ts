"use client";

import { useEffect, useState } from "react";
import { canHaveSubjectDefaults, emptySubjectDefaultOptions, type SubjectDefaultOptions } from "@/lib/studySubjectDefaults";

export async function fetchSubjectDefaultOptions(path: string, signal?: AbortSignal): Promise<SubjectDefaultOptions> {
  if (!canHaveSubjectDefaults(path)) return emptySubjectDefaultOptions;
  const result = await fetch("/api/hub/course-defaults?" + new URLSearchParams({ course: path }), { signal });
  if (!result.ok) throw new Error("Couldn't load subject options");
  return result.json();
}

export function useSubjectDefaultOptions(path?: string) {
  const [result, setResult] = useState<{ path: string; options?: SubjectDefaultOptions }>();
  useEffect(() => {
    if (!path || !canHaveSubjectDefaults(path)) return;
    const controller = new AbortController();
    fetchSubjectDefaultOptions(path, controller.signal)
      .then(options => { if (!controller.signal.aborted) setResult({ path, options }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ path }); });
    return () => controller.abort();
  }, [path]);
  if (!path || !canHaveSubjectDefaults(path)) return { options: emptySubjectDefaultOptions, pending: false, failed: false };
  return { options: result?.path === path ? result?.options : undefined, pending: result?.path !== path, failed: result?.path === path && !result?.options };
}
