import type { ArchiveResource } from "../withdrawnQualificationCatalogue";
import legacyFolders from "./addons/free-exam-papers-legacy-folders.json";
import archivedFolders from "./addons/free-exam-papers-withdrawn-folders.json";
import cleanDocuments from "./addons/free-exam-papers-withdrawn-documents.json";

function lookup<T>(data: Readonly<Record<string, T>>, key: string) {
  return Object.hasOwn(data, key) ? data[key] : undefined;
}

/** A folder is a discovery source, never evidence that every file is clean. */
export function legacyDiscoveryFolders(courseKey: string): readonly ArchiveResource[] {
  const folderKey = courseKey === "as-level/biology/aqa" ? "a-level/biology/aqa" : courseKey;
  return lookup(legacyFolders as Record<string, ArchiveResource[]>, folderKey) ?? [];
}

export function withdrawnDiscoveryFolders(category: string, subject: string, code?: string): readonly ArchiveResource[] {
  const data = archivedFolders as Record<string, ArchiveResource[]>;
  return [
    ...(lookup(data, `${category}/${subject}`) ?? []),
    ...(code ? lookup(data, `${category}/${code}`) ?? [] : []),
  ];
}

export function recoveredWithdrawnDocuments(category: string, subject: string, code?: string): readonly ArchiveResource[] {
  const data = cleanDocuments as Record<string, ArchiveResource[]>;
  return [
    ...(lookup(data, `${category}/${subject}`) ?? []),
    ...(code ? lookup(data, `${category}/${code}`) ?? [] : []),
  ];
}

const ocrLegacySpecifications = {
  ocr: { label: "OCR legacy Maths and Further Maths specification (3890–3892 / 7890–7892)", href: "https://www.ocr.org.uk/Images/67746-specification.pdf" },
  mei: { label: "OCR MEI legacy Maths and Further Maths specification (3895–3898 / 7895–7898)", href: "https://www.ocr.org.uk/Images/82453-specification-from-june-2013-.pdf" },
};
const gcseLegacySpecifications: Readonly<Record<string, ArchiveResource[]>> = {
  "gcse/mathematics/ocr": [
    { label:"OCR Mathematics A legacy specification (J562)",href:"https://www.ocr.org.uk/Images/83249-specification.pdf" },
    { label:"OCR Mathematics B legacy specification (J567)",href:"https://www.ocr.org.uk/images/82549-specification.pdf" },
  ],
  "gcse/mathematics/edexcel": [
    { label:"Pearson Mathematics A (1MA0) sample papers and schemes",href:"https://qualifications.pearson.com/content/dam/pdf/GCSE/Mathematics%20A/2010/Specification%20and%20sample%20assessments/Maths_SAMs2.pdf" },
    { label:"Pearson guide to legacy specifications 1380, 2381 and their successors",href:"https://qualifications.pearson.com/content/dam/pdf/GCSE/Mathematics%20A/2010/Teaching%20and%20learning%20materials/Guide%20to%20GCSE%20Mathematics%202010.pdf" },
  ],
};

export function verifiedLegacySupport(courseKey: string): readonly ArchiveResource[] {
  if (/^(?:as|a)-level\/biology\/aqa$/.test(courseKey)) {
    return [{ label: "AQA legacy Biology specification (AS 1411 / A Level 2411)", href: "https://mppe.org.uk/AQA-2410-W-SP.PDF" }];
  }
  if (/^(?:as|a)-level\/physics\/ocr-a$/.test(courseKey)) {
    return [{ label: "OCR legacy Physics A specification (H158 / H558)", href: "https://www.ocr.org.uk/Images/81024-specification.pdf" }];
  }

  if (/^(?:as|a)-level\/(?:further-)?mathematics\/ocr-[ab]$/.test(courseKey)) {
    return [courseKey.endsWith("ocr-a") ? ocrLegacySpecifications.ocr : ocrLegacySpecifications.mei];
  }
  return lookup(gcseLegacySpecifications, courseKey) ?? [];
}
