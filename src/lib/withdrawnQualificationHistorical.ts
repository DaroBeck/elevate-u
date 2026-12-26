import pearsonEarlierGceMathsDec24 from "./paperArchives/addons/pearson-earlier-gce-maths-dec24.json";
import pearsonEarlyIgcsesDec24 from "./paperArchives/addons/pearson-early-igcse-2003-dec24.json";
import pearsonLegacyRouteSpecsDec24 from "./paperArchives/addons/pearson-legacy-route-specs-dec24.json";
import legacySpecificationsPass2 from "./paperArchives/addons/legacy-ocr-wjec-specification-pass2.json";
import pearsonLegacyGceDec20 from "./paperArchives/addons/legacy-publisher-1220-1.json";
import publisherLegacyAdditionalDec20 from "./paperArchives/addons/legacy-publisher-1220-2.json";
import cambridgeDomesticLegacy from "./paperArchives/addons/verified-cambridge-domestic-historical-20261220.json";
import type { WithdrawalCollection, WithdrawalRecord } from "./withdrawnQualificationCatalogue";

const records = (names: readonly string[]): WithdrawalRecord[] => names.map(title => ({ title }));
const scottishTimeline = "https://www.gov.scot/publications/oecd-independent-review-curriculum-excellence-2020-2021-initial-evidence-pack/pages/5/";
const oLevelArchive = "https://www.cambridgeassessment.org.uk/our-research/archives-and-heritage/sample-exam-material/";
const qca = "https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/487051/2007-comparability-exam-standards-d-chapter2.pdf";
const diplomaList = "https://assets.publishing.service.gov.uk/media/5a74ec2ce5274a3cb2868456/DFE-RR125.pdf#page=13";
const principalLearning = "https://www.gov.uk/government/consultations/withdrawing-principal-learning-and-diploma-rules";
const diplomaSubjects = [
  "Construction and the Built Environment", "Engineering", "Information Technology", "Creative and Media",
  "Society, Health and Development", "Business, Administration and Finance", "Hair and Beauty Studies",
  "Hospitality", "Environmental and Land-Based Studies", "Manufacturing and Product Design",
  "Public Services", "Retail Business", "Sport and Active Leisure", "Travel and Tourism",
];
export const historicalPlaceholderTitles = new Set([
  "UK domestic GCE Ordinary Level (O Level)", "Certificate of Secondary Education (CSE)", "Scottish Standard Grade",
  "Scottish Access 2", "Scottish Access 3", "Scottish Intermediate 1", "Scottish Intermediate 2",
  "General National Vocational Qualification (GNVQ)", "Advanced Vocational Certificate of Education (AVCE)",
  "14–19 Diploma (Foundation, Higher and Advanced)", "Principal Learning",
]);
const cambridgeDomesticSamples = [
  ["legacy-cambridge-domestic-gce", "Historical Cambridge A Level specifications", "UK · Domestic GCE A Level"],
  ["legacy-cambridge-domestic-gcse", "Historical Cambridge GCSE specifications", "UK · Domestic GCSE"],
].map(([id, title, scope]): WithdrawalCollection => ({
  id, title, scope, classification: "superseded-specification",
  summary: "Original historical exam papers, syllabuses and companion documents from the Cambridge Assessment Archive. These are samples of older specifications, not a complete sitting index or a withdrawal of today's qualifications.",
  sources: [{label: "Cambridge Assessment Archive · sample exam material", href: oLevelArchive}],
  records: Object.entries(cambridgeDomesticLegacy).filter(([key]) => key.startsWith(id + "/"))
    .map(([, {title: subject, source}]) => ({title: subject, source})),
}));

export const historicalArchiveSubjects: readonly WithdrawalCollection[] = [
  ...cambridgeDomesticSamples,
  ...(pearsonEarlierGceMathsDec24 as readonly WithdrawalCollection[]),
  ...(pearsonEarlyIgcsesDec24 as readonly WithdrawalCollection[]),
  ...(pearsonLegacyGceDec20 as readonly WithdrawalCollection[]).map(group => ({
    ...group,
    records: [...group.records, ...((pearsonLegacyRouteSpecsDec24 as Readonly<Record<string, readonly WithdrawalRecord[]>>)[group.id] ?? [])],
  })),
  ...(publisherLegacyAdditionalDec20 as readonly WithdrawalCollection[]).map(group => ({
    ...group,
    records: [...group.records, ...((legacySpecificationsPass2.appendRecords as Readonly<Record<string, readonly WithdrawalRecord[]>>)[group.id] ?? []), ...((pearsonLegacyRouteSpecsDec24 as Readonly<Record<string, readonly WithdrawalRecord[]>>)[group.id] ?? [])],
  })),
  ...(legacySpecificationsPass2.newCollections as readonly WithdrawalCollection[]),
  {
    id:"domestic-o-level", title:"UK domestic GCE O Level", scope:"UK · GCE Ordinary Level",
    summary:"Historical domestic exams replaced by GCSEs. These are not Cambridge International O Levels.",
    sources:[{label:"Cambridge Assessment historical collections",href:oLevelArchive},{label:"Ofqual examination history",href:qca}],
    records:[
      ["Biology","biology"], ["Chemistry","chemistry"], ["English Language","english"], ["English Literature","english"], ["French","french"],
      ["History","history"], ["Mathematics","maths"], ["Physics","physics"],
    ].map(([title,path])=>({title,resources:[{label:"More O Level past papers from Cambridge Assessment",href:oLevelArchive+path+"/"}]})).concat(
      ["Agricultural Science","Environmental Science","General Science"].map(title=>({title,resources:[{label:"Cambridge Assessment historical subject research",href:"https://www.cambridgeassessment.org.uk/Images/research-matters-36-autumn-2023.pdf#page=15"}]})),
    ),
  },
  {
    id:"cse", title:"Certificate of Secondary Education (CSE)", scope:"UK · Regional examination boards",
    summary:"The regional school qualifications replaced by GCSEs. Surviving papers vary by region; only confirmed subjects are indexed here.",
    sources:[
      {label:"AQA historical CSE boards and records",href:"https://www.aqa.org.uk/contact-us/certificate-services/past-results-and-lost-certificates/cse-exams-taken-1965-1987"},
      {label:"Bodleian examiner archive catalogue",href:"https://www.bodleian.ox.ac.uk/sites/default/files/bodreader/documents/media/local-examinations-delegacy-le.pdf"},
    ],
    records:[
      {title:"Mathematics",source:qca},
      {title:"English Language",source:"https://www.gov.uk/government/publications/english-and-maths-requirements-in-apprenticeship-standards-at-level-2-and-above/english-qualifications-for-apprenticeships"},
    ],
  },
  {
    id:"gnvq", title:"General National Vocational Qualification (GNVQ)", scope:"UK · Vocational",
    summary:"Subject areas recorded in the Department for Education and Employment GNVQ award statistics.",
    sources:[{label:"Government GNVQ award data by subject",href:"https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/250879/5102.pdf#page=76"}],
    records: records(["Art and Design","Performing Arts","Media","Construction","Engineering","Manufacturing","Information Technology","Science","Land and Environment","Business","Retail and Distributive Services","Health and Social Care","Hospitality and Catering","Leisure and Tourism"]),
  },
  {
    id:"avce", title:"Advanced Vocational Certificate of Education (AVCE)", scope:"UK · Level 3 vocational",
    summary:"The pre-Applied GCE vocational programme. Final AVCE resits took place in January 2007.",
    sources:[{label:"Ofqual vocational qualification history",href:"https://www.gov.uk/government/publications/origins-and-evolution-of-the-caslo-approach-in-england/origins-and-evolution-of-the-caslo-approach-in-england-chapter-3-genesis"},{label:"UCAS historic AVCE subject list",href:"https://www.ucas.com/sites/default/files/2015-uk-qualifications.pdf#page=232"}],
    records: [
      ["Art and Design","AVCE and Double Award"], ["Business","ASVCE, AVCE and Double Award"],
      ["Construction and the Built Environment","AVCE and Double Award"], ["Engineering","ASVCE, AVCE and Double Award"],
      ["Health and Social Care","ASVCE, AVCE and Double Award"], ["Hospitality and Catering","AVCE and Double Award"],
      ["Information and Communication Technology","ASVCE, AVCE and Double Award"], ["Leisure and Recreation","AVCE and Double Award"],
      ["Manufacturing","AVCE and Double Award"], ["Media: Communication and Production","AVCE and Double Award"],
      ["Performing Arts","AVCE and Double Award"], ["Retail and Distributive Services","AVCE"],
      ["Science","AVCE and Double Award"], ["Travel and Tourism","AVCE and Double Award"],
    ].map(([title,detail])=>({title,detail})),
  },
  {
    id:"14-19-diploma", title:"14–19 Diploma", scope:"England · Foundation, Higher and Advanced",
    summary:"The subject pathways for the former 14–19 Diploma, separate from today's diplomas and technical qualifications.",
    sources:[{label:"Department for Education list of Diploma subjects",href:diplomaList},{label:"Ofqual withdrawal of Diploma rules",href:principalLearning}],
    records:records(diplomaSubjects),
  },
  {
    id:"principal-learning", title:"Principal Learning", scope:"England · Former Diploma subject qualifications",
    summary:"Principal Learning was the separately assessed subject qualification within the 14–19 Diploma.",
    sources:[{label:"Ofqual Principal Learning consultation and outcome",href:principalLearning},{label:"Department for Education list of pathways",href:diplomaList}],
    records:records(diplomaSubjects),
  },
  {
    id:"scottish-standard-grade", title:"Scottish Standard Grade", scope:"Scotland · SQA",
    summary:"Subjects listed in the SQA entries report. 2013 is the final year of the qualification family, not necessarily every subject.",
    sources:[
      {label:"SQA subject entries (2013)", href:"https://www.sqa.org.uk/sqa/files_ccc/ASR2013_StandardGrade.xls"},
      {label:"Scottish Government qualification timeline", href:scottishTimeline},
    ],
    records: records(["Classical Greek", "English", "English - Alternative Communication", "French", "Gaelic (Learners)", "Gàidhlig", "German", "Italian", "Latin", "Russian", "Spanish", "Urdu", "Accounting & Finance", "Mathematics", "Biology", "Chemistry", "Physics", "Science", "Classical Studies", "Contemporary Social Studies", "Economics", "Geography", "History", "Modern Studies", "Religious Studies", "Social & Vocational Skills", "Administration", "Business Management", "Computing Studies", "Craft & Design", "Graphic Communication", "Home Economics", "Technological Studies", "Art and Design", "Drama", "Music", "Physical Education"]),
  },
  {
    id:"scottish-intermediate-1", title:"Scottish Intermediate 1", scope:"Scotland · SQA",
    summary:"Subjects listed in the SQA entries report. 2015 is the final year of the qualification family, not necessarily every subject.",
    sources:[
      {label:"SQA subject entries (2015)", href:"https://www.sqa.org.uk/sqa/files_ccc/ASR2015_Intermediate1.xls"},
      {label:"Scottish Government qualification timeline", href:scottishTimeline},
    ],
    records: records(["Accounting", "Administration", "Applied Practical Electronics", "Art and Design", "Biology", "Business Management", "Care", "Chemistry", "Chinese Languages", "Classical Studies", "Computing Studies", "Drama", "Engineering Craft Skills", "English", "French", "Gaelic (Learners)", "Gàidhlig", "Geography", "Geology", "German", "Graphic Communication", "History", "Home Economics: Fashion and Textile Technology", "Home Economics: Health and Food Technology", "Home Economics: Lifestyle and Consumer Technology", "Hospitality: Practical Cookery", "Italian", "Latin", "Managing Environmental Resources", "Mathematics", "Media Studies", "Modern Studies", "Music", "Physical Education", "Physics", "Psychology", "Religious, Moral and Philosophical Studies", "Russian", "Spanish", "Travel and Tourism", "Woodworking Skills"]).concat([{title:"Economics", code:"C038 10", date:"2010 final diet", source:"https://www.sqa.org.uk/files/nq/Economics__Int1_valid_until_July_2010_only.pdf", detail:"SQA removed this course from the NQ Catalogue after diet 2010, before the rest of the Intermediate 1 family."}]),
  },
  {
    id:"scottish-intermediate-2", title:"Scottish Intermediate 2", scope:"Scotland · SQA",
    summary:"Subjects listed in the SQA entries report. 2015 is the final year of the qualification family, not necessarily every subject.",
    sources:[
      {label:"SQA subject entries (2015)", href:"https://www.sqa.org.uk/sqa/files_ccc/ASR2015_Intermediate2.xls"},
      {label:"Scottish Government qualification timeline", href:scottishTimeline},
    ],
    records: records(["Accounting", "Administration", "Art and Design", "Biology", "Biotechnology", "Business Management", "Care", "Care Issues for Society: Child Care", "Care Issues for Society: Older People", "Chemistry", "Chinese Languages", "Classical Greek", "Classical Studies", "Computing", "Creative Cake Production", "Drama", "Economics", "Electrical Installation Fundamentals", "Electronic and Electrical Fundamentals", "Engineering Craft Skills", "English", "English for Speakers of Other Languages", "French", "Gaelic (Learners)", "Gàidhlig", "Geography", "Geology", "German", "Graphic Communication", "Health and Safety in Care Settings", "History", "Home Economics: Fashion and Textile Technology", "Home Economics: Health and Food Technology", "Home Economics: Lifestyle and Consumer Technology", "Hospitality - General Operations", "Hospitality - Professional Cookery", "Hospitality: Practical Cookery", "Information Systems", "Italian", "Latin", "Managing Environmental Resources", "Mathematics", "Media Studies", "Modern Studies", "Music", "Philosophy", "Physical Education", "Physics", "Product Design", "Psychology", "Religious, Moral and Philosophical Studies", "Russian", "Selling Overseas Tourist Destinations", "Sociology", "Spanish", "Technological Studies", "Travel and Tourism", "Woodworking Skills"]),
  },
  {
    id:"scottish-access-2", title:"Scottish Access 2", scope:"Scotland · SQA",
    summary:"Subjects listed in the SQA entries report. 2015 is the final year of the qualification family, not necessarily every subject.",
    sources:[
      {label:"SQA subject entries (2015)", href:"https://www.sqa.org.uk/sqa/files_ccc/ASR2015_Access2.xls"},
      {label:"Scottish Government qualification timeline", href:scottishTimeline},
    ],
    records: records(["Art and Design", "Business", "Computing", "Computing Studies", "Drama", "English", "English and Communication", "Enterprise through Craft", "French", "German", "Home Economics", "Italian", "Managing Environmental Resources", "Mathematics", "Media Studies", "Music", "Personal Care", "Physical Education", "Religious, Moral and Philosophical Studies", "Science", "Social Subjects", "Spanish"]),
  },
  {
    id:"scottish-access-3", title:"Scottish Access 3", scope:"Scotland · SQA",
    summary:"Subjects listed in the SQA entries report. 2015 is the final year of the qualification family, not necessarily every subject.",
    sources:[
      {label:"SQA subject entries (2015)", href:"https://www.sqa.org.uk/sqa/files_ccc/ASR2015_Access3.xls"},
      {label:"Scottish Government qualification timeline", href:scottishTimeline},
    ],
    records: records(["Art and Design", "Biology", "Business", "Chemistry", "Chinese Languages", "Computing Studies", "Drama", "English", "English for Speakers of Other Languages", "Enterprise through Craft", "French", "Gaelic (Learners)", "Gàidhlig", "Geography", "Geology", "German", "History", "Home Economics: Fashion and Textile Technology", "Home Economics: Health and Food Technology", "Home Economics: Lifestyle and Consumer Technology", "Hospitality: Practical Cookery", "Italian", "Managing Environmental Resources", "Mathematics", "Media Studies", "Modern Studies", "Music", "Physical Education", "Physics", "Religious, Moral and Philosophical Studies", "Russian", "Social Subjects", "Spanish"]),
  },
];
