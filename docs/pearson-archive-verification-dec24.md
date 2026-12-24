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

## Subsequent verified scope (overnight)

The full first pre-reform pass checked 1,600 candidates and retained 1,473 globally new official links across 42 existing GCSE/GCE archive routes. A second folder-alias dedup check reduced the earlier BTEC totals from 476 to 474 (two duplicate publisher paths). Category labels distinguish all linked assessments, marking documents, reports, specifications, schemes, and accessibility ZIPs.

Two complementary withdrawn GCSE mathematics pilot awards are now distinct: [Pearson's last-resit announcement](https://qualifications.pearson.com/en/qualifications/edexcel-gcses/gcse-changes/resits-for-legacy-qualifications.html) confirms the summer 2017 final resit for Applications of Mathematics (2AM01) and Methods in Mathematics (2MM01). Four contradictory 2017 catalogue records were withheld when their actual cover title/component could not be confirmed. The verified pack contains 46 question papers, 58 mark schemes and two original schemes of work; schemes are not mislabelled as specifications.

Pearson Generation 1 T Levels [Design, Surveying and Planning for Construction (603/5830/0)](https://qualifications.pearson.com/en/qualifications/t-levels/design-surveying-and-planning.html) and [Digital Production, Design and Development (603/5832/4)](https://qualifications.pearson.com/en/qualifications/t-levels/digital-production-design-and-development.html) are correctly separate from their successors. 52 original documents are placed on their legacy archive routes (nine globally new, 43 existing verified source links reused on the correct former-specification pages). The former construction route's final certification is August 2027; it is not presented as completely withdrawn.

Twenty-two exact additional legacy specifications were confirmed from original covers; 17 URLs are net-new and five are reused on the correct archive record. They include GCE Mathematics/Further Mathematics/Pure Mathematics modular (8371–8374 / 9371–9374), Global Development AS (8GL01), Product Design (8RM01/9RM01 and 8GR01/9GR01), GCSE Geography A/Mathematics A, IAL Mathematics and more. A deeper public-index match yields thousands of candidate documents; direct-file checks must finish before adding each.

Twenty early Edexcel International GCSE subjects (2003 series) were independently confirmed using historical exam cover codes, e.g. Mathematics 4400, English Language 4355, Science Double Award 4437. They are not mixed into later International GCSE specifications. The official publisher index identifies these as 2003-series codes; exam covers are not called specifications. The early papers and marking documents can be rediscovered against the latest archive using the same verification script. Art and Design 4310 remains unverified here, rather than claiming a confirmed qualification cover.

For continuation, run from the current checkout:
```bash
python scripts/discover-pearson-legacy-archive.py --cache-dir /tmp/pearson-legacy-next --workers 12
```
This reads only published index metadata and public issuer files, caches checked candidates, and outputs a verified-only route-keyed review JSON to the requested temporary directory. It includes the old GCSE, GCE, IGCSE and IAL cohorts, and deduplicates against the latest source tree and equivalent folder aliases. The review output must be validated and integrated explicitly with matching routes; no automatic publishing.

The earlier domestic GCE Mathematics modular units are also separated from the 2008 specification. The official 2008 specification (Issue 3, p. 10) explicitly lists 18 permitted unit codes; historical 2003–2008 papers and the discontinued unit codes 6671–6676, 6682, 6685, 6687 and 6688 are kept under a distinct earlier-modules archive group, including later resits. The issuer’s public past-paper listing and dated original examiner reports establish the older codes. The earlier papers are not asserted to match the later unit contents or the current GCE/IAL specification.
