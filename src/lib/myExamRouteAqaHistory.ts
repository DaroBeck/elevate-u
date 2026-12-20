import type { RouteChoiceGroup } from "./myExamRouteCatalogue";

export const aqaHistoryPath="/gcse/history/aqa";
export const aqaHistorySource="https://www.aqa.org.uk/subjects/history/gcse/history-8145/specification/specification-at-a-glance";
function group(id:string,label:string,note:string,choices:readonly [string,string][]):RouteChoiceGroup {
  return {id:"choice-"+id,label,note,choices:choices.map(([code,title])=>({id:"8145/"+code,label:title}))};
}

/** AQA 8145 §2.1: one option independently in each section. Short
 * human-readable labels; route IDs identify the exact archive components. */
export const aqaHistoryGroups = [
  group("history-period","Period study","Paper 1 · Section A",[
    ["1AA","America, 1840–1895 · expansion and consolidation"],
    ["1AB","Germany, 1890–1945 · democracy and dictatorship"],
    ["1AC","Russia, 1894–1945 · Tsardom and communism"],
    ["1AD","America, 1920–1973 · opportunity and inequality"],
  ]),
  group("history-world","Wider world depth study","Paper 1 · Section B",[
    ["1BA","First World War, 1894–1918"],
    ["1BB","Inter-war years, 1918–1939"],
    ["1BC","East–West conflict, 1945–1972"],
    ["1BD","Conflict in Asia, 1950–1975"],
    ["1BE","Gulf and Afghanistan conflicts, 1990–2009"],
  ]),
  group("history-thematic","British thematic study","Paper 2 · Section A",[
    ["2AA","Health and the people, c1000 to present"],
    ["2AB","Power and the people, c1170 to present"],
    ["2AC","Migration and empire, c790 to present"],
  ]),
  group("history-depth","British depth study","Paper 2 · Section B · your school will confirm the historic site for your sitting",[
    ["2BA","Norman England, c1066–c1100"],
    ["2BB","Medieval England under Edward I, 1272–1307"],
    ["2BC","Elizabethan England, c1568–1603"],
    ["2BD","Restoration England, 1660–1685"],
  ]),
];

/** Normalise only verified aliases belonging to this particular course. Older
 * and newer official timetable notation differs from the catalogue's compact codes. */
export function compactAqaHistoryCode(value:string) {
  const code=value.toUpperCase().trim();
  const match=code.match(/^8145\/([12])([AB])\/(?:\2)?([A-E])$/);
  return match ? "8145/"+match[1]+match[2]+match[3] : code;
}

export function aqaHistoryPaperCodes(choices:Readonly<Record<string,string>>) {
  const selected=aqaHistoryGroups.map(group=>group.choices.find(c=>c.id===choices[group.id])?.id);
  if(selected.some(code=>!code))return undefined;
  // Shared section booklets may contain every option and are still relevant.
  return new Set([...selected as string[],"8145/1A","8145/1B","8145/2A","8145/2B","8145/1","8145/2"]);
}
