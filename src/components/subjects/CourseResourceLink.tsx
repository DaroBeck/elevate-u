"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import { courseContextHref } from "@/lib/studySubjectDefaults";

export function CourseResourceLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const params = useSearchParams();
  return <Link href={params ? courseContextHref(href, params) : href} {...props}/>;
}
