import { parseCourseRichText, type CourseRichText } from "./courseRichText";

// A course is Sections → Chapters → Lessons. Existing stored topic and
// subtopic keys are retained so published courses need no migration.

export const courseResourceKinds = ["pdf", "slides", "file", "link"] as const;
export type CourseResourceKind = (typeof courseResourceKinds)[number];
export type CourseResource = { label: string; url: string; kind?: CourseResourceKind };
export type CourseLesson = {
  id: string;
  title: string;
  videoUrl?: string;
  // Optional short intro shown above the resources.
  description?: string;
  richDescription?: CourseRichText;
  objectives?: string[];
  richObjectives?: CourseRichText;
  resources: CourseResource[];
};
export type CourseSubtopic = {
  id: string;
  title: string;
  objectives?: string[];
  richObjectives?: CourseRichText;
  lessons: CourseLesson[];
};
export type CourseTopic = {
  id: string;
  title: string;
  subtopics: CourseSubtopic[];
};
export type Course = { description?: string; richDescription?: CourseRichText; topics: CourseTopic[] };

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

export function makeLesson(): CourseLesson {
  return { id: nextId("l"), title: "New lesson", resources: [] };
}
export function makeCourseSubtopic(title = "New chapter"): CourseSubtopic {
  return { id: nextId("cs"), title, lessons: [makeLesson()] };
}
export function makeCourseTopic(title = "New section"): CourseTopic {
  return { id: nextId("c"), title, subtopics: [makeCourseSubtopic()] };
}

function parseObjectives(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((value): value is string => typeof value === "string")
    .map(value => value.trim().slice(0,350)).filter(Boolean).slice(0,30) : [];
}

export function parseCourse(value: unknown): Course {
  if (Array.isArray(value)) return {topics: parseCourseTopics(value)};
  if (!value || typeof value !== "object") return {topics: []};
  const raw = value as Record<string, unknown>;
  const description = typeof raw.description === "string" ? raw.description.trim().slice(0,8000) : "";
  const richDescription=parseCourseRichText(raw.richDescription);
  return { ...(description && {description}), ...(richDescription && {richDescription}), topics: parseCourseTopics(raw.topics) };
}

function parseLesson(raw: unknown): CourseLesson | null {
  if (!raw || typeof raw !== "object") return null;
  const l = raw as Record<string, unknown>;
  const resources: CourseResource[] = [];
  if (Array.isArray(l.resources)) {
    for (const rawR of l.resources) {
      if (!rawR || typeof rawR !== "object") continue;
      const r = rawR as Record<string, unknown>;
      const label = String(r.label ?? "").trim();
      const url = String(r.url ?? "").trim();
      const kind = courseResourceKinds.find(kind => kind === r.kind);
      if (label && url) resources.push({ label, url, ...(kind && {kind}) });
    }
  }
  const richDescription=parseCourseRichText(l.richDescription), richObjectives=parseCourseRichText(l.richObjectives);
  return {
    id: typeof l.id === "string" ? l.id : nextId("l"),
    title: String(l.title ?? ""),
    ...(typeof l.videoUrl === "string" && l.videoUrl
      ? { videoUrl: l.videoUrl }
      : {}),
    ...(typeof l.description === "string" && l.description
      ? { description: l.description }
      : {}),
    ...(Array.isArray(l.objectives) && {objectives: parseObjectives(l.objectives)}),
    ...(richDescription && {richDescription}), ...(richObjectives && {richObjectives}),
    resources,
  };
}

export function parseCourseTopics(value: unknown): CourseTopic[] {
  if (!Array.isArray(value)) return [];
  const topics: CourseTopic[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const t = raw as Record<string, unknown>;
    const subtopics: CourseSubtopic[] = [];
    if (Array.isArray(t.subtopics)) {
      for (const rawSub of t.subtopics) {
        if (!rawSub || typeof rawSub !== "object") continue;
        const s = rawSub as Record<string, unknown>;
        const lessons: CourseLesson[] = [];
        if (Array.isArray(s.lessons)) {
          for (const rawL of s.lessons) {
            const lesson = parseLesson(rawL);
            if (lesson) lessons.push(lesson);
          }
        }
        const richObjectives=parseCourseRichText(s.richObjectives);
        subtopics.push({
          id: typeof s.id === "string" ? s.id : nextId("cs"),
          title: String(s.title ?? ""),
          ...(Array.isArray(s.objectives) && {objectives: parseObjectives(s.objectives)}),
          ...(richObjectives && {richObjectives}),
          lessons,
        });
      }
    } else if (Array.isArray(t.lessons)) {
      // Back-compat: an old 2-level topic (lessons directly on the topic).
      const lessons: CourseLesson[] = [];
      for (const rawL of t.lessons) {
        const lesson = parseLesson(rawL);
        if (lesson) lessons.push(lesson);
      }
      subtopics.push({ id: nextId("cs"), title: "Lessons", lessons });
    }
    topics.push({
      id: typeof t.id === "string" ? t.id : nextId("c"),
      title: String(t.title ?? ""),
      subtopics,
    });
  }
  return topics;
}

export function flattenCourseLessons(course: Course) {
  const flat: {
    topic: CourseTopic;
    subtopic: CourseSubtopic;
    lesson: CourseLesson;
    globalIndex: number;
  }[] = [];
  let i = 0;
  for (const topic of course.topics) {
    for (const subtopic of topic.subtopics) {
      for (const lesson of subtopic.lessons) {
        flat.push({ topic, subtopic, lesson, globalIndex: i });
        i += 1;
      }
    }
  }
  return flat;
}

// Topic/subtopic titles used to sync a course outline from revision notes.
export type OutlineNode = { title: string; subtopics: { title: string }[] };

// Merge a revision-notes outline into course topics: adds any topic/subtopic
// (matched by title) not already present, keeping every existing lesson.
export function mergeCourseOutline(
  topics: CourseTopic[],
  outline: OutlineNode[],
): CourseTopic[] {
  const next = topics.map((t) => ({ ...t, subtopics: [...t.subtopics] }));
  for (const src of outline) {
    let topic = next.find((t) => t.title.trim() === src.title.trim());
    if (!topic) {
      topic = { id: nextId("c"), title: src.title, subtopics: [] };
      next.push(topic);
    }
    for (const srcSub of src.subtopics) {
      const exists = topic.subtopics.some(
        (s) => s.title.trim() === srcSub.title.trim(),
      );
      if (!exists) {
        topic.subtopics.push({
          id: nextId("cs"),
          title: srcSub.title,
          lessons: [],
        });
      }
    }
  }
  return next;
}

// Only provider player URLs: never attach a raw video file or use Drive’s
// preview player, which can expose a download action.
export function toEmbedUrl(url: string | undefined): string | null {
  if (!url) return null;
  const u = url.trim();
  if (!u) return null;
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
    const host = parsed.hostname.replace(/^www\./, "");
    const youtubeId = host === "youtu.be" ? parsed.pathname.slice(1)
      : ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
        ? parsed.searchParams.get("v") ?? parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1] : null;
    if (youtubeId && /^[\w-]{11}$/.test(youtubeId)) return `https://www.youtube-nocookie.com/embed/${youtubeId}`;
    if (["vimeo.com", "player.vimeo.com"].includes(host)) {
      const id = parsed.pathname.match(/^\/(?:video\/)?(\d+)(?:\/[a-z0-9]{6,40})?\/?$/i)?.[1];
      if (id) {
        const h = parsed.searchParams.get("h") ?? parsed.pathname.match(/^\/\d+\/([a-z0-9]{6,40})\/?$/i)?.[1];
        return `https://player.vimeo.com/video/${id}${h && /^[a-z0-9]{6,40}$/i.test(h) ? "?h=" + h : ""}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function isCourseAttachmentUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048 || /[\\\s]/.test(value)) return false;
  try {
    const internal = value.startsWith("/") && !value.startsWith("//");
    const url = internal ? new URL(value, "https://elevate-u.example") : new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.replace(/^www\./,"");
    if (["youtube.com","m.youtube.com","youtu.be","youtube-nocookie.com","vimeo.com","player.vimeo.com"].includes(host)) return false;
    if (host === "drive.google.com" && (/^\/file\/d\//.test(url.pathname) || url.pathname === "/uc")) return false;
    return !/\.(mp4|m4v|mov|webm|avi|mkv|m3u8|mpd|ogv)$/i.test(decodeURIComponent(url.pathname));
  } catch { return false; }
}


export function isBuiltInCoursePdf(value: string) {
  return /^\/api\/(?:fsmq-course-preview\/slides\/(?:algebraic-fractions|surds-and-indices)|topic-practice\/fsmq\/[a-z0-9-]+\/(?:worksheet|exam|worksheet-solutions|exam-solutions))$/.test(value);
}

// Deliver only approved player URLs and document/link attachments to the reader.
export function courseForViewer(course: Course): Course {
  return {...course, topics:course.topics.map(section=>({...section,subtopics:section.subtopics.map(chapter=>({
    ...chapter,lessons:chapter.lessons.map(({videoUrl,resources,...lesson})=>{
      const player=toEmbedUrl(videoUrl);
      return {...lesson,...(player?{videoUrl:player}:{}),resources:resources.filter(resource=>
        isCourseAttachmentUrl(resource.url))};
    }),
  }))}))};
}

export function courseResourcePresentation(resource: CourseResource) {
  if (!isCourseAttachmentUrl(resource.url)) return null;
  const { url, kind } = resource;
  const parsed = new URL(url, "https://elevate-u.example");
  const builtInPdf = isBuiltInCoursePdf(url);
  const pdf = kind === "pdf" || /\.pdf$/i.test(decodeURIComponent(parsed.pathname)) || builtInPdf;
  const googleSlides = parsed.hostname === "docs.google.com" && parsed.pathname.match(/^\/presentation\/d\/([\w-]+)\/(?:edit|view|preview|embed|present)\/?$/);
  if (googleSlides && kind !== "link") {
    const id = googleSlides[1];
    return {embed: `https://docs.google.com/presentation/d/${id}/embed`, download: `https://docs.google.com/presentation/d/${id}/export/pptx`, pdf: false};
  }
  if (pdf) {
    const file = url.split("#")[0];
    const download = builtInPdf ? file + (file.includes("?") ? "&" : "?") + "download=1" : file;
    return {embed: file, download, pdf: true};
  }
  if (kind === "file" || kind === "slides" || /\.(pptx?|docx?|xlsx?|zip)$/i.test(parsed.pathname)) return {download: url, pdf: false};
  return { href: url, pdf: false };
}
