"use client";

import { SUBJECT_LIMIT } from "@/lib/subjectLimits";
import { ArrowLeft, Check, Lock, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveSubjectSelections } from "@/app/onboarding/actions";
import {
  isOtherLevel,
  OTHER_SUBJECT_LIMIT,
  otherSubjectOptions,
  subjectOptionsForTrack,
  TRACKS,
  trackForLevels,
  trackById,
  type SelectedSubject,
  type SubjectOption,
  type Track,
} from "@/lib/onboarding";
import {
  examBoardsFor,
  levelLabels,
  slugify,
  type Level,
} from "@/lib/subjects";

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function OnboardingFlow({
  initial,
  locked = false,
  nextChangeAt = null,
}: {
  initial: SelectedSubject[];
  locked?: boolean;
  nextChangeAt?: number | null;
}) {
  // Locked: within the seven-day cooldown after a previous change. Show the
  // current picks read-only and route changes through support.
  if (locked) {
    return <LockedView initial={initial} nextChangeAt={nextChangeAt} />;
  }
  return <EditableFlow initial={initial} />;
}

function EditableFlow({ initial }: { initial: SelectedSubject[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  // Infer the main stage from the CORE picks only (Level 2/3 "other" picks
  // belong to no stage and can sit alongside any of them).
  const initialTrack = trackForLevels([
    ...new Set(
      initial.filter((s) => !isOtherLevel(s.level)).map((s) => s.level as Level),
    ),
  ]);
  const [trackId, setTrackId] = useState<string | null>(initialTrack?.id ?? null);
  const [selections, setSelections] = useState<SelectedSubject[]>(initial);

  const track = trackId ? trackById(trackId) : undefined;

  function chooseTrack(t: Track) {
    // Switching stage clears the main-stage picks (no mixing across stages) but
    // keeps any Level 2/3 "other" picks, which aren't tied to a stage.
    if (t.id !== trackId) {
      setSelections((prev) => prev.filter((s) => isOtherLevel(s.level)));
    }
    setTrackId(t.id);
    setError("");
  }

  function save() {
    setError("");
    startTransition(async () => {
      const res = await saveSubjectSelections({
        selections,
        trackId: trackId ?? undefined,
      });
      if (res.ok) router.push("/hub");
      else setError(res.message ?? "Couldn't save.");
    });
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:py-16">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Choose your subjects
      </h1>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Pick your stage, then add the subjects and exam boards you&apos;re
        studying. We&apos;ll line them up on your Hub.
      </p>

      {!track ? (
        <TrackPicker onPick={chooseTrack} />
      ) : (
        <SubjectPicker
          track={track}
          selections={selections}
          setSelections={setSelections}
          onChangeStage={() => setTrackId(null)}
          onSave={save}
          onSkip={() => router.push("/hub")}
          pending={pending}
          error={error}
        />
      )}
    </div>
  );
}

/* ------------------------------ locked view ------------------------------ */

function LockedView({
  initial,
  nextChangeAt,
}: {
  initial: SelectedSubject[];
  nextChangeAt: number | null;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:py-16">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Your subjects
      </h1>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-5">
        <Lock className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
        <div className="text-sm text-secondary">
          <p className="font-semibold text-foreground">
            Subjects are locked for now
          </p>
          <p className="mt-1">
            To keep resources fair, subjects can only be changed once every 7
            days.
            {nextChangeAt
              ? ` You will be able to change them again on ${formatDate(nextChangeAt)}.`
              : ""}{" "}
            Need to change sooner?{" "}
            <Link href="/contact" className="font-semibold text-accent hover:underline">
              Contact support
            </Link>{" "}
            and we&apos;ll sort it for you.
          </p>
        </div>
      </div>

      {initial.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {initial.map((s) => (
            <span
              key={`${s.level}/${s.subject}/${s.board}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-foreground"
            >
              {s.subjectName}
              <span className="text-xs text-secondary">
                {levelLabels[s.level]} · {s.boardName}
              </span>
            </span>
          ))}
        </div>
      )}

      <div className="mt-8">
        <Link
          href="/hub"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90"
        >
          Back to Hub
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------ stage picker ----------------------------- */

function TrackPicker({ onPick }: { onPick: (t: Track) => void }) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2">
      {TRACKS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onPick(t)}
          className="flex flex-col items-start rounded-2xl border border-white/10 bg-white/5 p-6 text-left transition-colors hover:border-accent/60 hover:bg-white/10"
        >
          <span className="text-lg font-bold text-foreground">{t.label}</span>
          <span className="mt-1 text-sm text-secondary">{t.blurb}</span>
        </button>
      ))}
    </div>
  );
}

/* ----------------------------- subject picker ---------------------------- */

function SubjectPicker({
  track,
  selections,
  setSelections,
  onChangeStage,
  onSave,
  onSkip,
  pending,
  error,
}: {
  track: Track;
  selections: SelectedSubject[];
  setSelections: React.Dispatch<React.SetStateAction<SelectedSubject[]>>;
  onChangeStage: () => void;
  onSave: () => void;
  onSkip: () => void;
  pending: boolean;
  error: string;
}) {
  const [query, setQuery] = useState("");
  const [openName, setOpenName] = useState<string | null>(null);

  const options = useMemo(() => subjectOptionsForTrack(track), [track]);
  const popular = useMemo(
    () =>
      track.popular
        .map((name) => options.find((o) => o.name === name))
        .filter((o): o is SubjectOption => Boolean(o)),
    [track, options],
  );

  const q = query.trim().toLowerCase();
  const results = q
    ? options.filter((o) => o.name.toLowerCase().includes(q))
    : popular;

  const otherOptions = useMemo(() => otherSubjectOptions(), []);
  const coreCount = selections.filter((s) => !isOtherLevel(s.level)).length;
  const otherCount = selections.filter((s) => isOtherLevel(s.level)).length;
  const overallLimit = selections.length >= SUBJECT_LIMIT;
  const coreAtLimit = coreCount >= track.limit || overallLimit;
  const otherAtLimit = otherCount >= OTHER_SUBJECT_LIMIT || overallLimit;

  function has(s: { level: string; subject: string; board: string }) {
    return selections.some(
      (x) => x.level === s.level && x.subject === s.subject && x.board === s.board,
    );
  }

  function add(sel: SelectedSubject) {
    if (has(sel)) return;
    const cap = isOtherLevel(sel.level) ? OTHER_SUBJECT_LIMIT : track.limit;
    const current = isOtherLevel(sel.level) ? otherCount : coreCount;
    if (current >= cap || selections.length >= SUBJECT_LIMIT) return;
    setSelections((prev) => [...prev, sel]);
    setOpenName(null);
  }

  function remove(sel: SelectedSubject) {
    setSelections((prev) =>
      prev.filter(
        (x) =>
          !(
            x.level === sel.level &&
            x.subject === sel.subject &&
            x.board === sel.board
          ),
      ),
    );
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onChangeStage}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {track.label}
        </button>
        <span
          className={`text-sm font-semibold ${coreAtLimit ? "text-gold" : "text-secondary"}`}
        >
          {coreCount} / {track.limit} selected
        </span>
      </div>

      {/* Selected chips */}
      {selections.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {selections.map((s) => (
            <span
              key={`${s.level}/${s.subject}/${s.board}`}
              className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm text-foreground"
            >
              {s.subjectName}
              <span className="text-xs text-secondary">
                {levelLabels[s.level]} · {s.boardName}
              </span>
              <button
                type="button"
                onClick={() => remove(s)}
                aria-label={`Remove ${s.subjectName}`}
                className="text-secondary hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="mt-6 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 focus-within:border-accent transition-colors">
        <Search className="size-4 shrink-0 text-secondary" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${track.label} subjects…`}
          aria-label="Search subjects"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-secondary focus:outline-none"
        />
      </div>

      {!q && (
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-secondary">
          Popular subjects
        </p>
      )}

      <ul className="mt-3 flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
        {results.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-secondary">
            No subjects match &ldquo;{query}&rdquo;.
          </li>
        )}
        {results.map((o) => (
          <li key={o.name}>
            <AddRow
              option={o}
              open={openName === o.name}
              onToggle={() => setOpenName((n) => (n === o.name ? null : o.name))}
              onAdd={add}
              has={has}
              disabled={coreAtLimit}
            />
          </li>
        ))}
      </ul>

      {coreAtLimit && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          You&apos;ve reached the {overallLimit ? SUBJECT_LIMIT : track.limit}-subject limit{overallLimit ? "." : ` for ${track.label}.`}
          Need more, or studying across stages?{" "}
          <Link href="/contact" className="font-semibold text-accent hover:underline">
            Contact support
          </Link>{" "}
          and we&apos;ll set it up for you.
        </p>
      )}

      {/* Other bucket — Level 2 / Level 3 qualifications, addable on top of any
          stage, up to OTHER_SUBJECT_LIMIT. */}
      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Other subjects
            </h3>
            <p className="text-xs text-secondary">
              Level 2 &amp; Level 3 qualifications — add up to{" "}
              {OTHER_SUBJECT_LIMIT} alongside your {track.label} subjects.
            </p>
          </div>
          <span
            className={`text-sm font-semibold ${otherAtLimit ? "text-gold" : "text-secondary"}`}
          >
            {otherCount} / {OTHER_SUBJECT_LIMIT} selected
          </span>
        </div>
        <ul className="mt-3 flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10">
          {otherOptions.map((o) => (
            <li key={`other:${o.name}`}>
              <AddRow
                option={o}
                open={openName === `other:${o.name}`}
                onToggle={() =>
                  setOpenName((n) =>
                    n === `other:${o.name}` ? null : `other:${o.name}`,
                  )
                }
                onAdd={add}
                has={has}
                disabled={otherAtLimit}
              />
            </li>
          ))}
        </ul>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save & go to Hub"}
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="text-sm font-semibold text-secondary hover:text-foreground"
        >
          Skip for now
        </button>
        <Link
          href="/contact"
          className="ml-auto text-sm text-secondary hover:text-accent"
        >
          Need more subjects or to mix stages? Contact support →
        </Link>
      </div>
    </div>
  );
}

/* One expandable subject row: pick level (if the subject spans both track
   levels) and board, then add. */
function AddRow({
  option,
  open,
  onToggle,
  onAdd,
  has,
  disabled,
}: {
  option: SubjectOption;
  open: boolean;
  onToggle: () => void;
  onAdd: (s: SelectedSubject) => void;
  has: (s: { level: string; subject: string; board: string }) => boolean;
  disabled: boolean;
}) {
  const [level, setLevel] = useState<Level>(option.levels[0]);
  const boards = useMemo(
    () => examBoardsFor(level, option.name),
    [level, option.name],
  );
  const [boardCode, setBoardCode] = useState(boards[0]?.code ?? "");

  // Keep board valid when level changes.
  const effectiveBoard = boards.some((b) => b.code === boardCode)
    ? boardCode
    : (boards[0]?.code ?? "");

  const subject = slugify(option.name);
  const already = has({ level, subject, board: effectiveBoard });
  const board = boards.find((b) => b.code === effectiveBoard);

  const selInput = "rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground";

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full min-h-11 items-center justify-between px-4 py-3 text-left text-sm font-medium text-foreground hover:bg-white/5 transition-colors"
      >
        <span>{option.name}</span>
        <Plus
          className={`size-4 text-secondary transition-transform ${open ? "rotate-45" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="flex flex-wrap items-end gap-3 bg-white/5 px-4 py-4">
          {option.levels.length > 1 && (
            <label className="text-sm">
              <span className="mb-1 block text-xs text-secondary">Level</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
                className={selInput}
              >
                {option.levels.map((l) => (
                  <option key={l} value={l}>
                    {levelLabels[l]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-sm">
            <span className="mb-1 block text-xs text-secondary">
              {level === "ib" ? "Level (SL/HL)" : "Exam board"}
            </span>
            <select
              value={effectiveBoard}
              onChange={(e) => setBoardCode(e.target.value)}
              className={selInput}
            >
              {boards.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={already || disabled || !board}
            onClick={() =>
              board &&
              onAdd({
                level,
                subject,
                subjectName: option.name,
                board: board.code,
                boardName: board.name,
              })
            }
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-50"
          >
            {already ? (
              <>
                <Check className="size-4" aria-hidden="true" /> Added
              </>
            ) : (
              "Add"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
