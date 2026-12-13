// Levels from the IB's dated All Diploma Programme subjects list, 2026,
// pp. 1–5. Named languages use the corresponding published shared guide.
// The transcript list is not a promise that every school offers each option.
export const officialIbSubjectList = "https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/all-dp-subjects-list-en.pdf";
type Level = "sl" | "hl";
const sl: Level[] = ["sl"];
const both: Level[] = ["sl", "hl"];
const names = (text: string) => text.split(",").map(name => name.trim());

const literatureSL = names("Belarusian, Bemba, Chichewa, Dzongkha, Guarani, Kazakh, Kinyarwanda, Luganda, Malagasy, Malayalam, Ndebele, Punjabi, Shona, Sinhala, Somali, Tajik, Tamil, Telugu, Tibetan, Uyghur, Welsh");
const literatureBoth = names("Afrikaans, Albanian, Amharic, Arabic, Armenian, Azerbaijani, Bengali, Bosnian, Bulgarian, Burmese, Catalan, Chinese, Croatian, Czech, Danish, Dutch, English, Estonian, Filipino, Finnish, French, Georgian, German, Hebrew, Hindi, Hungarian, Icelandic, Indonesian, Italian, Japanese, Khmer, Kiswahili, Korean, Lao, Latvian, Lithuanian, Macedonian, Malay, Modern Greek, Mongolian, Nepali, Norwegian, Persian, Polish, Portuguese, Romanian, Russian, Serbian, Sesotho, Siswati, Slovak, Slovene, Spanish, Swedish, Thai, Turkish, Ukrainian, Urdu, Vietnamese");
const languageAndLiterature = names("Arabic, Chinese, Dutch, English, French, German, Indonesian, Italian, Japanese, Korean, Modern Greek, Norwegian, Portuguese, Russian, Spanish, Swedish, Thai, Vietnamese");
const languageBSL = names("Hebrew, Malay, Tamil");
const languageBBoth = names("Arabic, Danish, Dutch, English, Finnish, French, German, Hindi, Indonesian, Italian, Japanese, Kiswahili, Korean, Norwegian, Portuguese, Russian, Spanish, Swedish");
const abInitioSL = names("Arabic, Danish, Dutch, English, French, German, Indonesian, Italian, Japanese, Kiswahili, Mandarin, Russian, Spanish, Swedish");
type Family = "language-a-literature" | "language-a-language-and-literature" | "language-b" | "language-ab-initio" | "classical-languages";
type NamedLanguage = { name: string; levels: Level[]; sharedGuide: Family };
function named(list: string[], format: (name: string) => string, levels: Level[], sharedGuide: Family): NamedLanguage[] {
  return list.map(language => ({ name: format(language), levels, sharedGuide }));
}
const alphabetical = (a: NamedLanguage, b: NamedLanguage) => a.name.localeCompare(b.name, "en");
export const ibNamedLanguageGroups = [
  {
    name: "Named languages: Language A — Literature",
    subjects: [
      ...named(literatureSL, n => `${n} A Literature`, sl, "language-a-literature"),
      ...named(literatureBoth, n => `${n} A Literature`, both, "language-a-literature"),
    ].sort(alphabetical),
  },
  {
    name: "Named languages: Language A — Language and Literature",
    subjects: named(languageAndLiterature, n => `${n} A Language and Literature`, both, "language-a-language-and-literature"),
  },
  {
    name: "Named languages: Language B",
    subjects: [
      ...named(languageBSL, n => `${n} B`, sl, "language-b"),
      ...named(languageBBoth, n => `${n} B`, both, "language-b"),
      ...named(["Chinese B (Cantonese)", "Chinese B (Mandarin)"], n => n, both, "language-b"),
    ].sort(alphabetical),
  },
  {
    name: "Named languages: Ab initio and Classical Languages",
    subjects: [
      ...named(abInitioSL, n => `${n} ab initio`, sl, "language-ab-initio"),
      ...named(["Classical Greek", "Latin"], n => n, both, "classical-languages"),
    ].sort(alphabetical),
  },
];

const bySlug = new Map(ibNamedLanguageGroups.flatMap(g => g.subjects.map(entry =>
  [entry.name.toLowerCase().replace(/[()]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), entry] as const,
)));
const aliases: Readonly<Record<string, string>> = { "swahili-a-literature": "kiswahili-a-literature" };

export function findIbNamedLanguage(slug: string): NamedLanguage | undefined {
  return bySlug.get(aliases[slug] ?? slug);
}
