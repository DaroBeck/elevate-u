# ElevateU grade boundaries
The OCR GCSE starter batch reads original OCR PDFs, not notional paper grades. Run `pdftotext -layout` on each PDF listed in `manifest.tsv`, saving the text with the same basename in a local input directory. Then run:

```
python scripts/grade-boundaries/import-ocr-gcse.py /path/to/extracted-text
python scripts/grade-boundaries/render-ocr-gcse.py "$PWD"
```

The renderer uses ReportLab, PyMuPDF, Carlito fonts, and the original ElevateU FSMQ design asset already checked into the repo. The importer validates overall row labels, scores, tier availability and exact codes. OCR routes with multiple options are deliberately deferred until their combinations can be modelled and verified. Add new boards and levels as distinct datasets; do not reuse rows across exam codes, options or grade scales. Do not substitute another sitting or infer an unpublished boundary.
