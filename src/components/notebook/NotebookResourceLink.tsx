"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { NotebookPen } from "lucide-react";
import { notebookCaptureHref } from "@/lib/notebookContext";

export function NotebookResourceLink({ path, label, className }: { path: string; label: string; className?: string }) {
  const params = useSearchParams();
  const query = params.toString();
  return <Link href={notebookCaptureHref(path + (query ? "?" + query : ""), label)} className={className} prefetch={false}>
    <NotebookPen size={17} aria-hidden="true"/> Take a note
  </Link>;
}
