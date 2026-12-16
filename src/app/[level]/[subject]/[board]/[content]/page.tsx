import { BlurtMode } from "@/components/subjects/BlurtMode";
import { TopicFrequency } from "@/components/subjects/TopicFrequency";
import { blurtTopics } from "@/lib/blurtMode";
import { buildTopicFrequency } from "@/lib/topicFrequency";
import { ExamEssentials } from "@/components/subjects/ExamEssentials";
import { examEssentials } from "@/lib/examEssentials";
import { checklistExtras } from "@/lib/checklistOutlines";
import { ElevatePrintDocument } from "@/components/subjects/ElevatePrintDocument";
import type { BankTopic } from "@/lib/questionBank";
import { LearningChecklist } from "@/components/subjects/LearningChecklist";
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
import { isClerkConfigured } from "@/lib/clerk";
import { findContentType } from "@/lib/subjectContent";
import { getPastPapers } from "@/lib/paperCatalog";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { getGradeBoundaryDocs } from "@/lib/gradeBoundariesStore";
import { getGradeBoundarySeries } from "@/lib/gradeBoundarySeries";
import { getGradeBoundaryNotice } from "@/lib/gradeBoundaryNotices";
import { GradeBoundarySeriesTable } from "@/components/pastpapers/GradeBoundarySeriesTable";
import { ManageGradeBoundariesLink } from "@/components/pastpapers/ManageGradeBoundariesLink";
import { ManagePapersLink } from "@/components/pastpapers/ManagePapersLink";
import { PastPapersView } from "@/components/pastpapers/PastPapersView";
import { getDisplayRevisionNotes } from "@/lib/revisionNotesStore";
import { getDisplayCourse } from "@/lib/courseStore";
import { getDisplayTopicalQuestions } from "@/lib/topicalQuestionsStore";
import { onlyTopicalSource } from "@/lib/topicalQuestions";
import {
  getDisplayMastery,
  getUserCorrectQuestionIds,
  getUserXp,
} from "@/lib/masteryStore";
import { toPublicMastery } from "@/lib/mastery";
import { getMembershipTier } from "@/lib/membership.server";
import { currentUser } from "@clerk/nextjs/server";
import { RevisionNotesView } from "@/components/revision/RevisionNotesView";
import { CourseView } from "@/components/course/CourseView";
import { QuestionBankFoundation } from "@/components/topical/QuestionBankFoundation";
import { getCourseOverview } from "@/lib/courseOverview";
import { buildBankOutline, buildBankPaperFilters, buildBankQuestionStyles } from "@/lib/questionBank";
import { getRolloutQuestionRefs } from "@/lib/questionBankRollout";
import { getIndexedQuestionRefs, hasIndexedQuestions } from "@/lib/questionBankIndexed";
import { getQuestionBankPilot } from "@/lib/questionBankPilot";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";
import { TopicalQuestionsView } from "@/components/topical/TopicalQuestionsView";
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
  searchParams: Promise<{ print?: string | string[]; variant?: string | string[] }>;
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
  const displayLabel = isPastPapers && level === "ap" ? "Released assessment materials"
    : seededArchive && seededArchive.papers.length === 0 ? "Assessment resources"
    : contentType.label;
  const isGradeBoundaries = contentType.slug === "grade-boundaries";
  const isRevisionNotes = contentType.slug === "revision-notes";
  const isCourse = contentType.slug === "full-course";
  const isQuestionBank = contentType.slug === "question-bank";
  const isChecklist = contentType.slug === "learning-checklist";
  const isBlurt = contentType.slug === "blurt-mode";
  const isFrequency = contentType.slug === "topic-frequency";
  const isTopicPractice = contentType.slug === "topic-practice";
  const checklistOutlines = isChecklist || isBlurt || isFrequency
    ? buildBankOutline(getCourseOverview(level, subject, board), level, subject, board, await getBankSpecificationDetails(level, subject, board))
    : [];
  const extras=isChecklist ? checklistExtras([level,subject,board].join("/"),checklistOutlines) : undefined;
  if (isChecklist) {
    const query=await searchParams;
    if(query.print==="1") {
      const outline=checklistOutlines.find(item=>item.id===query.variant) ?? checklistOutlines[0];
      if(!outline?.groups.some(group=>group.topics.length)) notFound();
      function printTopic(topic:BankTopic, parent:string[]) {
        const key=[...parent,topic.id];
        const skills=extras?.[JSON.stringify(key)]??[];
        return <li key={topic.id} className="my-1">
          <span aria-hidden="true">□ </span>{topic.title}
          {(!!topic.children?.length || skills.length>0) && <ul className="ml-4">
            {topic.children?.map(child=>printTopic(child,key))}
            {skills.map(skill=><li key={skill.id} className="my-1"><span aria-hidden="true">□ </span>{skill.title}</li>)}
          </ul>}
        </li>;
      }
      return <ElevatePrintDocument title={subjectName+" · Learning Checklist"}
        eyebrow={outline.label} description="A blank copy to mark up as you revise."
        backHref={studySubject.path+"/learning-checklist"} backLabel="Back to Learning Checklist">
        {outline.groups.map(group=><section key={group.id} className="mb-4">
          <h2 className="font-bold">{group.title}</h2><ul>{group.topics.map(topic=>printTopic(topic,[outline.id,group.id]))}</ul>
        </section>)}
      </ElevatePrintDocument>;
    }
  }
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
  const course = isCourse ? await getDisplayCourse(level, subject, board) : null;
  const topicalQuestions = isTopicPractice
    ? onlyTopicalSource(await getDisplayTopicalQuestions(level, subject, board), "original")
    : null;
  const bankAs = isQuestionBank && level === "a-level" && examBoardsFor("as-level", subjectName).some(b => b.code === board);
  const currentRefs = isChecklist || isQuestionBank || isFrequency
    ? hasIndexedQuestions(level, subject, board) ? getIndexedQuestionRefs(level, subject, board)
      : [...getQuestionBankPilot(level, subject, board), ...getRolloutQuestionRefs(level, subject, board)]
    : [];
  const bankCourses = isQuestionBank ? getCourseOverview(level, subject, board) : undefined;
  const bankArchive = isQuestionBank ? getPastPapers(level, subject, board)?.papers ?? [] : [];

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
  const membershipTier =
    isRevisionNotes || isSubjectMastery ? await getMembershipTier() : "free";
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

  return (
    <div className="mx-auto grid max-w-[90rem] gap-5 px-4 pt-8 pb-28 sm:px-6 sm:pt-12 xl:pb-12 xl:grid-cols-[13.5rem_minmax(0,1fr)] xl:gap-7">
      <SubjectResourceNavigation
        coursePath={studySubject.path}
        courseName={subjectName}
        examBoard={examBoard.name}
        levelLabel={levelLabel}
        current={contentType.slug}
        currentLabel={displayLabel}
        ap={level === "ap"}
        hasArchiveFilters={Boolean(displayedArchive?.papers.length)}
      />
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-secondary">
          <Link href={`/${level}`} className="hover:text-foreground">
            {levelLabel}
          </Link>
          <span className="mx-2">/</span>
          <Link
            href={`/${level}/${subject}/${board}`}
            className="hover:text-foreground"
          >
            {level === "ap" ? subjectName : `${subjectName} — ${examBoard.name}`}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{displayLabel}</span>
        </nav>

        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {displayLabel}
        </h1>
        <div className="relative mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="min-w-0 break-words text-sm font-semibold text-foreground sm:text-base">
            {level === "ap" ? subjectName : `${subjectName} · ${levelLabel} · ${examBoard.name}`}
          </p>
          <ExamBoardSwitcher level={level} subject={subject} board={board} section={contentType.slug} />
          <SubjectStudyActions subject={studySubject} label={displayLabel} />
        </div>
        {!isPastPapers && <p className="mt-2 text-sm text-secondary">{contentType.description}</p>}
        <ReportResource target={{ level, subject, board, section: contentType.slug }} />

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
          <LearningChecklist coursePath={studySubject.path} extras={extras} indexedTopicCodes={[...new Set(currentRefs.flatMap(question=>question.codes))]}
            outlines={checklistOutlines} />
        ) : isBlurt ? (
          <BlurtMode topics={blurtTopics(revisionNotes ?? {topics:[]}, [...new Set(checklistOutlines.flatMap(outline=>
            outline.groups.flatMap(group=> group.topics.map(topic=>topic.title))))], studySubject.path)} />
        ) : isFrequency ? (
          <TopicFrequency scopes={buildTopicFrequency(checklistOutlines, currentRefs)} coursePath={studySubject.path} />
        ) : isQuestionBank ? (
          <QuestionBankFoundation
            outlines={buildBankOutline(bankCourses, level, subject, board, await getBankSpecificationDetails(level, subject, board))}
            alternateOutlines={bankAs ? buildBankOutline(getCourseOverview("as-level", subject, board), "as-level", subject, board, await getBankSpecificationDetails("as-level", subject, board)) : []}
            level={level}
            hasAs={bankAs}
            subjectPath={studySubject.path}
            questionRefs={bankAs ? [...currentRefs, ...(hasIndexedQuestions(level, subject, board)
              ? getIndexedQuestionRefs("as-level", subject, board) : getRolloutQuestionRefs("as-level", subject, board))] : currentRefs}
            questionStyles={buildBankQuestionStyles(subject, bankCourses, bankArchive)}
            {...buildBankPaperFilters(bankArchive, `${level}/${subject}/${board}`, bankCourses)}
          />
        ) : topicalQuestions ? (
          <TopicalQuestionsView
            data={topicalQuestions}
            studySubject={studySubject}
            subjectName={subjectName}
            boardName={level === "ap" ? "" : examBoard.name}
            label={contentType.label}
            emptyMessage="Original exam-style practice questions are coming soon for this course."
          />
        ) : isCourse && course ? (
          <CourseView
            course={course}
            studySubject={studySubject}
            subjectName={subjectName}
            boardName={level === "ap" ? "" : examBoard.name}
          />
        ) : isRevisionNotes && revisionNotes ? (
          <RevisionNotesView
            notes={revisionNotes}
            tier={membershipTier}
            studySubject={studySubject}
            subjectName={subjectName}
            boardName={level === "ap" ? "" : examBoard.name}
          />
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
              />
            </div>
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
                  <a
                    key={doc.id}
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                  >
                    <span className="flex items-center gap-2">
                      <Download className="size-4" aria-hidden="true" />
                      {gradeBoundaryDocs.length > 1
                        ? `Grade Boundaries (${i + 1})`
                        : "Grade Boundaries"}
                    </span>
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : !gradeBoundarySeries ? (
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
                <p className="text-sm text-secondary">
                  {gradeBoundaryNotice?.message ?? `Grade boundaries for ${subjectName} are coming soon.`}
                </p>
                {gradeBoundaryNotice && (
                  <a className="mt-3 inline-block text-sm text-accent underline underline-offset-2"
                    href={gradeBoundaryNotice.action.href}
                    {...(gradeBoundaryNotice.action.external ? { target: "_blank", rel: "noreferrer" } : {})}>
                    {gradeBoundaryNotice.action.label}
                  </a>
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
