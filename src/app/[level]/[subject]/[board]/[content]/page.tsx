import { ocrAdditionalMaths, ocrFoundations } from "@/lib/paperArchives/ocrFsmqRoutes";
import { fsmqLegacyPeriods, ocrFsmqFormulaChange, usesFsmqLegacyPeriods } from "@/lib/ocrFsmqPeriods";
import { SubjectPageHeading } from "@/components/subjects/SubjectPageHeading";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { NotesVariantControls } from "@/components/revision/NotesVariantControls";
import { getCourseStudyOptions } from "@/lib/courseStudyOptions.server";
import { noteMatchesChoice, noteVariantFromLabel, noteVariantKey } from "@/lib/noteVariants";
import { hasSubjectDefaultOptions, emptySubjectDefaultOptions } from "@/lib/studySubjectDefaults";
import { CourseContext } from "@/components/study/CourseContext";
import { Suspense } from "react";
import { BlurtMode } from "@/components/subjects/BlurtMode";
import { TopicFrequency } from "@/components/subjects/TopicFrequency";
import { blurtTopics } from "@/lib/blurtMode";
import { buildTopicFrequency } from "@/lib/topicFrequency";
import { ExamEssentials } from "@/components/subjects/ExamEssentials";
import { examEssentials } from "@/lib/examEssentials";
import { checklistExtras } from "@/lib/checklistOutlines";
import { LearningChecklist } from "@/components/subjects/LearningChecklist";
import { NotebookResourceLink } from "@/components/notebook/NotebookResourceLink";
import { SubjectResourceNavigation } from "@/components/subjects/SubjectResourceNavigation";
import { ReportResource } from "@/components/subjects/ReportResource";
import { SubjectStudyActions } from "@/components/study/SubjectStudyActions";
import { ExamBoardSwitcher } from "@/components/subjects/ExamBoardSwitcher";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  examBoardsFor,
  levelLabels,
  resolveSubjectForLevel,
  type Level,
} from "@/lib/subjects";
import { ArrowUpRight, Download } from "lucide-react";
import { supportsExamRouteArchive } from "@/lib/myExamRoute";
import { isClerkConfigured } from "@/lib/clerk";
import { findContentType } from "@/lib/subjectContent";
import { getPastPapers } from "@/lib/paperCatalog";
import { legacyErasFor, type PastPaper } from "@/lib/pastPapers";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { getGradeBoundaryDocs } from "@/lib/gradeBoundariesStore";
import { getGradeBoundarySeries } from "@/lib/gradeBoundarySeries";
import { getGradeBoundaryNotice } from "@/lib/gradeBoundaryNotices";
import { GradeBoundarySeriesTable } from "@/components/pastpapers/GradeBoundarySeriesTable";
import { ManageGradeBoundariesLink } from "@/components/pastpapers/ManageGradeBoundariesLink";
import { ManagePapersLink } from "@/components/pastpapers/ManagePapersLink";
import { LegacyArchiveSources } from "@/components/pastpapers/LegacyArchiveSources";
import { legacyDiscoveryFolders, verifiedLegacySupport } from "@/lib/paperArchives/freeExamPapersArchive";
import { PastPapersView } from "@/components/pastpapers/PastPapersView";
import { getDisplayRevisionNotes } from "@/lib/revisionNotesStore";
import FullCourseWorkspace from "@/components/course/FullCourseWorkspace";
import { ResourceOutlineView } from "@/components/resources/ResourceOutlineView";
import { resourceChapters } from "@/lib/resourceChapters";
import { fsmqPracticeMetadata } from "@/lib/topicPracticeFsmq";
import { fsmqFullCourseKey } from "@/lib/fsmqFullCoursePreview";
import {
  getDisplayMastery,
  getUserCorrectQuestionIds,
  getUserXp,
} from "@/lib/masteryStore";
import { toPublicMastery } from "@/lib/mastery";
import { getMembershipStatus, getRevisionNotesAccess } from "@/lib/membership.server";
import { flattenSubtopics, noteIndicesForChoice, revisionReaderData } from "@/lib/revisionNotes";
import { auth, currentUser } from "@clerk/nextjs/server";
import { RevisionNotesView } from "@/components/revision/RevisionNotesView";
import bankStyles from "@/components/topical/QuestionBankFoundation.module.css";
import { QuestionBankFoundation } from "@/components/topical/QuestionBankFoundation";
import { getCourseOverview } from "@/lib/courseOverview";
import { buildBankOutline, buildBankPaperFilters, buildBankQuestionStyles } from "@/lib/questionBank";
import { getRolloutQuestionRefs } from "@/lib/questionBankRollout";
import { getIndexedQuestionRefs, hasIndexedQuestions } from "@/lib/questionBankIndexed";
import { enrichBankPaperMetadata } from "@/lib/questionBankPaper";
import { packQuestionRefs } from "@/lib/questionBankWire";
import { getQuestionBankPilot } from "@/lib/questionBankPilot";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";
import { TopicPracticeCatalogue } from "@/components/topical/TopicPracticeCatalogue";
import { MasteryView } from "@/components/mastery/MasteryView";

function isLevel(value: string): value is Level {
  return value in levelLabels;
}

type PageParams = { level: string; subject: string; board: string; content: string };

function resolveParams({ level, subject, board, content }: PageParams) {
  if (!isLevel(level)) return null;
  const subjectName = resolveSubjectForLevel(level, subject);
  if (!subjectName) return null;
  const examBoard = examBoardsFor(level, subjectName).find((b) => b.code === board);
  if (!examBoard) return null;
  const contentType = findContentType(content);
  if (!contentType) return null;
  return { level, subjectName, examBoard, contentType };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const resolved = resolveParams(await params);
  if (!resolved) return {};
  const { subjectName, examBoard, contentType } = resolved;
  const title = resolved.level === "ap" && contentType.slug === "past-papers" ? "Released assessment materials" : contentType.label;
  return {
    title: `${title} | ${examBoard.name} ${subjectName} | ElevateU`,
  };
}

export default async function SubjectContentPage({
  params, searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<{ print?: string | string[]; variant?: string | string[]; focusPaper?: string | string[]; myRoute?: string | string[] }>;
}) {
  const { level, subject, board, content } = await params;
  const resolved = resolveParams(await params);
  if (!resolved) notFound();

  const { subjectName, examBoard, contentType } = resolved;
  const levelLabel = levelLabels[resolved.level];
  const studySubject = { path: "/" + [level, subject, board].join("/"), name: subjectName, level: levelLabel, board: examBoard.name };
  const isPastPapers = contentType.slug === "past-papers";
  const seededArchive = isPastPapers ? getPastPapers(level, subject, board) : undefined;
  const hasVerifiedArchive = Boolean(seededArchive);
  const displayedArchive = isPastPapers ? await getDisplayPastPapers(level, subject, board) : null;
  const archiveKey = `${level}/${subject}/${board}`;
  const sourceFolders = isPastPapers ? legacyDiscoveryFolders(archiveKey) : [];
  const legacySupport = isPastPapers ? verifiedLegacySupport(archiveKey) : [];
  const shareTarget = isPastPapers ? (await searchParams).focusPaper : undefined;
  const initialSharedPaper = typeof shareTarget === "string" && shareTarget.length <= 1300 ? shareTarget : null;
  const examRouteAvailable = isPastPapers && supportsExamRouteArchive(studySubject.path);
  const examRouteOwner = isPastPapers && isClerkConfigured ? (await auth()).userId ?? "visitor" : "visitor";
  const initialExamRoute = examRouteAvailable && (await searchParams).myRoute === "1";
  const displayLabel = isPastPapers && level === "ap" ? "Released assessment materials"
    : seededArchive && seededArchive.papers.length === 0 ? "Assessment resources"
    : contentType.label;
  const isGradeBoundaries = contentType.slug === "grade-boundaries";
  const isRevisionNotes = contentType.slug === "revision-notes";
  const isCourse = contentType.slug === "full-course";
  const isOutlineResource = contentType.slug === "flashcards" || contentType.slug === "mindmaps";
  const isQuestionBank = contentType.slug === "question-bank";
  const isChecklist = contentType.slug === "learning-checklist";
  const isBlurt = contentType.slug === "blurt-mode";
  const isFrequency = contentType.slug === "topic-frequency";
  const isTopicPractice = contentType.slug === "topic-practice";
  const checklistOutlines = isChecklist || isBlurt || isFrequency
    ? buildBankOutline(getCourseOverview(level, subject, board), level, subject, board, await getBankSpecificationDetails(level, subject, board))
    : [];
  const extras=isChecklist ? checklistExtras([level,subject,board].join("/"),checklistOutlines) : undefined;
  // The checklist prints in place now; old print links land on the checklist itself.
  if (isChecklist && (await searchParams).print==="1") redirect(studySubject.path+"/learning-checklist");
  if (content === "topical-questions") redirect(`/${level}/${subject}/${board}/question-bank`);
  const isSubjectMastery = contentType.slug === "subject-mastery";
  const gradeBoundaryDocs = isGradeBoundaries
    ? await getGradeBoundaryDocs(level, subject, board)
    : [];
  const gradeBoundarySeries = isGradeBoundaries ? getGradeBoundarySeries(level, subject, board) : undefined;
  const gradeBoundaryNotice = isGradeBoundaries ? getGradeBoundaryNotice(level, subject, board) : undefined;
  const revisionNotes = isRevisionNotes || isBlurt
    ? await getDisplayRevisionNotes(level, subject, board)
    : null;
  const catalogueVariants=getCourseOverview(level, subject, board);
  const outlineDetails=isRevisionNotes || isOutlineResource || isTopicPractice ? await getBankSpecificationDetails(level,subject,board) : undefined;
  const chapterSections = isOutlineResource
    ? resourceChapters(buildBankOutline(catalogueVariants,level,subject,board,outlineDetails)) : [];
  const notesOptions=isRevisionNotes ? await getCourseStudyOptions(level,subject,board) : emptySubjectDefaultOptions;
  const notesViews=isRevisionNotes && revisionNotes ? Object.fromEntries(
    (notesOptions.formats.length ? notesOptions.formats : [undefined]).flatMap(format=>
      (notesOptions.tiers.length ? notesOptions.tiers : [undefined]).map(tier=>{
        const choice={format,tier};
        const tagged=catalogueVariants?.filter(variant=>{
          const scope=noteVariantFromLabel(variant);
          return noteMatchesChoice({format:format && scope.format,tier:tier && scope.tier},choice);
        });
        const indices=noteIndicesForChoice(revisionNotes,choice);
        return [noteVariantKey(choice),{indices,sections:resourceChapters(
          buildBankOutline(tagged,level,subject,board,outlineDetails),revisionNotes,new Set(indices))}] as const;
      })
    )) : {};
  const hasFsmqPractice = isTopicPractice && studySubject.path === `/${fsmqFullCourseKey}`;
  const bankAs = (isQuestionBank || isFrequency) && level === "a-level" && examBoardsFor("as-level", subjectName).some(b => b.code === board);
  const currentRefs = isChecklist || isQuestionBank || isFrequency
    ? hasIndexedQuestions(level, subject, board) ? getIndexedQuestionRefs(level, subject, board)
      : [...getQuestionBankPilot(level, subject, board), ...getRolloutQuestionRefs(level, subject, board)]
    : [];
  const allBankRefs = bankAs ? [...currentRefs, ...(hasIndexedQuestions(level, subject, board)
    ? getIndexedQuestionRefs("as-level", subject, board) : getRolloutQuestionRefs("as-level", subject, board))] : currentRefs;
  const bankAlternateOutlines = bankAs ? buildBankOutline(getCourseOverview("as-level", subject, board),
    "as-level", subject, board, await getBankSpecificationDetails("as-level", subject, board)) : [];
  // The A Level archive already tags and combines its AS archive, when offered.
  const frequencyArchive = isFrequency
    ? (await getDisplayPastPapers(level, subject, board))?.papers ?? []
    : [];
  const bankCourses = isQuestionBank ? getCourseOverview(level, subject, board) : undefined;
  const bankFullArchive = isQuestionBank ? getPastPapers(level, subject, board) : undefined;
  const bankArchive = bankFullArchive?.papers ?? [];
  const archiveEras = !bankFullArchive || usesFsmqLegacyPeriods(`${level}/${subject}/${board}`) ? []
    : legacyErasFor(bankFullArchive.legacySpecs ?? [], bankArchive.filter(paper => paper.legacy));
  // Legacy-specification questions go under the archive's era for their specification.
  const eraOf = (spec: string) => archiveEras.find(era => era.matches({ legacySpec: spec } as PastPaper))?.id ?? "legacy";
  const bankEraRefs = allBankRefs.map(q => q.legacySpec ? { ...q, era: eraOf(q.legacySpec) } : q);
  // AS companion banks may be merged into an A Level route. Their own archive
  // is included only for matching the exact source component.
  const bankMetadataArchive = isQuestionBank && bankAs ? [...bankArchive, ...(getPastPapers("as-level", subject, board)?.papers ?? []).map(p => ({ ...p, qualificationLevel: "as-level" as const }))] : bankArchive;
  const bankRefs = isQuestionBank ? enrichBankPaperMetadata(bankEraRefs, bankMetadataArchive, studySubject.path) : bankEraRefs;
  const currentBankRefs = allBankRefs.filter(q => !q.legacySpec);
  const bankLegacyEras = !bankFullArchive ? [] : usesFsmqLegacyPeriods(`${level}/${subject}/${board}`)
    ? fsmqLegacyPeriods.map(({ id, label }) => ({ id, label }))
    : archiveEras.length ? archiveEras.map(({ id, label }) => ({ id, label }))
    : bankRefs.some(q => q.era === "legacy") ? [{ id: "legacy", label: "Legacy" }] : [];

  const mastery = isSubjectMastery
    ? await getDisplayMastery(level, subject, board)
    : null;
  const masteryUser =
    isSubjectMastery && isClerkConfigured ? await currentUser() : null;
  const masteryCorrectIds = isSubjectMastery
    ? await getUserCorrectQuestionIds(masteryUser?.id ?? null, level, subject, board)
    : [];
  const masteryXp = isSubjectMastery
    ? await getUserXp(masteryUser?.id ?? null)
    : { total: 0, weekly: 0 };
  const notesAccess = isRevisionNotes ? await getRevisionNotesAccess(studySubject.path) : undefined;
  const membership = notesAccess ?? (isSubjectMastery ? await getMembershipStatus() : { tier: "free" as const, onTrial: false });
  const membershipTier = membership.tier;
  // Strip answers + tier-locked questions before anything reaches the browser.
  const masteryPublic =
    isSubjectMastery && mastery
      ? toPublicMastery(mastery, membershipTier)
      : null;

  // AS and A Level share papers, so cross-link the two when the board offers
  // both — the AS page points at the A-Level papers and vice versa.
  let relatedLink: { href: string; label: string } | undefined;
  if (isPastPapers) {
    if (
      level === "as-level" &&
      examBoardsFor("a-level", subjectName).some((b) => b.code === board)
    ) {
      relatedLink = {
        href: `/a-level/${subject}/${board}/past-papers`,
        label: "View A-Level papers",
      };
    } else if (
      level === "a-level" &&
      examBoardsFor("as-level", subjectName).some((b) => b.code === board)
    ) {
      relatedLink = {
        href: `/as-level/${subject}/${board}/past-papers`,
        label: "View AS papers",
      };
    }
  }

  const setupSpecs = [...new Map((getCourseOverview(level, subject, board) ?? []).filter(v => v.code).map(v => [v.code, { code: v.code, name: v.name }])).values()];

  return (
    <div className={`mx-auto grid max-w-[90rem] gap-5 px-4 pt-8 pb-28 sm:px-6 sm:pt-12 xl:pb-12 xl:grid-cols-[13.5rem_minmax(0,1fr)] xl:gap-7 ${isQuestionBank?bankStyles.focusPage:""}`}>
      <Suspense fallback={null}><SubjectResourceNavigation
        coursePath={studySubject.path}
        courseName={subjectName}
        examBoard={examBoard.name}
        levelLabel={levelLabel}
        current={contentType.slug}
        currentLabel={displayLabel}
        ap={level === "ap"}
        hasArchiveFilters={Boolean(displayedArchive?.papers.length)}
      /></Suspense>
      <div className="min-w-0" data-qbank-course-content={isQuestionBank?true:undefined}>
        <SubjectPageHeading resource levelHref={`/${level}`} levelLabel={levelLabel} courseHref={studySubject.path}
          courseName={level === "ap" ? subjectName : `${subjectName} · ${examBoard.name}`}
          title={displayLabel} description={isPastPapers ? "" : contentType.description}
          context={isRevisionNotes && hasSubjectDefaultOptions(notesOptions) ? undefined : <Suspense fallback={null}><CourseContext coursePath={studySubject.path} specs={setupSpecs} /></Suspense>}>
          <ExamBoardSwitcher level={level} subject={subject} board={board} section={contentType.slug} />
          <SubjectStudyActions subject={studySubject} label={displayLabel} specs={setupSpecs} />
          <Suspense fallback={null}><NotebookResourceLink path={studySubject.path + "/" + contentType.slug} label={`${subjectName} · ${displayLabel}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-2.5 text-xs font-semibold text-foreground hover:bg-[var(--surface-strong)]" /></Suspense>
          {isRevisionNotes && <Suspense fallback={null}><NotesVariantControls coursePath={studySubject.path} options={notesOptions}/></Suspense>}
        </SubjectPageHeading>
        {!isPastPapers && <ReportResource target={{ level, subject, board, section: contentType.slug }} />}

        {isSubjectMastery && masteryPublic ? (
          <MasteryView
            mastery={masteryPublic.mastery}
            tier={membershipTier}
            lockedCount={masteryPublic.lockedCount}
            nextTier={masteryPublic.nextTier}
            target={{ level, subjectSlug: subject, boardCode: board }}
            initialCorrectIds={masteryCorrectIds}
            initialXp={masteryXp.total}
            signedIn={Boolean(masteryUser)}
          />
        ) : isChecklist ? (
          <LearningChecklist coursePath={studySubject.path} title={subjectName+" · Learning Checklist"} eyebrow={[levelLabel, examBoard.name].join(" · ")} extras={extras} indexedTopicCodes={[...new Set(currentRefs.flatMap(question=>question.codes))]}
            outlines={checklistOutlines} />
        ) : isBlurt ? (
          <BlurtMode subjectPath={studySubject.path} topics={blurtTopics(revisionNotes ?? {topics:[]}, [...new Set(checklistOutlines.flatMap(outline=>
            outline.groups.flatMap(group=> group.topics.map(topic=>topic.title))))], studySubject.path)} />
        ) : isFrequency ? (
          <TopicFrequency scopes={buildTopicFrequency(checklistOutlines, currentBankRefs, frequencyArchive, {asOutlines:bankAlternateOutlines})} coursePath={studySubject.path} />
        ) : isQuestionBank ? (
          <QuestionBankFoundation
            legacyEras={bankLegacyEras}
            outlines={buildBankOutline(bankCourses, level, subject, board, await getBankSpecificationDetails(level, subject, board))}
            alternateOutlines={bankAlternateOutlines}
            level={level}
            hasAs={bankAs}
            subjectPath={studySubject.path}
            questionRefs={packQuestionRefs(bankRefs)}
            questionStyles={buildBankQuestionStyles(subject, bankCourses, bankArchive)}
            {...buildBankPaperFilters(bankArchive, `${level}/${subject}/${board}`, bankCourses)}
          />
        ) : isTopicPractice ? (
          <Suspense fallback={<p className="mt-6 text-secondary">Loading Topic Practice…</p>}>
            <TopicPracticeCatalogue
              outlines={buildBankOutline(catalogueVariants, level, subject, board, outlineDetails)}
              packs={hasFsmqPractice ? fsmqPracticeMetadata : []}
            />
          </Suspense>
        ) : isCourse ? (
          <FullCourseWorkspace courseKey={`${level}/${subject}/${board}`} studySubject={studySubject}
            subjectName={subjectName} boardName={level === "ap" ? "" : examBoard.name} />
        ) : isRevisionNotes && revisionNotes ? (
          <Suspense fallback={null}><RevisionNotesView
            options={notesOptions} views={notesViews}
            reader={revisionReaderData(revisionNotes, membershipTier)}
            itemIds={flattenSubtopics(revisionNotes).map(({topic, sub}) => topic.id + "/" + sub.id)}
            tier={membershipTier}
            downloadAccess={notesAccess?.download ?? "plan"}
            studySubject={studySubject}
          /></Suspense>
        ) : isOutlineResource ? (
          <>
            {contentType.slug==="flashcards"&&<Link className="mb-4 inline-flex min-h-11 items-center rounded-xl border border-[var(--surface-border)] px-4 font-semibold text-accent" href={"/flashcards?course="+encodeURIComponent(studySubject.path)}>Open my flashcards for this course</Link>}
            <ResourceOutlineView sections={chapterSections} label={contentType.label} />
          </>
        ) : isPastPapers ? (
          <>
            {isClerkConfigured && (
              <ManagePapersLink level={level} subject={subject} board={board} />
            )}
            <ExamEssentials data={examEssentials(studySubject.path, getCourseOverview(level, subject, board) ?? [], seededArchive?.papers ?? [])} />
            <div id="paper-filters" tabIndex={-1} className="scroll-mt-32 focus:outline-none">
              <PastPapersView
                data={displayedArchive}
                storageKey={`${level}/${subject}/${board}`}
                relatedLink={relatedLink}
                pilot={hasVerifiedArchive}
                examDeskEnabled={isClerkConfigured}
                studySubject={studySubject}
                initialSharedPaper={initialSharedPaper}
                examRouteOwner={examRouteOwner}
                initialExamRoute={initialExamRoute}
                specificationLabels={studySubject.path === ocrAdditionalMaths ? { current: "Current · 2019 onward", legacy: "Legacy" } : undefined}
                legacyContext={<>
                {studySubject.path === ocrAdditionalMaths && <>
                  <p>Both legacy periods belong to OCR’s 2002 specification. <DocumentLink href={ocrFsmqFormulaChange} className="font-medium text-accent hover:underline">OCR introduced a formulae sheet in June 2009</DocumentLink>.</p>
                  <p>Looking for the separate Level 2 qualification? <Link href={ocrFoundations + "/past-papers"} className="font-medium text-accent hover:underline">Foundations of Advanced Mathematics (6989)</Link> was withdrawn after June 2018. It is not the Advanced Additional Maths qualification.</p>
                </>}
                {hasVerifiedArchive && Boolean(displayedArchive?.papers.length) && <LegacyArchiveSources sources={sourceFolders} support={legacySupport}/>}
                </>}
              />
              {(!hasVerifiedArchive || !displayedArchive?.papers.length) && <LegacyArchiveSources sources={sourceFolders} support={legacySupport}/>}
            </div>
            <ReportResource target={{ level, subject, board, section: contentType.slug }} />
          </>
        ) : isGradeBoundaries ? (
          <>
            {isClerkConfigured && (
              <div>
                <ManageGradeBoundariesLink
                  level={level}
                  subject={subject}
                  board={board}
                />
              </div>
            )}
            {gradeBoundarySeries && <GradeBoundarySeriesTable series={gradeBoundarySeries} />}
            {gradeBoundaryDocs.length > 0 ? (
              <div className="mt-6 flex flex-col gap-2">
                {gradeBoundaryDocs.map((doc, i) => (
                  <DocumentLink
                    key={doc.id}
                    href={doc.url}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="size-4" aria-hidden="true" />
                      {gradeBoundaryDocs.length > 1
                        ? `Grade Boundaries (${i + 1})`
                        : "Grade Boundaries"}
                    </span>
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </DocumentLink>
                ))}
              </div>
            ) : !gradeBoundarySeries ? (
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
                <p className="text-sm text-secondary">
                  {gradeBoundaryNotice?.message ?? `Grade boundaries for ${subjectName} are coming soon.`}
                </p>
                {gradeBoundaryNotice && (
                  <DocumentLink className="mt-3 inline-block text-sm text-accent underline underline-offset-2"
                    href={gradeBoundaryNotice.action.href}>
                    {gradeBoundaryNotice.action.label}
                  </DocumentLink>
                )}
              </div>
            ) : null}
          </>
        ) : (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
            <p className="text-sm text-secondary">
              {contentType.label} isn’t available for {subjectName} yet.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
              {contentType.slug !== "past-papers" && (
                <Link href={`/${level}/${subject}/${board}/past-papers`} className="rounded-full bg-accent px-4 py-2 font-semibold text-white hover:opacity-90">Past papers</Link>
              )}
              {hasIndexedQuestions(level, subject, board) && <Link href={`/${level}/${subject}/${board}/question-bank`} className="rounded-full border border-white/15 px-4 py-2 font-semibold text-foreground hover:border-accent">Past paper questions</Link>}
              <Link href={`/${level}/${subject}/${board}`} className="rounded-full px-4 py-2 text-secondary hover:text-accent">Back to {subjectName}</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
