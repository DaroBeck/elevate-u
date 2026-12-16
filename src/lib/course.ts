// A course is Topics → Subtopics → Lessons. Each lesson page shows an
// embedded, non-downloadable video and a list of resources.

export type CourseResource = { label: string; url: string };
export type CourseLesson = {
  id: string;
  title: string;
  videoUrl?: string;
  // Optional short intro shown above the resources.
  description?: string;
  resources: CourseResource[];
};
export type CourseSubtopic = {
  id: string;
  title: string;
  lessons: CourseLesson[];
};
export type CourseTopic = {
  id: string;
  title: string;
  subtopics: CourseSubtopic[];
};
export type Course = { topics: CourseTopic[] };

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

export function makeLesson(): CourseLesson {
  return { id: nextId("l"), title: "New lesson", resources: [] };
}
export function makeCourseSubtopic(title = "New subtopic"): CourseSubtopic {
  return { id: nextId("cs"), title, lessons: [makeLesson()] };
}
export function makeCourseTopic(title = "New topic"): CourseTopic {
  return { id: nextId("c"), title, subtopics: [makeCourseSubtopic()] };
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
      if (label && url) resources.push({ label, url });
    }
  }
  return {
    id: typeof l.id === "string" ? l.id : nextId("l"),
    title: String(l.title ?? ""),
    ...(typeof l.videoUrl === "string" && l.videoUrl
      ? { videoUrl: l.videoUrl }
      : {}),
    ...(typeof l.description === "string" && l.description
      ? { description: l.description }
      : {}),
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
        subtopics.push({
          id: typeof s.id === "string" ? s.id : nextId("cs"),
          title: String(s.title ?? ""),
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

// Normalise common video URLs to an embeddable form (YouTube / Vimeo / Drive).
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
      const id = parsed.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
    if (host === "drive.google.com") {
      const id = parsed.pathname.match(/^\/file\/d\/([\w-]+)(?:\/|$)/)?.[1];
      if (id) return `https://drive.google.com/file/d/${id}/preview`;
    }
    return null;
  } catch {
    return null;
  }
}

export function isCourseAttachmentUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048 || /[\\\s]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}
