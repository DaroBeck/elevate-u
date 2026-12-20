import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, ChevronDown, FileText, Layers3, Search } from "lucide-react";
import { BronzeAccountLink, HomeAccountActions } from "@/components/home/HomeAccountActions";
import { SampleQuestionCard } from "@/components/home/SampleQuestionCard";
import { levelNav } from "@/lib/navigation";
import { topicHref } from "@/lib/questionBankRoutes";
import { membershipPrices } from "@/lib/resourceAccess";
import { sampleQuestion } from "@/lib/sampleQuestion";
import { paymentsLive } from "@/lib/stripe";

export const revalidate = 3600;

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-7";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const biology = "/gcse/biology/aqa";

const coursePreview = [
  { title: "Course overview", detail: "See what each paper assesses", href: biology + "/course-overview", icon: BookOpen, colour: "bg-[var(--site-chip-spec)] text-foreground" },
  { title: "Past papers", detail: "Question papers and mark schemes by sitting", href: biology + "/past-papers", icon: FileText, colour: "bg-[var(--site-chip-papers)] text-foreground" },
  { title: "Question bank", detail: "Practise past-paper questions by topic", href: biology + "/question-bank", icon: Layers3, colour: "bg-[var(--site-chip-practice)] text-foreground" },
];

const qualificationLevels = [
  ...levelNav.map((level) => ({
    ...level,
    label: ({ "/o-level": "O Level", "/a-level": "A Level", "/as-level": "AS Level", "/national-5": "National 5", "/higher": "Higher", "/advanced-higher": "Advanced Higher" } as Record<string, string>)[level.href] ?? level.label,
  })),
  { label: "Level 2", href: "/level-2" },
  { label: "Level 3", href: "/level-3" },
];

const handyCourses = [
  { label: "GCSE Maths · Edexcel", href: "/gcse/mathematics/edexcel" },
  { label: "IGCSE Chemistry · Edexcel", href: "/igcse/chemistry/edexcel" },
  { label: "A Level Chemistry · Edexcel", href: "/a-level/chemistry/edexcel" },
];

const exampleWeek = [
  { day: "Mon", task: "Try a few questions on cell structure", time: "20 min" },
  { day: "Wed", task: "Attempt one section of Paper 1", time: "30 min" },
  { day: "Fri", task: "Redo the questions you dropped marks on", time: "15 min" },
];

const today = () => Math.floor(Date.now() / 864e5);

export default function Home() {
  const question = sampleQuestion(today());
  const sample = question?.question;
  const salesOn = paymentsLive();

  return (
    <div data-home-refresh="">
      <section aria-labelledby="home-heading" className="border-b border-[var(--surface-border)]">
        <div className={`${shell} grid items-center gap-8 py-9 sm:py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16`}>
          <div className="min-w-0">
            <h1 id="home-heading" className="max-w-[17ch] text-balance text-[clamp(2.45rem,5.6vw,4.85rem)] font-extrabold leading-[1.05] tracking-[-0.05em] text-foreground">
              Find your course. <span className="text-brain">Get revising.</span>
            </h1>
            <p className="mb-6 mt-5 max-w-md text-pretty text-base leading-7 text-secondary sm:text-lg">
              Past papers, mark schemes and topic questions for your exam board. Keep track of what you’ve done in My Desk.
            </p>
            <HomeAccountActions />
          </div>

          <div className="relative min-w-0 rounded-[1.6rem] border border-[var(--surface-border)] bg-[var(--site-feature)] p-4 text-foreground shadow-sm sm:p-6">
            <div aria-hidden="true" className="brand-stripe absolute inset-x-8 top-0 rounded-full" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">COURSE EXAMPLE</p>
              <p className="rounded-full bg-[var(--site-chip-spec)] px-2.5 py-1 text-xs font-semibold text-foreground">AQA · 8461</p>
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">GCSE Biology</h2>
            <ul className="mt-4 grid gap-2">
              {coursePreview.map(({title, detail, href, icon: Icon, colour}) => (
                <li key={href}>
                  <Link href={href} prefetch={false} className="group flex min-h-14 items-center gap-3 rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 py-2 hover:border-accent hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${colour}`}><Icon className="size-4" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{title}</span>
                      <span className="block text-xs leading-5 text-secondary">{detail}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-accent" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={biology} prefetch={false} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded text-sm font-bold text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              Open the Biology course <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section id="find-exam-level" aria-labelledby="find-heading" className={`${shell} scroll-mt-28 py-12 sm:py-16`}>
        <div className="grid items-end gap-5 sm:grid-cols-[1fr_1fr]">
          <div>
            <h2 id="find-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Find your subject</h2>
            <p className="mt-2 max-w-md text-secondary">Pick an exam level or search by subject, board or syllabus code.</p>
          </div>
          <form action="/search" method="get" role="search" aria-label="Find your exact course" className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-[var(--surface-border-strong)] bg-[var(--surface)] p-1.5 focus-within:border-accent">
            <label htmlFor="home-course-search" className="sr-only">Subject, exam board or syllabus code</label>
            <div className="flex min-w-0 items-center gap-2 px-2">
              <Search className="size-4 shrink-0 text-secondary" aria-hidden="true" />
              <input id="home-course-search" type="search" name="q" placeholder="e.g. AQA Biology or 8461" className={`min-h-11 w-full min-w-0 rounded bg-transparent text-sm text-foreground placeholder:text-secondary ${focus}`} />
            </div>
            <button className={`min-h-11 rounded-xl bg-[var(--site-action)] px-3 text-sm font-bold text-white hover:opacity-90 sm:px-4 ${focus}`} type="submit">Search</button>
          </form>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {qualificationLevels.map(({label, href}) => (
            <li key={href}>
              <Link prefetch={false} href={href} className={`flex min-h-14 items-center justify-between gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold hover:border-accent hover:bg-[var(--surface-strong)] ${focus}`}>
                {label} <ArrowRight className="size-4 shrink-0 text-accent" aria-hidden="true" />
              </Link>
            </li>
          ))}
          <li><Link href="/archive" prefetch={false} className={`flex min-h-14 items-center justify-between gap-1 rounded-xl border border-dashed border-[var(--surface-border-strong)] px-3 py-2 text-sm font-semibold hover:border-accent ${focus}`}>Archive <ArrowRight className="size-4 shrink-0 text-accent" aria-hidden="true" /></Link></li>
        </ul>
        <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-0 border-t border-[var(--surface-border)] pt-2">
          <p className="my-2 text-sm font-semibold text-secondary">Quick links</p>
          {handyCourses.map(({ label, href }) => <Link key={href} href={href} prefetch={false} className={`inline-flex min-h-11 items-center rounded text-sm font-semibold text-accent underline underline-offset-4 ${focus}`}>{label}</Link>)}
        </div>
      </section>

      <section id="start" aria-labelledby="practice-heading" className={`${shell} grid scroll-mt-28 items-start gap-6 py-12 sm:py-16 lg:grid-cols-[0.85fr_1.15fr]`}>
        <div>
          <h2 id="practice-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Try a past-paper question</h2>
          <p className="mt-3 max-w-sm text-secondary">Try it before opening the mark scheme. Save your mark to revisit the question later.</p>
          <Link href="/hub" prefetch={false} className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded font-semibold text-accent underline underline-offset-4 ${focus}`}>
            <CalendarDays className="size-4" aria-hidden="true" /> Explore the My Desk
          </Link>
        </div>
        {question && sample?.images ? (
          <SampleQuestionCard
            id={sample.id} marks={sample.marks} base={sample.images.base} question={sample.images.question[0]} scheme={sample.images.scheme}
            course={`${question.route.level} ${question.route.name}`}
            source={`${question.route.board} ${sample.sitting} · ${sample.paperLabel ?? sample.paperCode} · Q${sample.ref.replace(/^0+/, "").replace(/-/g, "")}`}
            bankHref={`${question.route.path}/question-bank`}
            topicHref={topicHref(question.route.path, sample.codes[0])}
          />
        ) : <Link href={biology + "/question-bank"} className={`inline-flex min-h-11 items-center text-accent underline ${focus}`}>Open the GCSE Biology Question Bank</Link>}
      </section>

      <section id="revision-week" aria-labelledby="week-heading" className="scroll-mt-28 border-y border-[var(--surface-border)] bg-[var(--surface)]">
        <div className={`${shell} grid items-start gap-6 py-10 sm:py-13 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12`}>
          <div>
            <h2 id="week-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Plan a week of revision</h2>
            <p className="mt-3 max-w-sm leading-7 text-secondary">Put a few short sessions around school and your exam dates. If you don’t finish everything, move what matters and leave the rest.</p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-0">
              <li><Link href="/hub?view=plan" prefetch={false} className={`inline-flex min-h-11 items-center gap-2 rounded text-sm font-bold text-accent underline underline-offset-4 ${focus}`}>Open the study planner <ArrowRight className="size-4" aria-hidden="true" /></Link></li>
              <li><Link href="/hub?view=exams" prefetch={false} className={`inline-flex min-h-11 items-center rounded text-sm font-bold text-accent underline underline-offset-4 ${focus}`}>See the exam countdown</Link></li>
            </ul>
          </div>
          <div className="min-w-0 rounded-xl border border-[var(--surface-border)] bg-primary-light px-4 py-4 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Example week</p>
            <h3 className="mt-1 text-lg font-bold">GCSE Biology</h3>
            <ol className="mt-3 divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)]">
              {exampleWeek.map(({ day, task, time }) => (
                <li key={day} className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-2 py-3 text-sm sm:gap-4">
                  <span className="font-bold text-brain">{day}</span>
                  <span>{task}</span>
                  <span className="whitespace-nowrap text-xs tabular-nums text-secondary">{time}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="membership" aria-labelledby="membership-heading" className="border-y border-[var(--surface-border)] bg-[var(--surface)]">
        <div className={`${shell} py-12 sm:py-16`}>
          <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brain">Membership</p>
              <h2 id="membership-heading" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">What’s free?</h2>
              <p className="mt-3 max-w-xl text-secondary">Past papers are free to browse. Here’s what an account adds and what we’re working on for paid members.</p>
            </div>
            <Link href="/memberships" prefetch={false} className={`inline-flex min-h-11 items-center gap-2 rounded font-bold text-accent underline underline-offset-4 ${focus}`}>
              Compare memberships <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <article id="free-account" className="scroll-mt-28 rounded-2xl border border-[var(--tier-bronze)]/60 bg-primary-light p-5">
              <p className="text-sm font-bold text-[var(--tier-bronze)]">Bronze</p>
              <h3 className="mt-1 text-xl font-extrabold">Free account</h3>
              <p className="mt-2 text-sm leading-6 text-secondary">Keep your subjects together, track progress and pick up where you left off.</p>
              <BronzeAccountLink />
            </article>
            {[
              { tier: "Silver", name: "Notes and practice", price: membershipPrices.novice.monthly, detail: "Revision notes, flashcards and topic worksheets with worked solutions.", colour: "text-[var(--tier-silver)]" },
              { tier: "Gold", name: "Lessons and mocks", price: membershipPrices.master.monthly, detail: "Recorded lessons with slides and worksheets, plus mock papers and resource downloads where available.", colour: "text-[var(--tier-gold)]" },
            ].map(({tier, name, price, detail, colour}) => (
              <article key={tier} className="min-w-0 rounded-2xl border border-[var(--surface-border)] bg-primary-light p-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className={`text-sm font-bold ${colour}`}>{tier}</p>
                  {!salesOn && <p className="rounded-full border border-[var(--surface-border)] px-2 py-0.5 text-xs text-secondary">Planned</p>}
                </div>
                <h3 className="mt-1 text-xl font-extrabold">{name}</h3>
                <p className="mt-2 text-sm leading-6 text-secondary">{detail}</p>
                <p className="mt-4 text-sm font-bold">£{price}<span className="font-normal text-secondary"> / month</span></p>
              </article>
            ))}
          </div>
          {!salesOn && <p className="mt-4 text-sm text-secondary">Paid memberships aren’t on sale yet. Resources roll out by subject and exam board.</p>}
        </div>
      </section>


      <section aria-labelledby="before-heading" className={`${shell} py-10 sm:py-14`}>
        <div className="grid gap-5 lg:grid-cols-[0.55fr_1fr]">
          <h2 id="before-heading" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Before you start</h2>
          <div className="divide-y divide-[var(--surface-border)] border-y border-[var(--surface-border)]">
            <details className="group">
              <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
                How do I know which course to pick? <ChevronDown className="size-4 shrink-0 text-secondary group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mb-4 pr-4 text-sm leading-6 text-secondary">Check the board and syllabus code on your school’s exam timetable or ask your teacher. You can <Link href="#find-exam-level" className="text-accent underline">search by code</Link> here. If your course has tiers, check whether you’re taking Foundation or Higher.</p>
            </details>
            <details className="group">
              <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
                Where can I find papers from an old course? <ChevronDown className="size-4 shrink-0 text-secondary group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mb-4 pr-4 text-sm leading-6 text-secondary">Check the Legacy filter on your course’s past-papers page. If the qualification itself was withdrawn, look in the <Link href="/archive" prefetch={false} className="text-accent underline">Qualification Archive</Link>.</p>
            </details>
          </div>
        </div>
      </section>

    </div>
  );
}
