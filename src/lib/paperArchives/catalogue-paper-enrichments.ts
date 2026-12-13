import { pastPaperKey, type PastPaper, type SubjectPastPapers } from "../pastPapers";

const caBase = "https://www.cambridgeinternational.org/Images/";
type CambridgeSpecimen = [paper: number, question: number, scheme: number | null, minutes: number, marks: number, tier?: "Core" | "Extended"];
function cambridgeSpecimens(year: number, code: string, rows: CambridgeSpecimen[], scale?: "A*–G" | "9–1"): PastPaper[] {
  return rows.map(([paper, question, scheme, durationMinutes, maxMarks, tier]) => ({
    year, session: `Specimen (${year})`, title: `Paper ${paper} · ${year} specimen`, group: `Paper ${paper}`,
    code: `${code}/${String(paper).padStart(2, "0")}`, legacy: true, kind: "specimen",
    variant: [scale, tier].filter(Boolean).join(" · ") || undefined,
    questionPaper: `${caBase}${question}-${year}-specimen-paper-${paper}.pdf`,
    ...(scheme ? { markScheme: `${caBase}${scheme}-${year}-specimen-paper-${paper}-mark-scheme.pdf` } : {}),
    durationMinutes, maxMarks,
  }));
}

const aqa = "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes";
const athena = "https://athenatuition.co.uk/wp-content/uploads/2020/10/";
const legacyMaths: PastPaper[] = [[2016, "November", "NOV16"], [2016, "June", "JUN16"], [2015, "November", "NOV15"]].flatMap(([year, month, series]) =>
  [1, 2].map(paper => {
    const partOne = paper === 1;
    const prefix = `AQA-43651-Higher-non-calculator-${series}`;
    return {
      year: Number(year), session: `${month} ${year}`, title: `Paper ${paper} · Linear B · Higher`, group: `Paper ${paper}`,
      code: `4365/${paper}H`, kind: "past", variant: "Higher", legacy: true,
      questionPaper: athena + (partOne ? `${prefix}-Questions.pdf` : `AQA-43652H-QP-${series === "NOV15" ? "G-" : ""}${series}.pdf`),
      markScheme: athena + (partOne ? `${prefix}-Mark-Scheme.pdf` : `AQA-43652H-W-MS-${series}.pdf`),
      questionPaperLabel: "Question Paper (archive)", markSchemeLabel: "Mark Scheme (archive)",
      durationMinutes: partOne ? 90 : 120, maxMarks: partOne ? 70 : 105,
    };
  }),
);

const modularLegacyMaths: PastPaper[] = [1,2,3].flatMap(unit => (["F","H"] as const).map(tier => {
  const variant = tier === "F" ? "Foundation" : "Higher";
  const root = `https://revisionmaths.com/sites/mathsrevision.net/files/imce/AQA-4360${unit}${tier}`;
  return {
    year:2016, session:"June 2016", title:`Unit ${unit} · 4360 Modular · ${variant}`, group:`Unit ${unit}`, code:`4360/${unit}${tier}`,
    legacy:true, kind:"past", variant, durationMinutes:[60,75,90][unit-1], maxMarks:[54,66,80][unit-1],
    questionPaper:`${root}-QP-JUN16.pdf`, markScheme:`${root}-W-MS-JUN16.pdf`,
    questionPaperLabel:"Question Paper (archive)", markSchemeLabel:"Mark Scheme (archive)",
  };
}));
const mathSpecimens: PastPaper[] = [1,2,3].flatMap(paper => (["F","H"] as const).map(tier => {
  const variant = tier === "F" ? "Foundation" : "Higher";
  const root = "https://filestore.aqa.org.uk/resources/mathematics/AQA-8300" + paper + tier;
  return {
    year: 0, session: "Specimen", title: `Paper ${paper} · ${variant} · Specimen`, group: `Paper ${paper}`, code: `8300/${paper}${tier}`, kind: "specimen",
    variant, durationMinutes: 90, maxMarks: 80, questionPaper: root+"-SQP.PDF", markScheme: root+"-SMS.PDF",
  };
}));
const pearson = "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/";
const pChem = pearson + "Chemistry/2003/Exam%20materials/";
const pDouble = pearson + "Science%20(Double%20Award)/2003/Exam%20materials/";
const legacyNov = "https://freeexampapers.com/exam-papers/IGCSE/Science-(Double-Award)/Edexcel/2006-Nov/";
const legacyJun = "https://freeexampapers.com/exam-papers/IGCSE/Chemistry/Edexcel/2007-Jun/";
type LegacyChem = {part:"1F" | "2H" | "3"; duration:number; marks:number; tier?:"Foundation"|"Higher"; code:"1F" | "2H" | "03"};
const chemParts: LegacyChem[] = [
  {part:"1F", duration:90, marks:100, tier:"Foundation", code:"1F"},
  {part:"2H", duration:120, marks:120, tier:"Higher", code:"2H"},
  {part:"3", duration:75, marks:50, code:"03"},
];
const legacyChemistry: PastPaper[] = [2006, 2007].flatMap(year => chemParts.map(({part,duration,marks,tier,code}) => {
  const early = year === 2006;
  return {
    year, session: early ? "November 2006" : "June 2007", title: part === "3" ? "Paper 3 · Alternative to Coursework" : `Paper ${part} · ${tier}`,
    group: `Paper ${Number(part[0])}`, code: `4335/${part}`, kind: "past", legacy: true,
    ...(tier ? {variant:tier} : {}), durationMinutes: duration, maxMarks: marks,
    questionPaper: early ? (part === "2H" ? legacyNov + "4335-2H.pdf" : pDouble + `4335-${code}.pdf`) : legacyJun + `4335_${code}_que_200705${part === "3" ? "17":"16"}.pdf`,
    markScheme: early ? legacyNov + "4335_IGCSE_Chemistry_msc_20070104.pdf" : legacyJun + `4335_${code}_rms_20070822.pdf`,
    examinerReport: pChem + (early ? "301898_4335_IGCSE_Chemistry_rep_20070111.pdf" : "314785_4335_IGCSE_Chemistry_rep_20070816.pdf"),
    questionPaperLabel: early && part !== "2H" ? "Question Paper" : "Question Paper (archive)",
    markSchemeLabel: early ? "Combined Mark Scheme (archive)" : "Mark Scheme (archive)",
  };
}));

// Publisher originals from the legacy GBY specification, independently indexed
// under exact series, unit and tier. No inferred scheme is linked.
const cceaBiologyParts = {
  GBY11: {unit: 1, tier: "Foundation", minutes: 75, marks: 80},
  GBY12: {unit: 1, tier: "Higher", minutes: 90, marks: 100},
  GBY21: {unit: 2, tier: "Foundation", minutes: 90, marks: 90},
  GBY22: {unit: 2, tier: "Higher", minutes: 105, marks: 115},
} as const;
const cceaBiology: [number, keyof typeof cceaBiologyParts, number, number?][] = [
  [2015,"GBY12",16689,16059],[2016,"GBY11",19113,18671],[2016,"GBY12",20357,18672],
  [2016,"GBY21",19228],[2016,"GBY22",20475,18768],[2017,"GBY12",22643,22079],[2017,"GBY21",28181,22135],
  [2017,"GBY22",26172,22134],[2018,"GBY12",27995],
];
function cceaBiologyUrl(year: number, id: number) {
  return `https://revisionscience.com/sites/revisionscience.com/files/imce/GCSE-BIOL-Past-Papers--Mark-Schemes--Standard-MayJune-Series-${year}-${id}.pdf`;
}

const cceaPhysics: [number, string, number, number?][] = [
  [2014,"GPH21",16818],[2014,"GPH22",16819],[2015,"GPH22",16817,15975],
  [2016,"GPH21",19263],[2016,"GPH22",19286,18592],[2017,"GPH11",27664],[2017,"GPH12",27740,22072],
];
function cceaPhysicsUrl(year: number, id: number) {
  return `https://revisionscience.com/sites/revisionscience.com/files/imce/GCSE-PHYS-Past-Papers--Mark-Schemes--Standard-MayJune-Series-${year}-${id}.pdf`;
}

const previousCombined: PastPaper[] = ([
  ["BL","Biology"],["CH","Chemistry"],["PH","Physics"],
] as const).flatMap(([subject, title]) => [1,2].flatMap(unit => (["F","H"] as const).map(tier => {
  const code = `${subject}${unit}${tier}P`;
  const variant = tier === "F" ? "Foundation" : "Higher";
  const root = "https://revisionscience.com/sites/revisionscience.com/files/imce/AQA-"+code;
  return {
    year:2016, session:"June 2016", title:`${unit===1?"Science A":"Additional Science"} · ${title} Unit ${unit} · ${variant}`,
    group:`Unit ${unit}`, code:`${unit===1?"4405":"4408"}/${code}`, kind:"past", legacy:true, variant,
    durationMinutes:60, maxMarks:60, questionPaper:root+"-QP-JUN16.pdf",
    markScheme:root+(code==="CH2HP"?"-W-MS-JUN16-1.pdf":"-W-MS-JUN16.pdf"),
    questionPaperLabel:"Question Paper (archive)", markSchemeLabel:"Mark Scheme (archive)",
  };
})));
const previousEnglish: PastPaper[] = (["F","H"] as const).map(tier => {
  const variant = tier === "F" ? "Foundation" : "Higher";
  const code="ENG1"+tier;
  const archive = "https://revisionworld.com/sites/revisionworld.com/files/imce/AQA-"+code;
  return {
    year:2016, session:"June 2016", title:`Understanding and producing non-fiction texts · ${variant}`, group:"Unit 1", code:`4705/${code}`,
    legacy:true, kind:"past", variant, durationMinutes:135, maxMarks:80,
    questionPaper:archive+"-QP-JUN16.pdf", markScheme:archive+"-W-MS-JUN16.pdf",
    extras:[{label:"Source insert (archive)", url:`https://mmerevise.co.uk/app/uploads/2017/11/AQA-${code}-INS-JUN16.pdf`}],
    questionPaperLabel:"Question Paper (archive)", markSchemeLabel:"Mark Scheme (archive)",
  };
});

export function fillVerifiedPaperAttachments(key: string, archive?: SubjectPastPapers): SubjectPastPapers | undefined {
  if (!archive) return archive;
  const variants = ialKnownVariants[key];
  if (variants) {
    const byUrl = new Map(variants.map(row => {
      const paper = pearsonIalVariant(row);
      return [paper.questionPaper, paper] as const;
    }));
    return { ...archive, papers: archive.papers.map(paper => {
      const verified = byUrl.get(paper.questionPaper);
      if (!verified || paper.code === verified.code && paper.questionPaperOutboundOnly) return paper;
      return {
        ...paper, ...verified, savedProgressKey: pastPaperKey(paper),
      };
    }) };
  }
  if (key === "gcse/mathematics/ocr") return { ...archive, papers: archive.papers.map(p =>
    p.session === "November 2016" && p.code === "J567/03" && !p.markScheme
      // OCR's slug incorrectly says Foundation; its cover verifies Higher J567/03.
      ? { ...p, markScheme: "https://www.ocr.org.uk/Images/462030-mark-scheme-unit-j567-03-mathematics-b-foundation-tier-november.pdf" }
      : p
  ) };
  if (key !== "igcse/chemistry/edexcel") return archive;
  const earlyCombined = "269540_IGCSE_Chemistry_4335_7163_MS_Examiner_Report___June_2005.pdf";
  const combined: Record<string, [string, string]> = {
    "May 2005": [earlyCombined, earlyCombined],
    "November 2005": ["260036_IGCSE_Chemistry_4335_Mark_Scheme_Nov_05_FINAL.pdf","269541_IGCSE_Chemistry_4335_CE_s_Reports_Nov_05_FINAL.pdf"],
    "June 2009": ["4335_IGCSE_Chemistry_msc_20090717_UG021456.pdf","4335_IGCSE_rep_200908_UG021456.pdf"],
  };
  return { ...archive, papers: archive.papers.map(p => {
    const pair = combined[p.session];
    if (pair && /^4335\/(?:1F|2H|3)$/.test(p.code ?? "")) return {
      ...p, markScheme: p.markScheme ?? pChem + pair[0], examinerReport: p.examinerReport ?? pChem + pair[1],
    };
    if (p.session === "June 2014" && !p.code && /Paper [12]CR? - June 2014/.test(p.title)) return {
      ...p, durationMinutes: p.durationMinutes ?? (p.group === "Paper 1" ? 120 : 60),
      maxMarks: p.maxMarks ?? (p.group === "Paper 1" ? 120 : 60),
    };
    return p;
  }) };
}

const revisionMaths = "https://revisionmaths.com/sites/mathsrevision.net/files/imce/";
const cceaMaths: [number, 3|4, string, boolean?][] = [
  [2015,3,"GCSE-MATHS-T3JUNE15P.pdf",true],[2015,4,"GCSE-MATHS-T4JUNE15P.pdf"],
  [2016,3,"GCSE-MATH-Past-Papers--Mark-Schemes--Standard-MayJune-Series-2016-18304.pdf"],
  [2016,4,"GCSE-MATH-Past-Papers--Mark-Schemes--Standard-MayJune-Series-2016-18307.pdf"],
  [2017,4,"GCSE-MATH-Past-Papers--Mark-Schemes--Standard-MayJune-Series-2017-21768.pdf"],
  [2018,3,"GCSE-MATH-Past-Papers--Mark-Schemes--Standard-MayJune-Series-2018-26250.pdf"],
];
const wjecMaths: [number, string, "Foundation"|"Higher", number, string?][] = [
  [1,"03","Foundation",105,"15"],[1,"05","Higher",120,"17"],[2,"06","Higher",120,"18"],
];
const wjecOldModules = [
  ["0976","C4","Core Mathematics 4"],["0977","FP1","Further Pure Mathematics 1"],["0980","M1","Mechanics 1"],
  ["0981","M2","Mechanics 2"],["0982","M3","Mechanics 3"],["0983","S1","Statistics 1"],["0984","S2","Statistics 2"],["0985","S3","Statistics 3"],
] as const;
const wjecGce: PastPaper[] = wjecOldModules.map(([code,module,title])=>({
  year:2016, session:"June 2016", title:`${module} · ${title}`, group:module, code:`${code}/01`,
  legacy:true, kind:"past", durationMinutes:90,
  questionPaper:revisionMaths+`s16-${code}-01.pdf`, questionPaperLabel:"Question Paper (archive)",
  ...(code==="0983"?{markScheme:revisionMaths+"s16-mathematics---0983-01-gce-maths-s1-ms-summ1-ms.pdf",markSchemeLabel:"Mark Scheme (archive)"}:{}),
}));
const ialMathsBase = "https://qualifications.pearson.com/content/dam/pdf/International-Advanced-Level/Mathematics/2018/Exam-materials/";
type IalMathsRow = [unit: string, label: string, variant: "01A" | "01R", date: string, supportDate: string];
function pearsonIalVariant([unit,label,variant,date,supportDate]: IalMathsRow): PastPaper {
  const year = Number(date.slice(0,4));
  const file = `${unit.toLowerCase()}-${variant.toLowerCase()}`;
  return {
    year, session: `June ${year}`, title: `${label} (${variant})`, group: label.slice(label.lastIndexOf(" ") + 1),
    code: `${unit}/${variant}`, kind:"past",
    questionPaper: `${ialMathsBase}${file}-que-${date}.pdf`,
    markScheme: `${ialMathsBase}${file}-rms-${supportDate}.pdf`,
    examinerReport: `${ialMathsBase}${file}-pef-${supportDate}.pdf`,
    questionPaperOutboundOnly: true,
  };
}
const ialAsMaths: IalMathsRow[] = [
  ["WMA11","Pure Mathematics P1","01A","20250509","20250814"],
  ["WMA12","Pure Mathematics P2","01A","20250514","20250814"],
  ["WMA11","Pure Mathematics P1","01R","20240510","20240815"],
  ["WMA12","Pure Mathematics P2","01R","20240515","20240815"],
];
const ialMechanics: IalMathsRow = ["WME02","Mechanics M2","01A","20250603","20250814"];
const ialAMaths: IalMathsRow[] = [
  ["WMA13","Pure Mathematics P3","01A","20250530","20250814"],
  ["WMA14","Pure Mathematics P4","01A","20250606","20250814"],
  ialMechanics,
];
const ialFurtherMaths: IalMathsRow[] = [
  ["WFM02","Further Pure Mathematics FP2","01A","20250604","20250814"],
  ialMechanics,
];

const ialKnownVariants: Readonly<Record<string, IalMathsRow[]>> = {
  "as-level/mathematics/edexcel-ial": ialAsMaths,
  "a-level/mathematics/edexcel-ial": ialAMaths,
  "a-level/further-mathematics/edexcel-ial": ialFurtherMaths,
};

export const cataloguePaperEnrichments: Readonly<Record<string, SubjectPastPapers>> = {
  "as-level/mathematics/edexcel-ial": { papers: ialAsMaths.map(pearsonIalVariant) },
  "a-level/mathematics/edexcel-ial": { papers: ialAMaths.map(pearsonIalVariant) },
  "a-level/further-mathematics/edexcel-ial": { papers: ialFurtherMaths.map(pearsonIalVariant) },
  "gcse/mathematics/ccea": { papers: cceaMaths.map(([year, unit, file, bundled]) => ({
    year, session:`June ${year}`, title:`Unit T${unit} · Higher calculator`, group:`Unit T${unit}`, code:`GMT${unit}1`,
    legacy:true, kind:"past", variant:"Higher", durationMinutes:120, maxMarks:100,
    questionPaper:revisionMaths+file,
    questionPaperLabel:bundled?"Question Paper + Mark Scheme (archive)":"Question Paper (archive)",
    ...(bundled?{markScheme:revisionMaths+file,markSchemeLabel:"Mark Scheme (included in paper PDF)"}:{}),
  })) },
  "gcse/mathematics/wjec": { papers: wjecMaths.map(([paper, component, variant, durationMinutes, scheme]) => ({
    year:2016, session:"June 2016", title:`Paper ${paper} · 4370 Linear · ${variant}`, group:`Paper ${paper}`, code:`4370/${component}`,
    legacy:true, kind:"past", variant, durationMinutes,
    questionPaper:`${revisionMaths}s16-4370-${component}.pdf`, questionPaperLabel:"Question Paper (archive)",
    ...(scheme?{markScheme:`${revisionMaths}s16-mathematics${scheme}-ms.pdf`,markSchemeLabel:"Mark Scheme (archive)"}:{}),
  })) },
  "a-level/mathematics/wjec": { papers: wjecGce.filter(p => !p.group.startsWith("FP")) },
  "a-level/further-mathematics/wjec": { papers: wjecGce.filter(p => p.group.startsWith("FP")) },
  "gcse/biology/ccea": {
    legacySource: {label: "CCEA Biology original legacy archive (Revision Science)",url:"https://revisionscience.com/gcse-revision/biology/biology-gcse-past-papers/ccea-gcse-biology-past-papers"},
    papers: cceaBiology.map(([year, code, question, scheme]) => {
      const part = cceaBiologyParts[code];
      return {
        year, session: `June ${year}`, title: `Unit ${part.unit} · ${part.tier}`, group: `Unit ${part.unit}`, code, kind:"past",
        legacy:true, variant:part.tier, durationMinutes:part.minutes, maxMarks:part.marks,
        questionPaper: cceaBiologyUrl(year,question), questionPaperLabel:"Question Paper (archive)",
        ...(scheme ? {markScheme:cceaBiologyUrl(year,scheme), markSchemeLabel:"Mark Scheme (archive)"} : {}),
      };
    }),
  },
  "gcse/physics/ccea": { papers: cceaPhysics.map(([year, code, question, scheme]) => {
    const unit = code[3] === "1" ? 1 : 2;
    const variant = code.endsWith("1") ? "Foundation" : "Higher";
    const part = cceaBiologyParts[`GBY${code.slice(-2)}` as keyof typeof cceaBiologyParts];
    return {
      year, session:`June ${year}`, title:`Unit ${unit} · ${variant}`, group:`Unit ${unit}`, code, kind:"past",
      legacy:true, variant, durationMinutes:part.minutes, maxMarks:part.marks,
      questionPaper:cceaPhysicsUrl(year,question), questionPaperLabel:"Question Paper (archive)",
      ...(scheme ? {markScheme:cceaPhysicsUrl(year,scheme), markSchemeLabel:"Mark Scheme (archive)"} : {}),
    };
  }) },
  "gcse/english-language/aqa": { papers: previousEnglish },
  "igcse/chemistry/cambridge": { papers: cambridgeSpecimens(2020, "0620", [
    [1,415917,415913,45,40,"Core"],[2,415920,415921,45,40,"Extended"],[3,415926,415924,75,80,"Core"],
    [4,415929,415927,75,80,"Extended"],[5,415933,415932,75,40],[6,415939,415936,60,40],
  ], "A*–G") },
  "igcse/mathematics/cambridge": { papers: cambridgeSpecimens(2020, "0580", [
    [1,415732,415728,60,56,"Core"],[2,415739,415736,90,70,"Extended"],[3,415744,null,120,104,"Core"],[4,415748,null,150,130,"Extended"],
  ], "A*–G") },
  "as-level/biology/cambridge": { papers: cambridgeSpecimens(2016, "9700", [[2,165260,165234,75,60],[3,164952,164858,120,40]]) },
  "a-level/biology/cambridge": { papers: cambridgeSpecimens(2016, "9700", [[4,165268,165238,120,100],[5,165262,165236,75,30]]) },
  "igcse/chemistry/edexcel": { papers: [...legacyChemistry, {
    year:2006, session:"June 2006", title:"Paper 1F · Foundation", group:"Paper 1", code:"4335/1F", legacy:true, kind:"past",
    variant:"Foundation", durationMinutes:90, maxMarks:100,
    questionPaper:pDouble+"QP%20May%2006%20Chemistry%201F.pdf", examinerReport:pChem+"272643_4335_IGCSE_Chemistry_rep_20060810.pdf",
  }] },
  "gcse/mathematics/aqa": { papers: [{
    year: 2019, session: "June 2019", title: "Paper 3 · Foundation", group: "Paper 3", code: "8300/3F", kind:"past",
    variant:"Foundation", durationMinutes:90, maxMarks:80,
    questionPaper: `${aqa}/2019/june/AQA-83003F-QP-JUN19.PDF`,
    markScheme: `${aqa}/2019/june/AQA-83003F-W-MS-JUN19.PDF`,
    examinerReport: `${aqa}/2019/june/AQA-83003F-WRE-JUN19.PDF`,
  }, ...mathSpecimens, ...legacyMaths, ...modularLegacyMaths] },
  "gcse/combined-science/aqa": { papers: [...previousCombined, ...(["F","H"] as const).map((tier): PastPaper => {
    const variant = tier === "F" ? "Foundation" : "Higher";
    const root = `${aqa}/2023/june/AQA-84653${tier}`;
    return {
      year: 2023, session: "June 2023", title: `Paper 3 · Synergy · ${variant}`, group: "Paper 3", code: `8465/3${tier}`,
      kind:"past", variant, durationMinutes:105, maxMarks:100,
      questionPaper: `${root}-QP-JUN23.PDF`, markScheme: `${root}-MS-JUN23.PDF`, examinerReport: `${root}-WRE-JUN23.PDF`,
    };
  })] },
};
