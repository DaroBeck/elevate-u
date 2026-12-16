"use client";

import { useEffect, useState } from "react";
import type { HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import type { StudySubject } from "@/lib/studyWorkspace";

export function useCourseAvailability(subjects: readonly StudySubject[]) {
  const keys = [...new Set(subjects.map(subject => subject.path))].sort().join(",");
  const [availability, setAvailability] = useState<HubCourseAvailabilityMap>({});
  useEffect(() => {
    if (!keys) return;
    const controller = new AbortController();
    // Retain the per-request server limit even if a learner has a longer list.
    const paths = keys.split(",");
    const chunks = Array.from({ length: Math.ceil(paths.length / 15) }, (_, i) => paths.slice(i * 15, (i + 1) * 15));
    Promise.all(chunks.map(chunk => fetch("/api/hub/course-availability?" + new URLSearchParams(chunk.map(path => ["course", path])),
      { signal: controller.signal }).then(response => response.ok ? response.json() as Promise<HubCourseAvailabilityMap> : {})
      .catch(() => ({}))))
      .then(rows => { if (!controller.signal.aborted) setAvailability(Object.assign({}, ...rows)); });
    return () => controller.abort();
  }, [keys]);
  return availability;
}
