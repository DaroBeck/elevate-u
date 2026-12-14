export const aeaMathematicsRoute = "level-3/aea-mathematics/edexcel";

export const aeaMathematicsSource =
  "https://qualifications.pearson.com/en/qualifications/edexcel-a-levels/advanced-extension-award-mathematics-2018.html";

const base = "https://qualifications.pearson.com/content/dam/pdf/Advanced%20Extension%20Award/Mathematics/2018/specification-and-sample-assessment-materials/";

export const aeaMathematicsSpecification = base + "Spec_AEA_Mathematics.pdf";
export const aeaMathematicsSpecimen = base + "GCE_AEA_Mathematics_SAMs.pdf";

export const aeaMathematicsQualification = {
  level: "level-3",
  subject: "AEA Mathematics",
  board: { code: "edexcel", name: "Edexcel" },
  syllabusCode: "9811",
  docs: [
    { label: "Pearson Edexcel AEA Mathematics specification (9811)", url: aeaMathematicsSpecification },
    { label: "Pearson formulae and statistical tables booklet", url: base + "pearson-edexcel-a-level-gce-in-mathematics-formulae-book.pdf" },
    { label: "Pearson’s guide to AEA Mathematics", url: "https://qualifications.pearson.com/en/qualifications/edexcel-a-levels/about/aea-qualifications.html" },
    { label: "Legacy 9801 guidance for students and centres", url: "https://qualifications.pearson.com/content/dam/pdf/Advanced%20Extension%20Award/Mathematics/2013/136296_uk_quals_aea_9801_ri_spms_25978.PDF#page=16" },
  ],
  source: aeaMathematicsSource,
};
