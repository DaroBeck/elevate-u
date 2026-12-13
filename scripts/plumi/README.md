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
