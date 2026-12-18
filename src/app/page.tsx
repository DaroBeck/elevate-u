import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, FileText, Layers3, Search } from "lucide-react";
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
  { title: "Course overview", detail: "See what each paper assesses", href: biology + "/course-overview", icon: BookOpen, colour: "bg-[#eee7ff] text-[#51358d]" },
  { title: "Past papers", detail: "Find papers and mark schemes by sitting", href: biology + "/past-papers", icon: FileText, colour: "bg-[#e3edff] text-[#28548e]" },
  { title: "Question bank", detail: "Practise past-paper questions by topic", href: biology + "/question-bank", icon: Layers3, colour: "bg-[#fbe7ef] text-[#8a3657]" },
];

const qualificationLevels = [
  ...levelNav.map((level) => ({
    ...level,
    label: level.href === "/o-level" ? "O Level" : level.href === "/a-level" ? "A Level" : level.href === "/as-level" ? "AS Level" : level.label,
  })),
  { label: "Level 2", href: "/level-2" },
  { label: "Level 3", href: "/level-3" },
];

const today = () => Math.floor(Date.now() / 864e5);

export default function Home() {
  const question = sampleQuestion(today());
  const sample = question?.question;
  const salesOn = paymentsLive();

  return (
    <div data-home-refresh="">
      <section aria-labelledby="home-heading" className="relative overflow-hidden border-b border-[var(--surface-border)]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_82%_25%,rgba(120,92,218,0.17),transparent_60%)]" />
        <div className={`relative ${shell} grid items-center gap-9 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-20`}>
          <div className="min-w-0">
            <p className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-foreground">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-brain" /> Exam revision by subject and board
            </p>
            <h1 id="home-heading" className="max-w-[13ch] text-balance text-[clamp(2.55rem,6.2vw,5.3rem)] font-black leading-[1.02] tracking-[-0.058em] text-foreground">
              Revise for the exam <span className="text-brain">you’re actually sitting.</span>
            </h1>
            <p className="mb-6 mt-5 max-w-md text-pretty text-base leading-7 text-secondary sm:text-lg">
              Find your exact course, practise with real past papers and plan what to revise next in the Student Hub.
            </p>
            <HomeAccountActions />
          </div>

          <div className="relative min-w-0 rounded-[1.6rem] border border-[#e3daf5] bg-[#fcf9ff] p-4 text-[#201844] shadow-[0_22px_80px_rgba(21,10,55,0.25)] sm:p-6">
            <div aria-hidden="true" className="brand-stripe absolute inset-x-8 top-0 rounded-full" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#6d54a2]">Explore a real course</p>
              <p className="rounded-full bg-[#eee7ff] px-2.5 py-1 text-xs font-semibold text-[#50388a]">AQA · 8461</p>
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">GCSE Biology</h2>
            <ul className="mt-4 grid gap-2">
              {coursePreview.map(({title, detail, href, icon: Icon, colour}) => (
                <li key={href}>
                  <Link href={href} prefetch={false} className="group flex min-h-14 items-center gap-3 rounded-xl border border-[#e8e0f3] bg-white px-3 py-2 hover:border-[#b098e3] hover:bg-[#f8f3ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6849d7]">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${colour}`}><Icon className="size-4" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{title}</span>
                      <span className="block text-xs leading-5 text-[#5f5674]">{detail}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-[#6446a2]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={biology} prefetch={false} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded text-sm font-bold text-[#513491] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6849d7]">
              See everything for this course <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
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
            <button className={`min-h-11 rounded-xl bg-[#6849d7] px-3 text-sm font-bold text-white hover:bg-[#5637c5] sm:px-4 ${focus}`} type="submit">Search</button>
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
      </section>

      <section id="membership" aria-labelledby="membership-heading" className="border-y border-[var(--surface-border)] bg-[var(--surface)]">
        <div className={`${shell} py-12 sm:py-16`}>
          <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brain">Membership</p>
              <h2 id="membership-heading" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Start free. Upgrade if you need more.</h2>
              <p className="mt-3 max-w-xl text-secondary">Browse past papers without an account. Bronze is the free account; Silver and Gold add more ways to learn.</p>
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
              { tier: "Silver", name: "Learn the content", price: membershipPrices.novice.monthly, detail: "Revision notes, flashcards and topic worksheets with worked solutions.", colour: "text-[var(--tier-silver)]" },
              { tier: "Gold", name: "Follow a full course", price: membershipPrices.master.monthly, detail: "Recorded lessons with slides and worksheets, plus mock papers and resource downloads where available.", colour: "text-[var(--tier-gold)]" },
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

      <section id="start" aria-labelledby="practice-heading" className={`${shell} grid scroll-mt-28 items-start gap-6 py-12 sm:py-16 lg:grid-cols-[0.85fr_1.15fr]`}>
        <div>
          <h2 id="practice-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Try a past-paper question</h2>
          <p className="mt-3 max-w-sm text-secondary">Have a go, reveal the mark scheme and record your score. Then open the Student Hub to pick what to do next.</p>
          <Link href="/hub" prefetch={false} className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded font-semibold text-accent underline underline-offset-4 ${focus}`}>
            <CalendarDays className="size-4" aria-hidden="true" /> Explore the Student Hub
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
    </div>
  );
}
