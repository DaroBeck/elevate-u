import { writeFileSync } from "node:fs";
import { ibGroups, slugify } from "../src/lib/subjects";
import oxford from "../src/lib/paperArchives/addons/oxfordaqa-igcse.json";

type Doc = { label: string; url: string };
const specs: Record<string, Doc[]> = {};
const ib = "https://www.ibo.org/programmes/diploma-programme/curriculum/";
const core = "dp-core/";
const ibSuffix: Record<string, string> = {
  "language-a-literature": "language-and-literature/language-a-literature/",
  "language-a-language-and-literature": "language-and-literature/language-a-language-and-literature/",
  "literature-and-performance": "language-and-literature/literature-and-performance/",
  "school-supported-self-taught-ssst-literature": "language-and-literature/language-a-literature/",
  "classical-languages": "language-acquisition/classical-languages/",
  "language-ab-initio": "language-acquisition/language-ab-initio/",
  "language-b": "language-acquisition/language-b/",
  "business-management": "individuals-and-societies/business-and-management/",
  "digital-society": "individuals-and-societies/digital-society/",
  "economics": "individuals-and-societies/economics/",
  "geography": "individuals-and-societies/geography/",
  "global-politics": "individuals-and-societies/global-politics/",
  "history": "individuals-and-societies/history/",
  "philosophy": "individuals-and-societies/philosophy/",
  "psychology": "individuals-and-societies/psychology/",
  "social-and-cultural-anthropology": "individuals-and-societies/social-and-cultural-anthropology/",
  "world-religions": "individuals-and-societies/world-religions/",
  "biology": "sciences/biology/",
  "chemistry": "sciences/chemistry/",
  "computer-science": "sciences/computer-science/",
  "design-technology": "sciences/design-technology/",
  "environmental-systems-and-societies": "sciences/environmental-systems-and-societies/",
  "physics": "sciences/physics/",
  "sports-exercise-and-health-science": "sciences/sports-exercise-and-health-science/",
  "mathematics-analysis-and-approaches": "mathematics/",
  "mathematics-applications-and-interpretation": "mathematics/",
  "dance": "the-arts/dance/",
  "film": "the-arts/film/",
  "music": "the-arts/music/",
  "theatre": "the-arts/theatre/",
  "visual-arts": "the-arts/visual-arts/",
  "creativity-activity-service": core + "creativity-activity-and-service/",
  "extended-essay": core + "extended-essay/",
  "theory-of-knowledge": core + "theory-of-knowledge/",
};
const ibPdfRoots: Record<string, string> = {
  C: "contentassets/5895a05412144fe890312bad52b17044/",
  P: "globalassets/new-structure/programmes/dp/pdfs/",
  U: "globalassets/new-structure/university-admission/pdfs/",
  R: "globalassets/new-structure/recognition/pdfs/",
};
const ibBriefs = Object.fromEntries(`
language-a-literature C curriculum.brief-languagea.literature-eng.pdf
language-a-language-and-literature C curriculum.brief-languagea.language.and.literature-eng.pdf
literature-and-performance P lit-performance-subject-brief-en.pdf
classical-languages P classical-language-sl-hl-en.pdf
language-ab-initio C lang-ab-initio-2018-en.pdf
language-b C lang-b-2018-en.pdf
business-management/sl P business-management-sl-subject-brief-en.pdf
business-management/hl P business-management-hl-subject-brief-en.pdf
digital-society R digital-society-subject-brief-en.pdf
economics/sl P sl-economics-en.pdf
economics/hl P hl-economics-en.pdf
geography C geography-sl-hl-2017-en.pdf
global-politics U global-politics-sl-hl-subject-brief-en.pdf
history/sl P history-sl-2020-eng.pdf
history/hl P history-hl-2020-eng.pdf
philosophy U dp-philosophy-brief-sl-hl-en.pdf
psychology P psychology-2019.pdf
social-and-cultural-anthropology C social-and-cultural-anthropology-sl-hl-2017-en.pdf
world-religions P 3_worldreligionssl.pdf
biology R dp_sciences_biology_subject-brief_jan_2022_e.pdf
chemistry R dp_sciences_chemistry_subject-brief_jan_2022_e.pdf
computer-science/sl P computer-science---standard-level.pdf
computer-science/hl P computer-science---higher-level.pdf
design-technology/sl P design-technology---sl.pdf
design-technology/hl P design-technology--hl.pdf
environmental-systems-and-societies U environmental-systems-and-societies-subject-brief-en.pdf
physics R dp_sciences_physics_subject-brief_jan_2022_e.pdf
sports-exercise-and-health-science U sports-exercise-health-science-september-session-en.pdf
dance/sl P 6_dancesl.pdf
dance/hl P 6_dancehl.pdf
film C film-sl-hl-2017-en.pdf
music P dp-subject-brief-music-2020-en.pdf
theatre P theatre-subject-brief-sl-hl-en.pdf
visual-arts/sl P visual-arts---sl.pdf
visual-arts/hl P visual-arts---hl.pdf
creativity-activity-service C cas-2016-english-1st-final-web.pdf
theory-of-knowledge P tok-sb-english.pdf
`.trim().split("\n").map(line => {
  const [key, prefix, filename] = line.split(" ");
  return [key, "https://www.ibo.org/" + ibPdfRoots[prefix] + filename];
}));
ibBriefs["extended-essay"] = "https://www.ibo.org/contentassets/40de1280e31f4cd582b96d9ffd7e31f2/extended-essay-brief-2016-en.pdf";
const ibNext = Object.fromEntries(`
language-ab-initio 2029 P sb_ab_initio_en.pdf
language-b 2029 P sb_lang_b_en.pdf
history 2028 P dp-history-sb-en.pdf
psychology 2027 P dp_psychology_subjectbrief_en.pdf
computer-science 2027 U dp_comp_sci_subjectbrief_en.pdf
design-technology 2027 U dp_destech_subjectbrief_en.pdf
dance 2029 P sb_dance_en.pdf
visual-arts 2027 U dp_vis-arts_subjectbrief_en.pdf
extended-essay 2027 U ee_subjectbrief_en.pdf
world-religions 2029 P sb_rel_soc_en.pdf
`.trim().split("\n").map(line => {
  const [key, year, prefix, filename] = line.split(" ");
  return [key, { year, url: "https://www.ibo.org/" + ibPdfRoots[prefix] + filename }];
}));
function set(key: string, label: string, url: string) {
  (specs[key] ??= []).push({ label, url });
}
for (const group of ibGroups) {
  for (const s of group.subjects) {
    const subject = slugify(s.name);
    for (const board of s.levels) {
      const key = `ib/${subject}/${board}`;
      const exact = ibSuffix[subject];
      if (subject === "marine-science") {
        set(key, "IB Marine Science syllabus guide (SL, last assessment 2025)", "https://www.ibo.org/globalassets/new-structure/university-admission/pdfs/subject-guides/marine-science-guide-sbs-last-assessment-2025.pdf");
      } else if (subject === "information-technology-in-a-global-society-itgs") {
        set(key, "IB course list and ITGS subject archive (withdrawn)", "https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/all-dp-subjects-list-en.pdf");
      } else if (subject === "mathematics-analysis-and-approaches" || subject === "mathematics-applications-and-interpretation") {
        const analysis = subject === "mathematics-analysis-and-approaches";
        set(key, "IB subject brief (current, final assessment 2028)", "https://www.ibo.org/contentassets/5895a05412144fe890312bad52b17044/subject-brief-dp-math-" + (analysis ? "analysis-and-approaches" : "applications-and-interpretations") + "-en.pdf");
        set(key, "IB subject brief (first assessment 2029)", "https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/sb_maths_" + (analysis ? "analysis" : "application") + "_en.pdf");
      } else if (ibBriefs[subject + "/" + board] || ibBriefs[subject]) {
        const currentLabel = subject === "extended-essay" ? "IB Extended Essay brief (2018 assessment edition)" : "IB subject brief (PDF)";
        set(key, currentLabel, ibBriefs[subject + "/" + board] || ibBriefs[subject]);
        if (ibNext[subject]) {
          const { year, url } = ibNext[subject];
          set(key, subject === "world-religions" ? "Replacement: Religion and Societies (first assessment 2029)" : "IB subject brief (first assessment " + year + ")", url);
        }
      } else if (exact) {
        set(key, board === "core" ? "Official IB core curriculum guidance" : "Official IB subject brief and syllabus overview", ib + exact);
      } else if (subject.endsWith("-a-literature")) {
        set(key, "IB Language A: Literature subject brief", ibBriefs["language-a-literature"]);
      } else {
        set(key, "IB programme curriculum and limited-availability subject guidance", ib);
      }
    }
  }
}
for (const [key, item] of Object.entries(oxford)) {
  if (item.source?.url.startsWith("https://www.oxfordaqa.com/qualification/")) {
    set(key, "OxfordAQA qualification and specification", item.source.url);
  }
}
const cam = "https://www.cambridgeinternational.org/";
const pe = "https://qualifications.pearson.com/";
set("igcse/dutch-first-language/cambridge", "Cambridge syllabus 0503 (2017–19, archived)", cam + "images/203213-2017-2019-syllabus.pdf");
set("igcse/physical-science/cambridge", "Cambridge syllabus 0652 (2025–26)", cam + "Images/664641-2025-2026-syllabus.pdf");
set("igcse/psychology/cambridge", "Cambridge syllabus 0266 (2027–29)", cam + "Images/718092-2027-2029-syllabus.pdf");
set("igcse/setswana-first-language/cambridge", "Cambridge syllabus 0698 (2025–27)", cam + "Images/663220-2025-2027-syllabus.pdf");
set("igcse/setswana-first-language/cambridge", "Cambridge syllabus 0698 (2028–30)", cam + "Images/744832-2028-2030-syllabus.pdf");
set("igcse/english-as-an-additional-language/cambridge", "Cambridge syllabus 0472 (2026–28)", cam + "Images/697158-2026-2028-syllabus.pdf");
set("igcse/english-as-an-additional-language/cambridge", "Cambridge syllabus 0472 (2029–30)", cam + "Images/764286-2029-2030-syllabus.pdf");
set("igcse/english-as-an-additional-language/cambridge", "Cambridge syllabus 0772 (9–1, 2026–28)", cam + "Images/697231-2026-2028-syllabus.pdf");
set("igcse/english-as-an-additional-language/cambridge", "Cambridge syllabus 0772 (9–1, 2029–30)", cam + "Images/764349-2029-2030-syllabus.pdf");
set("igcse/chinese-mandarin-foreign-language/edexcel", "Pearson Edexcel Chinese 4CN1 specification", pe + "en/qualifications/edexcel-international-gcses/international-gcse-chinese-2017.html");
set("igcse/english-language-b/edexcel", "Pearson Edexcel English Language B 4EB1 specification", pe + "content/dam/pdf/International%20GCSE/English%20Language%20B/2016/Specification%20and%20sample%20assessments/international-gcse-english-lang-b-specification.pdf");
set("igcse/science-single-award/edexcel", "Pearson Edexcel Science Single Award 4SS0 specification", pe + "content/dam/pdf/International%20GCSE/Science%20%28Single%20Award%29/2017/specification-and-sample-assessments/9781446934302-int-gcse-science-sa-spec-web.pdf");
set("ap/ap-business-with-personal-finance/collegeboard", "AP Course and Exam Description (effective fall 2026)", "https://apcentral.collegeboard.org/media/pdf/ap-business-personal-finance-course-and-exam-description.pdf");
set("ap/ap-networking/collegeboard", "AP Networking Course Framework", "https://apcentral.collegeboard.org/media/pdf/ap-networking-course-framework.pdf");
set("level-2/additional-maths/wjec", "WJEC Additional Mathematics 5322Q0 specification (from 2026)", "https://www.wjec.co.uk/media/tttbbons/wjec-level-2-additional-mathematics-specification-e.pdf");
set("level-2/additional-maths/wjec", "WJEC Additional Mathematics 9550 legacy specification", "https://www.wjec.co.uk/media/imwdehs4/wjec-level-2-certificate-in-additional-mathematics-specification-2010-040121-e.pdf");
writeFileSync("src/lib/paperArchives/public-specifications.json", JSON.stringify(specs, null, 2) + "\n");
