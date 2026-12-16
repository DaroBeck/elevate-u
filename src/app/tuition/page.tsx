import type { Metadata } from "next";
import { CalendarCheck, GraduationCap, Target, Users } from "lucide-react";
import { TuitionRequestForm } from "@/components/tuition/TuitionRequestForm";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";

export const metadata: Metadata = { title: "Tuition | ElevateU", description: "Book 1-to-1 or small-group tuition with ElevateU subject specialists." };

type Props = { searchParams: Promise<{ course?: string | string[]; topics?: string | string[] }> };

/** "/gcse/biology/aqa" → "GCSE Biology, AQA", only for real courses. */
function courseLabel(path?: string) {
  const [level, subject, board] = (path ?? "").split("/").filter(Boolean);
  if (!level || !Object.hasOwn(levelLabels, level)) return "";
  const name = resolveSubjectForLevel(level as Level, subject ?? "");
  const boardName = name ? examBoardsFor(level as Level, name).find(b => b.code === board)?.name : undefined;
  return name && boardName ? `${levelLabels[level as Level]} ${name}, ${boardName}` : "";
}

export default async function TuitionPage({ searchParams }: Props) {
  const query = await searchParams;
  const course = courseLabel(typeof query.course === "string" ? query.course : undefined);
  const topics = typeof query.topics === "string" ? query.topics.replace(/[\u0000-\u001f]/g, " ").slice(0, 400) : "";
  const points = [
    [Users, "1-to-1 or small group", "Choose personal sessions or learn alongside a few students working on the same course."],
    [Target, "Focused on your weak spots", "Bring your red topics from the Learning Checklist and work through them with a specialist."],
    [CalendarCheck, "Around your timetable", "Tell us when suits you and we’ll suggest tutors and times."],
  ] as const;
  return <div className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
    <div className="text-center">
      <p className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-brain"><GraduationCap className="size-4" aria-hidden="true" /> Tuition</p>
      <h1 className="brand-underline mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Get help from a subject specialist</h1>
      <p className="mx-auto mt-4 max-w-xl text-sm text-secondary sm:text-base">Tell us what you’re studying and where you’re stuck. We’ll reply with tutor options and prices.</p>
    </div>
    <ul className="mt-10 grid gap-3 sm:grid-cols-3">{points.map(([Icon, title, text]) => <li key={title} className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-5">
      <Icon className="size-6 text-cap" aria-hidden="true" /><h2 className="mt-3 font-bold">{title}</h2><p className="mt-1 text-sm text-secondary">{text}</p>
    </li>)}</ul>
    <div className="mx-auto mt-10 max-w-2xl"><TuitionRequestForm course={course} help={topics ? `I’d like help with: ${topics}` : ""} /></div>
  </div>;
}
