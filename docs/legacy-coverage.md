# Legacy past-paper coverage

Audit of every past-paper course in the catalogue (`src/lib/paperCatalog.ts`,
1,056 level/subject/board routes), run 16 December 2026. It covers which old
specifications each course shows, how they relate to the current course, and
what is still missing.

Regenerate the numbers by listing `getExactPastPapers` for every route in
`listCatalogueRoutes()` (past papers only; modified/accessibility copies and
specimens left out).

## Summary

| | Before this pass | After |
|---|---|---|
| Courses with any legacy papers | 139 | 179 |
| Legacy papers listed | 3,674 | 7,510 |
| Current-spec papers listed | 15,372 | 15,661 |

New in this pass:

- **AQA legacy archive** (`src/lib/paperArchives/addons/legacy-aqa-fep.json`,
  about 4,200 papers). These are archived copies of AQA's original PDFs from
  freeexampapers.com, with no added watermark, covering 2003–2018 across 40 GCSE
  and A Level courses. Every paper is tagged with the old specification it
  belongs to.
- **Current-spec gap fills** for AQA sessions the catalogue lacked (June 2017–2019, mostly
  A Level and AS History, English, Sociology, Psychology, Business, Geography
  and GCSE English, History, RS), only where the session was missing entirely.
- **Old-specification picker** on the past-papers page. Each course lists its old
  specifications with a relation:
  - *direct*: the specification this course replaced
  - *split*: one of several it replaced, e.g. Geography A and Geography B
  - *older*: an earlier generation
  - *close*: a related course, e.g. the Methods/Applications linked pair for Maths
- **FSMQ Additional Maths (OCR 6993)**: added June 2008 (QP, MS, report), June 2007
  (QP, MS) and the June 2006 examiner report.

## FSMQ

OCR FSMQ Additional Mathematics (6993) is the only FSMQ still examined.

| Session | Question paper | Mark scheme | Examiner report |
|---|---|---|---|
| 2019–2025 (current) | yes | yes | yes |
| 2015–2018 | yes | yes | 2017–2018 |
| 2014 | yes | **missing** | missing |
| 2013 | **missing** | **missing** | missing |
| 2012 | **missing** | yes | missing |
| 2009–2011 | only watermarked copies found (StudentBounty); not used | — | — |
| 2008 | yes (archived original) | yes | yes |
| 2007 | yes (archived original) | yes | — |
| 2006 | — | — | yes |

The OCR filename for the 2008 question paper on freeexampapers reads "MS"; the
file itself is the question paper (cover: 6993/01, Friday 6 June 2008).

Related but not added, because the site has no course for them:

- OCR *Foundations of Advanced Mathematics* (6989, Intermediate FSMQ),
  2003–2011: clean papers exist for 2007–2008.
- AQA's FSMQs (Foundation 6981–6983, Intermediate 6984–6988, Advanced 6990–6994),
  2006–2008.

Either could be a *close* legacy course if an FSMQ landing page is wanted.

## AQA: old specifications now listed

| Course | Current papers | Legacy papers | Legacy years | Old specifications (relation, papers) |
|---|---|---|---|---|
| a-level/accounting/aqa | 12 | 48 | 2009–2016 | Accounting (2120): direct, 48 |
| a-level/biology/aqa | 27 | 185 | 2003–2014 | Biology (2410): direct, 35; Biology A (5411/6411): older, 63; Biology B (5416/6416): older, 87 |
| a-level/business/aqa | 27 | 41 | 2009–2014 | Business Studies (2130): direct, 41 |
| a-level/chemistry/aqa | 27 | 127 | 2002–2014 | Chemistry (2420): direct, 39; Chemistry (5421/6421): older, 88 |
| a-level/computer-science/aqa | 12 | 15 | 2009–2012 | Computing (2510): direct, 15 |
| a-level/dance/aqa | 6 | 27 | 2009–2016 | Dance (2230): direct, 27 |
| a-level/drama-and-theatre/aqa | 6 | 35 | 2009–2016 | Drama and Theatre Studies (2240): direct, 35 |
| a-level/economics/aqa | 27 | 40 | 2009–2014 | Economics (2140): direct, 40 |
| a-level/english-language-and-literature/aqa | 12 | 37 | 2009–2012 | English Language and Literature A (2720): split, 22; English Language and Literature B (2725): split, 15 |
| a-level/english-language/aqa | 16 | 39 | 2009–2014 | English Language A (2700): split, 19; English Language B (2705): split, 20 |
| a-level/english-literature/aqa | 56 | 20 | 2009–2012 | English Literature A (2740): split, 6; English Literature B (2745): split, 14 |
| a-level/environmental-science/aqa | 12 | 37 | 2009–2016 | Environmental Studies (2440): direct, 37 |
| a-level/french/aqa | 12 | 76 | 2009–2016 | French (2650): direct, 76 |
| a-level/further-mathematics/aqa | 35 | 136 | 2005–2016 | Further Mathematics (6370): direct, 136 |
| a-level/geography/aqa | 14 | 59 | 2009–2016 | Geography (2030): direct, 59 |
| a-level/german/aqa | 12 | 76 | 2009–2016 | German (2660): direct, 76 |
| a-level/history/aqa | 231 | 287 | 2009–2012 | History (2040): direct, 287 |
| a-level/law/aqa | 24 | 44 | 2009–2016 | Law (2160): direct, 44 |
| a-level/mathematics/aqa | 24 | 228 | 2005–2016 | Mathematics (6360): direct, 228 |
| a-level/media-studies/aqa | 12 | 29 | 2009–2016 | Media Studies (2570): direct, 29 |
| a-level/music/aqa | 5 | 25 | 2009–2016 | Music (2270): direct, 25 |
| a-level/philosophy/aqa | 16 | 33 | 2009–2014 | Philosophy (2175): direct, 33 |
| a-level/physical-education/aqa | 12 | 19 | 2009–2016 | Physical Education (2580): direct, 19 |
| a-level/physics/aqa | 72 | 281 | 2001–2014 | Physics A (2450): split, 78; Physics B: Physics in Context (2455): split, 40; Physics A (5451/6451): older, 87; Physics B (5456/6456): older, 76 |
| a-level/politics/aqa | 17 | 26 | 2009–2016 | Government and Politics (2150): direct, 26 |
| a-level/psychology/aqa | 24 | 76 | 2009–2014 | Psychology A (2180): split, 40; Psychology B (2185): split, 36 |
| a-level/religious-studies/aqa | 48 | 220 | 2009–2016 | Religious Studies (2060): direct, 220 |
| a-level/sociology/aqa | 24 | 40 | 2009–2014 | Sociology (2190): direct, 40 |
| a-level/spanish/aqa | 12 | 72 | 2009–2016 | Spanish (2695): direct, 72 |
| gcse/biology/aqa | 29 | 136 | 2006–2016 | Biology (4401): direct, 34; Biology (4411): older, 102 |
| gcse/chemistry/aqa | 35 | 134 | 2006–2016 | Chemistry (4402): direct, 34; Chemistry (4421): older, 100 |
| gcse/combined-science/aqa | 158 | 385 | 2006–2016 | Science A (4405): split, 71; Additional Science (4408): split, 36; Science B (4500): split, 50; Science A (4461): older, 168; Additional Science (4463): older, 60 |
| gcse/computer-science/aqa | 21 | 5 | 2014–2021 | Computer Science (8520): direct, 4; Computer Science (4512): older, 1 |
| gcse/english-language/aqa | 29 | 26 | 2011–2016 | English / English Language (4700/4705): direct, 22; Level 1/2 Certificate in English Language (8705): close, 4 |
| gcse/english-literature/aqa | 22 | 38 | 2011–2014 | English Literature (4710): direct, 32; Level 1/2 Certificate in English Literature (9715): close, 6 |
| gcse/french/aqa | 42 | 40 | 2010–2014 | French (4655): direct, 40 |
| gcse/geography/aqa | 24 | 125 | 2003–2014 | Geography A (9030): split, 28; Geography B (9035): split, 42; Geography A (3031): older, 12; Geography B (3032): older, 24; Geography C (3033): older, 19 |
| gcse/german/aqa | 42 | 40 | 2010–2014 | German (4665): direct, 40 |
| gcse/history/aqa | 143 | 30 | 2010–2012 | History A: Schools History Project (4040/9140): split, 20; History B: Modern World History (4045/9145): split, 10 |
| gcse/mathematics/aqa | 96 | 291 | 2006–2016 | Mathematics (Linear) (4365): split, 34; Mathematics (Modular) (4360): split, 68; Methods in Mathematics (linked pair) (9365): close, 60; Applications of Mathematics (linked pair) (9370): close, 32; Mathematics A (4301): older, 35; Mathematics B (modular) (4306): older, 62 |
| gcse/physics/aqa | 33 | 136 | 2006–2016 | Physics (4403): direct, 34; Physics (4451): older, 102 |
| gcse/psychology/aqa | 14 | 13 | 2010–2016 | Psychology (4180): direct, 13 |
| gcse/religious-studies/aqa | 148 | 101 | 2009–2014 | Religious Studies A (4050): split, 71; Religious Studies B (4055): split, 30 |
| gcse/sociology/aqa | 14 | 19 | 2010–2016 | Sociology (4190): direct, 19 |
| gcse/spanish/aqa | 42 | 40 | 2010–2014 | Spanish (4695): direct, 40 |
| gcse/statistics/aqa | 32 | 12 | 2011–2016 | Statistics (4310): direct, 12 |

Unit papers are classified by their AQA unit code, not their folder: archive
folders often mix specifications (one GCSE History folder holds Geography
units).

## Courses with current papers but no legacy papers

Courses whose specification has changed but show nothing from before it.
Grouped by board; the main gaps to close next.

- **cambridge** (131): a-level/accounting, a-level/arabic, a-level/art-and-design, a-level/biblical-studies, a-level/biology, a-level/business, a-level/chemistry, a-level/chinese, a-level/classical-studies, a-level/computer-science, a-level/design-and-technology, a-level/digital-media-and-design, a-level/economics, a-level/english-language, a-level/english-literature, a-level/further-mathematics, a-level/geography, a-level/global-perspectives-and-research, a-level/hinduism, a-level/history, a-level/information-technology, a-level/islamic-studies, a-level/law, a-level/marine-science, a-level/mathematics, a-level/media-studies, a-level/physics, a-level/portuguese, a-level/psychology, a-level/sociology, a-level/spanish, a-level/tamil, a-level/thinking-skills, a-level/travel-and-tourism, a-level/urdu, as-level/accounting, as-level/afrikaans, as-level/arabic, as-level/art-and-design, as-level/biblical-studies, as-level/business, as-level/chinese, as-level/classical-studies, as-level/computer-science, as-level/design-and-technology, as-level/digital-media-and-design, as-level/drama, as-level/economics, as-level/english-general-paper, as-level/english-language, as-level/english-language-and-literature, as-level/english-literature, as-level/environmental-management, as-level/further-mathematics, as-level/geography, as-level/global-perspectives-and-research, as-level/hinduism, as-level/history, as-level/information-technology, as-level/islamic-studies, as-level/law, as-level/marine-science, as-level/mathematics, as-level/media-studies, as-level/music, as-level/portuguese, as-level/psychology, as-level/sociology, as-level/spanish, as-level/sport-and-physical-education, as-level/tamil, as-level/thinking-skills, as-level/travel-and-tourism, as-level/urdu, igcse/accounting, igcse/afrikaans-second-language, igcse/agriculture, igcse/arabic-first-language, igcse/arabic-foreign-language, igcse/art-and-design, igcse/bahasa-indonesia, igcse/business-studies, igcse/chinese-first-language, igcse/chinese-mandarin-foreign-language, igcse/chinese-second-language, igcse/co-ordinated-sciences, igcse/combined-double-science, igcse/computer-science, igcse/design-and-technology, igcse/drama, igcse/economics, igcse/english-as-2nd-language, igcse/english-as-an-additional-language, igcse/english-first-language, igcse/english-literature-in-english, igcse/enterprise, igcse/environmental-management, igcse/food-and-nutrition, igcse/french, igcse/french-first-language, igcse/geography, igcse/german, igcse/german-first-language, igcse/global-perspectives, igcse/hindi-as-a-second-language, igcse/history, igcse/information-and-communication-technology, igcse/isizulu-as-a-second-language, igcse/islamiyat, igcse/italian-foreign-language, igcse/latin, igcse/malay-first-language, igcse/malay-foreign-language, igcse/marine-science, igcse/mathematics-international, igcse/music, igcse/pakistan-studies, igcse/physical-education, igcse/physical-science, igcse/portuguese-first-language, igcse/religious-studies, igcse/sanskrit, igcse/sociology, igcse/spanish-first-language, igcse/spanish-foreign-language, igcse/swahili, igcse/thai-first-language, igcse/travel-and-tourism, igcse/turkish-first-language, igcse/urdu-as-a-second-language, igcse/world-literature
- **edexcel** (87): a-level/arabic, a-level/art-and-design, a-level/business, a-level/chemistry, a-level/chinese, a-level/design-and-technology, a-level/drama-and-theatre, a-level/english-language, a-level/english-language-and-literature, a-level/english-literature, a-level/french, a-level/further-mathematics, a-level/geography, a-level/german, a-level/greek, a-level/gujarati, a-level/history, a-level/history-of-art, a-level/italian, a-level/japanese, a-level/music, a-level/music-technology, a-level/persian, a-level/physical-education, a-level/politics, a-level/portuguese, a-level/psychology, a-level/religious-studies, a-level/russian, a-level/spanish, a-level/statistics, a-level/turkish, a-level/urdu, as-level/art-and-design, as-level/business, as-level/chemistry, as-level/design-and-technology, as-level/drama-and-theatre, as-level/english-language, as-level/english-language-and-literature, as-level/english-literature, as-level/french, as-level/further-mathematics, as-level/geography, as-level/german, as-level/history, as-level/mathematics, as-level/music, as-level/music-technology, as-level/physical-education, as-level/physics, as-level/politics, as-level/psychology, as-level/religious-studies, as-level/spanish, gcse/arabic, gcse/art-and-design, gcse/astronomy, gcse/business, gcse/chinese, gcse/citizenship-studies, gcse/combined-science, gcse/design-and-technology, gcse/drama, gcse/english-language, gcse/english-literature, gcse/greek, gcse/gujarati, gcse/hebrew-biblical, gcse/history, gcse/italian, gcse/japanese, gcse/music, gcse/persian, gcse/physical-education, gcse/portuguese, gcse/psychology, gcse/russian, gcse/statistics, gcse/turkish, gcse/urdu, igcse/bangla, igcse/business, igcse/computer-science, igcse/greek-as-a-first-language, igcse/islamic-studies, igcse/science-single-award
- **wjec** (72): a-level/art-and-design, a-level/biology, a-level/built-environment, a-level/business, a-level/chemistry, a-level/computer-science, a-level/design-and-technology, a-level/digital-technology, a-level/drama-and-theatre, a-level/economics, a-level/english-language, a-level/english-language-and-literature, a-level/english-literature, a-level/film-studies, a-level/french, a-level/geography, a-level/german, a-level/government-and-politics, a-level/history, a-level/law, a-level/media-studies, a-level/music, a-level/physical-education, a-level/physics, a-level/psychology, a-level/religious-studies, a-level/sociology, a-level/spanish, a-level/welsh-language, a-level/welsh-second-language, as-level/biology, as-level/built-environment, as-level/business, as-level/chemistry, as-level/computer-science, as-level/design-and-technology, as-level/digital-technology, as-level/drama-and-theatre, as-level/economics, as-level/english-language, as-level/english-language-and-literature, as-level/english-literature, as-level/film-studies, as-level/french, as-level/further-mathematics, as-level/geography, as-level/german, as-level/government-and-politics, as-level/history, as-level/law, as-level/mathematics, as-level/media-studies, as-level/music, as-level/physical-education, as-level/physics, as-level/psychology, as-level/religious-studies, as-level/sociology, as-level/spanish, as-level/welsh-language, as-level/welsh-second-language, gcse/biology, gcse/built-environment, gcse/chemistry, gcse/dance, gcse/electronics, gcse/film-studies, gcse/geology, gcse/latin, gcse/media-studies, gcse/physics, gcse/sociology
- **eduqas** (70): a-level/art-and-design, a-level/biology, a-level/business, a-level/chemistry, a-level/computer-science, a-level/design-and-technology, a-level/drama-and-theatre, a-level/economics, a-level/electronics, a-level/english-language, a-level/english-language-and-literature, a-level/english-literature, a-level/film-studies, a-level/french, a-level/geography, a-level/geology, a-level/german, a-level/law, a-level/media-studies, a-level/music, a-level/physical-education, a-level/physics, a-level/psychology, a-level/religious-studies, a-level/sociology, a-level/spanish, as-level/biology, as-level/business, as-level/chemistry, as-level/computer-science, as-level/design-and-technology, as-level/drama-and-theatre, as-level/economics, as-level/electronics, as-level/english-language, as-level/english-language-and-literature, as-level/english-literature, as-level/film-studies, as-level/french, as-level/geography, as-level/geology, as-level/german, as-level/law, as-level/media-studies, as-level/music, as-level/physical-education, as-level/physics, as-level/psychology, as-level/religious-studies, as-level/sociology, as-level/spanish, gcse/art-and-design, gcse/business, gcse/computer-science, gcse/design-and-technology, gcse/drama, gcse/electronics, gcse/english-language, gcse/english-literature, gcse/film-studies, gcse/food-preparation-and-nutrition, gcse/geology, gcse/history, gcse/latin, gcse/mathematics, gcse/media-studies, gcse/music, gcse/physical-education, gcse/religious-studies, gcse/sociology
- **ocr** (64): a-level/ancient-history, a-level/art-and-design, a-level/business, a-level/classical-civilisation, a-level/classical-greek, a-level/computer-science, a-level/design-and-technology, a-level/drama-and-theatre, a-level/economics, a-level/english-language, a-level/english-language-and-literature, a-level/english-literature, a-level/film-studies, a-level/geography, a-level/history, a-level/latin, a-level/law, a-level/media-studies, a-level/music, a-level/physical-education, a-level/psychology, a-level/religious-studies, a-level/sociology, as-level/ancient-history, as-level/art-and-design, as-level/business, as-level/classical-civilisation, as-level/classical-greek, as-level/computer-science, as-level/design-and-technology, as-level/drama-and-theatre, as-level/economics, as-level/english-language, as-level/english-language-and-literature, as-level/english-literature, as-level/film-studies, as-level/geography, as-level/history, as-level/latin, as-level/law, as-level/media-studies, as-level/music, as-level/physical-education, as-level/psychology, as-level/religious-studies, as-level/sociology, gcse/ancient-history, gcse/art-and-design, gcse/business, gcse/citizenship-studies, gcse/classical-civilisation, gcse/classical-greek, gcse/design-and-technology, gcse/drama, gcse/economics, gcse/english-language, gcse/english-literature, gcse/food-preparation-and-nutrition, gcse/latin, gcse/media-studies, gcse/music, gcse/physical-education, gcse/psychology, gcse/religious-studies
- **aqa** (45): a-level/art-and-design, a-level/bengali, a-level/design-and-technology, a-level/design-and-technology-fashion-and-textiles, a-level/hebrew-biblical, a-level/hebrew-modern, a-level/panjabi, a-level/polish, as-level/biology, as-level/business, as-level/chemistry, as-level/computer-science, as-level/economics, as-level/english-language, as-level/english-literature, as-level/french, as-level/further-mathematics, as-level/geography, as-level/german, as-level/history, as-level/mathematics, as-level/physics, as-level/psychology, as-level/religious-studies, as-level/sociology, as-level/spanish, gcse/art-and-design, gcse/bengali, gcse/business, gcse/chinese, gcse/citizenship-studies, gcse/dance, gcse/design-and-technology, gcse/drama, gcse/economics, gcse/engineering, gcse/food-preparation-and-nutrition, gcse/hebrew-modern, gcse/italian, gcse/media-studies, gcse/music, gcse/panjabi, gcse/physical-education, gcse/polish, gcse/urdu
- **edexcel-ial** (38): a-level/accounting, a-level/arabic, a-level/biology, a-level/business, a-level/chemistry, a-level/economics, a-level/english-language, a-level/english-literature, a-level/french, a-level/further-mathematics, a-level/geography, a-level/german, a-level/greek, a-level/history, a-level/information-technology, a-level/law, a-level/physics, a-level/psychology, a-level/spanish, as-level/accounting, as-level/arabic, as-level/biology, as-level/business, as-level/chemistry, as-level/economics, as-level/english-language, as-level/english-literature, as-level/french, as-level/further-mathematics, as-level/geography, as-level/german, as-level/greek, as-level/history, as-level/information-technology, as-level/mathematics, as-level/physics, as-level/psychology, as-level/spanish
- **ccea** (8): a-level/biology, a-level/chemistry, a-level/mathematics, as-level/biology, as-level/chemistry, as-level/mathematics, gcse/chemistry, gcse/english-language
- **edexcel-a** (6): a-level/biology, a-level/economics, as-level/biology, as-level/economics, gcse/geography, gcse/religious-studies
- **edexcel-b** (6): a-level/biology, a-level/economics, as-level/biology, as-level/economics, gcse/geography, gcse/religious-studies
- **ocr-b** (5): a-level/biology, as-level/biology, as-level/chemistry, gcse/geography, gcse/history
- **ocr-a** (5): as-level/chemistry, gcse/chemistry, gcse/combined-science, gcse/geography, gcse/history
- **oxfordaqa** (1): as-level/english-language
- **eduqas-a** (1): gcse/geography
- **eduqas-b** (1): gcse/geography

## Missing files

Papers listed with a question paper but no mark scheme, or the reverse. Courses
with the most:

| Course | Current QP without MS | Legacy QP without MS | MS without QP (current/legacy) |
|---|---|---|---|
| a-level/further-mathematics/ocr-b | 1 | 67 | 0/1 |
| gcse/mathematics/aqa | 0 | 50 | 0/33 |
| a-level/mathematics/ocr-a | 2 | 43 | 0/0 |
| a-level/mathematics/ocr-b | 0 | 43 | 0/0 |
| gcse/welsh-second-language/wjec | 7 | 36 | 0/0 |
| a-level/german/aqa | 0 | 37 | 0/20 |
| a-level/french/aqa | 0 | 36 | 0/20 |
| as-level/further-mathematics/ocr-b | 0 | 36 | 0/0 |
| a-level/spanish/aqa | 0 | 34 | 0/18 |
| igcse/combined-double-science/edexcel | 7 | 20 | 0/0 |
| level-3/applied-general-science/aqa | 23 | 0 | 0/0 |
| as-level/mathematics/ocr-a | 0 | 21 | 0/0 |
| as-level/mathematics/ocr-b | 0 | 20 | 0/0 |
| igcse/english-as-2nd-language/edexcel | 1 | 18 | 0/0 |
| a-level/history/wjec | 17 | 0 | 0/0 |
| gcse/combined-science/aqa | 0 | 17 | 0/7 |
| gcse/welsh-language/wjec | 11 | 6 | 0/0 |
| igcse/art-and-design/edexcel | 4 | 13 | 0/0 |
| a-level/geology/ocr | 0 | 16 | 0/0 |
| gcse/religious-studies/eduqas | 16 | 0 | 0/0 |
| igcse/geography/edexcel | 0 | 16 | 0/0 |
| as-level/history/wjec | 15 | 0 | 0/0 |
| a-level/electronics/wjec | 2 | 12 | 0/0 |
| as-level/electronics/wjec | 1 | 13 | 0/0 |
| gcse/art-and-design/aqa | 12 | 0 | 0/0 |
| igcse/biology/edexcel | 2 | 9 | 0/0 |
| igcse/english-literature-in-english/edexcel | 2 | 9 | 0/0 |
| igcse/mathematics/edexcel-a | 5 | 6 | 0/0 |
| igcse/physics/edexcel | 3 | 8 | 0/0 |
| a-level/geology/wjec | 0 | 10 | 0/0 |

Totals: 588 current and 896 legacy papers have no mark scheme;
32 current and 296 legacy entries are mark-scheme only.

## Year gaps in current specifications

Years missing inside a course's current run (2020 and 2021 ignored: no summer exams).

- a-level/art-and-design/edexcel: 2022, 2024
- a-level/art-and-design/eduqas: 2022
- a-level/art-and-design/ocr: 2022, 2023, 2024
- a-level/art-and-design/wjec: 2019, 2022
- a-level/drama-and-theatre/eduqas: 2022
- a-level/electronics/eduqas: 2023
- a-level/english-language-and-literature/eduqas: 2019
- a-level/english-language-and-literature/wjec: 2019
- a-level/english-language/aqa: 2019
- a-level/english-language/eduqas: 2019
- a-level/english-language/wjec: 2018, 2019
- a-level/english-literature/aqa: 2019
- a-level/english-literature/wjec: 2018, 2019
- a-level/geography/aqa: 2019
- a-level/history/aqa: 2019
- a-level/history/wjec: 2018, 2019
- a-level/music/eduqas: 2022
- a-level/physical-education/eduqas: 2019
- a-level/psychology/aqa: 2019
- a-level/psychology/wjec: 2019
- a-level/sociology/aqa: 2019
- a-level/sociology/eduqas: 2018, 2019
- a-level/sociology/wjec: 2018, 2019
- a-level/spanish/eduqas: 2019
- as-level/biology/ocr-b: 2023
- as-level/computer-science/ocr: 2017, 2018
- as-level/computer-science/wjec: 2017, 2018, 2019
- as-level/drama-and-theatre/wjec: 2018
- as-level/english-language-and-literature/eduqas: 2019
- as-level/english-language-and-literature/wjec: 2019
- as-level/english-language/aqa: 2019
- as-level/english-language/eduqas: 2019
- as-level/english-language/wjec: 2018, 2019
- as-level/english-literature/aqa: 2019
- as-level/english-literature/eduqas: 2019
- as-level/english-literature/wjec: 2018, 2019
- as-level/french/eduqas: 2019
- as-level/french/wjec: 2018, 2019
- as-level/geography/aqa: 2019
- as-level/history/aqa: 2019
- as-level/history/wjec: 2017
- as-level/music/eduqas: 2022
- as-level/psychology/aqa: 2019
- as-level/psychology/wjec: 2017, 2018, 2019
- as-level/religious-studies/aqa: 2019
- as-level/sociology/aqa: 2019
- as-level/sociology/eduqas: 2017, 2018, 2019, 2022
- as-level/sociology/wjec: 2018, 2019
- as-level/spanish/wjec: 2018, 2019
- gcse/art-and-design/edexcel: 2022
- gcse/art-and-design/eduqas: 2022
- gcse/art-and-design/ocr: 2022, 2023, 2024
- gcse/bengali/aqa: 2017, 2018, 2019
- gcse/biology/aqa: 2017, 2019
- gcse/business/aqa: 2017, 2018
- gcse/chemistry/aqa: 2016, 2017
- gcse/chinese/aqa: 2017, 2018, 2019
- gcse/citizenship-studies/aqa: 2017, 2018, 2019
- gcse/combined-science/aqa: 2016, 2017
- gcse/design-and-technology/aqa: 2017, 2018, 2019
- gcse/economics/aqa: 2017, 2018, 2019
- gcse/engineering/aqa: 2017, 2018, 2019
- gcse/english-language/aqa: 2019
- gcse/english-literature/aqa: 2015, 2016, 2019
- gcse/food-preparation-and-nutrition/aqa: 2017, 2018, 2019
- gcse/geography/aqa: 2016, 2017, 2019
- gcse/geography/eduqas-b: 2023
- gcse/hebrew-modern/aqa: 2017, 2018, 2019
- gcse/history/aqa: 2016, 2017, 2019
- gcse/italian/aqa: 2017, 2018, 2019
- gcse/music/aqa: 2016, 2017, 2018, 2019
- gcse/panjabi/aqa: 2017, 2018, 2019
- gcse/physical-education/aqa: 2017, 2018, 2019
- gcse/physics/aqa: 2016, 2017
- gcse/polish/aqa: 2017, 2018, 2019
- gcse/psychology/aqa: 2017, 2018, 2019
- gcse/religious-studies/aqa: 2016, 2017, 2019
- gcse/sociology/aqa: 2017, 2018, 2019
- gcse/statistics/aqa: 2017, 2018
- gcse/urdu/aqa: 2017, 2018
- …and 1 more

## Courses with no papers at all

255 routes list no past papers (mostly new or coursework-only qualifications).

## Next steps

1. Edexcel and OCR legacy archives, the same way: legacy GCSE (2012–2018) and
   A Level (2009–2017) specifications for the sciences, Maths, English,
   Geography, History, RS and languages.
2. WJEC/Eduqas and CCEA legacy, where the boards still publish them.
3. Close the mark-scheme gaps above, starting with the courses at the top of the
   table.

