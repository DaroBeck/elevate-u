# Resource coverage catalogue

Open **Admin View → Course Coverage Catalogue** at
`/staff/resource-coverage/catalogue`. The Past Papers, Specifications and Other
Resources views have shared qualification, subject/code and status filters.
Other Resources also lets staff select a specific resource before filtering. CSV downloads contain all matches for the selected tab, not just the page of
cards on screen. Access to both the page and CSV requires active Admin View.

The audit covers exact public course routes, not synthetic “Other Subjects”
buckets. It uses the same source-controlled course, qualification and paper
metadata as the website. The spreadsheet export uses the same calculations:

```bash
npm run unpack:grade-data
node --import tsx scripts/export-course-coverage.ts /tmp/elevateu-coverage.json
python scripts/coverage-workbook.py /tmp/elevateu-coverage.json /tmp/elevateu-coverage.xlsx
```

- **Listed** is an inventory finding, not a complete link or publication audit.
- **Needs verification** covers source pages instead of direct specifications,
  no linked papers, and companion links whose publisher release is unconfirmed.
- **Missing on ElevateU** means a known released question is absent, a publisher
  explicitly confirmed a missing paper/document, a stored link check confirmed
  a failure, or a catalogue specification/overview entry is absent.
- Current/legacy ranges require an ordinary question-paper link. Specimens,
  samples, practice, accessibility versions and released sections/tasks are
  counted separately. A range is not consecutive coverage; old and new papers
  remain separately counted. AS records belong to the AS row, even where the
  published A Level archive allows both levels to be browsed together.
- Specification editions, syllabus exam years, and the first teaching/assessment
  dates are separate. A missing date is not inferred from an upload path.
- Staff database publications and user data are not part of this snapshot. Use
  the **Fix first** queue and Resource Inbox for recent staff reports/repairs.

Use `scripts/check-coverage-sample.ts` with a temporary JSON destination to
spot-check a short list of official links without following redirects. Pass
a completed spot-check JSON as `--checks` to include a separately labelled
tab in the workbook. Blocked, redirected or timed-out requests remain distinct
from a repeated publisher 404/410.
