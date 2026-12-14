# Official question-reference index

This is a review workflow, not a publication crawler. It never stores the exam text or PDF bytes in the repository. It writes candidate paper pair locators, question identifiers, page numbers, marks and topic codes where the publisher prints them. Review the candidates before adding them to `src/lib/questionBankData/verified-question-references.json`.

1. Export the active course catalogue with `node --import tsx scripts/question-bank/export-inventory.ts > /tmp/elevateu-question-bank-inventory.json`.
2. Run `python scripts/question-bank/index-official-pairs.py aqa edexcel` (or omit board codes for the full catalogue). This requires Poppler's `pdftotext`. Results default to `/tmp/elevateu-question-bank-pairs`. Use `QUESTION_BANK_INVENTORY` and `QUESTION_BANK_OUTPUT` to override the defaults.
3. Review same-qualification, component, year, tier, question starts, and mark-scheme anchors. Remove listening and other assessments that cannot be attempted with the published links. Never import Plumi extracts, inferred official marks, or unsupported difficulty ratings. Only add answer positions if the original question and mark scheme verify them. Unknown topic tags and option keys stay unset.
4. Keep the curated pilot separate. Test the question bank, source URLs, browser-local scores, and empty-course fallback before deployment.

A candidate count is not an indexed-course count. Failed fetches, unreadable PDFs, missing public pairs and unmatched layouts require a different verified source or manual review.
