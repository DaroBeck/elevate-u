import { flattenSubtopics, type RevisionNotes } from "./revisionNotes";

export type BlurtTopic = { id: string; title: string; points: string[]; source?: string; sourceUrl?: string };

function noteSentences(html: string) {
  const text = html.slice(0, 24000)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(?:p|li|h[1-6]|blockquote|div)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:nbsp|#160);/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&(?:rsquo|#39|apos);/gi, "'").replace(/&quot;/gi, '"');
  return [...new Set(text.split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map(line => line.trim().replace(/\s+/g, " ")))].filter(line =>
    line.length >= 22 && line.length <= 260 && terms(line).length >= 3
  ).slice(0, 12);
}

export function blurtTopics(notes: RevisionNotes, fallbackTitles: readonly string[] = [], coursePath = ""): BlurtTopic[] {
  // The revision-notes reader makes only its first subtopic public. Never send later notes to this free tool.
  const first = flattenSubtopics(notes)[0];
  const points = first ? noteSentences(first.sub.html) : [];
  const free = first && points.length ? [{id:"free-notes", title:[first.topic.title,first.sub.title].filter(Boolean).join(" · "),points,source:"ElevateU revision notes (free sample)"}] : [];
  const pilot: BlurtTopic[] = coursePath === "/gcse/biology/aqa" ? [{
    id:"aqa-8461-cell-structure", title:"Cell structure", source:"ElevateU notes, based on AQA GCSE Biology 8461",
    sourceUrl:"https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/cell-biology",
    points:[
      "The nucleus contains genetic material and helps control how the cell works.",
      "Ribosomes make proteins and mitochondria are the site of most aerobic respiration.",
      "The cell membrane controls which substances pass into and out of the cell.",
      "A plant cell has a cellulose wall to support it and a permanent vacuole filled with cell sap.",
      "Chloroplasts contain chlorophyll, which absorbs light for photosynthesis.",
      "The actual size of a cell is its image size divided by the magnification, using consistent units.",
    ],
  },{
    id:"aqa-8461-cell-division", title:"Cell division", source:"ElevateU notes, based on AQA GCSE Biology 8461",
    sourceUrl:"https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/cell-biology",
    points:[
      "Chromosomes are made of DNA. They carry genes and usually occur in pairs in body cells.",
      "Before dividing, the cell grows and makes more structures such as mitochondria and ribosomes.",
      "The cell copies its DNA before mitosis so each chromosome has a duplicate.",
      "During mitosis the chromosome copies separate and the nucleus divides.",
      "The cytoplasm divides last, producing two cells with the same genetic information.",
      "Mitosis supplies new cells for growth and repair in multicellular organisms.",
    ],
  },{
    id:"aqa-8461-cell-transport", title:"Transport in cells", source:"ElevateU notes, based on AQA GCSE Biology 8461",
    sourceUrl:"https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/cell-biology",
    points:[
      "Diffusion produces a net movement of particles down their concentration gradient.",
      "More surface area and a shorter diffusion distance help speed up exchange.",
      "Osmosis is the net movement of water across a partially permeable membrane towards the more concentrated solution.",
      "Active transport moves substances against a concentration gradient and uses energy from respiration.",
      "Root hair cells can take up mineral ions from dilute soil solution by active transport.",
    ],
  }] : [];
  const covered=new Set([...free,...pilot].map(t=>t.title.toLowerCase()));
  return [...free, ...pilot, ...[...new Set(fallbackTitles.map(s=>s.trim()).filter(title=>title && !covered.has(title.toLowerCase())))].slice(0, 100).map((title,i)=>({id:"syllabus-"+i,title,points:[]}))];
}

const stop = new Set("about after against also another because been being between both could during each from have into many more most must only other over same should some such than that their them then these they this those through under upon using very what when where which while will with would your".split(" "));
function terms(text: string) {
  return [...new Set((text.toLowerCase().normalize("NFKC").match(/[a-z][a-z-]{3,}/g)??[]).map(word=>word.replace(/s$/,"")).filter(word=>!stop.has(word)))];
}
export function reviewBlurt(draft: string, points: readonly string[]) {
  const written = new Set(terms(draft));
  return points.map(point=>{
    const expected=terms(point);
    const matched=expected.filter(term=>written.has(term));
    const uncovered=expected.filter(term=>!written.has(term));
    return {point, matched, uncovered, status:matched.length>=Math.max(2,Math.ceil(expected.length*0.7)) ? "mentioned" as const : "revisit" as const};
  });
}
export function blurtSeconds(deadline:number,now:number) {
  return Math.max(0, Math.ceil((deadline-now)/1000));
}
