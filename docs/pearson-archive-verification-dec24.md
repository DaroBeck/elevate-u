# Pearson archive additions, 24 December 2026

The initial checkpoint adds **476** official original legacy BTEC document links (414 for eight named Firsts/NQF routes and 62 across thirteen existing old routes) and **294** pre-reform GCSE/GCE links across 41 existing archived subjects. These are source links, not uploaded copies. One BTEC candidate did not return a public publisher PDF, and one other was excluded because a generic secure-content tag made its status ambiguous.

The BTEC Firsts records label the *specific closed-to-new-enrolment qualification sizes*. Some still permit certification through December 2026; open sizes and current qualifications are not made withdrawn. Original qualification codes, last registration dates, certification scope and issuer pages are included.

## Verification rules

- Start from the current source tree and globally deduplicate decoded, fragment/query-free canonical URLs, including the compact Pearson prefix manifests.
- Discover documents from the publisher's public course-materials index: [Pearson course-materials listing](https://qualifications.pearson.com/en/qualifications/btec-nationals/applied-science-2016.coursematerials.html). Only its publicly published search configuration is used; no authenticated sessions.
- For each result require an explicit `gating:false`, a public original issuer PDF/ZIP path, the exact historical family, subject, edition and exam-series metadata, and the same official domain upon opening. Verify initial file bytes (`%PDF-` or ZIP signature); no public link is guessed.
- [Pearson's qualification and assessment publication policy](https://qualifications.pearson.com/content/dam/pdf/Support/policies-for-centres-learners-and-employees/qualification-assessment-publication-policy.pdf#page=4) distinguishes exam-centre restricted access and open access after 12 months. All selected dated assessment series ended no later than 2024. A residual historic silver category on a dated released file with `gating:false` does not by itself indicate a current lock. Generic secure tags, undated silver-tagged support materials, restricted redirects, shadow papers, translations and any 2026 material are excluded. No files from secure paths are requested.
- Mark schemes, examiner reports, specifications and accessibility ZIPs have explicit resource types and are not counted as timed question papers.
- For partially closed BTEC sizes, attach only resources tagged for the exact closed size, exact shared unit/sitting, or the externally assessed award unit confirmed in the official specification.
- In the older GCSE/GCE pass, build the historical route mapping from verified original specification paths in `legacy-publisher-1220-*.json`. Cross-check exact specification-code facet where present against the stored record; omit mismatches.

## Remaining work

A second public issuer index scan identified 1,600 plausible globally new pre-reform GCSE/GCE document candidates; the first 294 verified originals are already included. Continue checking the remaining candidates after loading the latest repository snapshot. Do not count a candidate until the direct issuer file and metadata both pass. The search results also cover older International GCSE and International AS/A Level; most matching exact legacy routes already have links. Do not infer that every archive subject or sitting is complete.

See `scripts/discover-pearson-legacy-archive.py` to rerun the official legacy GCSE/GCE search against a current checkout; its output is a separate verified-only candidate review file, never an automatic production publish.
