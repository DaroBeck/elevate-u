# Past-paper rollout

The shared archive view is enabled only on seeded subject/board routes. Its filter link includes the specification, tier (when offered), paper/unit, year, sort and grouping. Saved marks and the "Hide completed papers" preference are not in the URL. The latter treats a saved mark, including zero, as completion.

## Level 2 / Level 3

| Route | Public records in the preview | Notes |
| --- | --- | --- |
| /level-3/additional-maths/ocr/past-papers | See the live archive | OCR 6993: 2019 and 2022–25 current sets, legacy June sittings from 2003, separate 2002 and 2020 specimens, and modified bundles. See [Legacy FSMQ coverage](./ocr-fsmq-legacy-coverage.md) for the exact gaps. |
| /level-2/further-maths/aqa/past-papers | 12 | AQA 8365: November 2021, June 2022–25 and the two 2020 specimens. The Drive has 8360 legacy copies for June 2012–19 and January 2013, but no official public 8360 download was verified. |
| /level-2/additional-maths/wjec/past-papers | 21 | WJEC legacy 9550/01 papers from 2011–19 and 2022–25, plus legacy specimen; current 5322Q0 has six specimen units published for the 2026 specification. The first actual current exams are in 2027. |

Bulk paper PDFs are hosted in R2 (see [Hosting past papers in R2](./hosting-past-papers.md)). A limited set of verified owner-supplied OCR FSMQ originals is included as site assets; do not use this approach for bulk uploads. Add a document only if its board, qualification, session, and component can be matched; omit an attachment rather than guess. Question papers, schemes, reports, and inserts go in separate fields.

## GCSE

The board manifests are stored in `src/lib/paperArchives/gcse/` and are indexed only for qualifications already on ElevateU. They are kept separate from the shared score and timer helpers so importing those helpers client-side does not import the complete catalogue.

The archive differentiates public current papers, withdrawn/legacy papers, specimens, and externally set assignments. It matches mark schemes and supporting resources only where the official catalogue identifies the component and series or the documents themselves confirm the match. The timed practice view uses a verified board duration where one is recorded; otherwise a student can set a practice timer. ZIP bundles and externally set assignments do not open the timer.

For example, AQA removed its legacy GCSE French 8658, German 8668 and Spanish 8698 assessment materials from its main site in December 2026. The new-spec pages use published specimen papers when no public live papers are listed.

| Board | GCSE routes | Public archive entries |
| --- | ---: | ---: |
| AQA | 36 | 1154 |
| Pearson Edexcel | 33 | 1439 |
| Eduqas | 21 | 542 |
| OCR | 32 | 1008 |
| WJEC | 32 | 1076 |

## Audit and accessibility additions

The Year / material filter puts specimens, samples and practice sets under named sections, not a calendar-year heading. Published dates can still appear in the individual card. Where the board lists accessible formats, turn on **Modified papers only**; these are separate from Foundation and Higher. A board-issued ZIP remains a ZIP rather than being presented as an individual or timed question paper.

The archived June 2013 FSMQ question paper, answer book, mark scheme and report are linked. Practice Sets 1 and 2 are for the revised FSMQ specification, not legacy; OCR provides these via its teacher-only Teach Cambridge site. [OCR directs centres to Teach Cambridge for practice papers and their mark schemes](https://support.ocr.org.uk/hc/en-gb/articles/10063164325138-Where-can-I-find-resources-for-the-FSMQ). Its [public release schedule](https://www.ocr.org.uk/qualifications/past-paper-finder/past-paper-schedule/) keeps June 2026 materials off the public website until 2027. The 2020 and 2021 summer results were based on centre/teacher grades; there are no June live papers to add for those sittings.

## International GCSE and O Level

See the [year-by-year public coverage audit](./public-paper-coverage.md) for Cambridge, Pearson Edexcel, and the verified OxfordAQA specimens. Cambridge [publishes a small selection publicly](https://help.cambridgeinternational.org/hc/en-gb/articles/115004301705-Where-can-I-find-a-list-of-resources-for-Cambridge-IGCSE); school-authenticated years are not available here. On some retired routes only a scheme survives on the official website. Card labels say when the question paper is unavailable. New O Level specimens retain the board’s edition/year without being treated as exam sittings.

**O Level Sanskrit (3216):** the [public assessment page](https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-o-level-sanskrit-3216/past-papers/) lists no downloads. A Mauritius-only resource index lists historical papers, but the linked PDFs were not verified as public. No unverified links were added.
