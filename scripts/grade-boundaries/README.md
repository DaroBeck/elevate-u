# ElevateU grade boundaries
The OCR GCSE starter batch reads original OCR PDFs, not notional paper grades. Run `pdftotext -layout` on each PDF listed in `manifest.tsv`, saving the text with the same basename in a local input directory. Then run:

```
python scripts/grade-boundaries/import-ocr-gcse.py /path/to/extracted-text
python scripts/grade-boundaries/render-ocr-gcse.py "$PWD"
```

The renderer uses ReportLab, PyMuPDF, Carlito fonts, and the original ElevateU FSMQ design asset already checked into the repo. The importer validates overall row labels, scores, tier availability and exact codes. OCR routes with multiple options are deliberately deferred until their combinations can be modelled and verified. Add new boards and levels as distinct datasets; do not reuse rows across exam codes, options or grade scales. Do not substitute another sitting or infer an unpublished boundary.


## Multi-board summaries
New grade-boundary datasets are arrays of exact route/series pairs in `src/lib/gradeBoundaries`. Store qualification-level values only. Every published row carries its original source and sitting or explicitly labelled reference. Preserve each published mark scale, grade order, tier, qualification code and entry option; do not convert raw, scaled or uniform marks into one another.

```sh
node --import tsx scripts/audit-course-overviews.ts "$PWD" /tmp/elevateu-routes
python scripts/grade-boundaries/normalise-board-rows.py /tmp/elevateu-routes/route-audit.json /tmp/verified-gcse.json /path/to/qualification-rows.json --board wjec --board-name WJEC --allowed-host www.wjec.co.uk
python scripts/grade-boundaries/render-series.py "$PWD" /tmp/verified-gcse.json
```

The generic renderer uses the same navy background, table palette, logo, fonts, notes and clickable sources as the original summary. It separates tiers and entry options, supports paired grades and paginates longer series.

Validate the whole registry and every referenced source link inside the rendered PDFs:

```sh
python scripts/grade-boundaries/audit-series.py /tmp/elevateu-routes/route-audit.json src/lib/gradeBoundaries/*.json
```

An overall weighted mark is `scaled`, a uniform mark is `ums`, and an award framework that aggregates grade points is `points`. Use `maxMarkUnavailable` only if the publisher verified the grade thresholds but did not print the weighted maximum. Where an A* needs both a qualification total and designated A2 component UMS, explain the two requirements under Notes rather than publishing a misleading single cutoff. Fixed specification references are labelled as such, not as sittings.

Production builds run `npm run prepare:grade-boundaries` before Next.js scans static assets. The generated PDF manifest keeps the reproducible summaries out of Git while preserving their public URLs. Rendering uses the original logo, the vendored OFL-licensed Carlito fonts, and a pinned ReportLab environment. Python 3.9+ with venv support is required to build this archive. Earlier static PDFs not in the manifest are unchanged.

The self-contained release-data archive stores the exact verified JSON datasets and branding assets. Run `npm run unpack:grade-data` to restore them from the checksummed archive; installation and the production build also restore them automatically.
