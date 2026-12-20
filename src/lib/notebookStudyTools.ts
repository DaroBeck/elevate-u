import type { JSONContent } from "@tiptap/core";

function text(value: string, italic = false): JSONContent {
  return { type: "text", text: value, ...(italic ? { marks: [{ type: "italic" }] } : {}) };
}

function paragraph(value?: string, italic = false): JSONContent {
  return value ? { type: "paragraph", content: [text(value, italic)] } : { type: "paragraph" };
}

function heading(value: string, level = 2): JSONContent {
  return { type: "heading", attrs: { level }, content: [text(value)] };
}

function list(values: string[], ordered = false): JSONContent {
  return {
    type: ordered ? "orderedList" : "bulletList",
    content: values.map(value => ({ type: "listItem", content: [paragraph(value)] })),
  };
}

function section(title: string, prompt?: string): JSONContent[] {
  return [heading(title), ...(prompt ? [paragraph(prompt, true)] : []), paragraph()];
}

export interface NotebookTemplate {
  id: "blank" | "lesson" | "cornell" | "worked-example" | "paper-review" | "connections" | "recall" | "practical";
  title: string;
  description: string;
  create: () => JSONContent;
}

function doc(...content: JSONContent[]): JSONContent {
  return { type: "doc", content };
}

export const notebookTemplates: readonly NotebookTemplate[] = [
  {
    id: "blank",
    title: "Blank page",
    description: "Start with an empty page.",
    create: () => doc(paragraph()),
  },
  {
    id: "lesson",
    title: "Lesson notes",
    description: "Capture what you learned, an example and what to revisit.",
    create: () => doc(
      ...section("Lesson goal", "What should I know or be able to do by the end?"),
      ...section("Key ideas", "Use your own words. Add definitions and diagrams where helpful."),
      ...section("Example", "Include the step that made this click."),
      ...section("Questions to revisit", "What would I ask a teacher or test myself on next?"),
    ),
  },
  {
    id: "cornell",
    title: "Cornell notes",
    description: "Pair your notes with recall cues, then write a short summary.",
    create: () => doc(
      ...section("Notes", "Capture key ideas, examples and explanations."),
      ...section("Recall cues", "Turn key points into questions. Try answering before looking back."),
      ...section("Summary", "Explain the main idea in two or three sentences from memory."),
    ),
  },
  {
    id: "worked-example",
    title: "Worked example",
    description: "Explain why each step works and add a similar question to try.",
    create: () => doc(
      ...section("Problem", "What is given? What am I being asked to find?"),
      heading("Method"),
      list(["Choose a method and explain why.", "Show the steps, including units or assumptions.", "Check the result against the original question."], true),
      ...section("Common mistake", "Where might I go wrong, and what will I check next time?"),
      ...section("Try a variation", "Change one part of the problem, then solve it without looking at this example."),
    ),
  },
  {
    id: "paper-review",
    title: "Past-paper review",
    description: "Find out why marks were lost and pick specific questions to retry.",
    create: () => doc(
      ...section("Paper and conditions", "Record the board, paper code, sitting, tier and whether you worked timed or open book."),
      ...section("Score and timing", "Record marks earned and available. Did one section take too long?"),
      ...section("What went well", "Name a question or technique you want to repeat."),
      heading("Marks to recover"),
      heading("Question and topic", 3),
      paragraph("What did I miss? What did the mark scheme need?", true),
      paragraph(),
      heading("Why it happened", 3),
      paragraph("Was it knowledge, method, wording, checking or timing?", true),
      paragraph(),
      ...section("Retry plan", "Choose up to three exact question numbers and decide what you will do differently."),
    ),
  },
  {
    id: "connections",
    title: "Concept connections",
    description: "Link an idea to other topics, explain the links and test the limits.",
    create: () => doc(
      ...section("Main idea", "Define the idea in your own words."),
      ...section("Related notes", "Link to related pages. Explain why each connection matters."),
      ...section("Example and counterexample", "Show where the idea works and where it doesn’t."),
      ...section("What would change if…?", "Change one assumption and predict how it affects the outcome."),
    ),
  },
  {
    id: "recall",
    title: "Recall review",
    description: "Write from memory, check the gaps and set a short follow-up.",
    create: () => doc(
      ...section("Recall prompt", "Pick one topic or question. Close the source while you write."),
      ...section("From memory", "Write what you can recall, even if you aren’t sure of every detail."),
      ...section("Check against the source", "What was accurate, incomplete or mistaken?"),
      ...section("Next review", "Pick one cue to answer again and one gap to practise."),
    ),
  },
  {
    id: "practical",
    title: "Practical write-up",
    description: "Plan a fair test, record observations and evaluate the evidence.",
    create: () => doc(
      ...section("Aim and prediction", "What relationship are you investigating? Explain your prediction."),
      ...section("Variables", "Name the independent, dependent and control variables, with units where useful."),
      ...section("Method and safety", "Record enough detail for someone else to repeat the test. Include relevant precautions."),
      ...section("Results", "Add values with units, repeats and any unexpected observations."),
      ...section("Conclusion and evaluation", "What does the evidence support? What limits it, and what would improve it?"),
    ),
  },
];

export interface NotebookHeading {
  /** Zero-based position among all heading nodes, including empty headings. */
  index: number;
  level: number;
  text: string;
}

function inlineText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  return (node.content ?? []).map(inlineText).join("");
}

export function getNotebookOutline(content: JSONContent): NotebookHeading[] {
  let index = 0;
  const outline: NotebookHeading[] = [];
  function visit(node: JSONContent) {
    if (node.type === "heading") {
      const ordinal = index++;
      const label = inlineText(node).replace(/\s+/g, " ").trim();
      if (label) {
        const level = Number(node.attrs?.level);
        outline.push({ index: ordinal, level: Number.isInteger(level) && level >= 1 && level <= 6 ? level : 2, text: label });
      }
    }
    for (const child of node.content ?? []) visit(child);
  }
  visit(content);
  return outline;
}
