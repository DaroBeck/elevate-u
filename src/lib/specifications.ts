import pearsonIalLegacySpecsDec22 from "./paperArchives/addons/pearson-international-legacy-specs-dec22.json";
import { currentQualificationSpecifications, isRetiredQualification } from "./currentQualifications";
import archivedAsSpecificationDownloads from "./paperArchives/archived-as-spec-downloads.json";
import { findIbNamedLanguage, officialIbSubjectList } from "./ibLanguageRoutes";
import verifiedSpecificationDownloads from "./paperArchives/direct-specification-downloads.json";
import { allQualificationAdditions } from "./qualificationAdditions";
import { slugify } from "./subjects";
import auditedSpecRepairs from "./paperArchives/spec-link-repairs.json";
import sixthFormSpecifications from "./paperArchives/asa-specifications.json";
import catalogueSpecEnrichments from "./paperArchives/catalogue-spec-enrichments.json";
import publicSpecificationAdditions from "./paperArchives/public-specifications.json";
import btecVerifiedSpecificationsDec22 from "./paperArchives/addons/btec-verified-specifications-dec22.json";
import btecPublicSpecifications from "./paperArchives/addons/btec-public-specifications-dec20.json";
import sqaLegacySpecifications from "./paperArchives/addons/scottish-cfe-legacy-specifications-dec21.json";
import sqaSpecifications from "./paperArchives/sqa-specifications.json";
// Links out to exam boards' own official specification / content overview
// PDFs — we never download or rehost these ourselves (copyright), we just
// link straight to the board's hosted copy. Keyed by "level/subject-slug/board-code".
// Populate as real, verified URLs are confirmed.
//
// An entry is either a single URL string (one spec, default label) or an
// array of labelled docs — used where a board runs two parallel versions of
// the same qualification on one page, e.g. Cambridge IGCSE's A*-G and 9-1
// graded variants (Biology 0610 vs 0970).

export type SpecDoc = { label: string; url: string };

type DocMap = Partial<Record<string, string | SpecDoc[]>>;

const specificationLinks: DocMap = {
  // AQA GCSE Biology (8461) — aqa.org.uk/subjects/biology/gcse/biology-8461/specification/specification-at-a-glance
  "gcse/biology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/510eb7c76df13be23292df4392de95eb32b0d30f.pdf",
  // Edexcel (Pearson) GCSE English Language — qualifications.pearson.com/en/qualifications/edexcel-gcses/english-language-2015.html
  "gcse/english-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/English%20Language/2015/specification-and-sample-assesment/gcse-2015-englang-spec.pdf",
  // Cambridge IGCSE French — dual A*-G (0520) and 9-1 (7156) versions.
  "igcse/french/cambridge": [
    {
      label: "Specification — 0520 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/743340-2028-2030-syllabus.pdf",
    },
    {
      label: "Specification — 7156 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/743940-2028-2030-syllabus.pdf",
    },
  ],

  // --- AQA — verified from aqa.org.uk/subjects, fetched directly from each
  // subject's official specification page (2026-07-08). No AQA Latin GCSE
  // exists, so that one's skipped.
  "gcse/chemistry/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9e1579c8cdada254bf7726b794379cf4c1a56036.pdf",
  "gcse/combined-science/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/0d8783204c71dd54f340ece220707095e49b6dea.pdf",
  "gcse/computer-science/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/28f4f0d160b28d28dce8fb3b50304bbdbd305b1d.pdf",
  "gcse/english-language/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/eb2b6cd029547c5409a8f2f31af857a159311acd.pdf",
  "gcse/english-literature/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/1d552450a822e04717de340917da5d3b91896f1a.pdf",
  // Current specs (AQA also has "outgoing" GCSE French/German specs at
  // codes 8658/8668 — using the current 8652/8662 ones instead).
  "gcse/french/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/2ecb565e388d72deda93e71cd52d2a58e75d8727.pdf",
  "gcse/geography/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/ed1c32a343b4c229af091211f31c4dc5bcd6c095.pdf",
  "gcse/german/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/3dfd1f6a05293b67b950b4b2a6dcd35262c7d25d.pdf",
  "gcse/history/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/8ce7740f340e7b7014741572fe0c0e1782e664cb.pdf",
  "gcse/mathematics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/04698c10815b90196fae18e4977d9dd8057d7892.pdf",
  "gcse/physical-education/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9ce46055100bf20ff156b70b5429f3e5d2167fca.pdf",
  "gcse/physics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/e96b2cef624c0970b0f90d9678a438580aed0f65.pdf",
  "gcse/religious-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/ab272d86486eb6b391a2c33de9072a5031e0f584.pdf",
  "gcse/statistics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/17161b3b60536edced49be3482816df83348ce41.pdf",

  // AQA publishes one combined "AS and A-level" spec for these three, so
  // the same PDF applies at both levels.
  "as-level/biology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/98cdb01fb651d63df2ab345a2547774092b43bbc.pdf",
  "a-level/biology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/98cdb01fb651d63df2ab345a2547774092b43bbc.pdf",
  "as-level/chemistry/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9bc48d822ce0f2a5b8a6ce62de590a4c06281535.pdf",
  "a-level/chemistry/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9bc48d822ce0f2a5b8a6ce62de590a4c06281535.pdf",
  "as-level/physics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/c84fb691cf808ff97ba17ffce6f458f837016dc9.pdf",
  "a-level/physics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/c84fb691cf808ff97ba17ffce6f458f837016dc9.pdf",

  // AQA's Mathematics/Further Mathematics specs are published as A-level-only
  // documents (no separate "AS and A-level" combined doc found) — only
  // adding the a-level entry until an AS-specific one is confirmed.
  "a-level/mathematics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/746cb551bd31654dd1297ad272acd3605010a543.pdf",
  "a-level/further-mathematics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/b278377bc36beb9b2e64aea1b373db2605751a15.pdf",

  // --- AQA round 2 — subjects from the full (non-curated) subject lists.
  "gcse/business/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/85a13a92ddf27ffd158bcc1e1be853fb9076a629.pdf",
  "as-level/business/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/48dab3a84bc6cce76b4483b77516ab3a3edf3c77.pdf",
  "a-level/business/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/48dab3a84bc6cce76b4483b77516ab3a3edf3c77.pdf",

  // "Art, craft and design" variant used as the general Art and Design spec
  // (AQA also has 5 other Art & Design variants — Fine Art, Graphic
  // Communication, Textile Design, 3D Design, Photography — not modeled
  // separately on our site).
  "gcse/art-and-design/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/86e3fd18dc31114f8fd0bfc77260ca151ca0a421.pdf",
  "a-level/art-and-design/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/80577b7e4e6f566866e5ac421ce9cf8f9b444dff.pdf",

  // "Product Design" variant used as the general Design and Technology spec
  // (AQA also has a separate D&T: 7562 variant not modeled here).
  "gcse/design-and-technology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/db64d96d05315e9adcaff43690b58b17be11b5e3.pdf",
  "a-level/design-and-technology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/04bdff216c2025e10cdce371578ac885ad55fff7.pdf",

  "gcse/sociology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9ef1423db0e395700171653eb0f0a38b1ca7ab22.pdf",
  "as-level/sociology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/2dd8b4693a21360d91b21ea4ab9180ab9b6a2c34.pdf",
  "a-level/sociology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/2dd8b4693a21360d91b21ea4ab9180ab9b6a2c34.pdf",

  "gcse/psychology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/a1264fbdd0f9ec6d8d1c4d2c0008d32e83fd3f8b.pdf",
  "as-level/psychology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/661250c1cb8bd3586f93ddb48c89a3218a3913ca.pdf",
  "a-level/psychology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/661250c1cb8bd3586f93ddb48c89a3218a3913ca.pdf",

  "gcse/media-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/7a9beef7c40c1fe2a41066cd3a39d68b936d2bc4.pdf",
  "a-level/media-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/e71ca4ac90ef4059808c4616240d13bc04721a36.pdf",

  "gcse/music/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/05a2c1e873d7628bc41e21e2b79b71a38bd02fea.pdf",
  "a-level/music/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/afcda97beb73e3c1a510b0d57418ecee0990b458.pdf",

  // --- AQA round 3 — from the user-supplied full qualification-code list.
  "a-level/accounting/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/e75c1b2508755f2f97d30f1533644ac675aad8f9.pdf",
  "gcse/chinese/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/3562342c4c031787b276e5949de34ae611a95c4d.pdf",
  "gcse/citizenship-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/5c5ca86f585715a081ef61014bf6caf2303ea222.pdf",
  // "AS and A-level Computer Science" — one combined doc for both levels.
  "as-level/computer-science/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/f166bc32cf15f0544176053d76db4544891e8399.pdf",
  "a-level/computer-science/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/f166bc32cf15f0544176053d76db4544891e8399.pdf",
  "gcse/dance/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/d4b3594ec07c0496b08958e5f2acc5c84fcd8dfe.pdf",
  "gcse/drama/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/7763fdb4126579c0b9974a99a2f2b3b1a126f5bc.pdf",
  "a-level/drama-and-theatre/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/b02cdf376c5c8f762d00d57c84eebbc1cad5c370.pdf",
  // "AS and A-level Economics" — one combined doc for both levels.
  "as-level/economics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/69c95a7fa0c7e68538e8d8f2c6a584f305a9b633.pdf",
  "a-level/economics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/69c95a7fa0c7e68538e8d8f2c6a584f305a9b633.pdf",
  // "AS and A-level English Language" — one combined doc for both levels.
  "as-level/english-language/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/886f7485ca79ba97293cf690d46c6c296aabf3f2.pdf",
  "a-level/english-language/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/886f7485ca79ba97293cf690d46c6c296aabf3f2.pdf",
  // "AS and A-level English Literature A" — one combined doc for both levels.
  "as-level/english-literature/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/24ff41cf3bd007017d65d90658b4a314af38cb9b.pdf",
  "a-level/english-literature/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/24ff41cf3bd007017d65d90658b4a314af38cb9b.pdf",
  "a-level/english-language-and-literature/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/2ad85163140ef416f7c33e27b2cabb2ac9ea392a.pdf",
  "a-level/environmental-science/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9ea22c0f93a59e795b3f99c3459b7522e281d647.pdf",
  "gcse/food-preparation-and-nutrition/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/a4c15e7bbb429c2ed8b5964d97f01ad22cdb61a3.pdf",
  "as-level/french/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/df92fe0dc70a9d6330d186516a5e2091111f26b2.pdf",
  "a-level/french/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/985b96e4ed0fb49472a29fa3185e03bd5278dea6.pdf",
  "as-level/geography/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/78f8608c0138374c6948bfb0cff2d2cbed0a9c98.pdf",
  "a-level/geography/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/f106b757b19b55b70ba3c9db7746cdf7381470c5.pdf",
  "as-level/german/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/a7e3bf8df0610eb1613c1d416bbefb126cc589e4.pdf",
  "a-level/german/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/57d751e331344da7d6b8e655406b32b775754510.pdf",
  "a-level/hebrew-biblical/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/51f9a31eea286103bee554149ede5f16a4145ec1.pdf",
  "gcse/hebrew-modern/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/6edb3c7b91a790f679f11f35f2a63022c3c7bf2d.pdf",
  "as-level/history/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/c80df52f7038dd064fe49dbf33749de0716a3224.pdf",
  "a-level/history/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/2c896bdee6a0bd2c11452368cac03109175832d3.pdf",
  "gcse/italian/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/68b659972663182086ff0a66773116c76a5ec6a7.pdf",
  "a-level/law/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/543e9f2bd397a5e918290f9ae265a559285cbbca.pdf",
  "as-level/mathematics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/181812441c14d98f5dbaf77a8431308d89573ff2.pdf",
  "as-level/further-mathematics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/47bba99571e204f131af42e27035303704f852d4.pdf",
  // Level 2 Further Maths — the AQA entry in the header's OTHER > Level 2 flyout.
  "level-2/further-maths/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/8d9f2cf8d59a544142d1f4597ac83d58570f4973.pdf",
  "gcse/panjabi/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/a0ad201bbeed4ee63dd22af656209be9b4e7edc0.pdf",
  "a-level/physical-education/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/3ce755833757d8a9a172d6050e7c8cf54e6a6467.pdf",
  "gcse/polish/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9b119a2a70c844b834a823a2b6a040c451deeb82.pdf",
  "a-level/politics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/561cbbf488ea93ca4ca864debad8c50c2bf25fee.pdf",
  "as-level/religious-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/88a460bbe7e2ed5f39905a4f14da222233e441d0.pdf",
  "a-level/religious-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/135045b40a690b62c224b3193dd43fdd1c629f63.pdf",
  "gcse/spanish/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/6214ce31f0fb10cda99ccad8904bee9335ccff07.pdf",
  "as-level/spanish/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/ddb3c1b5aac6ae9485cd6ab6e3573e9b1d86a78f.pdf",
  "a-level/spanish/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/c1b8eaf58a50021be17cfb03aabf28dcb808cc41.pdf",

  // AQA publishes ONE combined "AS and A-level" spec per subject, so these AS
  // pages point to the same PDF as the A-level page (AQA still offers AS in
  // all its A-level subjects).
  "as-level/accounting/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/e75c1b2508755f2f97d30f1533644ac675aad8f9.pdf",
  "as-level/art-and-design/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/80577b7e4e6f566866e5ac421ce9cf8f9b444dff.pdf",
  "as-level/bengali/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/8a6fa6bcab96b3f28e710c2545f7eec30bb6b4f1.pdf",
  "as-level/design-and-technology/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/04bdff216c2025e10cdce371578ac885ad55fff7.pdf",
  "as-level/design-and-technology-fashion-and-textiles/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/120b5f69ad2cb04972997d11efd03b71644f91bd.pdf",
  "as-level/drama-and-theatre/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/b02cdf376c5c8f762d00d57c84eebbc1cad5c370.pdf",
  "as-level/english-language-and-literature/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/2ad85163140ef416f7c33e27b2cabb2ac9ea392a.pdf",
  "as-level/environmental-science/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/9ea22c0f93a59e795b3f99c3459b7522e281d647.pdf",
  "as-level/hebrew-biblical/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/51f9a31eea286103bee554149ede5f16a4145ec1.pdf",
  "as-level/law/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/543e9f2bd397a5e918290f9ae265a559285cbbca.pdf",
  "as-level/media-studies/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/e71ca4ac90ef4059808c4616240d13bc04721a36.pdf",
  "as-level/music/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/afcda97beb73e3c1a510b0d57418ecee0990b458.pdf",
  "as-level/philosophy/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/3d307233465b4b1c00462d3dd2a434995c537261.pdf",
  "as-level/physical-education/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/3ce755833757d8a9a172d6050e7c8cf54e6a6467.pdf",
  "as-level/politics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/561cbbf488ea93ca4ca864debad8c50c2bf25fee.pdf",
  "gcse/urdu/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/71c7fe0ea3672cb51fd94e8feebda3537a776563.pdf",

  // --- AQA round 4 — subjects that weren't in our lists at all before
  // (added as new pages), plus the D&T Fashion and Textiles variant.
  "gcse/bengali/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/6c95569bd00289b92ae652bbab4f00d87998e29e.pdf",
  "a-level/bengali/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/8a6fa6bcab96b3f28e710c2545f7eec30bb6b4f1.pdf",
  "gcse/engineering/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/d00a6b31a1fcb80035609741102cd8e4123b9389.pdf",
  "a-level/philosophy/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/3d307233465b4b1c00462d3dd2a434995c537261.pdf",
  "a-level/design-and-technology-fashion-and-textiles/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/120b5f69ad2cb04972997d11efd03b71644f91bd.pdf",

  // --- OCR — verified from ocr.org.uk/qualifications/by-subject, fetched
  // directly from each subject's official specification page. Where OCR
  // offers two suites for one subject, each is a separate board on our site:
  // "ocr-a" (Gateway at GCSE / spec A at AS+A Level) and "ocr-b" (Twenty
  // First Century at GCSE / Advancing Biology, Salters, Advancing Physics).
  "gcse/biology/ocr-a":
    "https://www.ocr.org.uk/Images/234594-specification-accredited-gcse-gateway-science-suite-biology-a-j247.pdf",
  "gcse/biology/ocr-b":
    "https://www.ocr.org.uk/Images/234595-specification-accredited-gcse-twenty-first-century-science-suite-biology-b-j257.pdf",
  "gcse/chemistry/ocr-a":
    "https://www.ocr.org.uk/Images/234598-specification-accredited-gcse-gateway-science-suite-chemistry-a-j248.pdf",
  "gcse/chemistry/ocr-b":
    "https://www.ocr.org.uk/Images/234599-specification-accredited-gcse-twenty-first-century-science-suite-chemistry-b-j258.pdf",
  "gcse/physics/ocr-a":
    "https://www.ocr.org.uk/Images/234600-specification-accredited-gcse-gateway-science-suite-physics-a-j249.pdf",
  "gcse/physics/ocr-b":
    "https://www.ocr.org.uk/Images/234601-specification-accredited-gcse-twenty-first-century-science-suite-physics-b-j259.pdf",
  "gcse/combined-science/ocr-a":
    "https://www.ocr.org.uk/Images/234596-specification-accredited-gcse-gateway-science-suite-combined-science-a-j250.pdf",
  "gcse/combined-science/ocr-b":
    "https://www.ocr.org.uk/Images/234597-specification-accredited-gcse-twenty-first-century-science-suite-combined-science-b-j260.pdf",
  "as-level/biology/ocr-a":
    "https://www.ocr.org.uk/Images/171693-specification-accredited-as-level-gce-biology-a-h020.pdf",
  "a-level/biology/ocr-a":
    "https://www.ocr.org.uk/Images/687834-download-a-level-specification.pdf",
  "as-level/biology/ocr-b":
    "https://www.ocr.org.uk/Images/171746-specification-accredited-as-level-biology-b-advancing-biology-h022.pdf",
  "a-level/biology/ocr-b":
    "https://www.ocr.org.uk/Images/171714-specification-accredited-a-level-biology-b-advancing-biology-h422.pdf",
  "as-level/chemistry/ocr-a":
    "https://www.ocr.org.uk/Images/171750-specification-accredited-as-level-gce-chemistry-a-h032.pdf",
  "a-level/chemistry/ocr-a":
    "https://www.ocr.org.uk/Images/171720-specification-accredited-a-level-gce-chemistry-a-h432.pdf",
  "as-level/chemistry/ocr-b":
    "https://www.ocr.org.uk/Images/171754-specification-accredited-as-level-gce-chemistry-b-salters-h033.pdf",
  "a-level/chemistry/ocr-b":
    "https://www.ocr.org.uk/Images/171723-specification-accredited-a-level-gce-chemistry-b-salters-h433.pdf",
  "as-level/physics/ocr-a":
    "https://www.ocr.org.uk/Images/171759-specification-accredited-as-level-gce-physics-a-h156.pdf",
  "a-level/physics/ocr-a":
    "https://www.ocr.org.uk/Images/171726-specification-accredited-a-level-gce-physics-a-h556.pdf",
  "as-level/physics/ocr-b":
    "https://www.ocr.org.uk/Images/171768-specification-accredited-as-level-gce-physics-b-advancing-physics-h157.pdf",
  "a-level/physics/ocr-b":
    "https://www.ocr.org.uk/Images/171729-specification-accredited-a-level-gce-physics-b-advancing-physics-h557.pdf",
  "as-level/geology/ocr":
    "https://www.ocr.org.uk/Images/322106-specification-accredited-as-level-gce-geology-h014.pdf",
  "a-level/geology/ocr":
    "https://www.ocr.org.uk/Images/322105-specification-accredited-a-level-gce-geology-h414.pdf",

  // OCR Classics suite.
  "gcse/ancient-history/ocr":
    "https://www.ocr.org.uk/Images/313533-specification-accredited-gcse-ancient-history-j198.pdf",
  "gcse/classical-civilisation/ocr":
    "https://www.ocr.org.uk/Images/315240-specification-accredited-gcse-classical-civilisation-j199.pdf",
  "gcse/classical-greek/ocr":
    "https://www.ocr.org.uk/Images/220700-specification-accredited-gcse-classical-greek-j292.pdf",
  "gcse/latin/ocr":
    "https://www.ocr.org.uk/Images/220702-specification-accredited-gcse-latin-j282.pdf",
  "as-level/ancient-history/ocr":
    "https://www.ocr.org.uk/Images/313558-specification-accredited-as-level-ancient-history-h007.pdf",
  "a-level/ancient-history/ocr":
    "https://www.ocr.org.uk/Images/313570-specification-accredited-a-level-ancient-history-h407.pdf",
  "as-level/classical-civilisation/ocr":
    "https://www.ocr.org.uk/Images/315110-specification-accredited-as-level-classical-civilisation-h008.pdf",
  "a-level/classical-civilisation/ocr":
    "https://www.ocr.org.uk/Images/315133-specification-accredited-a-level-classical-civilisation-h408.pdf",
  "as-level/classical-greek/ocr":
    "https://www.ocr.org.uk/Images/220705-specification-accredited-as-level-gce-classical-greek-h044.pdf",
  "a-level/classical-greek/ocr":
    "https://www.ocr.org.uk/Images/220709-specification-accredited-a-level-gce-classical-greek-h444.pdf",
  "as-level/latin/ocr":
    "https://www.ocr.org.uk/Images/220719-specification-accredited-as-level-gce-latin-h043.pdf",
  "a-level/latin/ocr":
    "https://www.ocr.org.uk/Images/220734-specification-accredited-a-level-gce-latin-h443.pdf",

  "gcse/business/ocr":
    "https://www.ocr.org.uk/Images/304213-specification-accredited-gcse-business-j204.pdf",
  // OCR also has a newer H436 Business spec starting 2026 — using the
  // established H031/H431 AS+A-level spec since it matches our site's
  // AS/A-level split; worth revisiting once the 2026 spec fully replaces it.
  "as-level/business/ocr":
    "https://www.ocr.org.uk/Images/170843-specification-accredited-as-level-gce-business-h031.pdf",
  "a-level/business/ocr":
    "https://www.ocr.org.uk/Images/170837-specification-accredited-a-level-gce-business-h431.pdf",

  "gcse/art-and-design/ocr":
    "https://www.ocr.org.uk/Images/220463-specification-accredited-gcse-art-and-design-j170-j176.pdf",
  "as-level/art-and-design/ocr":
    "https://www.ocr.org.uk/Images/170211-specification-accredited-as-level-gce-art-and-design-h200-h206.pdf",
  "a-level/art-and-design/ocr":
    "https://www.ocr.org.uk/Images/170210-specification-accredited-a-level-gce-art-and-design-h600-h606.pdf",
  "gcse/citizenship-studies/ocr":
    "https://www.ocr.org.uk/Images/234735-specification-accredited-gcse-citizenship-studies-j270.pdf",

  "gcse/computer-science/ocr":
    "https://www.ocr.org.uk/Images/558027-specification-gcse-computer-science-j277.pdf",
  "as-level/computer-science/ocr":
    "https://www.ocr.org.uk/Images/170845-specification-accredited-as-level-gce-computer-science-h046.pdf",
  "a-level/computer-science/ocr":
    "https://www.ocr.org.uk/Images/170844-specification-accredited-a-level-gce-computer-science-h446.pdf",

  "gcse/design-and-technology/ocr":
    "https://www.ocr.org.uk/Images/304658-specification-accredited-gcse-design-and-technology-j310.pdf",
  "as-level/design-and-technology/ocr":
    "https://www.ocr.org.uk/Images/304562-specification-accredited-as-level-gce-design-and-technology-h004-h006.pdf",
  "a-level/design-and-technology/ocr":
    "https://www.ocr.org.uk/Images/304609-specification-accredited-a-level-gce-design-and-technology-h404-h406.pdf",

  "gcse/drama/ocr":
    "https://www.ocr.org.uk/Images/242630-specification-accredited-gcse-drama-j316.pdf",
  "gcse/music/ocr":
    "https://www.ocr.org.uk/Images/219378-specification-accredited-gcse-music-j536.pdf",
  "as-level/drama-and-theatre/ocr":
    "https://www.ocr.org.uk/Images/242649-specification-accredited-as-level-gce-drama-and-theatre-h059.pdf",
  "a-level/drama-and-theatre/ocr":
    "https://www.ocr.org.uk/Images/242650-specification-accredited-a-level-gce-drama-and-theatre-h459.pdf",
  "as-level/music/ocr":
    "https://www.ocr.org.uk/Images/219391-specification-accredited-as-level-gce-music-h143.pdf",
  "a-level/music/ocr":
    "https://www.ocr.org.uk/Images/219397-specification-accredited-a-level-gce-music-h543.pdf",

  "gcse/economics/ocr":
    "https://www.ocr.org.uk/Images/306377-specification-accredited-gcse-economics-j205.pdf",
  "as-level/economics/ocr":
    "https://www.ocr.org.uk/Images/536454-specification-accredited-as-level-gce-economics-h060.pdf",
  "a-level/economics/ocr":
    "https://www.ocr.org.uk/Images/536455-specification-accredited-a-level-gce-economics-h460.pdf",

  "gcse/english-language/ocr":
    "https://www.ocr.org.uk/Images/168996-specification-accredited-gcse-english-language-j351.pdf",
  "gcse/english-literature/ocr":
    "https://www.ocr.org.uk/Images/168995-specification-accredited-gcse-english-literature-j352.pdf",
  "as-level/english-language/ocr":
    "https://www.ocr.org.uk/Images/171199-specification-accredited-as-level-gce-english-language-h070.pdf",
  "a-level/english-language/ocr":
    "https://www.ocr.org.uk/Images/171195-specification-accredited-a-level-gce-english-language-h470.pdf",
  "as-level/english-literature/ocr":
    "https://www.ocr.org.uk/Images/171201-specification-accredited-as-level-gce-level-english-literature-h072.pdf",
  "a-level/english-literature/ocr":
    "https://www.ocr.org.uk/Images/171200-specification-accredited-a-level-gce-english-literature-h472.pdf",
  "as-level/english-language-and-literature/ocr":
    "https://www.ocr.org.uk/Images/171203-specification-accredited-as-level-gce-english-language-and-literature-h074.pdf",
  "a-level/english-language-and-literature/ocr":
    "https://www.ocr.org.uk/Images/171202-specification-accredited-a-level-gce-english-language-and-literature-h474.pdf",

  // GCSE Geography and History both come in OCR A/B suites (see
  // boardVariantsForSubject in subjects.ts).
  "gcse/geography/ocr-a":
    "https://www.ocr.org.uk/Images/207306-specification-accredited-gcse-geography-a-j383.pdf",
  "gcse/geography/ocr-b":
    "https://www.ocr.org.uk/Images/737448-specification-accredited-gcse-geography-b-j384.pdf",
  "as-level/geography/ocr":
    "https://www.ocr.org.uk/Images/222975-specification-accredited-as-level-gce-geography-h081.pdf",
  "a-level/geography/ocr":
    "https://www.ocr.org.uk/Images/223012-specification-accredited-a-level-gce-geography-h481.pdf",
  "gcse/history/ocr-a":
    "https://www.ocr.org.uk/Images/207163-specification-accredited-gcse-history-a-first-teaching-2019-with-first-assessment-2021-j410.pdf",
  "gcse/history/ocr-b":
    "https://www.ocr.org.uk/Images/207164-specification-accredited-gcse-history-b-.pdf",
  "as-level/history/ocr":
    "https://www.ocr.org.uk/Images/170209-specification-accredited-as-level-gce-history-a-h105.pdf",
  "a-level/history/ocr":
    "https://www.ocr.org.uk/Images/170128-specification-accredited-a-level-gce-history-a-h505.pdf",

  // AQA GCSE Economics (8136) — the one missed in the earlier AQA sweep.
  "gcse/economics/aqa":
    "https://cdn.sanity.io/files/p28bar15/green/dd863b3c312fbc4c8d6358d3e3fa9fbc025abb64.pdf",

  // OCR Mathematics — AS/A Level come in A and B (MEI) suites (see
  // boardVariantsForSubject); GCSE has a single J560 spec.
  "gcse/mathematics/ocr":
    "https://www.ocr.org.uk/Images/168982-specification-gcse-mathematics.pdf",
  "as-level/mathematics/ocr-a":
    "https://www.ocr.org.uk/Images/308720-specification-accredited-as-level-gce-mathematics-a-h230.pdf",
  "a-level/mathematics/ocr-a":
    "https://www.ocr.org.uk/Images/308723-specification-accredited-a-level-gce-mathematics-a-h240.pdf",
  "as-level/mathematics/ocr-b":
    "https://www.ocr.org.uk/Images/308738-specification-accredited-as-level-gce-mathematics-b-mei-h630.pdf",
  "a-level/mathematics/ocr-b":
    "https://www.ocr.org.uk/Images/308740-specification-accredited-a-level-gce-mathematics-b-mei-h640.pdf",
  "as-level/further-mathematics/ocr-a":
    "https://www.ocr.org.uk/Images/308750-specification-accredited-as-level-gce-further-mathematics-a-h235.pdf",
  "a-level/further-mathematics/ocr-a":
    "https://www.ocr.org.uk/Images/308752-specification-accredited-a-level-gce-further-mathematics-a-h245.pdf",
  "as-level/further-mathematics/ocr-b":
    "https://www.ocr.org.uk/Images/308764-specification-accredited-as-level-gce-further-mathematics-b-mei-h635.pdf",
  "a-level/further-mathematics/ocr-b":
    "https://www.ocr.org.uk/Images/308768-specification-accredited-a-level-gce-further-mathematics-b-mei-h645.pdf",
  // OCR FSMQ Additional Mathematics (6993) — the Level 3 entry under OTHER.
  "level-3/additional-maths/ocr":
    "https://www.ocr.org.uk/Images/457916-specification-from-2018-.pdf",

  "as-level/law/ocr":
    "https://www.ocr.org.uk/Images/587303-specification-accredited-as-level-gce-law-h018.pdf",
  "a-level/law/ocr":
    "https://www.ocr.org.uk/Images/587304-specification-accredited-a-level-gce-law-h418.pdf",
  "gcse/media-studies/ocr":
    "https://www.ocr.org.uk/Images/687701-specification-accredited-gcse-media-studies-j200.pdf",
  "as-level/media-studies/ocr":
    "https://www.ocr.org.uk/Images/687702-specification-as-level-media-studies-h009.pdf",
  "a-level/media-studies/ocr":
    "https://www.ocr.org.uk/Images/687703-specification-accredited-a-level-gce-media-studies-h409.pdf",
  "as-level/film-studies/ocr":
    "https://www.ocr.org.uk/Images/316668-specification-accredited-as-level-gce-film-studies-h010.pdf",
  "a-level/film-studies/ocr":
    "https://www.ocr.org.uk/Images/316666-specification-accredited-a-level-gce-film-studies-h410.pdf",
  "gcse/food-preparation-and-nutrition/ocr":
    "https://www.ocr.org.uk/Images/234806-specification-accredited-gcse-food-preparation-and-nutrition-j309.pdf",
  "gcse/physical-education/ocr":
    "https://www.ocr.org.uk/Images/234822-specification-accredited-gcse-physical-education-j587.pdf",
  "as-level/physical-education/ocr":
    "https://www.ocr.org.uk/Images/234832-specification-accredited-as-level-gce-physical-education-h155.pdf",
  "a-level/physical-education/ocr":
    "https://www.ocr.org.uk/Images/234833-specification-accredited-a-level-gce-physical-education-h555.pdf",
  "gcse/psychology/ocr":
    "https://www.ocr.org.uk/Images/309306-specification-accredited-gcse-psychology-j203.pdf",
  "as-level/psychology/ocr":
    "https://www.ocr.org.uk/Images/171773-specification-accredited-as-level-gce-psychology-h167.pdf",
  "a-level/psychology/ocr":
    "https://www.ocr.org.uk/Images/171732-specification-accredited-a-level-gce-psychology-h567.pdf",
  "gcse/religious-studies/ocr":
    "https://www.ocr.org.uk/Images/240547-specification-accredited-gcse-religious-studies-j625.pdf",
  "as-level/religious-studies/ocr":
    "https://www.ocr.org.uk/Images/242912-specification-accredited-as-level-gce-religious-studies-h173.pdf",
  "a-level/religious-studies/ocr":
    "https://www.ocr.org.uk/Images/242913-specification-accredited-a-level-gce-religious-studies-h573.pdf",
  "as-level/sociology/ocr":
    "https://www.ocr.org.uk/Images/170213-specification-accredited-as-level-gce-sociology-h180.pdf",
  "a-level/sociology/ocr":
    "https://www.ocr.org.uk/Images/170212-specification-accredited-a-level-gce-sociology.pdf",

  // --- Cambridge O Level — verified from cambridgeinternational.org's
  // official subjects index, using the newest published syllabus cycle for
  // each subject (per site policy: always the most updated CIE syllabus).
  "o-level/accounting/cambridge":
    "https://www.cambridgeinternational.org/Images/718213-2027-2029-syllabus.pdf",
  "o-level/agriculture/cambridge":
    "https://www.cambridgeinternational.org/Images/636110-2024-2025-syllabus.pdf",
  // Arabic (3180) is being withdrawn — last assessment November 2026.
  "o-level/arabic/cambridge":
    "https://www.cambridgeinternational.org/Images/697296-2026-syllabus.pdf",
  "o-level/art-and-design/cambridge":
    "https://www.cambridgeinternational.org/Images/743332-2028-2030-syllabus.pdf",
  "o-level/bangladesh-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/744874-2028-2030-syllabus.pdf",
  "o-level/bengali/cambridge":
    "https://www.cambridgeinternational.org/Images/751143-2028-syllabus.pdf",
  "o-level/biblical-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/721451-2027-2029-syllabus.pdf",
  "o-level/biology/cambridge":
    "https://www.cambridgeinternational.org/Images/697330-2026-2028-syllabus.pdf",
  "o-level/business/cambridge":
    "https://www.cambridgeinternational.org/Images/718211-2027-2029-syllabus.pdf",
  // Business Studies (7115) runs until 2026, after which it becomes
  // Business (7081) above.
  "o-level/business-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/697338-2026-syllabus.pdf",
  "o-level/chemistry/cambridge":
    "https://www.cambridgeinternational.org/Images/697326-2026-2028-syllabus.pdf",
  "o-level/commerce/cambridge":
    "https://www.cambridgeinternational.org/Images/693604-2026-2028-syllabus.pdf",
  "o-level/computer-science/cambridge":
    "https://www.cambridgeinternational.org/Images/697287-2026-2028-syllabus.pdf",
  "o-level/economics/cambridge":
    "https://www.cambridgeinternational.org/Images/718206-2027-2029-syllabus.pdf",
  "o-level/english-language/cambridge":
    "https://www.cambridgeinternational.org/Images/721416-2027-2028-syllabus.pdf",
  "o-level/environmental-management/cambridge":
    "https://www.cambridgeinternational.org/Images/718208-2027-2029-syllabus.pdf",
  "o-level/fashion-and-textiles/cambridge":
    "https://www.cambridgeinternational.org/Images/694056-2026-2028-syllabus.pdf",
  "o-level/food-and-nutrition/cambridge":
    "https://www.cambridgeinternational.org/Images/697336-2026-2028-syllabus.pdf",
  "o-level/geography/cambridge":
    "https://www.cambridgeinternational.org/Images/718204-2027-2029-syllabus.pdf",
  "o-level/global-perspectives/cambridge":
    "https://www.cambridgeinternational.org/Images/744852-2028-syllabus.pdf",
  "o-level/hinduism/cambridge":
    "https://www.cambridgeinternational.org/Images/665909-2025-syllabus.pdf",
  "o-level/history/cambridge":
    "https://www.cambridgeinternational.org/Images/721455-2027-2028-syllabus.pdf",
  "o-level/islamic-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/744847-2028-syllabus.pdf",
  "o-level/islamiyat/cambridge":
    "https://www.cambridgeinternational.org/Images/744846-2028-syllabus.pdf",
  "o-level/literature-in-english/cambridge":
    "https://www.cambridgeinternational.org/Images/743325-2028-2030-syllabus.pdf",
  "o-level/additional-mathematics/cambridge":
    "https://www.cambridgeinternational.org/Images/744873-2028-2030-syllabus.pdf",
  "o-level/mathematics-syllabus-d/cambridge":
    "https://www.cambridgeinternational.org/Images/744869-2028-2030-syllabus.pdf",
  "o-level/pakistan-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/743607-2028-2030-syllabus.pdf",
  "o-level/physics/cambridge":
    "https://www.cambridgeinternational.org/Images/697324-2026-2028-syllabus.pdf",
  "o-level/combined-science/cambridge":
    "https://www.cambridgeinternational.org/Images/697332-2026-2028-syllabus.pdf",
  "o-level/sinhala/cambridge":
    "https://www.cambridgeinternational.org/Images/744860-2028-syllabus.pdf",
  "o-level/sociology/cambridge":
    "https://www.cambridgeinternational.org/Images/744857-2028-2030-syllabus.pdf",
  // Statistics (4040) is being withdrawn — last series November 2027;
  // replaced by Cambridge IGCSE Statistics (0479).
  "o-level/statistics/cambridge":
    "https://www.cambridgeinternational.org/Images/664481-2025-2027-syllabus.pdf",
  "o-level/tamil/cambridge":
    "https://www.cambridgeinternational.org/Images/744862-2028-syllabus.pdf",
  // Travel & Tourism (7096) was withdrawn for international centres after
  // November 2025 (continues November-series-only for Brunei/Mauritius);
  // consider removing once fully retired.
  "o-level/travel-and-tourism/cambridge":
    "https://www.cambridgeinternational.org/Images/634463-2024-2025-syllabus.pdf",
  "o-level/urdu-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744864-2028-2029-syllabus.pdf",
  "o-level/urdu-second-language/cambridge":
    "https://www.cambridgeinternational.org/Images/721465-2027-2029-syllabus.pdf",

  // --- Edexcel (Pearson) — found via targeted search of
  // qualifications.pearson.com (their hub pages are JS-rendered and
  // unfetchable, but the spec PDFs are directly indexed).
  "gcse/biology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Science/2016/Specification/gcse-biology-spec.pdf",
  "gcse/chemistry/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Science/2016/Specification/gcse-chemistry-spec.pdf",
  "gcse/physics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Science/2016/Specification/gcse-physics-spec.pdf",
  "gcse/combined-science/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Science/2016/Specification/gcse-combinedscience-spec.pdf",
  "gcse/astronomy/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Astronomy/2017/Specification%20and%20sample%20assessments/gcse-astronomy-specification.pdf",
  // Edexcel runs Biology A (Salters-Nuffield) and Biology B as separate
  // suites at AS/A Level (see boardVariantsForSubject).
  "as-level/biology/edexcel-a":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/biology-a/2015/specification-and-sample-assessment-materials/9781446930908_GCE2015_AS_BioA_spec.pdf",
  "a-level/biology/edexcel-a":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/biology-a/2015/specification-and-sample-assessment-materials/9781446930885-gce2015-a-bioa-spec.pdf",
  "a-level/biology/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/biology-b/2015/specification-and-sample-assessment-materials/9781446930892-gce2015-a-biob-spec.pdf",
  "as-level/biology/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/biology-b/2015/specification-and-sample-assessment-materials/9781446930915_GCE2015_AS_BioB_spec.pdf",
  "as-level/chemistry/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Chemistry/2015/Specification%20and%20sample%20assessments/as-chemistry-2015-specification.pdf",
  "a-level/chemistry/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Chemistry/2015/Specification%20and%20sample%20assessments/a-level-chemistry-2015-specification.pdf",
  "as-level/physics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Physics/2015/Specification%20and%20sample%20assessments/PearsonEdexcel-AS-Physics-Spec.pdf",
  "a-level/physics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Physics/2015/Specification%20and%20sample%20assessments/pearsonedexcel-alevel-physics-spec.pdf",
  // Edexcel International GCSE — several subjects offer a choice of Linear or
  // Modular assessment (modular is for non-UK centres); both are shown.
  "igcse/biology/edexcel": [
    {
      label: "Linear Specification",
      url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Biology/2017/specification-and-sample-assessments/international-gcse-biology-2017-specification1.pdf",
    },
    {
      label: "Modular Specification",
      url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Biology/2024/specification-and-sample-assessments/international-gcse-biology-modular-specification.pdf",
    },
  ],
  "igcse/chemistry/edexcel": [
    {
      label: "Linear Specification",
      url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Chemistry/2017/specification-and-sample-assessments/international-gcse-chemistry-2017-specification1.pdf",
    },
    {
      label: "Modular Specification",
      url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Chemistry/2024/specification-and-sample-assessments/international-gcse-chemistry-modular-specification.pdf",
    },
  ],

  "gcse/mathematics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/specification-and-sample-assesment/gcse-maths-2015-specification.pdf",
  "gcse/statistics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Statistics/2017/specification-and-sample-assessments/gcse-9-1-statistics-specification.pdf",
  "as-level/mathematics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Mathematics/2017/specification-and-sample-assesment/as-l3-mathematics-specification.pdf",
  "a-level/mathematics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Mathematics/2017/specification-and-sample-assesment/a-level-l3-mathematics-specification-issue4.pdf",
  "as-level/further-mathematics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Mathematics/2017/specification-and-sample-assesment/as-l3-further-mathematics-specification.pdf",
  "a-level/further-mathematics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Mathematics/2017/specification-and-sample-assesment/a-level-l3-further-mathematics-specification.pdf",

  "gcse/english-literature/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/English%20Literature/2015/specification-and-sample-assesment/9781446914359_GCSE_2015_L12_Englit.pdf",
  "as-level/english-literature/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/English%20Literature/2015/Specification%20and%20sample%20assessments/as-literature-spec.pdf",
  "a-level/english-literature/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/English%20Literature/2015/Specification%20and%20sample%20assessments/gce2015-a-level-eng-lit-spec.pdf",
  "as-level/english-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/English%20Language/2015/Specification%20and%20sample%20assessment/AS-EnglishLanguage-Spec.pdf",
  "as-level/english-language-and-literature/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/English%20Language%20and%20Literature/2015/Specification%20and%20sample%20assessments/AS-EnglishLangLit-Spec.PDF",
  "a-level/english-language-and-literature/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/English%20Language%20and%20Literature/2015/Specification%20and%20sample%20assessments/a-level-englishlanglit-spec.pdf",

  "gcse/history/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/History/2016/specification-and-sample-assessments/gcse-9-1-history-specification-issue-5.pdf",
  "a-level/history/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/History/2015/Specification%20and%20sample%20assessments/9781446914366-gce-2015-a-hist.pdf",
  // Edexcel GCSE Geography comes in A and B suites (see
  // boardVariantsForSubject).
  "gcse/geography/edexcel-a":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Geography-A/2016/specification-and-sample-assessments/gcse2016-l12-geography-a-issue4.pdf",
  "gcse/geography/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Geography-B/2016/specification-and-sample-assessments/gcse-2016-l12-geography-b-spec.pdf",
  "a-level/geography/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Geography/2016/specification-and-sample-assessments/pearson-edexcel-a-level-geography-issue-6.pdf",

  "gcse/business/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Business/2017/specification-and-sample-assessments/gcse-business-spec-2017.pdf",
  "as-level/business/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Business%20Studies/2015/specification-and-sample-assessment-materials/9781446912591_GCE2015_AS_BUS_WEB.PDF",
  "a-level/business/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Business%20Studies/2015/specification-and-sample-assessment-materials/9781446914694-gce2015-a-bus-web.pdf",
  "igcse/business/edexcel": [
    {
      label: "Linear Specification",
      url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Business/2017/specification-and-sample-assessments/international-gcse-business-2017-specification1.pdf",
    },
    {
      label: "Modular Specification",
      url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Business/2023/specification-and-sample-assessments/international-gcse-business-modular-specification.pdf",
    },
  ],
  // Edexcel Economics comes in A and B suites at AS/A Level (see
  // boardVariantsForSubject).
  "as-level/economics/edexcel-a":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Economics/2015/specification-and-sample-assessment-materials/AS_Econ_A_Spec.pdf",
  "a-level/economics/edexcel-a":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Economics/2015/specification-and-sample-assessment-materials/A_Level_Econ_A_Spec.pdf",
  "a-level/economics/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Economics/2015/specification-and-sample-assessment-materials/9781446914410_GCE2015_A_ECOB_WEB%20spec.PDF",
  "as-level/economics/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Economics/2015/specification-and-sample-assessment-materials/9781446912584_GCE2015_AS_ECOB_WEB%20spec.PDF",
  "gcse/psychology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Psychology/2017/Specification%20and%20sample%20assessments/gcse-psychology-specification.pdf",
  "as-level/psychology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Psychology/2015/specification-and-sample-assessments/AS-Specification-Psychology.pdf",
  "a-level/psychology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Psychology/2015/specification-and-sample-assessments/al-specification-psychology.pdf",

  // Edexcel GCSE Religious Studies comes in A and B suites (see
  // boardVariantsForSubject).
  "gcse/religious-studies/edexcel-a":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Religious%20Studies/2016/Specification%20and%20sample%20assessments/specification-gcse-l1-l2-religious-studies-a-issue-2.pdf",
  "gcse/religious-studies/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Religious%20Studies/2016/Specification%20and%20sample%20assessments/Specification-GCSE-L1-L2-Religious-Studies-B-June-2016-Draft-4.pdf",
  "gcse/music/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Music/2016/specification/Pearson_Edexcel_GCSE_9_to_1_in_Music_Specification_issue4.pdf",
  "a-level/music/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Music/2016/Specification%20and%20sample%20assessments/Pearson_Edexcel_Level_3_Advanced_GCE_in_Music_9MU0_specification_issue7.pdf",

  "gcse/physical-education/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Physical%20Education/2016/Specification%20and%20sample%20assessments/GCSE-physical-education-2016-specification.pdf",
  "a-level/physical-education/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Physical%20Education/2016/Specification%20and%20sample%20assessments/a-level-pe-specification.pdf",
  "gcse/computer-science/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Computer%20Science/2020/specification-and-sample-assessments/GCSE_L1_L2_Computer_Science_2020_Specification.pdf",
  "gcse/design-and-technology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/design-and-technology/2017/specification-and-sample-assessments/Pearson_Edexcel_GCSE_9_to_1_in_Design_and_Technology_Specification_issue3.pdf",
  "a-level/design-and-technology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Design%20and%20Technology%20-%20Product%20Design/2017/specification-and-sample-assessments/Pearson_Edexcel_Level_3_GCE_in_Design_and_Technology_Specification_issue2.pdf",
  "gcse/drama/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Drama/2016/Specification%20and%20sample%20assessments/GCSE2016_L12_Drama_Issue_2_Specification.pdf",
  "igcse/computer-science/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/computer-science/2017/specification-and-sample-assessments/international-gcse-in-Computer-Science-Specification.pdf",

  // Edexcel International GCSE — remaining subjects (mapped onto the shared
  // IGCSE subject slugs). Modular where offered, else the linear (2017) spec.
  "igcse/accounting/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Accounting/2017/specification-and-sample-assessments/international-gcse-accounting-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Accounting/2023/specification-and-sample-assessments/international-gcse-accounting-modular-specification.pdf" },
  ],
  "igcse/arabic-first-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Arabic/2017/specification-and-sample-assessments/international-gcse-arabic-2017-specification1.pdf",
  "igcse/art-and-design/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Art%20and%20Design/2017/specification-and-sample-assessments/international-gcse-art-and-design-2017-specification1.pdf",
  "igcse/bangla/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Bangla/2017/specification-and-sample-assessments/international-gcse-bangla-2017-specification1.pdf",
  "igcse/bangladesh-studies/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Bangladesh%20Studies/2017/specification-and-sample-assessments/international-gcse-bangladesh-studies-2017-specification1.pdf",
  "igcse/combined-double-science/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Science%20(Double%20Award)/2017/specification-and-sample-assessments/international-gcse-science-double-award-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Science%20(Double%20Award)/2024/specification-and-sample-assessments/international-gcse-science-da-modular-specification.pdf" },
  ],
  "igcse/commerce/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Commerce/2017/specification-and-sample-assessments/international-gcse-commerce-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Commerce/2023/specification-and-sample-assessments/international-gcse-commerce-modular-specification.pdf" },
  ],
  "igcse/economics/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Economics/2017/specification-and-sample-assessments/international-gcse-economics-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Economics/2023/specification-and-sample-assessments/international-gcse-in-economics-modular-specification.pdf" },
  ],
  "igcse/english-as-2nd-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/English%20as%20a%20Second%20Language/2017/specification-and-sample-assessments/international-gcse-english-as-a-second-language-2017-specification1.pdf",
  "igcse/english-first-language/edexcel": [
    { label: "Linear Specification (English Language A)", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/English%20Language%20A/2017/specification-and-sample-assessments/international-gcse-english-language-a-2017-specification1.pdf" },
    { label: "Modular Specification (English Language A)", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/English%20Language%20A/2023/specification-and-sample-assessments/international-gcse-english-language-a-modular-specification.pdf" },
  ],
  "igcse/english-literature-in-english/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/English%20Literature/2017/specification-and-sample-assessments/international-gcse-english-literature-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/English%20Literature/2023/specification-and-sample-assessments/international-gcse-english-literature-modular-specification.pdf" },
  ],
  "igcse/french/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/French/2017/specification-and-sample-assessments/international-gcse-french-2017-specification1.pdf",
  "igcse/further-pure-mathematics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Further%20Pure%20Mathematics/2017/specification-and-sample-assessments/international-gcse-further-pure-mathematics-2017-specification1.pdf",
  "igcse/geography/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Geography/2017/specification-and-sample-assessments/international-gcse-geography-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Geography/2023/specification-and-sample-assessments/international-gcse-geography-modular-specification.pdf" },
  ],
  "igcse/german/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/German/2017/specification-and-sample-assessments/international-gcse-german-2017-specification1.pdf",
  "igcse/global-perspectives/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Global%20Citizenship/2017/specification-and-sample-assessments/international-gcse-global-citizenship-2017-specification1.pdf",
  "igcse/greek-as-a-first-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Greek/2017/specification-and-sample-assessments/international-gcse-greek-2017-specification1.pdf",
  "igcse/history/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/History/2017/specification-and-sample-assessments/international-gcse-history-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/History/2023/specification-and-sample-assessments/international-gcse-history-modular-specification.pdf" },
  ],
  "igcse/human-biology/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Human%20Biology/2017/specification-and-sample-assessments/international-gcse-human-biology-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Human%20Biology/2024/specification-and-sample-assessments/international-gcse-human-biology-modular-specification.pdf" },
  ],
  "igcse/information-and-communication-technology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Information%20and%20Communication%20Technology/2017/specification-and-sample-assessments/international-gcse-ict-2017-specification1.pdf",
  "igcse/islamic-studies/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Islamic%20Studies/2017/specification-and-sample-assessments/international-gcse-islamic-studies-2017-specification1.pdf",
  // Edexcel International GCSE Maths A (4MA1) — linear + modular routes.
  "igcse/mathematics/edexcel-a": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Mathematics%20A/2016/Specification%20and%20sample%20assessments/international-gcse-in-mathematics-spec-a.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Mathematics%20A/2024/specification-and-sample-assessments/int-gcse-mathematics-spec-a-modular.pdf" },
  ],
  // Edexcel International GCSE Maths B (4MB1) — linear only.
  "igcse/mathematics/edexcel-b":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Mathematics%20B/2016/Specification%20and%20sample%20assessments/international-gcse-in-mathematics-spec-b.pdf",
  "igcse/pakistan-studies/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Pakistan%20Studies/2017/specification-and-sample-assessments/international-gcse-pakistan-studies-2017-specification1.pdf",
  "igcse/physics/edexcel": [
    { label: "Linear Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Physics/2017/specification-and-sample-assessments/international-gcse-physics-2017-specification1.pdf" },
    { label: "Modular Specification", url: "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Physics/2024/specification-and-sample-assessments/international-gcse-physics-modular-specification.pdf" },
  ],
  "igcse/religious-studies/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Religious%20Studies/2017/specification-and-sample-assessments/international-gcse-religious-studies-2017-specification1.pdf",
  "igcse/sinhala/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Sinhala/2017/specification-and-sample-assessments/international-gcse-sinhala-2017-specification1.pdf",
  "igcse/spanish-foreign-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Spanish/2017/specification-and-sample-assessments/international-gcse-spanish-2017-specification1.pdf",
  "igcse/swahili/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Swahili/2017/specification-and-sample-assessments/international-gcse-swahili-2017-specification1.pdf",
  "igcse/tamil/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Tamil/2017/specification-and-sample-assessments/international-gcse-tamil-2017-specification1.pdf",

  // Edexcel International Advanced Level (IAL) — unit-based (modular); one spec
  // covers both IAS (the AS-level page) and the full IAL (the A-level page).
  "as-level/accounting/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Accounting/2018/Specification-and-Sample-Assessment/International-A-Level-Accounting-Spec.pdf",
  "a-level/accounting/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Accounting/2018/Specification-and-Sample-Assessment/International-A-Level-Accounting-Spec.pdf",
  "as-level/arabic/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Arabic/2018/Specification-and-Sample-Assessment/International-A-Level-Arabic-Spec.pdf",
  "a-level/arabic/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Arabic/2018/Specification-and-Sample-Assessment/International-A-Level-Arabic-Spec.pdf",
  "as-level/biology/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Biology/2018/Specification-and-Sample-Assessment/International-A-Level-Biology-Spec.pdf",
  "a-level/biology/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Biology/2018/Specification-and-Sample-Assessment/International-A-Level-Biology-Spec.pdf",
  "as-level/business/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Business/2018/Specification-and-Sample-Assessment/International-A-Level-Business-Spec.pdf",
  "a-level/business/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Business/2018/Specification-and-Sample-Assessment/International-A-Level-Business-Spec.pdf",
  "as-level/chemistry/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Chemistry/2018/Specification-and-Sample-Assessment/International-A-Level-Chemistry-Spec.pdf",
  "a-level/chemistry/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Chemistry/2018/Specification-and-Sample-Assessment/International-A-Level-Chemistry-Spec.pdf",
  "as-level/economics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Economics/2018/Specification-and-Sample-Assessment/International-A-Level-Economics-spec.pdf",
  "a-level/economics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Economics/2018/Specification-and-Sample-Assessment/International-A-Level-Economics-spec.pdf",
  "as-level/english-language/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/english-language/2015/specification-and-sample-assessments/9781446954027-ial-englang-iss3.pdf",
  "a-level/english-language/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/english-language/2015/specification-and-sample-assessments/9781446954027-ial-englang-iss3.pdf",
  "as-level/english-literature/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/english-literature/2015/specification-and-sample-assessments/9781446954058-ial-englit-iss6-9-spec-240521pm.pdf",
  "a-level/english-literature/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/english-literature/2015/specification-and-sample-assessments/9781446954058-ial-englit-iss6-9-spec-240521pm.pdf",
  "as-level/french/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/French/2018/Specification-and-Sample-Assessment/International-A-Level-French-Spec.pdf",
  "a-level/french/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/French/2018/Specification-and-Sample-Assessment/International-A-Level-French-Spec.pdf",
  "as-level/further-mathematics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Further%20Mathematics/2018/Specification-and-Sample-Assessment/International-A-Level-Further-Mathematics-Spec.pdf",
  "a-level/further-mathematics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Further%20Mathematics/2018/Specification-and-Sample-Assessment/International-A-Level-Further-Mathematics-Spec.pdf",
  "as-level/geography/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Geography/2018/Specification-and-Sample-Assessment/International-A-Level-Geography-Spec.pdf",
  "a-level/geography/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Geography/2018/Specification-and-Sample-Assessment/International-A-Level-Geography-Spec.pdf",
  "as-level/german/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/German/2018/Specification-and-Sample-Assessment/International-A-Level-German-Spec.pdf",
  "a-level/german/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/German/2018/Specification-and-Sample-Assessment/International-A-Level-German-Spec.pdf",
  "as-level/greek/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Greek/2018/Specification-and-Sample-Assessment/International-A-Level-Greek-Spec.pdf",
  "a-level/greek/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Greek/2018/Specification-and-Sample-Assessment/International-A-Level-Greek-Spec.pdf",
  "as-level/history/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/History/2018/Specification-and-Sample-Assessment/International-A-Level-History-Spec.pdf",
  "a-level/history/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/History/2018/Specification-and-Sample-Assessment/International-A-Level-History-Spec.pdf",
  "as-level/information-technology/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Information%20Technology/2018/Specification-and-Sample-Assessment/International-A-Level-IT-Spec.pdf",
  "a-level/information-technology/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Information%20Technology/2018/Specification-and-Sample-Assessment/International-A-Level-IT-Spec.pdf",
  "as-level/law/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Law/2015/specification-and-sample-assessments/Pearson-Edexcel-IAL-Law-Specification.pdf",
  "a-level/law/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Law/2015/specification-and-sample-assessments/Pearson-Edexcel-IAL-Law-Specification.pdf",
  "as-level/mathematics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Mathematics/2018/Specification-and-Sample-Assessment/International-A-Level-Mathematics-Spec.pdf",
  "a-level/mathematics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Mathematics/2018/Specification-and-Sample-Assessment/International-A-Level-Mathematics-Spec.pdf",
  "as-level/physics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Physics/2018/Specification-and-Sample-Assessment/International-A-Level-Physics-Spec.pdf",
  "a-level/physics/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Physics/2018/Specification-and-Sample-Assessment/International-A-Level-Physics-Spec.pdf",
  "as-level/psychology/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Psychology/2018/Specification-and-Sample-Assessment/International-A-Level-Psychology-Spec.pdf",
  "a-level/psychology/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Psychology/2018/Specification-and-Sample-Assessment/International-A-Level-Psychology-Spec.pdf",
  "as-level/spanish/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Spanish/2018/Specification-and-Sample-Assessment/International-A-Level-Spanish-Spec.pdf",
  "a-level/spanish/edexcel-ial":
    "https://qualifications.pearson.com/content/dam/pdf/International%20Advanced%20Level/Spanish/2018/Specification-and-Sample-Assessment/International-A-Level-Spanish-Spec.pdf",
  "a-level/drama-and-theatre/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Drama-and-Theatre/2016/Specification%20and%20sample%20assessments/a-level-drama-spec.pdf",
  "gcse/citizenship-studies/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Citizenship%20Studies/2016/Specification%20and%20sample%20assessments/specification-gcse-l1-l2-in-citizenship.pdf",
  "as-level/politics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Politics/2017/Specification%20and%20sample%20assessments/AS-Politics-Specification.pdf",
  "a-level/politics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Politics/2017/Specification%20and%20sample%20assessments/9781446933602-gce2017-al-politics-issue4.pdf",

  // --- Cambridge IGCSE — most subjects run two parallel versions: the
  // international A*-G graded syllabus and a 9-1 graded (generally
  // UK-facing) syllabus. Both are listed on the page, labelled with their
  // codes. Newest syllabus cycle used for each, per site policy.
  "igcse/biology/cambridge": [
    {
      label: "Specification — 0610 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/697203-2026-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0970 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/697234-2026-2028-syllabus.pdf",
    },
  ],
  "igcse/chemistry/cambridge": [
    {
      label: "Specification — 0620 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/697205-2026-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0971 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/697236-2026-2028-syllabus.pdf",
    },
  ],
  "igcse/physics/cambridge": [
    {
      label: "Specification — 0625 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/697209-2026-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0972 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/697240-2026-2028-syllabus.pdf",
    },
  ],
  "igcse/mathematics/cambridge": [
    {
      label: "Specification — 0580 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/745681-2028-2030-syllabus.pdf",
    },
    {
      label: "Specification — 0980 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/744838-2028-2030-syllabus.pdf",
    },
  ],
  "igcse/computer-science/cambridge": [
    {
      label: "Specification — 0478 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/697167-2026-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0984 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/697248-2026-2028-syllabus.pdf",
    },
  ],
  "igcse/geography/cambridge": [
    {
      label: "Specification — 0460 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/718150-2027-2029-syllabus.pdf",
    },
    {
      label: "Specification — 0976 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/718939-2027-2029-syllabus.pdf",
    },
  ],
  "igcse/history/cambridge": [
    {
      label: "Specification — 0470 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/721327-2027-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0977 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/721357-2027-2028-syllabus.pdf",
    },
  ],
  // NOTE: at fetch time, CIE's 9-1-coded IGCSE pages (0990, 0995, 0973, etc.)
  // were returning HTTP 500 server-side. Where a subject has both an A*-G and
  // a 9-1 version, only the A*-G spec is listed for now (labelled as such);
  // the 9-1 entry should be added once those pages are reachable again.
  "igcse/english-first-language/cambridge": [
    {
      label: "Specification — 0500 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/718783-2027-2029-syllabus.pdf",
    },
  ],
  "igcse/physical-education/cambridge": [
    {
      label: "Specification — 0413 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/721298-2027-2028-syllabus.pdf",
    },
  ],
  "igcse/german/cambridge": [
    {
      label: "Specification — 0525 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/743346-2028-2030-syllabus.pdf",
    },
    {
      label: "Specification — 7159 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/743944-2028-2030-syllabus.pdf",
    },
  ],
  "igcse/co-ordinated-sciences/cambridge": [
    {
      label: "Specification — 0654 (A*–G, Double)",
      url: "https://www.cambridgeinternational.org/Images/745689-2028-2029-syllabus.pdf",
    },
  ],
  "igcse/accounting/cambridge": [
    {
      label: "Cambridge Accounting 0452 (A*–G) — syllabuses and updates",
      url: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-accounting-0452/",
    },
    {
      label: "Specification — 0985 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/718200-2027-2029-syllabus.pdf",
    },
  ],
  // Both 0450/0986 become "Business" (0264/0774) for first assessment 2027 —
  // revisit these once the renamed syllabuses are the live ones.
  "igcse/business-studies/cambridge": [
    {
      label: "Specification — 0450 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/697146-2026-syllabus.pdf",
    },
    {
      label: "Specification — 0986 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/697256-2026-syllabus.pdf",
    },
  ],
  "igcse/economics/cambridge": [
    {
      label: "Specification — 0455 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/718148-2027-2029-syllabus.pdf",
    },
    {
      label: "Specification — 0987 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/718202-2027-2029-syllabus.pdf",
    },
  ],
  "igcse/art-and-design/cambridge": [
    {
      label: "Specification — 0400 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/743279-2028-2030-syllabus.pdf",
    },
    {
      label: "Specification — 0989 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/743322-2028-2030-syllabus.pdf",
    },
  ],
  "igcse/drama/cambridge": [
    {
      label: "Specification — 0411 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/744756-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0994 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/744841-2028-syllabus.pdf",
    },
  ],
  "igcse/information-and-communication-technology/cambridge": [
    {
      label: "Specification — 0417 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/697139-2026-2028-syllabus.pdf",
    },
    {
      label: "Specification — 0983 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/697246-2026-2028-syllabus.pdf",
    },
  ],
  // These have no separate 9-1 version on CIE's list — single spec each.
  "igcse/religious-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/744791-2028-syllabus.pdf",
  "igcse/food-and-nutrition/cambridge":
    "https://www.cambridgeinternational.org/Images/697228-2026-2028-syllabus.pdf",
  "igcse/combined-double-science/cambridge":
    "https://www.cambridgeinternational.org/Images/745687-2028-2029-syllabus.pdf",
  "igcse/sociology/cambridge":
    "https://www.cambridgeinternational.org/Images/744795-2028-2030-syllabus.pdf",
  "igcse/music/cambridge":
    "https://www.cambridgeinternational.org/Images/694052-2026-2028-syllabus.pdf",
  "igcse/additional-mathematics/cambridge":
    "https://www.cambridgeinternational.org/Images/745683-2028-2030-syllabus.pdf",
  "igcse/global-perspectives/cambridge":
    "https://www.cambridgeinternational.org/Images/744776-2028-syllabus.pdf",
  "igcse/environmental-management/cambridge":
    "https://www.cambridgeinternational.org/Images/718156-2027-2029-syllabus.pdf",
  "igcse/latin/cambridge":
    "https://www.cambridgeinternational.org/Images/697172-2026-2028-syllabus.pdf",
  "igcse/islamiyat/cambridge":
    "https://www.cambridgeinternational.org/Images/744793-2028-syllabus.pdf",
  "igcse/pakistan-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/743605-2028-2030-syllabus.pdf",
  "igcse/marine-science/cambridge":
    "https://www.cambridgeinternational.org/Images/721354-2027-2029-syllabus.pdf",
  // Business — new 0264 (A*-G) / 0774 (9-1) codes, first assessment 2027,
  // superseding the old Business Studies 0450/0986.
  "igcse/business/cambridge": [
    {
      label: "Specification — 0264 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/718123-2027-2029-syllabus.pdf",
    },
    {
      label: "Specification — 0774 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/718158-2027-2029-syllabus.pdf",
    },
  ],
  "igcse/commerce/cambridge":
    "https://www.cambridgeinternational.org/Images/745979-2028-syllabus.pdf",
  "igcse/enterprise/cambridge":
    "https://www.cambridgeinternational.org/Images/744767-2028-syllabus.pdf",
  "igcse/statistics/cambridge":
    "https://www.cambridgeinternational.org/Images/744788-2028-2030-syllabus.pdf",
  "igcse/agriculture/cambridge":
    "https://www.cambridgeinternational.org/Images/721347-2027-2028-syllabus.pdf",
  // Development Studies (0453) and Japanese (0519) — CIE pages were 500ing at
  // fetch time; add links once reachable.
  "igcse/spanish-foreign-language/cambridge": [
    {
      label: "Specification — 0530 (A*–G)",
      url: "https://www.cambridgeinternational.org/Images/743350-2028-2030-syllabus.pdf",
    },
    {
      label: "Specification — 7160 (9–1)",
      url: "https://www.cambridgeinternational.org/Images/743948-2028-2030-syllabus.pdf",
    },
  ],
  "igcse/arabic-foreign-language/cambridge":
    "https://www.cambridgeinternational.org/Images/743910-2028-2030-syllabus.pdf",
  "igcse/italian-foreign-language/cambridge":
    "https://www.cambridgeinternational.org/Images/743354-2028-2030-syllabus.pdf",
  "igcse/chinese-mandarin-foreign-language/cambridge":
    "https://www.cambridgeinternational.org/Images/743359-2028-2030-syllabus.pdf",
  "igcse/travel-and-tourism/cambridge":
    "https://www.cambridgeinternational.org/Images/721329-2027-2029-syllabus.pdf",
  "igcse/world-literature/cambridge":
    "https://www.cambridgeinternational.org/Images/744009-2028-2030-syllabus.pdf",
  "igcse/arabic-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/719278-2027-2029-syllabus.pdf",
  "igcse/french-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/721371-2027-2029-syllabus.pdf",
  "igcse/german-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/721335-2027-2029-syllabus.pdf",
  "igcse/spanish-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744798-2028-2030-syllabus.pdf",
  "igcse/chinese-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744811-2028-2029-syllabus.pdf",
  // English as a Second Language (0510) and India Studies (0447) — CIE pages
  // 500'd at fetch time; add once reachable.
  "igcse/chinese-second-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744807-2028-2029-syllabus.pdf",
  "igcse/portuguese-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744803-2028-2029-syllabus.pdf",
  // Sanskrit (0499) is being withdrawn — last assessment June 2027.
  "igcse/sanskrit/cambridge":
    "https://www.cambridgeinternational.org/Images/711319-2026-2027-syllabus.pdf",
  "igcse/bahasa-indonesia/cambridge":
    "https://www.cambridgeinternational.org/Images/745676-2028-2030-syllabus.pdf",
  "igcse/turkish-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744804-2028-2029-syllabus.pdf",
  "igcse/thai-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/744821-2028-2029-syllabus.pdf",
  "igcse/afrikaans-second-language/cambridge":
    "https://www.cambridgeinternational.org/Images/745397-2028-2030-syllabus.pdf",
  "igcse/hindi-as-a-second-language/cambridge":
    "https://www.cambridgeinternational.org/Images/719328-2027-2029-syllabus.pdf",
  "igcse/malay-foreign-language/cambridge":
    "https://www.cambridgeinternational.org/Images/743358-2028-2030-syllabus.pdf",
  "igcse/urdu-as-a-second-language/cambridge":
    "https://www.cambridgeinternational.org/Images/745678-2028-2029-syllabus.pdf",
  "igcse/swahili/cambridge":
    "https://www.cambridgeinternational.org/Images/744731-2028-2030-syllabus.pdf",
  "igcse/isizulu-as-a-second-language/cambridge":
    "https://www.cambridgeinternational.org/Images/745674-2028-2029-syllabus.pdf",

  // --- Cambridge International AS & A Level — one combined syllabus per
  // subject serves BOTH levels, so the same URL is keyed under as-level and
  // a-level. Newest cycle used per subject.
  "as-level/biology/cambridge":
    "https://www.cambridgeinternational.org/Images/744622-2028-2030-syllabus.pdf",
  "a-level/biology/cambridge":
    "https://www.cambridgeinternational.org/Images/744622-2028-2030-syllabus.pdf",
  "as-level/chemistry/cambridge":
    "https://www.cambridgeinternational.org/Images/744624-2028-2030-syllabus.pdf",
  "a-level/chemistry/cambridge":
    "https://www.cambridgeinternational.org/Images/744624-2028-2030-syllabus.pdf",
  "as-level/physics/cambridge":
    "https://www.cambridgeinternational.org/Images/744626-2028-2030-syllabus.pdf",
  "a-level/physics/cambridge":
    "https://www.cambridgeinternational.org/Images/744626-2028-2030-syllabus.pdf",
  "as-level/mathematics/cambridge":
    "https://www.cambridgeinternational.org/Images/744634-2028-2030-syllabus.pdf",
  "a-level/mathematics/cambridge":
    "https://www.cambridgeinternational.org/Images/744634-2028-2030-syllabus.pdf",
  "as-level/further-mathematics/cambridge":
    "https://www.cambridgeinternational.org/Images/744603-2028-2030-syllabus.pdf",
  "a-level/further-mathematics/cambridge":
    "https://www.cambridgeinternational.org/Images/744603-2028-2030-syllabus.pdf",
  "as-level/economics/cambridge":
    "https://www.cambridgeinternational.org/Images/697423-2026-2028-syllabus.pdf",
  "a-level/economics/cambridge":
    "https://www.cambridgeinternational.org/Images/697423-2026-2028-syllabus.pdf",
  "as-level/psychology/cambridge":
    "https://www.cambridgeinternational.org/Images/744686-2028-2030-syllabus.pdf",
  "a-level/psychology/cambridge":
    "https://www.cambridgeinternational.org/Images/744686-2028-2030-syllabus.pdf",
  "as-level/sociology/cambridge":
    "https://www.cambridgeinternational.org/Images/721413-2027-2028-syllabus.pdf",
  "a-level/sociology/cambridge":
    "https://www.cambridgeinternational.org/Images/721413-2027-2028-syllabus.pdf",
  "as-level/history/cambridge":
    "https://www.cambridgeinternational.org/Images/718292-2027-2029-syllabus.pdf",
  "a-level/history/cambridge":
    "https://www.cambridgeinternational.org/Images/718292-2027-2029-syllabus.pdf",
  "as-level/geography/cambridge":
    "https://www.cambridgeinternational.org/Images/718332-2027-2029-syllabus.pdf",
  "a-level/geography/cambridge":
    "https://www.cambridgeinternational.org/Images/718332-2027-2029-syllabus.pdf",
  "as-level/business/cambridge":
    "https://www.cambridgeinternational.org/Images/697371-2026-2028-syllabus.pdf",
  "a-level/business/cambridge":
    "https://www.cambridgeinternational.org/Images/697371-2026-2028-syllabus.pdf",
  "as-level/computer-science/cambridge":
    "https://www.cambridgeinternational.org/Images/721397-2027-2029-syllabus.pdf",
  "a-level/computer-science/cambridge":
    "https://www.cambridgeinternational.org/Images/721397-2027-2029-syllabus.pdf",
  "as-level/law/cambridge":
    "https://www.cambridgeinternational.org/Images/697352-2026-2028-syllabus.pdf",
  "a-level/law/cambridge":
    "https://www.cambridgeinternational.org/Images/697352-2026-2028-syllabus.pdf",
  "as-level/english-literature/cambridge":
    "https://www.cambridgeinternational.org/Images/721410-2027-2028-syllabus.pdf",
  "a-level/english-literature/cambridge":
    "https://www.cambridgeinternational.org/Images/721410-2027-2028-syllabus.pdf",
  "as-level/english-language/cambridge":
    "https://www.cambridgeinternational.org/Images/721359-2027-2028-syllabus.pdf",
  "a-level/english-language/cambridge":
    "https://www.cambridgeinternational.org/Images/721359-2027-2028-syllabus.pdf",
  "as-level/accounting/cambridge":
    "https://www.cambridgeinternational.org/Images/697417-2026-2028-syllabus.pdf",
  "a-level/accounting/cambridge":
    "https://www.cambridgeinternational.org/Images/697417-2026-2028-syllabus.pdf",
  "as-level/art-and-design/cambridge":
    "https://www.cambridgeinternational.org/Images/744022-2028-2030-syllabus.pdf",
  "a-level/art-and-design/cambridge":
    "https://www.cambridgeinternational.org/Images/744022-2028-2030-syllabus.pdf",
  "as-level/music/cambridge":
    "https://www.cambridgeinternational.org/Images/721445-2027-2028-syllabus.pdf",
  "a-level/music/cambridge":
    "https://www.cambridgeinternational.org/Images/721445-2027-2028-syllabus.pdf",
  "as-level/media-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/743924-2028-2030-syllabus.pdf",
  "a-level/media-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/743924-2028-2030-syllabus.pdf",
  "as-level/design-and-technology/cambridge":
    "https://www.cambridgeinternational.org/Images/744633-2028-2030-syllabus.pdf",
  "a-level/design-and-technology/cambridge":
    "https://www.cambridgeinternational.org/Images/744633-2028-2030-syllabus.pdf",
  // Physical Education (9396) page 500'd at fetch time — add once reachable.
  "as-level/classical-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/744606-2028-2030-syllabus.pdf",
  "a-level/classical-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/744606-2028-2030-syllabus.pdf",
  "as-level/biblical-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/721366-2027-2029-syllabus.pdf",
  "a-level/biblical-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/721366-2027-2029-syllabus.pdf",
  "as-level/islamic-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/721377-2027-2029-syllabus.pdf",
  "a-level/islamic-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/721377-2027-2029-syllabus.pdf",
  "as-level/marine-science/cambridge":
    "https://www.cambridgeinternational.org/Images/744618-2028-2030-syllabus.pdf",
  "a-level/marine-science/cambridge":
    "https://www.cambridgeinternational.org/Images/744618-2028-2030-syllabus.pdf",
  "as-level/digital-media-and-design/cambridge":
    "https://www.cambridgeinternational.org/Images/693608-2026-2028-syllabus.pdf",
  "a-level/digital-media-and-design/cambridge":
    "https://www.cambridgeinternational.org/Images/693608-2026-2028-syllabus.pdf",
  "as-level/information-technology/cambridge":
    "https://www.cambridgeinternational.org/Images/744612-2028-2030-syllabus.pdf",
  "a-level/information-technology/cambridge":
    "https://www.cambridgeinternational.org/Images/744612-2028-2030-syllabus.pdf",
  "as-level/global-perspectives-and-research/cambridge":
    "https://www.cambridgeinternational.org/Images/697359-2026-2028-syllabus.pdf",
  "a-level/global-perspectives-and-research/cambridge":
    "https://www.cambridgeinternational.org/Images/697359-2026-2028-syllabus.pdf",
  "as-level/thinking-skills/cambridge":
    "https://www.cambridgeinternational.org/Images/743336-2028-2030-syllabus.pdf",
  "a-level/thinking-skills/cambridge":
    "https://www.cambridgeinternational.org/Images/743336-2028-2030-syllabus.pdf",
  "as-level/travel-and-tourism/cambridge":
    "https://www.cambridgeinternational.org/Images/721364-2027-2029-syllabus.pdf",
  "a-level/travel-and-tourism/cambridge":
    "https://www.cambridgeinternational.org/Images/721364-2027-2029-syllabus.pdf",
  "as-level/european-history/cambridge":
    "https://www.cambridgeinternational.org/Images/718219-2027-2029-syllabus.pdf",
  "a-level/european-history/cambridge":
    "https://www.cambridgeinternational.org/Images/718219-2027-2029-syllabus.pdf",
  // AS-only Cambridge subjects.
  "as-level/english-general-paper/cambridge":
    "https://www.cambridgeinternational.org/Images/743333-2028-2030-syllabus.pdf",
  "as-level/environmental-management/cambridge":
    "https://www.cambridgeinternational.org/Images/744593-2028-2030-syllabus.pdf",
  // Hinduism (9014) page 500'd at fetch time — add once reachable.
  // Languages — mapped to our generic subject names. CIE syllabus codes in
  // comments. PENDING (CIE pages persistently 500'd during the sweep, add
  // once reachable): Spanish 9719 (a-level/spanish), Spanish Lang & Lit 9844,
  // Urdu 9676 (as+a-level/urdu), German Lang & Lit 9897 (a-level/german),
  // Hinduism 9014, PE 9396, plus the remaining AS-only "Language" courses
  // (Afrikaans 8679, Arabic 8680, Chinese 8238, Hindi 8687, Japanese 8281,
  // Portuguese 8684, Spanish 8685/8022/8665, Tamil 8689, Urdu 8686) and the
  // A-only Tamil 9689.
  "as-level/arabic/cambridge":
    "https://www.cambridgeinternational.org/Images/744615-2028-syllabus.pdf",
  "a-level/arabic/cambridge":
    "https://www.cambridgeinternational.org/Images/744615-2028-syllabus.pdf",
  "as-level/french/cambridge":
    "https://www.cambridgeinternational.org/Images/744655-2028-2030-syllabus.pdf",
  "a-level/french/cambridge":
    "https://www.cambridgeinternational.org/Images/744655-2028-2030-syllabus.pdf",
  // Chinese Language & Literature (9868) is A Level only.
  "a-level/chinese/cambridge":
    "https://www.cambridgeinternational.org/Images/721432-2027-2029-syllabus.pdf",
  // Portuguese (9718) is A Level only.
  "a-level/portuguese/cambridge":
    "https://www.cambridgeinternational.org/Images/744650-2028-2029-syllabus.pdf",
  // German Language (8027) is AS only; German Lang & Lit (9897, A Level) page
  // was 500ing at fetch time.
  "as-level/german/cambridge":
    "https://www.cambridgeinternational.org/Images/744589-2028-2030-syllabus.pdf",
  // A Level German is Language & Literature (9897), replacing 9717.
  "a-level/german/cambridge":
    "https://www.cambridgeinternational.org/Images/664366-2025-2027-syllabus.pdf",
  // Hinduism 9014 was replaced by 9487 (AS & A Level).
  "as-level/hinduism/cambridge":
    "https://www.cambridgeinternational.org/Images/757378-2027-2028-syllabus.pdf",
  "a-level/hinduism/cambridge":
    "https://www.cambridgeinternational.org/Images/757378-2027-2028-syllabus.pdf",
  // Urdu A Level (9676), November series.
  "a-level/urdu/cambridge":
    "https://www.cambridgeinternational.org/Images/636091-2024-syllabus.pdf",
  // English Language and Literature (8695) is AS only.
  "as-level/english-language-and-literature/cambridge":
    "https://www.cambridgeinternational.org/Images/721351-2027-2028-syllabus.pdf",
  // Recovered CIE IGCSE syllabuses (the pages that previously 500'd are now
  // reachable). Setswana First (0698) and Dutch First (0503) still don't
  // surface a syllabus PDF; Psychology and Development Studies aren't current
  // CIE IGCSE subjects and were removed from the subject list.
  "igcse/mathematics-international/cambridge":
    "https://www.cambridgeinternational.org/Images/662472-2025-2027-syllabus.pdf",
  "igcse/english-literature-in-english/cambridge":
    "https://www.cambridgeinternational.org/Images/721333-2027-syllabus.pdf",
  "igcse/english-as-2nd-language/cambridge":
    "https://www.cambridgeinternational.org/Images/637160-2024-2026-syllabus.pdf",
  "igcse/design-and-technology/cambridge":
    "https://www.cambridgeinternational.org/Images/721302-2027-syllabus.pdf",
  "igcse/malay-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/664645-2025-2027-syllabus.pdf",
  "igcse/spanish-literature-in-spanish/cambridge":
    "https://www.cambridgeinternational.org/Images/663145-2025-2027-syllabus.pdf",
  "igcse/vietnamese-first-language/cambridge":
    "https://www.cambridgeinternational.org/Images/683274-2025-2027-syllabus.pdf",
  "igcse/portuguese-foreign-language/cambridge":
    "https://www.cambridgeinternational.org/Images/414367-2020-2021-syllabus.pdf",
  "igcse/dutch-foreign-language/cambridge":
    "https://www.cambridgeinternational.org/Images/89362-2014-syllabus.pdf",
  "igcse/japanese/cambridge":
    "https://www.cambridgeinternational.org/Images/722865-2027-2029-syllabus.pdf",
  "igcse/india-studies/cambridge":
    "https://www.cambridgeinternational.org/Images/203288-2017-2019-syllabus.pdf",
  // STILL PENDING (no syllabus PDF surfaced): Dutch First (0503), Setswana
  // First (0698). And CIE AS/A Spanish (9719) whose page still 500s.

  // --- Edexcel (Pearson) fills — languages, Art, History of Art, English
  // Language, Statistics. Pearson brands these "AS and A level", so the AS
  // page shares the A-level spec doc, except modern-language AS specs which
  // have their own PDF (verified). GCSE French/German/Spanish use the newest
  // 2024 (issue 2) specs.
  "gcse/art-and-design/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Art%20and%20Design/2016/specification-and-sample-assessments/specification-gcse-art-design-2016-spec.pdf",
  "gcse/french/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/French/2024/specification-and-sample-assessments/gq000023-gcse-french-specification-2024-issue-2.pdf",
  "gcse/german/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/German/2024/specification-and-sample-assessments/gq000025-gcse-german-specification-2024-issue-2.pdf",
  "gcse/spanish/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Spanish/2024/specification-and-sample-assessments/gq000027-gcse-spanish-specification-2024-issue-2.pdf",
  // Edexcel took on the "less-taught" GCSE languages other boards dropped.
  "gcse/arabic/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Arabic/2017/specification-and-sample-assessments/specification-gcse2017-l12-arabic-issue5.pdf",
  "gcse/greek/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Greek/2017/specification-and-sample-assessments/specification-gcse2017-l12-greek-issue5.pdf",
  "gcse/gujarati/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Gujarati/2017/specification-and-sample-assessments/specification-gcse2017-l12-gujarati-issue5.pdf",
  "gcse/japanese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Japanese/2017/specification-and-sample-assessments/specification-gcse2017-l12-japanese-issue5.pdf",
  "gcse/persian/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Persian/2017/specification-and-sample-assessments/specification-gcse2017-l12-persian-issue5.pdf",
  "gcse/russian/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Russian/2017/specification-and-sample-assessments/specification-gcse2017-l12-russian-issue5.pdf",
  "gcse/turkish/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/GCSE/Turkish/2017/specification-and-sample-assessments/specification-gcse2017-l12-turkish-issue5.pdf",
  // Edexcel-only A-levels (AQA/OCR don't offer these); Pearson "AS and A level".
  "a-level/music-technology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Music-Technology/2017/specification-and-sample-assessments/Pearson_Edexcel_Level_3_Advanced_GCE_in_Music_Technology_Specification_issue3.pdf",
  "as-level/music-technology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Music-Technology/2017/specification-and-sample-assessments/Pearson_Edexcel_Level_3_Advanced_GCE_in_Music_Technology_Specification_issue3.pdf",
  "a-level/turkish/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Turkish/2018/specification-and-sample-assessments/a-level-turkish-specification.pdf",
  "as-level/turkish/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Turkish/2018/specification-and-sample-assessments/a-level-turkish-specification.pdf",

  "a-level/art-and-design/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Art%20and%20Design/2015/specification-and-sample-assessment-materials/gce-a-level-art-and-design-specification-issue-4.pdf",
  "as-level/art-and-design/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Art%20and%20Design/2015/specification-and-sample-assessment-materials/gce-as-level-art-and-design-specification-issue-4.pdf",
  "a-level/chinese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Chinese/2017/specification-and-sample-assessments/Specification_GCE_A_level_L3_in_Chinese.pdf",
  "as-level/chinese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Chinese/2017/specification-and-sample-assessments/Specification_GCE_A_level_L3_in_Chinese.pdf",
  "a-level/english-language/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/English%20Language/2015/Specification%20and%20sample%20assessment/a-level-english-language-specification.pdf",
  "a-level/history-of-art/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/history-of-art/2017/specification-and-sample-assessments/specification-and-sample-assessments-GCE-HISOFART-SPEC.pdf",
  "as-level/history-of-art/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/history-of-art/2017/specification-and-sample-assessments/specification-and-sample-assessments-GCE-HISOFART-SPEC.pdf",
  "a-level/french/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/French/2016/Specification%20and%20sample%20assessments/Specification_GCE_A_level_L3_in_French.pdf",
  "as-level/french/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/French/2016/Specification%20and%20sample%20assessments/Specification_GCE_AS_level_L3_in_French.pdf",
  "a-level/german/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/German/2016/Specification%20and%20sample%20assessments/Specification_GCE_A_level_L3_in_German.pdf",
  "as-level/german/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/German/2016/Specification%20and%20sample%20assessments/Specification_GCE_AS_level_L3_in_German.pdf",
  "a-level/spanish/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Spanish/2016/Specification%20and%20sample%20assessments/Specification_GCE_A_level_L3_in_Spanish.pdf",
  "as-level/spanish/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Spanish/2016/Specification%20and%20sample%20assessments/Specification_GCE_AS_level_L3_in_Spanish.pdf",
  "a-level/italian/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Italian/2017/specification-and-sample-assessments/Specification_GCE_A_level_L3_in_Italian_August_2016_Draft.pdf",
  "as-level/italian/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Italian/2017/specification-and-sample-assessments/Specification_GCE_AS_level_L3_in_Italian_August_2016_Draft.pdf",
  "a-level/japanese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Japanese/2018/specification-and-sample-assessments/a-level-japanese-specification.pdf",
  "as-level/japanese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Japanese/2018/specification-and-sample-assessments/a-level-japanese-specification.pdf",
  "a-level/portuguese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Portuguese/2018/specification-and-sample-assessments/A-level-Portugese-Specification1.pdf",
  "as-level/portuguese/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Portuguese/2018/specification-and-sample-assessments/A-level-Portugese-Specification1.pdf",
  "a-level/russian/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Russian/2017/specification-sample-assessments/Specification_GCE_A_level_L3_in_Russian.pdf",
  "as-level/russian/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Russian/2017/specification-sample-assessments/Specification_GCE_A_level_L3_in_Russian.pdf",
  "a-level/statistics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/statistics/2017/Specification%20and%20Sample%20assessment%20material/a-level-statistics-specification.pdf",
  "as-level/statistics/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/statistics/2017/Specification%20and%20Sample%20assessment%20material/a-level-statistics-specification.pdf",
  // AS mirrors of existing Edexcel A-level specs (Pearson "AS and A level" docs).
  // Genuine standalone Edexcel AS specs (Pearson publishes AS 8xx0 separately
  // from A-level 9xx0), so the AS page can show both the AS spec and the full
  // A-level spec.
  "as-level/design-and-technology/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Design%20and%20Technology%20-%20Product%20Design/2017/specification-and-sample-assessments/Pearson_Edexcel_Level_3_Advanced_Subsidiary_GCE_in_Design_and_Technology_Specification_issue2.pdf",
  "as-level/drama-and-theatre/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Drama-and-Theatre/2016/Specification%20and%20sample%20assessments/as-drama-spec.pdf",
  "as-level/geography/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Geography/2016/specification-and-sample-assessments/pearson-edexcel-as-geography-issue-5.pdf",
  "as-level/history/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/History/2015/Specification%20and%20sample%20assessments/gce-2015-as-hist.pdf",
  "as-level/music/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Music/2016/Specification%20and%20sample%20assessments/Pearson_Edexcel_Level_3_Advanced_Subsidiary_GCE_in_Music_8MU0_specification_issue3.pdf",
  "as-level/physical-education/edexcel":
    "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Physical%20Education/2016/Specification%20and%20sample%20assessments/as-pe-specification.pdf",

  // --- Eduqas (WJEC's England-facing brand) — found via search of
  // eduqas.co.uk (their pages are JS-rendered; the /media/ PDFs are indexed).
  // GCSE (Eduqas's curated GCSE subject set):
  "gcse/art-and-design/eduqas":
    "https://www.eduqas.co.uk/media/ozvlit0g/eduqas-gcse-art-and-design-spec-from-2016-27-01-2020.pdf",
  "gcse/business/eduqas":
    "https://www.eduqas.co.uk/media/qiobeu0d/eduqas-gcse-business-spec-from-2017.pdf",
  "gcse/computer-science/eduqas":
    "https://www.eduqas.co.uk/media/tf3bvmxe/eduqas-gcse-computer-science-specification-10-02-2020.pdf",
  "gcse/design-and-technology/eduqas":
    "https://www.eduqas.co.uk/media/25tlhhbw/gcse-design-and-technology-specification.pdf",
  "gcse/drama/eduqas":
    "https://www.eduqas.co.uk/media/owslmy2o/wjec-gcse-drama-specification.pdf",
  "gcse/electronics/eduqas":
    "https://www.eduqas.co.uk/media/q4cdbdby/eduqas-gcse-electronics-spec-from-2017-e.pdf",
  "gcse/english-language/eduqas":
    "https://www.eduqas.co.uk/media/10ea1en0/eduqas-gcse-english-language-from-2015-e.pdf",
  "gcse/english-literature/eduqas":
    "https://www.eduqas.co.uk/media/42ldm0wa/eduqas-gcse-english-literature-spec-from-2015.pdf",
  "gcse/film-studies/eduqas":
    "https://www.eduqas.co.uk/media/jgyj50ut/eduqas-gcse-film-studies-spec-from-2017-e-01.pdf",
  "gcse/food-preparation-and-nutrition/eduqas":
    "https://www.eduqas.co.uk/media/4zjdq104/eduqas-gcse-food-preparation-nutrition-spec-from-2016.pdf",
  // Eduqas GCSE Geography is two distinct qualifications (A: C111QS, B: C112QS).
  "gcse/geography/eduqas-a":
    "https://www.eduqas.co.uk/media/j0zo4wbh/eduqas-gcse-geography-a-spec-from-2016-e-24-01-20.pdf",
  "gcse/geography/eduqas-b":
    "https://www.eduqas.co.uk/media/g5vgbjw1/gcse-geography-b-specification.pdf",
  "gcse/geology/eduqas":
    "https://www.eduqas.co.uk/media/zhun0mwl/eduqas-gcse-geology-spec.pdf",
  "gcse/history/eduqas":
    "https://www.eduqas.co.uk/media/qhsb4fdj/eduqas-gcse-history-spec-from-2016-e-160725.pdf",
  "gcse/latin/eduqas":
    "https://www.eduqas.co.uk/media/1onbd1yb/eduqas-gcse-latin-spec-from-2016-e-170925.pdf",
  "gcse/mathematics/eduqas":
    "https://www.eduqas.co.uk/media/cosjcbs1/eduqas-gcse-maths-spec-from-2015-e.pdf",
  "gcse/media-studies/eduqas":
    "https://www.eduqas.co.uk/media/x3wbjgp1/eduqas-gcse-media-studies-spec-from-2017-e.pdf",
  "gcse/music/eduqas":
    "https://www.eduqas.co.uk/media/akxduier/eduqas-gcse-music-spec-from-2016-e-050225.pdf",
  "gcse/physical-education/eduqas":
    "https://www.eduqas.co.uk/media/ukinjoyx/eduqas-gcse-physical-education-spec-from-2016-e-02-10-20.pdf",
  "gcse/religious-studies/eduqas":
    "https://www.eduqas.co.uk/media/w42hvhgp/eduqas-gcse-rs-spec-full-from-2016-e-1109.pdf",
  "gcse/sociology/eduqas":
    "https://www.eduqas.co.uk/media/jk2duibm/eduqas-gcse-sociology-spec-from-2017-eng.pdf",

  // AS & A Level — Eduqas publishes a separate spec per level (like AQA),
  // so AS and A Level are keyed independently.
  "as-level/art-and-design/eduqas":
    "https://www.eduqas.co.uk/media/aewd1o5u/eduqas-as-art-and-design-spec-from-2015.pdf",
  "a-level/art-and-design/eduqas":
    "https://www.eduqas.co.uk/media/a3ndenvr/eduqas-a-level-art-and-design-spec-from-2015-e-090119.pdf",
  "as-level/biology/eduqas":
    "https://www.eduqas.co.uk/media/gikjeq3s/wjec-eduqas-as-biology-specification-formatted.pdf",
  "a-level/biology/eduqas":
    "https://www.eduqas.co.uk/media/ezzdb40f/eduqas-a-level-biology-spec-from-2015-e.pdf",
  "as-level/business/eduqas":
    "https://www.eduqas.co.uk/media/5rpns23u/eduqas-as-business-spec-from-2015.pdf",
  "a-level/business/eduqas":
    "https://www.eduqas.co.uk/media/h4mljngz/eduqas-a-business-spec-from-2015.pdf",
  "as-level/chemistry/eduqas":
    "https://www.eduqas.co.uk/media/qmtlsg25/eduqas-as-chemistry-spec-from-2015.pdf",
  "a-level/chemistry/eduqas":
    "https://www.eduqas.co.uk/media/1adby0gf/eduqas-a-level-chemistry-spec-from-2015-e.pdf",
  "as-level/computer-science/eduqas":
    "https://www.eduqas.co.uk/media/wc2fgbyp/eduqas-as-computer-science-spec-from-2015-e-090119.pdf",
  "a-level/computer-science/eduqas":
    "https://www.eduqas.co.uk/media/zhpapwjj/eduqas-a-level-computer-science-spec-from-2015-e-24-01-2020.pdf",
  "as-level/design-and-technology/eduqas":
    "https://www.eduqas.co.uk/media/up1dayoj/eduqas-as-d-t-spec-from-2017-e-220319.pdf",
  "a-level/design-and-technology/eduqas":
    "https://www.eduqas.co.uk/media/kclpvixc/a-level-design-and-technology-specification.pdf",
  "as-level/drama-and-theatre/eduqas":
    "https://www.eduqas.co.uk/media/4fyb0ikx/eduqas-as-drama-spec-from-2016-e-270824.pdf",
  "a-level/drama-and-theatre/eduqas":
    "https://www.eduqas.co.uk/media/wuldiact/eduqas-a-level-drama-spec-from-2016-e-201124.pdf",
  "as-level/economics/eduqas":
    "https://www.eduqas.co.uk/media/fnrnc3e4/eduqas-as-economics-spec-from-2015.pdf",
  "a-level/economics/eduqas":
    "https://www.eduqas.co.uk/media/odmjnwaa/eduqas-a-economics-spec-from-2015.pdf",
  "as-level/electronics/eduqas":
    "https://www.eduqas.co.uk/media/utyngtug/eduqas-as-electronics-spec-from-2017-e-21-02-2020.pdf",
  "a-level/electronics/eduqas":
    "https://www.eduqas.co.uk/media/iuphdsc3/eduqas-a-level-electronics-spec-from-2017-e.pdf",
  "as-level/english-language/eduqas":
    "https://www.eduqas.co.uk/media/0umj31a4/eduqas-as-english-lang-spec-from-2015.pdf",
  "a-level/english-language/eduqas":
    "https://www.eduqas.co.uk/media/fxefxsd5/wjec-eduqas-a-level-english-language-specification-from-2015.pdf",
  "as-level/english-language-and-literature/eduqas":
    "https://www.eduqas.co.uk/media/hgrigfg5/eduqas-as-english-lang-and-lit-spec-from-2015-e.pdf",
  "a-level/english-language-and-literature/eduqas":
    "https://www.eduqas.co.uk/media/ffqmxpr5/eduqas-a-english-lang-and-lit-spec-from-2015.pdf",
  "as-level/english-literature/eduqas":
    "https://www.eduqas.co.uk/media/w4mbv3ut/eduqas-as-english-lit-spec-from-2015.pdf",
  "a-level/english-literature/eduqas":
    "https://www.eduqas.co.uk/media/gkxh25ep/eduqas-a-level-english-lit-spec-from-2015-e.pdf",
  "as-level/film-studies/eduqas":
    "https://www.eduqas.co.uk/media/gg2bzmkg/eduqas-as-film-studies-spec-from-2017-e-2804.pdf",
  "a-level/film-studies/eduqas":
    "https://www.eduqas.co.uk/media/2vzaeag1/eduqas-a-level-film-studies-spec-from-2017-e-2804.pdf",
  "as-level/french/eduqas":
    "https://www.eduqas.co.uk/media/coyoyzqe/eduqas_as_level_french_specification_from_2016_2019_2020.pdf",
  "a-level/french/eduqas":
    "https://www.eduqas.co.uk/media/pb5dz24v/eduqas-a-level-french-spec-from-2016-r.pdf",
  "as-level/geography/eduqas":
    "https://www.eduqas.co.uk/media/m3nd0zzw/as-geography-spec-from-2016-eduqas.pdf",
  "a-level/geography/eduqas":
    "https://www.eduqas.co.uk/media/ln4locyz/eduqas-a-level-geography-spec-from-2016-e-24-01-2020.pdf",
  "as-level/geology/eduqas":
    "https://www.eduqas.co.uk/media/ijdegvjw/wjec-eduqas-as-geology-specification.pdf",
  "a-level/geology/eduqas":
    "https://www.eduqas.co.uk/media/rckbdnax/eduqas-a-level-geology-spec-from-2017-e-24-01-2020.pdf",
  "as-level/german/eduqas":
    "https://www.eduqas.co.uk/media/04dhjdif/eduqas_german_as_level_specification_from_2016_2019_2020.pdf",
  "a-level/german/eduqas":
    "https://www.eduqas.co.uk/media/zf1klbxf/eduqas-a-level-german-spec-from-2016-r.pdf",
  "as-level/law/eduqas":
    "https://www.eduqas.co.uk/media/1ykonx5g/as-law-specification.pdf",
  "a-level/law/eduqas":
    "https://www.eduqas.co.uk/media/sredngqq/eduqas-a-level-law-spec-from-2017-e-27-01-2020.pdf",
  "as-level/media-studies/eduqas":
    "https://www.eduqas.co.uk/media/ukxft3fd/as-media-studies-specification.pdf",
  "a-level/media-studies/eduqas":
    "https://www.eduqas.co.uk/media/d3fbs2s3/eduqas-a-level-media-studies-spec-from-2017-e-27-05-2021.pdf",
  "as-level/music/eduqas":
    "https://www.eduqas.co.uk/media/vd2f5qv4/eduqas-as-music-spec-from-2016-d.pdf",
  "a-level/music/eduqas":
    "https://www.eduqas.co.uk/media/bwjls2p4/eduqas-a-level-music-spec-from-2016-d.pdf",
  "as-level/physical-education/eduqas":
    "https://www.eduqas.co.uk/media/on5nqjef/eduqas-as-physical-education-spec-from-2016-e-10-08-2020.pdf",
  "a-level/physical-education/eduqas":
    "https://www.eduqas.co.uk/media/avjhdg4g/eduqas-a-level-physical-education-spec-from-2016-e-07-08-2020.pdf",
  "as-level/physics/eduqas":
    "https://www.eduqas.co.uk/media/0qdjqv2n/eduqas-as-physics-spec-from-2015-e-241024.pdf",
  "a-level/physics/eduqas":
    "https://www.eduqas.co.uk/media/jh5iwuvk/eduqas-a-level-physics-spec-from-2015-e-22-09-22.pdf",
  "as-level/psychology/eduqas":
    "https://www.eduqas.co.uk/media/d2dj2vpv/eduqas-as-psychology-spec-2015.pdf",
  "a-level/psychology/eduqas":
    "https://www.eduqas.co.uk/media/t3xf3yae/eduqas-a-level-psychology-spec-from-2015-e.pdf",
  "as-level/religious-studies/eduqas":
    "https://www.eduqas.co.uk/media/lmzb2qsb/eduqas-as-religious-studies-spec-from-2016-e-1-10-20.pdf",
  "a-level/religious-studies/eduqas":
    "https://www.eduqas.co.uk/media/3jplmlqa/eduqas-a-level-religious-studies-spec.pdf",
  "as-level/sociology/eduqas":
    "https://www.eduqas.co.uk/media/2gwb2snd/wjec-eduqas-as-sociology-specification-260115-100119.pdf",
  "a-level/sociology/eduqas":
    "https://www.eduqas.co.uk/media/heonctwb/eduqas-a-level-sociology-spec-from-2015-e-290119.pdf",
  "as-level/spanish/eduqas":
    "https://www.eduqas.co.uk/media/02ibu3ul/eduqas_as_level_spanish_specification_from_2016_2019_2020.pdf",
  "a-level/spanish/eduqas":
    "https://www.eduqas.co.uk/media/alshgmtg/eduqas-a-level-spanish-spec-from-2016-r.pdf",

  // --- WJEC (the Wales-facing board; Eduqas is its England-facing brand).
  // Pages are JS-rendered, so PDFs were found via search of wjec.co.uk.
  // Where a newer spec is already live (teaching from 2025, first taught
  // Sept 2025), we link that; "teaching from 2026" specs are still drafts /
  // not yet taught, so those subjects stay on the current spec. The separate
  // single-science GCSEs (Biology/Chemistry/Physics) stay current too — the
  // 2026 Integrated/Double Award are different combined qualifications.
  // WJEC publishes ONE combined GCE AS/A Level spec per subject, so the
  // as-level and a-level keys share a URL — except Electronics, Film Studies
  // and Geology, which are the England-only (Eduqas-brand) suite with
  // separate AS and A specs.

  // GCSE
  "gcse/art-and-design/wjec":
    "https://www.wjec.co.uk/media/enppshe1/wjec-gcse-art-and-design-specification-e-160.pdf",
  "gcse/biology/wjec":
    "https://www.wjec.co.uk/media/aaslc0sm/wjec-gcse-biology-spec-from-2016-e.pdf",
  "gcse/built-environment/wjec":
    "https://www.wjec.co.uk/media/cjlos3v5/wjec-gcse-built-environment-specification-e-20-10-2021.pdf",
  "gcse/business/wjec":
    "https://www.wjec.co.uk/media/2sffavyl/wjec-gcse-business-specification-e.pdf",
  "gcse/chemistry/wjec":
    "https://www.wjec.co.uk/media/jsin2au2/wjec-gcse-chemistry-spec-from-2016.pdf",
  "gcse/computer-science/wjec":
    "https://www.wjec.co.uk/media/13im5was/wjec-gcse-computer-science-specification-e.pdf",
  "gcse/dance/wjec":
    "https://www.wjec.co.uk/media/kthlbju4/wjec-gcse-dance-specification.pdf",
  "gcse/design-and-technology/wjec":
    "https://www.wjec.co.uk/media/ih3n24ej/wjec-gcse-design-and-technology-specification-0226.pdf",
  "gcse/digital-technology/wjec":
    "https://www.wjec.co.uk/media/hulec4tj/wjec-gcse-digital-technology-specification-e.pdf",
  "gcse/drama/wjec":
    "https://www.wjec.co.uk/media/n0bae522/wjec-gcse-drama-spec-from-2016-e.pdf",
  "gcse/electronics/wjec":
    "https://www.wjec.co.uk/media/tj5b22cc/eduqas-gcse-electronics-spec-from-2017-e.pdf",
  "gcse/english-language/wjec":
    "https://www.wjec.co.uk/media/krviytuc/wjec-gcse-english-language-specification-2015-24-10-14-branded.pdf",
  "gcse/english-literature/wjec":
    "https://www.wjec.co.uk/media/ivcp2wsr/wjec_gcse_english_literature_-_specification_-for_teaching_from_2015_-_wales_only.pdf",
  "gcse/film-studies/wjec":
    "https://www.wjec.co.uk/media/oblk51zi/eduqas-gcse-film-studies-spec-from-2017-e-01.pdf",
  "gcse/food-preparation-and-nutrition/wjec":
    "https://www.wjec.co.uk/media/frjcwjfo/wjec-gcse-food-and-nutrition-spec-from-2016-e.pdf",
  "gcse/french/wjec":
    "https://www.wjec.co.uk/media/widdqmnc/wjec-gcse-french-specification-e-281025.pdf",
  "gcse/geography/wjec":
    "https://www.wjec.co.uk/media/1xvjoe4v/wjec-gcse-geography-specification-e.pdf",
  "gcse/geology/wjec":
    "https://www.wjec.co.uk/media/5bcdmd54/eduqas-gcse-geology-spec-from-2017-e.pdf",
  "gcse/german/wjec":
    "https://www.wjec.co.uk/media/p42po4bh/wjec-gcse-german-specification-e-240425.pdf",
  "gcse/history/wjec":
    "https://www.wjec.co.uk/media/vxehgxuj/wjec-gcse-history-specification-e-191125.pdf",
  "gcse/latin/wjec":
    "https://www.wjec.co.uk/media/ewcndpwa/eduqas-gcse-latin-spec-from-2016-e-101224.pdf",
  "gcse/mathematics/wjec":
    "https://www.wjec.co.uk/media/u3rbzz1p/wjec-gcse-maths-spec-from-2015-r-e.pdf",
  "gcse/media-studies/wjec":
    "https://www.wjec.co.uk/media/pr5gmg5c/wjec-gcse-media-studies-spec-for-2017-e.pdf",
  "gcse/health-and-social-care-and-children-s-care-play-learning-and-development/wjec":
    "https://www.wjec.co.uk/media/1vwfivwb/wjec-gcse-health-and-social-care-and-childcare-specification-e.pdf",
  "gcse/music/wjec":
    "https://www.wjec.co.uk/media/d2cls5he/wjec-gcse-music-specification-draft-e.pdf",
  "gcse/physical-education/wjec":
    "https://www.wjec.co.uk/media/zsjjw5ow/wjec-gcse-physical-education-and-health-specification-e.pdf",
  "gcse/physics/wjec":
    "https://www.wjec.co.uk/media/0drne4lc/wjec-gcse-physics-spec-from-2016.pdf",
  "gcse/religious-studies/wjec":
    "https://www.wjec.co.uk/media/iiobkkix/wjec-gcse-religious-studies-specification-e.pdf",
  "gcse/sociology/wjec":
    "https://www.wjec.co.uk/media/ysbbv1j4/eduqas-gcse-sociology-spec-from-2017-e.pdf",
  "gcse/spanish/wjec":
    "https://www.wjec.co.uk/media/2hdl23fd/wjec-gcse-spanish-specification.pdf",
  "gcse/welsh-language/wjec":
    "https://www.wjec.co.uk/media/mvkeqncx/wjec-gcse-welsh-language-spec-from-2015-e-20-03-23.pdf",
  "gcse/welsh-second-language/wjec":
    "https://www.wjec.co.uk/media/h03dhvqm/wjec-gcse-welsh-second-lang-spec-2017-e-15-11-2021.pdf",

  // AS & A Level — combined spec shared across both level keys.
  "as-level/art-and-design/wjec":
    "https://www.wjec.co.uk/media/4b5ftor0/wjec-gce-art-and-design-spec-from-2015-e.pdf",
  "a-level/art-and-design/wjec":
    "https://www.wjec.co.uk/media/4b5ftor0/wjec-gce-art-and-design-spec-from-2015-e.pdf",
  "as-level/biology/wjec":
    "https://www.wjec.co.uk/media/gcgjtvqj/wjec-gce-biology-spec-from-2015.pdf",
  "a-level/biology/wjec":
    "https://www.wjec.co.uk/media/gcgjtvqj/wjec-gce-biology-spec-from-2015.pdf",
  "as-level/built-environment/wjec":
    "https://www.wjec.co.uk/media/x02b00xo/wjec-gce-built-environment-specification-e-23-08-2021.pdf",
  "a-level/built-environment/wjec":
    "https://www.wjec.co.uk/media/x02b00xo/wjec-gce-built-environment-specification-e-23-08-2021.pdf",
  "as-level/business/wjec":
    "https://www.wjec.co.uk/media/qdyp1wcl/wjec-gce-as-a-level-business-specification-formatted-2.pdf",
  "a-level/business/wjec":
    "https://www.wjec.co.uk/media/qdyp1wcl/wjec-gce-as-a-level-business-specification-formatted-2.pdf",
  "as-level/chemistry/wjec":
    "https://www.wjec.co.uk/media/akbbkvwh/wjec-gce-chemistry-spec-from-2015.pdf",
  "a-level/chemistry/wjec":
    "https://www.wjec.co.uk/media/akbbkvwh/wjec-gce-chemistry-spec-from-2015.pdf",
  "as-level/computer-science/wjec":
    "https://www.wjec.co.uk/media/wl4kj5l1/wjec-gce-computer-science-spec-from-2015.pdf",
  "a-level/computer-science/wjec":
    "https://www.wjec.co.uk/media/wl4kj5l1/wjec-gce-computer-science-spec-from-2015.pdf",
  "as-level/design-and-technology/wjec":
    "https://www.wjec.co.uk/media/h40jkb2v/wjec-gce-design-tech-spec-from-2017-e-07-10-2021.pdf",
  "a-level/design-and-technology/wjec":
    "https://www.wjec.co.uk/media/h40jkb2v/wjec-gce-design-tech-spec-from-2017-e-07-10-2021.pdf",
  "as-level/digital-technology/wjec":
    "https://www.wjec.co.uk/media/0guiggrp/wjec-gce-digital-technology-specification-e-29-06-2022.pdf",
  "a-level/digital-technology/wjec":
    "https://www.wjec.co.uk/media/0guiggrp/wjec-gce-digital-technology-specification-e-29-06-2022.pdf",
  "as-level/drama-and-theatre/wjec":
    "https://www.wjec.co.uk/media/o5bcsdbe/wjec-gce-drama-and-theatre-spec-from-2016-e-19-10-23.pdf",
  "a-level/drama-and-theatre/wjec":
    "https://www.wjec.co.uk/media/o5bcsdbe/wjec-gce-drama-and-theatre-spec-from-2016-e-19-10-23.pdf",
  "as-level/economics/wjec":
    "https://www.wjec.co.uk/media/a0pbk0ys/wjec-gce-as-a-economics-specification-from-2015.pdf",
  "a-level/economics/wjec":
    "https://www.wjec.co.uk/media/a0pbk0ys/wjec-gce-as-a-economics-specification-from-2015.pdf",
  "as-level/electronics/wjec":
    "https://www.wjec.co.uk/media/svdnsjpp/eduqas-as-electronics-spec-from-2017-e-21-02-2020.pdf",
  "a-level/electronics/wjec":
    "https://www.wjec.co.uk/media/wizpkj3q/eduqas-a-level-electronics-spec-from-2017-e.pdf",
  "as-level/english-language/wjec":
    "https://www.wjec.co.uk/media/bxal1faf/gce-asa-english-language-accredited-specification-from-2015.pdf",
  "a-level/english-language/wjec":
    "https://www.wjec.co.uk/media/bxal1faf/gce-asa-english-language-accredited-specification-from-2015.pdf",
  "as-level/english-language-and-literature/wjec":
    "https://www.wjec.co.uk/media/mktlr0m1/wjec-gce-english-lang-lit-spec-from-2015-e.pdf",
  "a-level/english-language-and-literature/wjec":
    "https://www.wjec.co.uk/media/mktlr0m1/wjec-gce-english-lang-lit-spec-from-2015-e.pdf",
  "as-level/english-literature/wjec":
    "https://www.wjec.co.uk/media/rwdp2iff/wjec-gce-english-lit-spec-from-2015-e-18-12-2019.pdf",
  "a-level/english-literature/wjec":
    "https://www.wjec.co.uk/media/rwdp2iff/wjec-gce-english-lit-spec-from-2015-e-18-12-2019.pdf",
  "as-level/film-studies/wjec":
    "https://www.wjec.co.uk/media/mlzpn3oz/eduqas-as-film-studies-spec-from-2017-e-16-08-23.pdf",
  "a-level/film-studies/wjec":
    "https://www.eduqas.co.uk/media/2vzaeag1/eduqas-a-level-film-studies-spec-from-2017-e-2804.pdf",
  "as-level/french/wjec":
    "https://www.wjec.co.uk/media/w2pddqxs/wjec-gce-french-spec-from-2016-e-04-12-2019.pdf",
  "a-level/french/wjec":
    "https://www.wjec.co.uk/media/w2pddqxs/wjec-gce-french-spec-from-2016-e-04-12-2019.pdf",
  "as-level/geography/wjec":
    "https://www.wjec.co.uk/media/wijlspii/wjec-gce-geography-spec-from-2016-e.pdf",
  "a-level/geography/wjec":
    "https://www.wjec.co.uk/media/wijlspii/wjec-gce-geography-spec-from-2016-e.pdf",
  "as-level/geology/wjec":
    "https://www.wjec.co.uk/media/syppo1yq/eduqas-as-geology-spec-from-2017-e.pdf",
  "a-level/geology/wjec":
    "https://www.wjec.co.uk/media/xfrhmzui/eduqas-a-level-geology-2017-e.pdf",
  "as-level/german/wjec":
    "https://www.wjec.co.uk/media/k0teon4q/wjec-gce-german-spec-from-2016-e-04-12-2019.pdf",
  "a-level/german/wjec":
    "https://www.wjec.co.uk/media/k0teon4q/wjec-gce-german-spec-from-2016-e-04-12-2019.pdf",
  "as-level/government-and-politics/wjec":
    "https://www.wjec.co.uk/media/kzca3xqp/wjec-gce-gov-and-politics-spec-from-2017-e-15-11-2022-1.pdf",
  "a-level/government-and-politics/wjec":
    "https://www.wjec.co.uk/media/kzca3xqp/wjec-gce-gov-and-politics-spec-from-2017-e-15-11-2022-1.pdf",
  "as-level/history/wjec":
    "https://www.wjec.co.uk/media/uwlondvv/wjec-gce-history-spec-from-2015-e.pdf",
  "a-level/history/wjec":
    "https://www.wjec.co.uk/media/uwlondvv/wjec-gce-history-spec-from-2015-e.pdf",
  "as-level/law/wjec":
    "https://www.wjec.co.uk/media/4u0hfoof/wjec-gce-law-spec-from-2017-e-28-10-22.pdf",
  "a-level/law/wjec":
    "https://www.wjec.co.uk/media/4u0hfoof/wjec-gce-law-spec-from-2017-e-28-10-22.pdf",
  "as-level/mathematics/wjec":
    "https://www.wjec.co.uk/media/lm3fegtu/wjec-gce-maths-spec-from-2017-e.pdf",
  "a-level/mathematics/wjec":
    "https://www.wjec.co.uk/media/lm3fegtu/wjec-gce-maths-spec-from-2017-e.pdf",
  "as-level/further-mathematics/wjec":
    "https://www.wjec.co.uk/media/hcpnsu41/wjec-gce-further-maths-spec-from-2017-e.pdf",
  "a-level/further-mathematics/wjec":
    "https://www.wjec.co.uk/media/hcpnsu41/wjec-gce-further-maths-spec-from-2017-e.pdf",
  "as-level/media-studies/wjec":
    "https://www.wjec.co.uk/media/0zohosqo/wjec-gce-media-studies-spec-e-08-04-24.pdf",
  "a-level/media-studies/wjec":
    "https://www.wjec.co.uk/media/0zohosqo/wjec-gce-media-studies-spec-e-08-04-24.pdf",
  "as-level/music/wjec":
    "https://www.wjec.co.uk/media/4ejbenyz/wjec-gce-music-spec-from-2016-e-021224.pdf",
  "a-level/music/wjec":
    "https://www.wjec.co.uk/media/4ejbenyz/wjec-gce-music-spec-from-2016-e-021224.pdf",
  "as-level/physical-education/wjec":
    "https://www.wjec.co.uk/media/zpzffdr4/wjec-gce-physical-education-spec-from-2016.pdf",
  "a-level/physical-education/wjec":
    "https://www.wjec.co.uk/media/zpzffdr4/wjec-gce-physical-education-spec-from-2016.pdf",
  "as-level/physics/wjec":
    "https://www.wjec.co.uk/media/gxbjl243/wjec-gce-physics-spec-from-2015-e-22-09-22.pdf",
  "a-level/physics/wjec":
    "https://www.wjec.co.uk/media/gxbjl243/wjec-gce-physics-spec-from-2015-e-22-09-22.pdf",
  "as-level/psychology/wjec":
    "https://www.wjec.co.uk/media/veplsnrk/wjec-gce-psychology-spec-from-2015-e-07-08-24.pdf",
  "a-level/psychology/wjec":
    "https://www.wjec.co.uk/media/veplsnrk/wjec-gce-psychology-spec-from-2015-e-07-08-24.pdf",
  "as-level/religious-studies/wjec":
    "https://www.wjec.co.uk/media/mwxdr1pj/wjec-gce-religious-studies-spec-from-2016-e.pdf",
  "a-level/religious-studies/wjec":
    "https://www.wjec.co.uk/media/mwxdr1pj/wjec-gce-religious-studies-spec-from-2016-e.pdf",
  "as-level/sociology/wjec":
    "https://www.wjec.co.uk/media/owifffk1/wjec-gce-sociology-spec-from-2015-e-09-06-2020.pdf",
  "a-level/sociology/wjec":
    "https://www.wjec.co.uk/media/owifffk1/wjec-gce-sociology-spec-from-2015-e-09-06-2020.pdf",
  "as-level/spanish/wjec":
    "https://www.wjec.co.uk/media/qlpb0ici/wjec-gce-spanish-spec-from-2016-e.pdf",
  "a-level/spanish/wjec":
    "https://www.wjec.co.uk/media/qlpb0ici/wjec-gce-spanish-spec-from-2016-e.pdf",
  "as-level/welsh-language/wjec":
    "https://www.wjec.co.uk/media/jbhnh54j/wjec-gce-welsh-first-language-spec-from-2015-e-09-2022.pdf",
  "a-level/welsh-language/wjec":
    "https://www.wjec.co.uk/media/jbhnh54j/wjec-gce-welsh-first-language-spec-from-2015-e-09-2022.pdf",
  "as-level/welsh-second-language/wjec":
    "https://www.wjec.co.uk/media/4ohbsvel/wjec-gce-welsh-second-language-spec-from-2016-e-1.pdf",
  "a-level/welsh-second-language/wjec":
    "https://www.wjec.co.uk/media/4ohbsvel/wjec-gce-welsh-second-language-spec-from-2016-e-1.pdf",

  // --- AP (College Board) — each course's official Course and Exam
  // Description (CED) PDF, linked straight from apcentral.collegeboard.org
  // (verified 200, 2026-07-12). AP 2-D/3-D Art and Design and Drawing share
  // the one AP Art and Design CED; Calculus AB and BC share one CED.
  // AP Business with Personal Finance and AP Networking have no public CED
  // yet (new AP Career Kickstart pilots), so they show "coming soon".
  "ap/ap-2-d-art-and-design/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-art-and-design-course-and-exam-description.pdf",
  "ap/ap-3-d-art-and-design/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-art-and-design-course-and-exam-description.pdf",
  "ap/ap-drawing/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-art-and-design-course-and-exam-description.pdf",
  "ap/ap-art-history/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-art-history-course-and-exam-description.pdf",
  "ap/ap-music-theory/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-music-theory-course-and-exam-description.pdf",
  "ap/ap-english-language-and-composition/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-english-language-and-composition-course-and-exam-description.pdf",
  "ap/ap-english-literature-and-composition/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-english-literature-and-composition-course-and-exam-description.pdf",
  "ap/ap-african-american-studies/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-african-american-studies-course-and-exam-description.pdf",
  "ap/ap-comparative-government-and-politics/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-comparative-government-and-politics-course-and-exam-description.pdf",
  "ap/ap-european-history/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-european-history-course-and-exam-description.pdf",
  "ap/ap-human-geography/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-human-geography-course-and-exam-description.pdf",
  "ap/ap-macroeconomics/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-macroeconomics-course-and-exam-description.pdf",
  "ap/ap-microeconomics/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-microeconomics-course-and-exam-description.pdf",
  "ap/ap-psychology/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-psychology-course-and-exam-description.pdf",
  "ap/ap-united-states-government-and-politics/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-us-government-and-politics-course-and-exam-description.pdf",
  "ap/ap-united-states-history/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-us-history-course-and-exam-description.pdf",
  "ap/ap-world-history-modern/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-world-history-modern-course-and-exam-description.pdf",
  "ap/ap-calculus-ab/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-calculus-ab-and-bc-course-and-exam-description.pdf",
  "ap/ap-calculus-bc/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-calculus-ab-and-bc-course-and-exam-description.pdf",
  "ap/ap-computer-science-a/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-computer-science-a-course-and-exam-description.pdf",
  "ap/ap-computer-science-principles/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-computer-science-principles-course-and-exam-description.pdf",
  "ap/ap-precalculus/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-precalculus-course-and-exam-description.pdf",
  "ap/ap-statistics/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-statistics-course-and-exam-description.pdf",
  "ap/ap-biology/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-biology-course-and-exam-description.pdf",
  "ap/ap-chemistry/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-chemistry-course-and-exam-description.pdf",
  "ap/ap-environmental-science/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-environmental-science-course-and-exam-description.pdf",
  "ap/ap-physics-1-algebra-based/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-physics-1-course-and-exam-description.pdf",
  "ap/ap-physics-2-algebra-based/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-physics-2-course-and-exam-description.pdf",
  "ap/ap-physics-c-electricity-and-magnetism/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-physics-c-electricity-and-magnetism-course-and-exam-description.pdf",
  "ap/ap-physics-c-mechanics/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-course-and-exam-description.pdf",
  "ap/ap-chinese-language-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-chinese-language-and-culture-course-and-exam-description.pdf",
  "ap/ap-french-language-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-french-language-and-culture-course-and-exam-description.pdf",
  "ap/ap-german-language-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-german-language-and-culture-course-and-exam-description.pdf",
  "ap/ap-italian-language-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-italian-language-and-culture-course-and-exam-description.pdf",
  "ap/ap-japanese-language-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-japanese-language-and-culture-course-and-exam-description.pdf",
  "ap/ap-latin/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-latin-course-and-exam-description.pdf",
  "ap/ap-spanish-language-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-spanish-language-and-culture-course-and-exam-description.pdf",
  "ap/ap-spanish-literature-and-culture/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-spanish-literature-and-culture-course-and-exam-description.pdf",
  "ap/ap-research/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-research-course-and-exam-description.pdf",
  "ap/ap-seminar/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-seminar-course-and-exam-description.pdf",
  "ap/ap-cybersecurity/collegeboard":
    "https://apcentral.collegeboard.org/media/pdf/ap-cybersecurity-course-and-exam-description.pdf",
};

// Content overviews are always a single document, so entries here are
// plain URL strings only.
const contentOverviewLinks: Partial<Record<string, string>> = {
  // "gcse/biology/aqa": "https://...",
};

function key(level: string, subjectSlug: string, boardCode: string): string {
  return `${level}/${subjectSlug}/${boardCode}`;
}

// These old AS route fallbacks point to A-Level-only AQA PDFs. Keep the
// related resource available, but never pass it off as the AS specification.
const relatedAqaALevelOnly = new Set(["accounting","art-and-design","bengali","design-and-technology",
  "design-and-technology-fashion-and-textiles","drama-and-theatre","english-language-and-literature","environmental-science",
  "hebrew-biblical","law","media-studies","music","philosophy","physical-education","politics"]);

const withdrawnPearsonAS = new Set(["art-and-design","design-and-technology","drama-and-theatre","french","german","music","physical-education","spanish"]);

// Every specification document for a page, each with a display label. A
// plain-string entry becomes one doc labelled with `fallbackLabel` (the
// page supplies its level-appropriate wording, e.g. "AS Specification").
export function getSpecificationDocs(
  level: string,
  subjectSlug: string,
  boardCode: string,
  fallbackLabel = "Specification",
): SpecDoc[] {
  const route = key(level, subjectSlug, boardCode);
  if (isRetiredQualification(level, subjectSlug, boardCode)) return [];
  const reviewed = currentQualificationSpecifications[route]?.docs ?? [];
  if (level === "ib") {
    const language = findIbNamedLanguage(subjectSlug);
    if (language) {
      if (!language.levels.some(code => code === boardCode)) return [];
      const docs = getSpecificationDocs("ib", language.sharedGuide, boardCode)
        .map(doc => ({ ...doc, label: `Shared IB framework: ${doc.label}` }));
      return [...docs, { label: "IB official language and level list", url: officialIbSubjectList }];
    }
    if (["tigrinya-a-literature", "information-technology-in-a-global-society-itgs"].includes(subjectSlug) ||
        subjectSlug === "food-science-and-technology" && boardCode === "hl") return [];
  }
  const additions = allQualificationAdditions.find(row =>
    row.level === level && slugify(row.subject) === subjectSlug && row.board.code === boardCode)?.docs
    ?? (auditedSpecRepairs as Readonly<Record<string, SpecDoc[]>>)[route]
    ?? (publicSpecificationAdditions as Readonly<Record<string, SpecDoc[]>>)[route]
    ?? (sqaSpecifications as Readonly<Record<string, SpecDoc[]>>)[route]
    ?? (sixthFormSpecifications as Readonly<Record<string, SpecDoc[]>>)[route];
  const entry = specificationLinks[route];
  const relatedOnly = level === "as-level" && boardCode === "aqa" && relatedAqaALevelOnly.has(subjectSlug);
  const base = additions?.length ? additions : typeof entry === "string" ? [{ label: relatedOnly ? "Related A Level specification (not the AS specification)" : fallbackLabel, url: entry }] : entry ?? [];
  const enrichment = (catalogueSpecEnrichments as Readonly<Record<string, { primary?: SpecDoc[]; additional?: SpecDoc[] }>>)[route];
  // Keep active syllabuses in view, without dropping future or older official material.
  const archivedAs = (archivedAsSpecificationDownloads as Readonly<Record<string, SpecDoc[]>>)[route] ?? [];
  const downloads = (verifiedSpecificationDownloads as Readonly<Record<string, SpecDoc[]>>)[route] ?? [];
  const pearsonASWithdrawn = level === "as-level" && (boardCode === "edexcel" && withdrawnPearsonAS.has(subjectSlug) ||
    boardCode === "edexcel-b" && subjectSlug === "economics");
  const supportingPage = route === "igcse/additional-mathematics/oxfordaqa"
    ? [{ label: "OxfordAQA Additional Mathematics (9234) course page", url: "https://www.oxfordaqa.com/qualification/international-gcse-additional-mathematics-9234/" }]
    : pearsonASWithdrawn ? base.map(doc => /\.html?(?:[?#]|$)/i.test(doc.url)
        ? { ...doc, label: "Pearson qualification information (this AS course was withdrawn)" } : doc)
      : base;
  const sqaLegacySpecs = (sqaLegacySpecifications as Readonly<Record<string, SpecDoc[]>>)[route] ?? [];
  const btecSpecs = (btecPublicSpecifications as Readonly<Record<string, SpecDoc[]>>)[route] ?? [];
  const btecExtraSpecs = (btecVerifiedSpecificationsDec22 as Readonly<Record<string, SpecDoc[]>>)[route] ?? [];
  const pearsonInternationalLegacy = (pearsonIalLegacySpecsDec22 as Readonly<Record<string, SpecDoc[]>>)[route] ?? [];
  const seen = new Set<string>();
  return byExamYears([...reviewed, ...downloads, ...archivedAs, ...(enrichment?.primary ?? []), ...supportingPage, ...sqaLegacySpecs, ...btecSpecs, ...btecExtraSpecs, ...pearsonInternationalLegacy, ...(enrichment?.additional ?? [])].filter(doc => {
    if (route === "as-level/business/aqa" && /7131|5c265ac92b9358f142c2b69483df78f811d52739/.test(doc.url)) return false;
    if (seen.has(doc.url)) return false;
    seen.add(doc.url);
    return true;
  }));
}

// Exam years a dated syllabus covers, read from its label or file name
// ("2027 - 2028 syllabus", "664549-2025-syllabus.pdf"); undefined if undated.
export function syllabusExamYears(doc: SpecDoc): [number, number] | undefined {
  const name = `${doc.label} ${doc.url.split("/").pop() ?? ""}`;
  const range = name.match(/(?<!\d)(20[2-4]\d)\s*[-–]\s*(20[2-4]\d)(?!\d)[^/]*syllabus/i)
    ?? name.match(/(?<!\d)(20[2-4]\d)(?!\d)[^/]*syllabus/i);
  if (!range) return undefined;
  return [Number(range[1]), Number(range[2] ?? range[1])];
}

// The next exam series: from July, this year's summer exams are over.
export function nextExamYear(now = new Date()): number {
  return now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
}

// Put the syllabus for the next exams first, then later editions, then ones
// whose exams have finished. Undated documents keep their place at the front.
export function byExamYears(docs: SpecDoc[], year = nextExamYear()): SpecDoc[] {
  if (docs.filter((doc) => syllabusExamYears(doc)).length < 2) return docs;
  const rank = (doc: SpecDoc) => {
    const years = syllabusExamYears(doc);
    if (!years) return 0;
    return years[0] <= year && year <= years[1] ? 1 : years[0] > year ? 2 : 3;
  };
  const finished = (doc: SpecDoc) => rank(doc) === 3 ? -syllabusExamYears(doc)![1] : 0;
  return docs.map((doc, i) => ({ doc, i }))
    .sort((a, b) => rank(a.doc) - rank(b.doc) || finished(a.doc) - finished(b.doc) || a.i - b.i)
    .map(({ doc }) => doc);
}

export function getContentOverviewUrl(
  level: string,
  subjectSlug: string,
  boardCode: string,
): string | undefined {
  return contentOverviewLinks[key(level, subjectSlug, boardCode)];
}
