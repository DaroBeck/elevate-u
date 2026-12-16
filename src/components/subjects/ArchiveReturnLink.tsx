"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { CourseResourceLink as Link } from "./CourseResourceLink";
import { archiveReturnHref, archiveViewChanged } from "@/lib/archiveReturn";

function subscribe(onChange: () => void) {
  window.addEventListener(archiveViewChanged, onChange);
  return () => window.removeEventListener(archiveViewChanged, onChange);
}

export function ArchiveReturnLink({ coursePath, children, className }: {
  coursePath: string; children: ReactNode; className: string;
}) {
  const bareHref = coursePath + "/past-papers";
  const href = useSyncExternalStore(subscribe, () => {
    try { return archiveReturnHref(window.sessionStorage, coursePath); }
    catch { return bareHref; }
  }, () => bareHref);
  return <Link href={href} prefetch={false} className={className}>{children}</Link>;
}
