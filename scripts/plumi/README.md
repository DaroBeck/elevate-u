# Importing papers from tryplumi.app

Rebuilds `src/lib/paperArchives/addons/plumi-additions.json`: every exam-board
PDF Plumi lists that the catalogue does not already have (matched by component
code, series and file type), placed on the matching ElevateU route. Run from the
repository root, with a scratch folder for the intermediate files:

```bash
W=$(mktemp -d)
python3 scripts/plumi/crawl_plumi.py $W/links.json
# temporarily drop plumiAdditions from paperCatalog's supplements first, so
# the comparison is against the board archives alone
npx tsx scripts/plumi/dump_catalogue.ts $W/catalogue.json
python3 scripts/plumi/match_plumi.py $W/links.json $W/catalogue.json $W/new.json
python3 scripts/plumi/build_addon.py $W/new.json $W/catalogue.json src/lib/paperArchives/addons/plumi-additions.json scripts/plumi/match_plumi.py
```

Then `npm run papers:mirror` copies the new files into R2 with everything else.
Courses ElevateU does not offer (STEP, TMUA, ESAT, AEA, BTEC Sport/IT) are skipped.

## Keeping the addon clean

Two follow-up passes run on the built addon:

```bash
# Plumi papers that repeat a paper already listed (same code, series and tier)
# are pointed at the existing listing's question paper, so the merge folds them
# into one entry instead of showing the paper twice.
python3 scripts/plumi/fold_duplicates.py $W/catalogue.json src/lib/paperArchives/addons/plumi-additions.json

# Files that carry a third-party site's branding (PMT, PapaCambridge, ...) are
# not clean board copies. List them as {url: [brands]} in watermarked.json, then:
python3 scripts/plumi/drop_watermarked.py src/lib/paperArchives/addons/plumi-additions.json watermarked.json removed.json
```

`drop_watermarked.py` drops a paper whose question paper is branded, and only
the branded mark scheme or report otherwise; `removed.json` lists what went so
it can be added to `docs/missing-past-papers.xlsx`.

Byte-identical files published under two URLs are listed in
`src/lib/paperArchives/same-file-aliases.json` (duplicate URL to kept URL);
`mergePaperArchives` rewrites the duplicate to the kept link before merging.

Papers dropped this way can come back from a clean source:
`src/lib/paperArchives/addons/recovered-originals.json` holds board-original
AQA and OCR files (unaltered, from freeexampapers.com) for papers whose Plumi
copy was watermarked. Each was matched to the dropped file by its text and
checked to name the same paper code and series, and to carry no third-party
branding. `npm run papers:mirror` copies them into R2 like everything else.
