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

Topic tags, difficulty and skills are ElevateU's estimates, not OCR's.
