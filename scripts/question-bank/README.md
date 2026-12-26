# Question bank pipeline

Turns official past papers into question-bank parts: each part's crop of the
question, its mark-scheme rows, a multiple-choice answer where there is one,
and ElevateU's own topic tags, skills and estimated difficulty.

Pilot: OCR Biology A (H420 A level, H020 AS), `ocr-biology-a-papers.json`:
every June/November paper since 2016, plus OCR's sample assessment papers and
practice papers (A level sets 1 and 2; the AS Dec 2015 practice papers count as set 1). Those come from OCR's own
PDFs; where OCR bundles a sample paper with its mark scheme, the two were split
at the mark scheme's cover page, and both halves are mirrored in storage under
`qbank/ocr-biology-a/papers/` (the `qp`/`ms` URLs in the list).

1. Download each paper's question paper and mark scheme, and add their local
   paths to a copy of the papers list as `qp_file` and `ms_file`.
   Then `python3 redraw_figures.py papers.json redrawn/`: where OCR's
   published paper says "Item removed due to third party copyright
   restrictions", it writes a copy with the figure redrawn from what the
   question and its mark scheme need (labelled as redrawn by ElevateU) and
   points `qp_file` at it (`qp_original` keeps OCR's file). OCR publishes only
   the redacted papers, and other sites (Plumi included) copy those, so there
   is no clean original to use.
2. `python3 build_ocr_biology.py papers.json parts.json`: splits each paper
   (`ocr_split.py`) and tags each part (`ocr_biology_topics.py`).
3. `python3 render_crops.py parts.json img/ qbank/ocr-biology-a`: renders the
   page strips to WebP (with `PAPERS=papers.json`).
4. `SSL_CERT_FILE=… python3 upload_crops.py img/ qbank/ocr-biology-a`:
   uploads to the R2 bucket through Cloudflare's API.
5. `python3 export_bank.py parts.json papers.json qbank/ocr-biology-a
   ../../src/lib/questionBankData/ocr-biology-a.json ../../public/question-bank/examiner`.
   The last argument is optional: for each paper whose entry has `er_file` (a
   local copy of the examiners' report), `examiner_comments.py` reads the
   report's per-question sections and writes them as one JSON file there; each
   part gets the headings that are about it (its own, else its question's).
   The site fetches that file only when someone opens "Examiner's report".
   November reports are summaries with no per-question sections, and OCR
   leaves out questions that were answered well.

Checks used for the pilot: the part marks of every paper add up to the
paper's total (all 60 papers); all 600 multiple-choice answers were read (three accept a second letter, "B ✓ ALLOW A")
from the mark schemes; topic tags agree with 10 of 13 hand-tagged questions.

Answer lines: `export_bank.py` marks a part "ln" when its own strips include
the paper's printed answer lines (runs of dots, as OCR Biology prints them).
The app's paper PDF (`src/lib/paperPdf.ts`) rules about three lines a mark
under every other written part: MEI answers go in a separate booklet, and
Edexcel's crops stop at the mark.

Inserts: where a paper's figures are in a separate insert booklet, its entry
has `insert` (mirrored under `qbank/ocr-biology-a/papers/`) and, locally,
`insert_file`. Each question that says a figure or table is "on the insert"
gets that insert page (above its copyright notice) after its lead-in text.

Scanned papers (H420/02 November 2020, whose only copy is a scan) are marked
`"scanned": true` in the list. Give the scan a text layer first with
`python3 ocr_scan.py scan.pdf scan-ocr.pdf work/` (needs `tesseract`), and use
that file as its `qp_file`. `split_scanned` then finds question numbers and
marks tokens as ink in the margins (OCR misses the lone numbers and misreads
some "[n]"), and part letters from the OCR text.

Shared lead-ins ("Use the information to answer questions 7 and 8.") are shown
above each question they name. A mark-scheme row that runs over a page keeps
the text above the next page's first label. Labels that a mark scheme prints
wrongly (a second "(ii)" for "(iii)", "3(c)(i)" for a single-part "3(c)") are
mapped by hand in `MS_ALIAS`; the few parts whose wording names no topic
keyword were read and filed by hand in `TOPIC_OVERRIDES`. Every part has a
topic and an exact mark-scheme match.

Crops: a question's crop stops above the page footer ("© OCR", "Turn over",
the page number). Mark-scheme rows snap to the table's horizontal rules, so a
row's crop is the whole table row, also for tightly spaced multiple-choice
rows and rotated landscape pages. A multiple-choice answer's crop is the table's
header row (Question, Answer, Marks…) over the answer's row, cut after the
last column with anything in it, so it reads at question size.

`render_crops.edges` moves a strip's edges before it is drawn: a question strip
stops above the footer (Pearson's barcode, "Turn over", "©"), reaches down to
take in a formula or table border that hangs below its own last line, and
drops a sliver of the next line it would only just touch; a mark-scheme row
also drops a sliver of the row above. A strip whose edges move gets a new key
(the stored image under the old key stays as it was).

Mark-scheme rows (`ocr_split.split_scheme`): the "APPENDIX" exemplar pages at
the end of a scheme are not read as rows; a lone italic "v" or "x" in the
answer column is maths, not a label; a label printed across two spans
("2(d)(" + "i)", "(" + "i)", "(iii" + ")") or misprinted ("(7c)") is read
as one; a label met in the answer text ("By (a)(v)" beside a row's "(vi)") or a
bare letter that does not follow on from the last part ("h = 5/4 a" after
"(b)") is not a label; and the last row runs on over every later table page,
a page of the table without its header row included (it still has the Marks
column's B1, M1…). `centred_labels=True` is for Pearson's schemes, whose labels
sit mid-row rather than at the row's top.

Question papers (`ocr_split.split_paper`): within a question, part letters only
count up, so a bold cross-reference ("your answer to part **(b)**") after the
last part is not read as a new part.

Topic tags, difficulty and skills are ElevateU's estimates, not OCR's.

## Pearson Edexcel A Level Chemistry (9CH0/8CH0)

Same steps, with the Chemistry scripts, prefix `qbank/edexcel-chemistry` and
data file `src/lib/questionBankData/edexcel-chemistry.json`:

```
python3 build_edexcel_chemistry.py chem/papers.json chem/parts.json
QP_FRAME=1 PAPERS=chem/papers.json python3 render_crops.py chem/parts.json chem/img qbank/edexcel-chemistry
python3 upload_crops.py chem/img qbank/edexcel-chemistry --skip-existing
python3 export_bank.py chem/parts.json chem/papers.json qbank/edexcel-chemistry \
  ../../src/lib/questionBankData/edexcel-chemistry.json ../../public/question-bank/examiner
```

Each paper's entry has `"board": "pearson"` (for the examiners' reports).

`pearson_split.py` reads Pearson's layout: bold question numbers at the left
margin ("*6" marks an extended-response question), "(a)" and "(i)" at the
start of a line, marks in bold "(3)" at the right, and "(Total for Question 3 =
9 marks)" closing each question (a one-mark multiple-choice question has only
its total). Pearson prints a part's marks under its question line, above its
options, table or graph, so a part runs on to its last text, drawing or picture
before the next label, leaving out the dotted answer lines. Older papers sit
further right on a larger page: positions are measured from the first question
number. A few reprinted pages are pictures only; they are read by OCR, and
marks printed too faintly for OCR are listed in `FAINT_MARKS`.
9CH0/02 June 2019 is published only as a scan and is left out (`"skip": true`).
Every other paper's parts add up to its printed total, question by question.

Mark schemes go through `ocr_split.split_scheme` (Pearson labels rows
"1(b)(i)", centred in the row: `centred_labels=True`); a row stops above the
next repeated table header, and "Clip with …" notes for markers are not
labels. A row Pearson prints with no label of its own is moved to its part by
hand in `UNLABELLED_ROWS`. Multiple-choice
answers come from "The only correct answer is B", or the one letter not listed
as "is not correct". `QP_FRAME=1` crops question strips to the box Pearson
draws round each page, wherever it sits, and adds "|frame" to their image keys.

Topics are ElevateU's own subdivisions of the specification's topics and
sections (`edexcel_chemistry_topics.py`, which writes their titles to
`src/lib/questionBankChemistry.ts`), limited to the topics each paper assesses.

## OCR A Level Mathematics B (MEI) (H640/H630)

Same steps, with prefix `qbank/ocr-mei-maths` and data file
`src/lib/questionBankData/ocr-mei-maths.json`:

```
python3 build_mei_maths.py math/papers.json math/parts.json
PAPERS=math/papers.json python3 render_crops.py math/parts.json math/img qbank/ocr-mei-maths
python3 upload_crops.py math/img qbank/ocr-mei-maths --skip-existing
python3 export_bank.py math/parts.json math/papers.json qbank/ocr-mei-maths \
  ../../src/lib/questionBankData/ocr-mei-maths.json ../../public/question-bank/examiner
```

Papers split with `ocr_split.py`, as Biology does. Some covers print no total
(`TOTALS` gives it). In MEI mark schemes "(x)" is always f(x), never a part,
and a few row labels misread in older schemes are folded into the part of the
same question they belong to (`reconcile`). Paper 3's comprehension section
(Section B, the questions on the insert's article) is kept when the paper's
entry has `insert`/`insert_file`: `article_pages` finds the article's pages
(not the cover, the copyright page or the footer) and each Section B part
shows them after its lead-in, as `insertRegions`. Those parts carry the skill
`comprehension`, which the bank offers as a filter of its own.

OCR's sample assessment papers (session "Sample assessment papers", year
2017) are in both MEI banks. OCR no longer hosts them, so each is a clean copy
of OCR's combined specimen file (question paper, mark scheme, answer booklet)
split at the mark scheme's cover and mirrored under `qbank/<bank>/papers/`.
The withdrawn Y415 and Y416 specimens carry OCR's diagonal "WITHDRAWN" stamp,
drawn as a `/Watermark` artifact; it is taken out of the page content before
cropping (the footer's "has now been withdrawn" line is left as printed).

Topics are ElevateU's own subdivisions of the specification's sections
(P1 to P11 pure, M1 to M7 mechanics, S1 to S5 statistics) in
`mei_maths_topics.py`, which writes their titles to
`src/lib/questionBankMaths.ts`. A part with no topic word of its own takes the
topic of its question's other parts; the rest are listed in `TOPIC_OVERRIDES`.

## OCR A Level Further Mathematics B (MEI) (H645/H635)

Same steps, with prefix `qbank/ocr-mei-further-maths` and data file
`src/lib/questionBankData/ocr-mei-further-maths.json`:

```
python3 build_mei_further.py fm/papers.json fm/parts.json
PAPERS=fm/papers.json python3 render_crops.py fm/parts.json fm/img qbank/ocr-mei-further-maths
python3 upload_crops.py fm/img qbank/ocr-mei-further-maths --skip-existing
python3 export_bank.py fm/parts.json fm/papers.json qbank/ocr-mei-further-maths \
  ../../src/lib/questionBankData/ocr-mei-further-maths.json ../../public/question-bank/examiner
```

Every component's papers from OCR's catalogue: A level Y420 to Y436 (2019,
November 2020 and 2021, then 2022 to 2025), AS Y410 to Y416 (2018 to 2025;
Y415 and Y416 were withdrawn after 2022). Y433 June 2023 is left out: OCR's
site has no clean copy of its mark scheme. A scheme row printed without its
label is listed in `UNLABELLED_ROWS`.

`ocr_split.py` rules met first in these papers: a part's letter and its
roman numeral only count up within a question, so a bold cross-reference
("parts (iii) and (iv)", "using (a)(v)") is not read as a new part; a mark
printed as separate spans ("[", "3", "]") is joined back up; the cover's
total may read "total number of marks"; and in a mark scheme a question
number more than three ahead of the last is an answer, not a new row.

Topics are ElevateU's subdivisions of the specification (C1 to C10 core pure,
M mechanics, S statistics, A modelling with algorithms, N numerical methods,
X extra pure, T further pure with technology) in `mei_further_topics.py`,
which writes their titles and each component's outline to
`src/lib/questionBankFurtherMathsMei.ts`. A part is only tagged with the
topics its component examines (`PAPER_TOPICS`); Greek letters in the papers'
text come out garbled, so the mark scheme's words count too, read through
NFKC (its maths-italic letters).

## AQA GCSE Mathematics, Biology, Chemistry and Physics (8300, 8461, 8462, 8463)

One build script for all four, named by subject, with prefixes
`qbank/aqa-gcse-maths`, `-biology`, `-chemistry`, `-physics` and data files
`src/lib/questionBankData/aqa-gcse-<subject>.json`:

```
python3 build_aqa.py maths maths/papers.json maths/parts.json
QP_FRAME=1 PAPERS=maths/papers.json python3 render_crops.py maths/parts.json maths/img qbank/aqa-gcse-maths
python3 upload_crops.py maths/img qbank/aqa-gcse-maths --skip-existing
python3 export_bank.py maths/parts.json maths/papers.json qbank/aqa-gcse-maths \
  ../../src/lib/questionBankData/aqa-gcse-maths.json ../../public/question-bank/examiner
```

Each paper's entry carries `label` ("Paper 1"), `tier` ("foundation" or
"higher": a paper filter, not a second topic list) and `paperTitle`.

`aqa_split.py` reads AQA's layout. Maths labels its questions "4" and parts
"(a)", "(i)"; the sciences print "0 1 . 2" in boxes, which arrives as pieces
("0 8" and ". 2", or "0", "4 . 1"), joined back by position. A part ends with
"[2 marks]" at the right, printed after its instruction: it runs on over what
follows (options, a table) to the first answer space (an "Answer" band, or
writing lines) and, in the sciences, to a gap of more than 60pt. A lead-in for
the next part ("Figure 8 shows…") between one part's answer space and the next
label becomes that part's stem; so does an earlier lead-in of the question
that shows the Figure or Table the part names. A paper's parts add up to its
printed total ("There are N marks available" on specimens).

Mark schemes are split by `aqa_split.split_scheme`: science labels are
"03.1" (misprints "3.1", a bare "4", or "01.3" printed for "08.3" are read as
the question they sit in). A scheme row ends at its last line, so it never
runs into the next page's AQA notice about withdrawn questions. Withdrawn
questions are left out (`WITHDRAWN`: 8461/1H June 2018 question 6, which has
no scheme). 8462/2F June 2018 is published only as a scan: `"scan_file"` holds
its OCR (`ocr_scan.py`), and `split_scanned` pairs each "[n marks]" with the
scheme's next label, in order, as there are exactly as many of each.

Maths topics are the specification's skills, numbered per strand ("N1.2",
`aqa_maths_topics.py`, titles in `src/lib/questionBankFurtherMaths.ts`); the
sciences use the specification's own numbers ("4.2.2.2",
`aqa_biology_topics.py` etc.), limited to the topics each paper examines
(`PAPER_TOPICS`), and every one of them is a leaf of the course's outline in
`src/lib/questionBankSpecData/gcse.json`. Examiners' reports are read for
"01.1" (bold) and "Question 3 (standard demand)" headings.

## Pearson Edexcel A Level Mathematics (9MA0)

```
python3 build_edexcel_maths.py emaths/papers.json emaths/parts.json
QP_FRAME=1 PAPERS=emaths/papers.json python3 render_crops.py emaths/parts.json emaths/img qbank/edexcel-maths
python3 upload_crops.py emaths/img qbank/edexcel-maths --skip-existing
python3 export_bank.py emaths/parts.json emaths/papers.json qbank/edexcel-maths \
  ../../src/lib/questionBankData/edexcel-maths.json ../../public/question-bank/examiner
```

Paper 3 is published as two booklets, 9MA0/31 (statistics) and 9MA0/32
(mechanics), except in 2018 (9MA0/3). Question papers go through
`pearson_split.py` (numbers "1.", totals "(Total for Question 1 is 5 marks)",
answer lines of underscores). A part marked once across its "(i)" and "(ii)"
takes its parent's label ("2(a)"); a paper that numbers unusually ("13(i)",
then "13(ii)(a)") is put right in `REF_FIXES`. The June 2019 Paper 3 booklets
are scans: `"scan_file"` holds their OCR and every OCR span counts as bold.
The specimen papers ("Sample assessment materials", 9MA0/1, /2 and /3) are
Pearson's own Sample Assessment Materials, which Pearson no longer hosts; the
copies used are the unmarked per-paper extracts on papers.tryplumi.app. Their
pages also carry boxes drawn off the page, which `page_frame` ignores.

Mark schemes go through `pearson_maths_scheme.py`: each question's table
("Question | Scheme | Marks | AOs", or "Qu 1", or "Question 10 (i)") with its
labels in the Question column, closed by "(8 marks)", then its notes. A part's
scheme is its rows and its own notes section ("(a)(i)", "1b"), or all the
question's notes when they have no sections. A row running onto the next page
resumes under the repeated header; notes printed between parts end where the
table's next label appears.

Topics are ElevateU's codes for the leaves of the 9MA0 outline (P1–P10 pure,
S1–S5 statistics, M1–M4 mechanics, in `edexcel_maths_topics.py`, written into
`src/lib/questionBankSpecData/a-level.json`), limited to the topics each paper
examines.

## AQA GCSE Geography (8035)

```
python3 build_aqa.py geography geog/papers.json geog/parts.json
QP_FRAME=1 PAPERS=geog/papers.json python3 render_crops.py geog/parts.json geog/img qbank/aqa-gcse-geography
python3 upload_crops.py geog/img qbank/aqa-gcse-geography --skip-existing
python3 export_bank.py geog/parts.json geog/papers.json qbank/aqa-gcse-geography \
  ../../src/lib/questionBankData/aqa-gcse-geography.json ../../public/question-bank/examiner
```

Papers 1 and 2 have optional questions, so no printed total covers every
question: a paper is kept when its parts add up to every "[n marks]" printed
in it and its labels are exactly the mark scheme's. An "Either … Or …" pair
(two 9-mark choices under one label) counts once. Mark schemes print a label
in two cells, "01" and "6" (`aqa_split.box_labels`).

Paper 3's Section A (questions 1–3) is filed under Issue evaluation and
Section B under Fieldwork. Where AQA publishes the pre-release resources
booklet (`insert_file`; June 2025 and November 2020), each Section A part
shows the booklet figure its lead-in names ("Study Figure 2 in the resources
booklet"). The other years' booklets are not published (copyright), and the
"inserts" of Papers 1 and 2 are only the OS map key, so they are not used.

Topics are the specification's numbers (3.1.1.1 Natural hazards …), with
ElevateU's 3.2.1a–d and 3.2.2a–d for the unnumbered key ideas of Urban issues
and The changing economic world (`aqa_geography_topics.py`). A part filed only
under a skill (3.4.x) also takes its question's topic.

## AQA GCSE History (8145)

```
python3 build_aqa.py history hist/papers.json hist/parts.json
QP_FRAME=1 PAPERS=hist/papers.json python3 render_crops.py hist/parts.json hist/img qbank/aqa-gcse-history
python3 upload_crops.py hist/img qbank/aqa-gcse-history --skip-existing
python3 export_bank.py hist/parts.json hist/papers.json qbank/aqa-gcse-history \
  ../../src/lib/questionBankData/aqa-gcse-history.json ../../public/question-bank/examiner
```

Each option is a paper of its own (8145/1AA … 8145/2BD). Printed totals of 44
count 4 marks for spelling, punctuation and grammar that no question shows as
its own, so a paper is kept when its questions make 40 (`spag` in `BANKS`).
Mark schemes print a question's label in two cells, "0" and "1"
(`aqa_split.box_labels`).

Every paper has its Sources or Interpretations booklet (`insert_file`): AQA's
own where the archive lists it, else Plumi's clean copy (the June 2025 2BA and
1BB papers, and the 2015 specimen booklets, which AQA does not publish). A
question shows the booklet page holding each source it names ("Study Sources B
and C"). Some booklets say a source "cannot be reproduced" for copyright; AQA
prints a summary in its place, and those questions stay in the bank.

Topics are each option's specification parts (1AA.1 …), with terms drawn from
the part's own content and the years it covers (`aqa_history_topics.py`). A
question is filed only under its own option, and a British depth study's
question 04 is its historic environment (part four).

## AQA GCSE English Language (8700)

```
python3 build_aqa.py english-language englang/papers.json englang/parts.json
```

(then render, upload and export as above, with `qbank/aqa-gcse-english-language`.)

Each question assesses one skill, so its paper and number file it (1.1.2 is
Paper 1 question 2, language analysis; `aqa_english_language_topics.py`). The
mark scheme runs each question on over pages from its bold "0 1"
(`aqa_split.split_scheme_flow`). Reading questions show the insert's source
pages, a source that runs on over pages included (`BOOKLET_RUNS`).

AQA did not reproduce some Paper 1 sources (June 2022, November 2022, November
2023, November 2025) or the November 2025 Paper 2 Source A, for copyright: the
reading questions on them are left out (`WITHHELD`) and the writing tasks
kept. The 2026 specimen Paper 1 has no published insert; its source is the
June 2023 insert's (the same extract, line for line).

## AQA GCSE English Literature (8702)

```
python3 build_aqa.py english-literature englit/papers.json englit/parts.json
```

(then render, upload and export as above, with `qbank/aqa-gcse-english-literature`.)

Every question is optional, so a paper is kept when its questions add up to
every "[n marks]" it prints (AO4's 4 marks included) and match the mark
scheme's "Question 7" headings (`aqa_split.HEADED_LABEL`). Each question's
scheme is its own indicative content page; the shared level descriptors are
not repeated. A question is filed under the set text it names (its title is a
heading above the question), and the last question's two parts under Unseen
poetry. The 2021 and 2022 papers were adapted (1M, 1N, 1P and a Paper 2 of
Shakespeare and unseen poetry); `topic_limits` reads a paper's sections from
its code and sitting.

## AQA GCSE French (8658)

```
python3 build_aqa.py french french/papers.json french/parts.json
python3 upload_crops.py french/audio qbank/aqa-gcse-french/audio --skip-existing
```

(then render, upload and export as above, with `qbank/aqa-gcse-french`.)

The bank is the 8658 specification's Listening, Reading and Writing papers,
Foundation and Higher (Speaking is not a written paper). AQA's archive now
lists only the 8652 specification, so the 2020, 2021, 2024 and 2025 papers
are Plumi's copies: byte-identical to AQA's own files wherever AQA still
serves one (2022 and 2023, which link to AQA).

Each Listening question plays its recording on its card: AQA's audio, cut
per question with the exam's own tones, from Plumi (`audio` in papers.json,
question to file, uploaded under the prefix's `audio/`). AQA prints a set's
heading and scenario ("A charity / You watch a documentary…") above its first
question's number, so every question of the set shows them (`lead_stems`),
less the first's "Answer both parts of question 4".

Writing papers offer a choice of tasks: a paper is kept when one task from
each choice, with the compulsory questions, makes the printed total
(`optional: "over"`), and each question's scheme is its "Question 02"
guidance in Part 2 of the mark scheme (one scheme for both of a choice's
tasks). Topics are the specification's themes (`aqa_french_topics.py`), from
the words of the question, its set's heading and its mark scheme; the Higher
writing tasks print their theme, which decides it.

## GCSE Chemistry: Edexcel (1CH0), OCR A (J248), OCR B (J258), WJEC (3410)

```
python3 build_edexcel_gcse_chemistry.py chem/edexcel-papers.json chem/edexcel-parts.json
python3 build_ocr_gcse_biology.py chem/ocr-a-papers.json chem/ocr-a-parts.json ocr_gcse_chemistry_topics
python3 build_ocr_gcse_biology.py chem/ocr-b-papers.json chem/ocr-b-parts.json ocr_gcse_chemistry_b_topics
python3 build_wjec_gcse_chemistry.py chem/wjec-papers.json chem/wjec-parts.json
```

(then render, upload and export as above, with `qbank/edexcel-gcse-chemistry`
(`QP_FRAME=1`, `"board": "pearson"`), `qbank/ocr-gcse-chemistry-a`,
`qbank/ocr-gcse-chemistry-b` and `qbank/wjec-gcse-chemistry`.)

Every board's GCSE Chemistry covers the same subject content, so the topic
modules (`edexcel_gcse_chemistry_topics.py`, `ocr_gcse_chemistry_topics.py`,
`ocr_gcse_chemistry_b_topics.py`, `wjec_gcse_chemistry_topics.py`) file a
question by the words of the AQA 8462 statements each section covers
(`gcse_chemistry_terms.terms`), plus words of their own. Edexcel's sections
are ElevateU's own division of its nine topics; OCR's and WJEC's are the
specifications' own.

Left out: the Edexcel 1F June 2019 paper, a scan whose OCR text is too poor
to split (it stays on the past papers page); OCR's one-page erratum and
"post exam correction" notices, which are not papers. WJEC papers before 2023
carry the old 3411/3412 file names; they are filed under 3410U10/UA0 (Unit 1)
and 3410U20/UB0 (Unit 2), and the 2022 contingency papers under 3410U40/UD0.

## Answer boxes and Foundation/Higher repeats

The question bank lets students answer on the paper. Two things make that work:

- **Answer boxes** (`bx` on each exported part): run `answer_boxes.py` on a bank's
  export with its crop folder after rendering, for example
  `python3 answer_boxes.py ../../src/lib/questionBankData/aqa-gcse-chemistry.json <imgdir>`.
  It finds empty square outlines (AQA tick boxes, Edexcel's option boxes, OCR's
  "Your answer" box) and skips table cells, grids and numbered tiles. A part with one
  box per option of its multiple-choice key is answered on the paper by its boxes; a
  part with a single box takes a typed letter; any other box is a tick box.
- **Repeats** are found when the bank loads (`findTierTwins` in
  `src/lib/questionBankIndexed.ts`): a Foundation and a Higher part in the same sitting
  with the same wording and marks. Wording under 20 characters also needs matching crop
  and mark-scheme sizes. No export step is needed.

## PDF source locators and quality checks

New exports retain physical one-based page locations for the question, its
context and its mark scheme (0 means unavailable). Older banks can be
recovered with python3 recover_source_pages.py --subjects biology from
exact official AQA PDFs, matching printed part number, prompt and marks.
Unmatched pages remain unknown and links open the original full PDF.

render_crops.py also records an edge-ink signal for possible cropped text or
figures, reviewed in the Admin Repair Queue. Continued pages and intentionally
cut frames may trigger this signal. It is never an automatic deletion or
proof of a faulty crop. The queue also checks duplicate references, repeated
context, suspect topic tags and missing mark-scheme crops.

### Review a correction from Admin View

The Question Bank editor (`/staff/question-bank-editor`) requires an admin account and active Admin View. Search by exact course, sitting, paper code and question reference, check the original publisher PDF, review topic/difficulty/skill tags and existing crop order, and download the server-validated correction JSON. Existing exact-question crop keys and dimensions are immutable; newly rendered images should go through the bulk crop repair workflow.

A download is **not** a publication. Indexed question banks are repository assets, so this workflow intentionally stages a correction for a normal source-control release instead of claiming a database save. Review the exported before/after and source, then run:

```sh
node --import tsx scripts/question-bank/apply-correction.ts correction.json
node --import tsx scripts/question-bank/apply-correction.ts correction.json --write
node --import tsx scripts/question-bank/check-quality.ts --route gcse/biology/aqa
```

The dry run checks the exact indexed source and current editable values. `--write` stages the validated patch in `src/lib/questionBankData/published-corrections.json` locally. Review the diff and build/test the normal preview before publication. The reader applies a released correction only while its source and before snapshot still match the indexed question; stale patches fail closed. Do not add arbitrary remote crop URLs, invent PDF pages, or change official marks through a correction. Existing answer-box crop references must remain valid.
