import type { JSONContent } from "@tiptap/react";

const text = (value: string): JSONContent => ({ type: "text", text: value });
const p = (value = ""): JSONContent => value ? { type: "paragraph", content: [text(value)] } : { type: "paragraph" };
const h = (level: 2 | 3, value: string): JSONContent => ({ type: "heading", attrs: { level }, content: [text(value)] });
const bullets = (...items: string[]): JSONContent => ({ type: "bulletList", content: items.map(i => ({ type: "listItem", content: [p(i)] })) });
const tasks = (...items: string[]): JSONContent => ({ type: "taskList", content: items.map(i => ({ type: "taskItem", attrs: { checked: false }, content: [p(i)] })) });
const callout = (tone: "info" | "tip" | "question", ...content: JSONContent[]): JSONContent => ({ type: "notebookCallout", attrs: { tone }, content });
const cell = (kind: "tableHeader" | "tableCell", value = ""): JSONContent => ({ type: kind, content: [p(value)] });
const table = (headers: string[], rows: number, first: string[] = []): JSONContent => ({
  type: "table",
  content: [
    { type: "tableRow", content: headers.map(x => cell("tableHeader", x)) },
    ...Array.from({ length: rows }, (_, r) => ({ type: "tableRow", content: headers.map((_, c) => cell("tableCell", c === 0 ? first[r] ?? "" : "")) })),
  ],
});
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

export type NotebookTemplate = { id: string; name: string; description: string; title: string; content: () => JSONContent };

export const notebookTemplates: NotebookTemplate[] = [
  {
    id: "cornell", name: "Cornell notes", description: "Cues on the left, notes on the right, a summary at the bottom.", title: "Cornell notes",
    content: () => doc(p("Topic:"), table(["Cues", "Notes"], 5), h(3, "Summary"), callout("info", p("Sum up the page in two or three sentences, from memory."))),
  },
  {
    id: "lesson", name: "Lesson notes", description: "What the lesson covered, questions to ask and homework.", title: "Lesson notes",
    content: () => doc(p("Subject and teacher:"), h(2, "Learning objectives"), bullets(""), h(2, "Notes"), p(), h(2, "Questions to ask"), bullets(""), h(2, "Homework"), tasks("")),
  },
  {
    id: "corrections", name: "Past paper corrections", description: "Each lost mark, why it went and the fix.", title: "Paper corrections",
    content: () => doc(p("Paper:"), p("Score:"), table(["Q", "My answer", "Mark scheme", "Fix"], 4, ["1", "2", "3", "4"]),
      callout("tip", p("Add the questions you got wrong to your Mistake Bank so they come back for a retry.")), h(3, "Patterns I noticed"), bullets("")),
  },
  {
    id: "topic", name: "Topic summary", description: "Key ideas, definitions, equations and exam tips on one page.", title: "Topic summary",
    content: () => doc(p("Spec reference:"), h(2, "Key ideas"), bullets(""), h(2, "Definitions"), table(["Term", "Meaning"], 3), h(2, "Equations and facts"), p(), h(2, "Common mistakes"),
      callout("question", p("Where are marks usually lost on this topic?")), h(2, "Check yourself"), tasks("I can explain this without notes", "I’ve done an exam question on it")),
  },
  {
    id: "essay", name: "Essay plan", description: "Argument, paragraph plan and the evidence for each point.", title: "Essay plan",
    content: () => doc(p("Question:"), h(2, "My argument in one line"), p(), h(2, "Plan"), table(["Part", "Point", "Evidence", "Analysis"], 4, ["Intro", "1", "2", "3"]), h(2, "Conclusion"), p()),
  },
  {
    id:"worked",name:"Worked example",description:"Record the method, check your reasoning and try a second example.",title:"Worked example",
    content:()=>doc(p("Topic: "),h(2,"Question and information"),p(),h(2,"My method"),table(["Step","Working and why"],4,["1","2","3","4"]),h(2,"Check"),tasks("Check units / constraints","Substitute or verify the answer"),h(2,"Try again independently"),p()),
  },
  {
    id:"practical",name:"Practical investigation",description:"Plan, method, results, analysis and evaluation.",title:"Practical investigation",
    content:()=>doc(p("Investigation:"),h(2,"Aim and hypothesis"),p(),h(2,"Variables and controls"),table(["Variable","How to measure or control"],3,["Independent","Dependent","Control"]),h(2,"Method and safety"),bullets(""),h(2,"Results"),table(["Trial","Measurement","Notes"],4),h(2,"Analysis and conclusions"),p(),h(2,"Evaluation and improvements"),bullets("")),
  },
  {
    id:"compare",name:"Compare and contrast",description:"Organise similarities, differences and a supported conclusion.",title:"Compare and contrast",
    content:()=>doc(p("Ideas / examples:"),table(["Feature","First idea","Second idea"],5),h(2,"Similarities"),bullets(""),h(2,"Differences"),bullets(""),h(2,"What matters most and why"),p()),
  },
  {
    id:"recall",name:"Retrieval practice",description:"Recall without notes, reveal gaps, and plan your next check.",title:"Retrieval practice",
    content:()=>doc(p("Topic or syllabus reference:"),h(2,"From memory"),p(),h(2,"Check against my notes"),table(["What I recalled","Gap or correction"],4),h(2,"Questions for next time"),bullets(""),h(2,"Next action"),tasks("Practise a weak skill","Explain the corrected concept from memory")),
  },
  {
    id: "week", name: "Weekly review", description: "What went well, what didn’t and next week’s focus.", title: "Weekly review",
    content: () => doc(h(2, "What went well"), bullets(""), h(2, "What was hard"), bullets(""), h(2, "Topics to revisit"), tasks(""), h(2, "Next week’s focus"), p()),
  },
];
