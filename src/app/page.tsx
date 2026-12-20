import Link from "next/link";
import {
  ArrowRight, BarChart3, BookOpenCheck, Check, ChevronDown, Clock3, Flame, Layers3, Minus, NotebookPen,
  PenLine, Search, Sparkles, Target, Timer, Trees, Users,
} from "lucide-react";
import { HomeAccountActions, HomeFinalCta } from "@/components/home/HomeAccountActions";
import { SampleQuestionCard } from "@/components/home/SampleQuestionCard";
import { levelNav } from "@/lib/navigation";
import { topicHref } from "@/lib/questionBankRoutes";
import { examSeasonPass, goldTrial, membershipPrices } from "@/lib/resourceAccess";
import { sampleQuestion } from "@/lib/sampleQuestion";

export const revalidate = 3600;

const shell = "mx-auto w-full max-w-6xl px-4 sm:px-7";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const eyebrow = "text-xs font-bold uppercase tracking-[0.18em] text-brain";
const h2 = "text-3xl font-extrabold tracking-tight text-balance sm:text-4xl";

// Rounded down from the catalogue (listCatalogueRoutes and its papers), so the claims stay true as it grows.
const stats = [
  { value: "1,100+", label: "courses" },
  { value: "40,000+", label: "past papers" },
  { value: "90,000+", label: "papers, mark schemes and reports" },
];

const qualificationLevels = [
  ...levelNav.map((level) => ({
    ...level,
    label: ({ "/o-level": "O Level", "/a-level": "A Level", "/as-level": "AS Level", "/national-5": "National 5", "/higher": "Higher", "/advanced-higher": "Advanced Higher" } as Record<string, string>)[level.href] ?? level.label,
  })),
  { label: "Level 2", href: "/level-2" },
  { label: "Level 3", href: "/level-3" },
];

const popular = [
  { label: "GCSE Biology · AQA", href: "/gcse/biology/aqa" },
  { label: "GCSE Maths · Edexcel", href: "/gcse/mathematics/edexcel" },
  { label: "A Level Chemistry · Edexcel", href: "/a-level/chemistry/edexcel" },
  { label: "IGCSE Chemistry · Edexcel", href: "/igcse/chemistry/edexcel" },
  { label: "Higher Maths · SQA", href: "/higher/mathematics/sqa" },
];

const accountPerks = [
  { icon: BarChart3, title: "Every mark, remembered", text: "Log paper scores and question marks, see your grade trend and know exactly which topics are costing you." },
  { icon: Target, title: "A Mistake Bank that fixes itself", text: "Questions you drop marks on are saved automatically, ready to retry with the mark scheme hidden." },
  { icon: Timer, title: "Study timer and insights", text: "Time each subject, see your week at a glance and spot where your hours are really going." },
  { icon: Users, title: "Study groups with friends", text: "Join a group for your subject, see who’s studying right now, and keep each other going." },
  { icon: PenLine, title: "A notebook you can write in", text: "Typed notes, linked pages and handwriting with a stylus or your finger on any touchscreen." },
  { icon: Flame, title: "Streaks, goals and a study plan", text: "A weekly plan around school and your exam dates, with streaks and a garden that grows as you focus." },
];

const steps = [
  { n: "1", title: "Pick your exact course", text: "Choose your level, subject and exam board, or search by syllabus code." },
  { n: "2", title: "Practise with real questions", text: "Past papers, mark schemes and thousands of questions sorted by topic." },
  { n: "3", title: "Track it on My Desk", text: "Your scores, weak topics and study time in one place, on every device." },
];

type Cell = boolean | string;
const comparison: { feature: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { feature: "Every past paper, mark scheme and examiner report", cells: [true, true, true, true] },
  { feature: "Specifications, grade boundaries and exam dates", cells: [true, true, true, true] },
  { feature: "Question Bank by topic", cells: ["Taster", true, true, true] },
  { feature: "Progress saved and synced across devices", cells: [false, true, true, true] },
  { feature: "Mistake Bank, bookmarks and retries", cells: [false, true, true, true] },
  { feature: "My Desk, study timer, groups and streaks", cells: [false, true, true, true] },
  { feature: "Score history and grade predictor", cells: [false, true, true, true] },
  { feature: "Full revision notes and mind maps", cells: [false, "Samples", true, true] },
  { feature: "ElevateU flashcards and Topic Practice", cells: [false, false, true, true] },
  { feature: "Recorded lessons, slides and worksheets", cells: [false, false, false, true] },
  { feature: "Mock exams and a revision plan built for you", cells: [false, false, false, true] },
  { feature: "Downloads and exports", cells: [false, false, false, true] },
];

const tiers = [
  { name: "No account", price: "£0", note: "Browse", tone: "text-secondary" },
  { name: "Bronze", price: "£0", note: "Free account", tone: "text-[var(--tier-bronze)]", highlight: true },
  { name: "Silver", price: `£${membershipPrices.novice.monthly}`, note: "per month", tone: "text-[var(--tier-silver)]" },
  { name: "Gold", price: `£${membershipPrices.master.monthly}`, note: "per month", tone: "text-[var(--tier-gold)]" },
];

const faqs = [
  { q: "Is it really free?", a: <>Yes. Every past paper is free to open without an account. A free Bronze account adds the full Question Bank, saved progress, My Desk, the study timer and groups. You only pay if you want Silver or Gold.</> },
  { q: "How do I know which course to pick?", a: <>Check the board and syllabus code on your school’s exam timetable or ask your teacher, then <Link href="#find-exam-level" className="text-accent underline">search by code</Link>. If your course has tiers, check whether you’re taking Foundation or Higher.</> },
  { q: "Where can I find papers from an old course?", a: <>Use the Legacy buttons on your course’s past-papers page. If the qualification itself was withdrawn, look in the <Link href="/archive" prefetch={false} className="text-accent underline">Qualification Archive</Link>.</> },
  { q: "Can I cancel a paid plan?", a: <>Any time, from Settings. Gold comes with a {goldTrial.days}-day free trial, and the £{examSeasonPass.price} Exam Season Pass is a one-off payment with nothing to cancel.</> },
];

const today = () => Math.floor(Date.now() / 864e5);

export default function Home() {
  const question = sampleQuestion(today());
  const sample = question?.question;

  return (
    <div data-home-refresh="">
      {/* Hero */}
      <section aria-labelledby="home-heading" className="relative overflow-hidden border-b border-[var(--surface-border)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-brain/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-cap/10 blur-3xl" />
        <div className={`${shell} relative grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:py-20`}>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-foreground">
              <Sparkles className="size-3.5 text-brain" aria-hidden="true" />GCSE · IGCSE · A Level · IB · AP · Scottish
            </p>
            <h1 id="home-heading" className="mt-5 max-w-[16ch] text-balance text-[clamp(2.5rem,5.8vw,5rem)] font-extrabold leading-[1.02] tracking-[-0.05em] text-foreground">
              Revise smarter. <span className="bg-gradient-to-r from-brain to-[var(--site-brand-end)] bg-clip-text text-transparent">Track every mark.</span>
            </h1>
            <p className="mt-5 max-w-lg text-pretty text-base leading-7 text-secondary sm:text-lg">
              Every past paper for your exact course, questions sorted by topic, and a desk that remembers what you’ve done, so you always know what to revise next.
            </p>
            <div className="mt-7"><HomeAccountActions /></div>
            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-[var(--surface-border)] pt-5">
              {stats.map(stat => <div key={stat.label} className="min-w-0">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="text-xl font-extrabold tabular-nums tracking-tight sm:text-2xl">{stat.value}</dd>
                <dd className="mt-0.5 text-xs leading-4 text-secondary">{stat.label}</dd>
              </div>)}
            </dl>
          </div>
          <DeskPreview />
        </div>
      </section>

      {/* Find a course */}
      <section id="find-exam-level" aria-labelledby="find-heading" className={`${shell} scroll-mt-28 py-12 sm:py-16`}>
        <div className="grid items-end gap-5 md:grid-cols-2">
          <div>
            <p className={eyebrow}>Start here</p>
            <h2 id="find-heading" className={`mt-2 ${h2}`}>Find your course</h2>
            <p className="mt-2 max-w-md text-secondary">Pick an exam level, or search by subject, board or syllabus code.</p>
          </div>
          <form action="/search" method="get" role="search" aria-label="Find your exact course" className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-[var(--surface-border-strong)] bg-[var(--surface)] p-1.5 shadow-sm focus-within:border-accent">
            <label htmlFor="home-course-search" className="sr-only">Subject, exam board or syllabus code</label>
            <div className="flex min-w-0 items-center gap-2 px-2">
              <Search className="size-4 shrink-0 text-secondary" aria-hidden="true" />
              <input id="home-course-search" type="search" name="q" placeholder="e.g. AQA Biology, 8461 or FSMQ" className={`min-h-11 w-full min-w-0 rounded bg-transparent text-sm text-foreground placeholder:text-secondary ${focus}`} />
            </div>
            <button className={`min-h-11 rounded-xl bg-[var(--site-action)] px-4 text-sm font-bold text-white hover:opacity-90 ${focus}`} type="submit">Search</button>
          </form>
        </div>
        <ul className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {qualificationLevels.map(({label, href}) => (
            <li key={href}>
              <Link prefetch={false} href={href} className={`group flex min-h-14 items-center justify-between gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold transition-colors hover:border-accent hover:bg-[var(--surface-strong)] ${focus}`}>
                {label} <ArrowRight className="size-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
          <li><Link href="/archive" prefetch={false} className={`flex min-h-14 items-center justify-between gap-1 rounded-xl border border-dashed border-[var(--surface-border-strong)] px-3 py-2 text-sm font-semibold hover:border-accent ${focus}`}>Archive <ArrowRight className="size-4 shrink-0 text-accent" aria-hidden="true" /></Link></li>
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <p className="mr-1 text-sm font-semibold text-secondary">Popular:</p>
          {popular.map(({ label, href }) => <Link key={href} href={href} prefetch={false} className={`inline-flex min-h-9 items-center rounded-full border border-[var(--surface-border)] px-3 text-sm font-medium hover:border-accent hover:text-accent ${focus}`}>{label}</Link>)}
        </div>
      </section>

      {/* Why an account */}
      <section id="free-account" aria-labelledby="perks-heading" className="scroll-mt-28 border-y border-[var(--surface-border)] bg-[var(--surface)]">
        <div className={`${shell} py-12 sm:py-16`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className={eyebrow}>Free account · £0 forever</p>
              <h2 id="perks-heading" className={`mt-2 ${h2}`}>Your account does the remembering</h2>
              <p className="mt-3 text-secondary">Browsing is fine. But with a free account, every question you mark and every minute you study turns into a plan for what to do next.</p>
            </div>
            <Link href="/sign-up" prefetch={false} className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--site-action)] px-5 text-sm font-bold text-white hover:opacity-90 ${focus}`}>
              Create my free account <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {accountPerks.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-2xl border border-[var(--surface-border)] bg-primary-light p-5">
                <span className={`grid size-10 place-items-center rounded-xl ${["bg-[var(--site-chip-spec)]", "bg-[var(--site-chip-papers)]", "bg-[var(--site-chip-practice)]"][i % 3]}`}>
                  <Icon className="size-5 text-foreground" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-secondary">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Try a question */}
      <section id="start" aria-labelledby="practice-heading" className={`${shell} grid scroll-mt-28 items-start gap-8 py-12 sm:py-16 lg:grid-cols-[0.8fr_1.2fr]`}>
        <div>
          <p className={eyebrow}>Try it now</p>
          <h2 id="practice-heading" className={`mt-2 ${h2}`}>Today’s past-paper question</h2>
          <p className="mt-3 max-w-sm leading-7 text-secondary">Have a go before you open the mark scheme. With an account, your mark is saved and the question comes back if you got it wrong.</p>
          <ol className="mt-6 space-y-4">
            {steps.map(step => <li key={step.n} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-sm font-extrabold text-accent">{step.n}</span>
              <span><strong className="block text-sm">{step.title}</strong><span className="text-sm text-secondary">{step.text}</span></span>
            </li>)}
          </ol>
        </div>
        {question && sample?.images ? (
          <SampleQuestionCard
            id={sample.id} marks={sample.marks} base={sample.images.base} question={sample.images.question[0]} scheme={sample.images.scheme}
            course={`${question.route.level} ${question.route.name}`}
            source={`${question.route.board} ${sample.sitting} · ${sample.paperLabel ?? sample.paperCode} · Q${sample.ref.replace(/^0+/, "").replace(/-/g, "")}`}
            bankHref={`${question.route.path}/question-bank`}
            topicHref={topicHref(question.route.path, sample.codes[0])}
          />
        ) : <Link href="/gcse/biology/aqa/question-bank" className={`inline-flex min-h-11 items-center text-accent underline ${focus}`}>Open the GCSE Biology Question Bank</Link>}
      </section>

      {/* Membership comparison */}
      <section id="membership" aria-labelledby="membership-heading" className="border-y border-[var(--surface-border)] bg-[var(--surface)]">
        <div className={`${shell} py-12 sm:py-16`}>
          <div className="mx-auto max-w-2xl text-center">
            <p className={eyebrow}>Memberships</p>
            <h2 id="membership-heading" className={`mt-2 ${h2}`}>Start free. Upgrade when you’re ready.</h2>
            <p className="mt-3 text-secondary">Most students start with a free Bronze account. Silver adds the notes and practice, Gold adds full lessons and a plan to your grade.</p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map(tier => (
              <div key={tier.name} className={`relative rounded-2xl border p-5 ${tier.highlight ? "border-accent bg-primary-light shadow-lg shadow-accent/10" : "border-[var(--surface-border)] bg-primary-light"}`}>
                {tier.highlight && <span className="absolute -top-3 left-5 rounded-full bg-[var(--site-action)] px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-white">Recommended</span>}
                <p className={`text-sm font-bold ${tier.tone}`}>{tier.name}</p>
                <p className="mt-1"><span className="text-3xl font-extrabold tabular-nums">{tier.price}</span> <span className="text-sm text-secondary">{tier.note}</span></p>
                {tier.name === "No account" ? <Link href="#find-exam-level" className={`mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[var(--surface-border)] text-sm font-semibold hover:border-accent ${focus}`}>Browse papers</Link>
                  : tier.highlight ? <Link href="/sign-up" prefetch={false} className={`mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[var(--site-action)] text-sm font-bold text-white hover:opacity-90 ${focus}`}>Create free account</Link>
                  : <Link href="/memberships" prefetch={false} className={`mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-[var(--surface-border-strong)] text-sm font-semibold hover:border-accent ${focus}`}>{tier.name === "Gold" ? `Try free for ${goldTrial.days} days` : `See ${tier.name}`}</Link>}
              </div>
            ))}
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-[var(--surface-border)] bg-primary-light">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">What each membership includes</caption>
              <thead>
                <tr className="border-b border-[var(--surface-border)]">
                  <th scope="col" className="px-4 py-3 font-semibold text-secondary">What you get</th>
                  {tiers.map(tier => <th key={tier.name} scope="col" className={`px-3 py-3 text-center font-bold ${tier.tone} ${tier.highlight ? "bg-accent/10" : ""}`}>{tier.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {comparison.map(row => <tr key={row.feature} className="border-b border-[var(--surface-border)] last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">{row.feature}</th>
                  {row.cells.map((cell, i) => <td key={i} className={`px-3 py-3 text-center ${tiers[i].highlight ? "bg-accent/10" : ""}`}>
                    {cell === true ? <Check className="mx-auto size-4 text-accent" aria-label="Included" />
                      : cell === false ? <Minus className="mx-auto size-4 text-secondary/50" aria-label="Not included" />
                      : <span className="text-xs font-semibold text-secondary">{cell}</span>}
                  </td>)}
                </tr>)}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-center text-sm text-secondary">
            Also: the £{examSeasonPass.price} Exam Season Pass, Gold from {examSeasonPass.from} to {examSeasonPass.to} with nothing to cancel.{" "}
            <Link href="/memberships" prefetch={false} className="font-semibold text-accent underline underline-offset-4">Compare every feature</Link>
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className={`${shell} py-12 sm:py-16`}>
        <div className="grid gap-6 lg:grid-cols-[0.6fr_1fr]">
          <div>
            <p className={eyebrow}>Questions</p>
            <h2 id="faq-heading" className={`mt-2 ${h2}`}>Good to know</h2>
            <p className="mt-3 text-sm text-secondary">Something else? <Link href="/updates#feedback" className="font-semibold text-accent underline underline-offset-4">Ask us</Link> or see <Link href="/updates" className="font-semibold text-accent underline underline-offset-4">what’s new</Link>.</p>
          </div>
          <div className="divide-y divide-[var(--surface-border)] border-y border-[var(--surface-border)]">
            {faqs.map(faq => <details key={faq.q} className="group">
              <summary className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded py-2 font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
                {faq.q} <ChevronDown className="size-4 shrink-0 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mb-4 pr-4 text-sm leading-6 text-secondary">{faq.a}</p>
            </details>)}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section aria-labelledby="final-cta" className={`${shell} pb-16`}>
        <div className="relative overflow-hidden rounded-[2rem] border border-[var(--surface-border)] bg-[var(--site-feature)] px-6 py-12 text-center sm:px-12">
          <div aria-hidden="true" className="brand-stripe absolute inset-x-0 top-0" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brain/15 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 size-72 rounded-full bg-cap/15 blur-3xl" />
          <h2 id="final-cta" className="relative mx-auto max-w-2xl text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">Your exams won’t wait. Start today, free.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-secondary">Create your account in under a minute. No card, no catch, just a desk that keeps track so you don’t have to.</p>
          <div className="relative mt-7 flex justify-center"><HomeFinalCta /></div>
        </div>
      </section>
    </div>
  );
}

// A picture of My Desk, so visitors can see what an account gives them.
function DeskPreview() {
  const subjects = [
    { name: "Biology", board: "AQA", pct: 72, grade: "7", colour: "bg-brain" },
    { name: "Maths", board: "Edexcel", pct: 58, grade: "6", colour: "bg-cap" },
    { name: "Chemistry", board: "AQA", pct: 41, grade: "5", colour: "bg-diploma" },
  ];
  const week = [40, 65, 30, 80, 55, 20, 70];
  return (
    <div aria-label="Example of My Desk" role="img" className="relative min-w-0">
      <div className="relative rounded-[1.6rem] border border-[var(--surface-border)] bg-[var(--site-feature)] p-4 shadow-2xl shadow-black/20 sm:p-5">
        <div aria-hidden="true" className="brand-stripe absolute inset-x-8 top-0 rounded-full" />
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">My Desk</p>
            <p className="mt-0.5 text-lg font-extrabold tracking-tight">Good evening, Maya</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--site-chip-practice)] px-3 py-1.5 text-xs font-bold"><Flame className="size-3.5 text-brain" aria-hidden="true" />12-day streak</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-xl border border-[var(--surface-border)] bg-primary-light p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary"><Clock3 className="size-3.5" aria-hidden="true" />Today · 2h 19m</p>
            <div className="mt-2 flex h-2 overflow-hidden rounded-full">
              <span className="w-[48%] bg-brain" /><span className="w-[32%] bg-cap" /><span className="w-[20%] bg-diploma" />
            </div>
            <div className="mt-3 flex items-end gap-1.5" aria-hidden="true">
              {week.map((h, i) => <span key={i} className="flex flex-1 flex-col items-center gap-1">
                <span className={`w-full rounded-t ${i === 3 ? "bg-accent" : "bg-accent/35"}`} style={{ height: `${h * 0.55}px` }} />
                <span className="text-[0.6rem] text-secondary">{"MTWTFSS"[i]}</span>
              </span>)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-primary-light p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary"><Timer className="size-3.5" aria-hidden="true" />Focus timer</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">24:36</p>
            <p className="text-xs text-secondary">Biology · 3 questions done</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent"><Users className="size-3.5" aria-hidden="true" />4 friends studying now</p>
          </div>
        </div>

        <ul className="mt-3 space-y-2">
          {subjects.map(s => <li key={s.name} className="flex items-center gap-3 rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 py-2.5">
            <span className={`size-2.5 shrink-0 rounded-full ${s.colour}`} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2 text-sm"><strong>{s.name} <span className="font-normal text-secondary">· {s.board}</span></strong><span className="text-xs text-secondary">Heading for <strong className="text-foreground">{s.grade}</strong></span></span>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-strong)]"><span className={`block h-full rounded-full ${s.colour}`} style={{ width: `${s.pct}%` }} /></span>
            </span>
          </li>)}
        </ul>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {[[Target, "8 to retry"], [NotebookPen, "Notebook"], [Trees, "Garden"]].map(([Icon, label]) => {
            const I = Icon as typeof Target;
            return <span key={label as string} className="flex items-center justify-center gap-1.5 rounded-lg bg-[var(--surface-strong)] px-2 py-2 font-semibold"><I className="size-3.5 text-accent" aria-hidden="true" />{label as string}</span>;
          })}
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 hidden rotate-[-3deg] items-center gap-2 rounded-2xl border border-[var(--surface-border)] bg-primary-light px-3 py-2 text-xs font-semibold shadow-xl sm:flex">
        <BookOpenCheck className="size-4 text-accent" aria-hidden="true" />Paper 1 · 52/70 · grade 7
      </div>
      <div className="absolute -right-2 -top-4 hidden rotate-[3deg] items-center gap-2 rounded-2xl border border-[var(--surface-border)] bg-primary-light px-3 py-2 text-xs font-semibold shadow-xl sm:flex">
        <Layers3 className="size-4 text-brain" aria-hidden="true" />Weak topic: Enzymes
      </div>
    </div>
  );
}
