import { appliedFamily } from "@/lib/qualificationFamilies";
import { ocrAdditionalMaths, ocrFoundations } from "@/lib/paperArchives/ocrFsmqRoutes";
import { fsmqFullCourseKey, getPublishedFsmqCourse } from "@/lib/fsmqFullCoursePreview";
import { formulaSheetFor } from "@/lib/studySheets/data";
import { CourseResourceLink } from "@/components/subjects/CourseResourceLink";
import { SubjectPageHeading } from "@/components/subjects/SubjectPageHeading";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { CourseContext } from "@/components/study/CourseContext";
import { Suspense } from "react";
import { hasIndexedQuestions, indexedQuestionPartCount } from "@/lib/questionBankIndexed";
import { describeResourceTiles } from "@/lib/courseTileAvailability";
import { fsmqPracticeMetadata } from "@/lib/topicPracticeFsmq";
import { getQuestionBankPilot } from "@/lib/questionBankPilot";
import { getRolloutQuestionRefs } from "@/lib/questionBankRollout";
import { nextOfficialSitting } from "@/lib/examEssentials";
import { ReportResource } from "@/components/subjects/ReportResource";
import { getQualificationNote } from "@/lib/currentQualifications";
import { SubjectStudyActions } from "@/components/study/SubjectStudyActions";
import { ExamBoardSwitcher } from "@/components/subjects/ExamBoardSwitcher";
import { AccessBadge } from "@/components/subjects/AccessBadge";
import { resourceAccessByContent } from "@/lib/resourceAccess";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  examBoardsFor,
  levelLabels,
  resolveSubjectForLevel,
  type Level,
} from "@/lib/subjects";
import { isClerkConfigured } from "@/lib/clerk";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { getDisplayMastery } from "@/lib/masteryStore";
import { getDisplayRevisionNotes } from "@/lib/revisionNotesStore";
import { getDisplayTopicalQuestions } from "@/lib/topicalQuestionsStore";
import { getDisplayCourse } from "@/lib/courseStore";
import { getAvailableResources, hasContentBlock, hasRichContent } from "@/lib/resourceAvailability";
import { ManagePapersLink } from "@/components/pastpapers/ManagePapersLink";
import { contentTypes } from "@/lib/subjectContent";
import { getSpecificationDocs } from "@/lib/specifications";
import { getGradeBoundaryDocs } from "@/lib/gradeBoundariesStore";
import { getGradeBoundarySeries } from "@/lib/gradeBoundarySeries";
import { getGradeBoundaryNotice } from "@/lib/gradeBoundaryNotices";
import { getCourseOverview } from "@/lib/courseOverview";
import { getContentOverviewBlocks } from "@/lib/contentOverviewStore";
import {
  ContentStructure,
  type SpecChip,
} from "@/components/subjects/ContentStructure";

function ComingSoon() {
  return <span className="inline-flex rounded-full border border-white/15 px-2 py-1 text-xs text-secondary">Coming soon</span>;
}

function isLevel(value: string): value is Level {
  return value in levelLabels;
}

// Avoid repeating the exam board name when it's already baked into the
// level label (e.g. O Level's only board is "Cambridge"). AP has a single
// board (College Board) that we never surface, and its subject names already
// start with "AP", so just use the subject name there.
function buildHeading(
  level: Level,
  examBoard: { code: string; name: string },
  levelLabel: string,
  subjectName: string,
) {
  if (level === "ap") return subjectName;
  if (level === "level-3" && subjectName === "Additional Maths" && examBoard.code === "ocr") return "OCR Level 3 FSMQ Additional Maths";
  // IB: the "board" is the SL/HL/Core option — show it in parentheses.
  if (level === "ib") {
    return examBoard.code === "core"
      ? `IB ${subjectName}`
      : `IB ${subjectName} (${examBoard.name})`;
  }
  return levelLabel.includes(examBoard.name)
    ? `${levelLabel} ${subjectName}`
    : `${examBoard.name} ${levelLabel} ${subjectName}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ level: string; subject: string; board: string }>;
}): Promise<Metadata> {
  const { level, subject, board } = await params;
  if (!isLevel(level)) return {};
  const subjectName = resolveSubjectForLevel(level, subject);
  if (!subjectName) return {};
  const examBoard = examBoardsFor(level, subjectName).find((b) => b.code === board);
  if (!examBoard) return {};
  const heading = buildHeading(level, examBoard, levelLabels[level], subjectName);
  return { title: `${heading} | ElevateU` };
}

export default async function SubjectBoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ level: string; subject: string; board: string }>;
  searchParams: Promise<{ overview?: string | string[] }>;
}) {
  const [{ level, subject, board }, query] = await Promise.all([params, searchParams]);
  if (!isLevel(level)) notFound();

  const subjectName = resolveSubjectForLevel(level, subject);
  if (!subjectName) notFound();

  const examBoard = examBoardsFor(level, subjectName).find((b) => b.code === board);
  if (!examBoard) notFound();

  const levelLabel = levelLabels[level];
  const studySubject = { path: "/" + [level, subject, board].join("/"), name: subjectName, level: levelLabel, board: examBoard.name };
  const heading = buildHeading(level, examBoard, levelLabel, subjectName);

  // Build the specification chips.
  //
  // For AS Level we show — where the board publishes a genuinely separate AS
  // spec (Edexcel, OCR, Eduqas) — the standalone AS spec first, then the full
  // A-Level spec so learners can also see the Year 1 content within the whole
  // course. Boards that publish a single combined "AS and A Level" document
  // (AQA, WJEC, Cambridge) just show that one, labelled as the full course.
  //
  // A page can also carry more than one specification per level (e.g.
  // Cambridge IGCSE's parallel A*-G and 9-1 versions, or Edexcel IGCSE's
  // linear/modular options) — each of those keeps its own label.
  const specChips: { label: string; href: string | undefined }[] = [];

  if (level === "as-level") {
    const asDocs = getSpecificationDocs("as-level", subject, board);
    const aDocs = getSpecificationDocs("a-level", subject, board);
    const aUrls = new Set(aDocs.map((doc) => doc.url));
    const describesRelatedOnly = (label: string) => /related a level|no standalone|as course was withdrawn/i.test(label);
    const genericLabel = (label: string) => /^(?:AS |A[ -]Level )?Specification$/i.test(label);
    const standaloneAs = asDocs.filter((doc) => !aUrls.has(doc.url));

    for (const doc of standaloneAs) {
      specChips.push({
        label: genericLabel(doc.label) ? "AS Specification (standalone qualification)" : doc.label,
        href: doc.url,
      });
    }
    for (const doc of aDocs) {
      const shared = asDocs.some((asDoc) => asDoc.url === doc.url && !describesRelatedOnly(asDoc.label) && !describesRelatedOnly(doc.label));
      const combinedLabel = /AS (?:and|&) A[ -]Level/i.test(doc.label);
      specChips.push({
        label: shared
          ? combinedLabel ? doc.label : genericLabel(doc.label) ? "AS and A Level specification" : `AS and A Level specification — ${doc.label}`
          : genericLabel(doc.label) ? "A-Level Specification (full 2-year course)" : `A-Level Specification — ${doc.label}`,
        href: doc.url,
      });
    }

  } else {
    // AP calls its spec the "Course and Exam Description"; everywhere else
    // it's a "Specification".
    const label =
      level === "a-level"
        ? "A-Level Specification (full 2-year course)"
        : level === "ap"
          ? "Course and Exam Description"
          : level === "ib" || level === "o-level" || (level === "igcse" && board === "cambridge")
            ? "Syllabus"
            : "Specification";
    for (const doc of getSpecificationDocs(level, subject, board, label)) {
      specChips.push({ label: doc.label, href: doc.url });
    }
  }

  if (specChips.length === 0) {
    specChips.push({
      label:
        level === "as-level"
          ? "AS Specification"
          : level === "a-level"
            ? "A-Level Specification"
            : level === "ap"
              ? "Exam Description"
              : "Specification",
      href: undefined,
    });
  }

  const [gradeBoundaryDocs, overview, pastPapers, mastery, revisionNotes, topicalQuestions, course] =
    await Promise.all([
      getGradeBoundaryDocs(level, subject, board),
      getContentOverviewBlocks(level, subject, board),
      getDisplayPastPapers(level, subject, board),
      getDisplayMastery(level, subject, board),
      getDisplayRevisionNotes(level, subject, board),
      getDisplayTopicalQuestions(level, subject, board),
      getDisplayCourse(level, subject, board),
    ]);
  const contentBlocks = overview.filter(hasContentBlock);
  const builtInCourse = getPublishedFsmqCourse([level,subject,board].join("/"));
  const fsmqLessonOutline = Boolean(builtInCourse && !course.topics.length && !course.description?.trim());
  const displayedCourse = fsmqLessonOutline ? builtInCourse ?? course : course;
  const resources = getAvailableResources({
    pastPapers, mastery, revisionNotes, topicalQuestions, course: displayedCourse,
  });
  if (studySubject.path === `/${fsmqFullCourseKey}`) resources["topic-practice"] = true;

  // Link straight to a sole document; use the listing for multiple documents.
  const boundaryDocs = gradeBoundaryDocs.filter((doc) => doc.url.trim());
  const gradeBoundariesHref =
    getGradeBoundarySeries(level, subject, board) || getGradeBoundaryNotice(level, subject, board) || boundaryDocs.length > 1
      ? `/${level}/${subject}/${board}/grade-boundaries`
      : boundaryDocs[0]?.url;

  const chips: SpecChip[] = [
    ...specChips.map((chip) => ({ ...chip, kind: "link" as const })),
    ...(getCourseOverview(level, subject, board)?.length ? [{ label: "Course Overview", kind: "content" as const }] : []),
    { label: "Grade Boundaries", href: gradeBoundariesHref, kind: "link" },
    // Branded ElevateU sheets that open straight as PDFs.
    ...(formulaSheetFor(level, subject) ? [{ label: "Formula Sheet", href: `${studySubject.path}/sheets/formula-sheet.pdf`, kind: "link" as const }] : []),
    { label: "Command Words", href: `${studySubject.path}/sheets/command-words.pdf`, kind: "link" },
  ];
  const cardStyle = "flex flex-col rounded-2xl border p-5";
  const qualificationNote = getQualificationNote(level, subject, board);
  const courseVariants = getCourseOverview(level, subject, board);
  const family = appliedFamily(subjectName);
  // The exact archive keeps AS and A Level, and board-specific resources, separate.
  const countsIndexed = hasIndexedQuestions(level, subject, board);
  const ownParts = countsIndexed ? indexedQuestionPartCount(level, subject, board)
    : new Set([...getQuestionBankPilot(level, subject, board), ...getRolloutQuestionRefs(level, subject, board)].map(q=>q.id)).size;
  const asParts = level === "a-level" && examBoardsFor("as-level",subjectName).some(b=>b.code===board)
    ? countsIndexed ? indexedQuestionPartCount("as-level", subject, board) : getRolloutQuestionRefs("as-level",subject,board).length : 0;
  const hasFrequency = ownParts+asParts > 0;
  const tileAvailability = describeResourceTiles({pastPapers, mastery, revisionNotes,
    course: displayedCourse, indexedParts:ownParts+asParts, includesAs:asParts>0,
    practicePacks:studySubject.path === `/${fsmqFullCourseKey}` ? fsmqPracticeMetadata.length : 0,
  });
  const nextSitting = nextOfficialSitting(studySubject.path);
  const sittingDate = nextSitting && new Intl.DateTimeFormat("en-GB", {
    dateStyle:"long", timeZone:"Europe/London",
  }).format(new Date(nextSitting.date+"T12:00:00Z"));

  const setupSpecs = [...new Map((courseVariants ?? []).filter(v => v.code).map(v => [v.code, { code: v.code, name: v.name }])).values()];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
      <SubjectPageHeading levelHref={family ? `/${family}` : `/${level}`} levelLabel={family === "t-levels" ? "T Levels" : family === "btecs" ? "BTECs" : levelLabel} courseHref={studySubject.path}
        courseName={subjectName} title={heading}
        context={<Suspense fallback={null}><CourseContext coursePath={studySubject.path} specs={setupSpecs} /></Suspense>}>
        <ExamBoardSwitcher level={level} subject={subject} board={board} />
        <SubjectStudyActions subject={studySubject} label="Subject overview" specs={setupSpecs} />
      </SubjectPageHeading>
      <ReportResource target={{ level, subject, board }} />
      {studySubject.path === ocrAdditionalMaths && (
        <p className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3 text-sm text-secondary">
          Related in the archive:{" "}
          <Link href={ocrFoundations + "/past-papers"} className="font-semibold text-accent hover:underline">Foundations of Advanced Mathematics</Link>
          {" "}(OCR 6989, Level 2 FSMQ, withdrawn).
        </p>
      )}

      {qualificationNote && (
        <p className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3 text-sm text-secondary">
          {qualificationNote.text}{" "}
          <DocumentLink href={qualificationNote.source} className="font-medium text-accent hover:underline">Exam board update</DocumentLink>
        </p>
      )}

      {!courseVariants?.length && specChips.length > 0 && (
        <p className="mt-4 text-sm text-secondary">The official qualification documents are below. An ElevateU course overview has not been added yet.</p>
      )}
      <section className="mt-10" aria-labelledby="content-structure-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="content-structure-heading" className="text-lg font-bold text-foreground">Specification and assessment</h2>
        </div>
        <ContentStructure
          chips={chips}
          blocks={contentBlocks}
          variants={courseVariants}
          print={{ title: subjectName + " · Course Overview", eyebrow: [levelLabel, examBoard.name].join(" · ") }}
          startOpen={query.overview === "1"}
          manage={isClerkConfigured ? { level, subject, board } : undefined}
        />
      </section>

      <p className="mt-4 text-sm text-secondary">
        <strong className="text-foreground">Next sitting:</strong>{" "}
        {nextSitting && sittingDate ? <DocumentLink href={nextSitting.sourceUrl}
          className="font-semibold text-accent underline-offset-4 hover:underline"><time dateTime={nextSitting.date}>{sittingDate}</time></DocumentLink> : "No verified date yet"}
      </p>

      <section id="subject-resources" className="mt-8 scroll-mt-24" aria-label="Subject content">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-xs text-secondary">Coloured locks show membership access. Counts cover all listed tiers, options and formats, not every individual route through the course.</p>
          <Link href="/memberships" className="text-xs font-semibold text-accent hover:underline">Compare memberships</Link>
        </div>
        <Suspense fallback={<p className="text-sm text-secondary">Loading resources…</p>}><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contentTypes.map(({ slug, label, icon: Icon, description }, i) => {
            const { access, note: accessNote } = resourceAccessByContent[slug] ?? { access: "public" };
            const assessmentOnly = slug === "past-papers" && !resources[slug] &&
              Boolean(pastPapers?.source?.url && pastPapers?.archiveNote);
            const labelText = assessmentOnly ? "Assessment resources" : slug === "past-papers" && level === "ap" ? "Released assessment materials" : label;
            const detail = assessmentOnly ? "Open the official exam board guidance or course assessment outline."
              : fsmqLessonOutline && slug === "full-course" ? "Lesson outlines, learning objectives and practice resources."
              : slug === "flashcards" ? "Make and review your own cards for this course."
              : description;
            const tierNote = slug === "revision-notes"
              ? resources[slug] && revisionNotes.topics.flatMap(topic => topic.subtopics).slice(0, 1).some(subtopic => Boolean(subtopic.bundle?.pages) || hasRichContent(subtopic.html))
                ? "Free sample · all notes with Silver"
                : "Full collection with Silver"
              : slug === "flashcards" ? "Personal cards are free. The lock applies to published decks."
              : accessNote;
            const availableTool = ["question-bank","learning-checklist","blurt-mode","flashcards"].includes(slug) || (slug === "topic-frequency" && hasFrequency);
            if (!resources[slug] && !assessmentOnly && !availableTool) {
              return (
                <CourseResourceLink
                  key={slug}
                  href={`/${level}/${subject}/${board}/${slug}`}
                  className={`${cardStyle} group border-white/10 bg-white/[0.02] transition-colors hover:border-accent/50`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Icon className="size-7 text-secondary/65" aria-hidden="true" />
                    <AccessBadge access={access} />
                  </div>
                  <p className="mt-4 font-bold text-foreground">{label}</p>
                  <p className="mt-1 text-sm text-secondary">{description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {tileAvailability[slug] === "Coming soon" ? <ComingSoon /> : <span className="text-xs font-semibold text-secondary">{tileAvailability[slug]}</span>}
                    {tierNote && <span className="text-xs text-secondary">{tierNote}</span>}
                  </div>
                </CourseResourceLink>
              );
            }

            return (
              <CourseResourceLink
                key={slug}
                href={`/${level}/${subject}/${board}/${slug}`}
                className={`${cardStyle} group border-white/10 bg-white/5 transition-colors hover:border-brain/60 hover:bg-plum-light`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`size-7 ${["text-brain", "text-accent", "text-diploma"][i % 3]}`} aria-hidden="true" />
                  <AccessBadge access={access} />
                </div>
                <p className="mt-4 font-bold text-foreground">{labelText}</p>
                <p className="mt-1 text-sm text-secondary">{detail}</p>
                <p className="mt-3 rounded-lg bg-[var(--surface)] px-2.5 py-2 text-xs font-semibold text-foreground">{tileAvailability[slug]}</p>
                {tierNote && <p className="mt-2 text-xs text-secondary">{tierNote}</p>}
              </CourseResourceLink>
            );
          })}
        </div></Suspense>
        {isClerkConfigured && (
          <ManagePapersLink level={level} subject={subject} board={board} />
        )}
      </section>

    </div>
  );
}
