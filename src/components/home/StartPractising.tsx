import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { questionBankRoutes, topicHref } from "@/lib/questionBankRoutes";
import { sampleQuestion } from "@/lib/sampleQuestion";
import { SampleQuestionCard } from "./SampleQuestionCard";
import { TodayPreview } from "./TodayPreview";

const subjects = [...new Map(questionBankRoutes.map(r => [r.name, r])).values()].map(first => ({
  name: first.name, board: first.board,
  levels: questionBankRoutes.filter(r => r.name === first.name),
}));

/** The home page's first job: pick a subject and start on real exam questions. */
export function StartPractising({ day }: { day: number }) {
  const sample = sampleQuestion(day);
  const q = sample?.question;
  const part = q && q.ref.replace(/^0+/, "").replace(/-/g, "");
  return (
    <section id="start" className="scroll-mt-28 border-b border-white/10 px-4 py-14 sm:py-16" aria-labelledby="start-heading">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brain">Start practising</p>
          <h2 id="start-heading" className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Pick a subject</h2>
          <p className="mt-2 text-sm text-secondary">
            Every question from the real past papers, sorted by topic, with the mark scheme and the examiners&apos; comments one tap away.
          </p>
          <ul className="mt-6 grid gap-3">
            {subjects.map(s => (
              <li key={s.name} className="rounded-2xl border border-white/10 bg-plum/60 p-4">
                <p className="font-bold text-foreground">{s.name} <span className="text-xs font-normal text-secondary">· {s.board}</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {s.levels.map(r => (
                    <Link key={r.path} href={`${r.path}/question-bank`}
                      className="group inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent">
                      {r.level} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <Link href="#find-exam-level" className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm text-secondary hover:text-accent">
            Another subject or level? Notes and past papers for every course <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <div className="mt-8"><TodayPreview /></div>
        </div>
        <div className="grid content-start gap-6">
          {sample && q?.images && (
            <div>
              <h3 className="mb-3 text-lg font-bold text-foreground">Try today&apos;s question</h3>
              <SampleQuestionCard
                id={q.id} marks={q.marks} base={q.images.base} question={q.images.question[0]} scheme={q.images.scheme}
                course={`${sample.route.level} ${sample.route.name}`}
                source={`${sample.route.board} ${q.sitting} · ${q.paperLabel ?? q.paperCode} · Q${part}`}
                bankHref={`${sample.route.path}/question-bank`}
                topicHref={topicHref(sample.route.path, q.codes[0])}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
