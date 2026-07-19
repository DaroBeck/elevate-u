// Reconcile a content type's topic tree to EXACTLY match the scheme of work
// (verbatim structure: same topics, subtopics, titles and order), while
// carrying each existing subtopic's content (lessons / pages / question sets /
// notes) onto the matching node. Matching is by id first (so renames/reorders
// in the scheme are applied without losing content), then by title (for content
// authored before it was linked to the scheme). Topics/subtopics not in the
// scheme are dropped — the scheme is the single source of structure.

export type SchemeNode = {
  id: string;
  title: string;
  subtopics: { id: string; title: string }[];
};

const norm = (s: string) => s.trim().toLowerCase();

// Normalise any topic tree (with ids) down to the scheme structure.
export function toSchemeNodes(
  topics: {
    id: string;
    title: string;
    subtopics: { id: string; title: string }[];
  }[],
): SchemeNode[] {
  return topics
    .map((t) => ({
      id: t.id,
      title: t.title.trim(),
      subtopics: t.subtopics
        .map((s) => ({ id: s.id, title: s.title.trim() }))
        .filter((s) => s.title !== ""),
    }))
    .filter((t) => t.title !== "");
}

export function reconcileToScheme<
  S extends { id: string; title: string },
  T extends { id: string; title: string; subtopics: S[] },
>(
  existing: T[],
  scheme: SchemeNode[],
  emptySub: (id: string, title: string) => S,
  emptyTopic: (id: string, title: string, subtopics: S[]) => T,
): T[] {
  const topicById = new Map(existing.map((t) => [t.id, t] as const));
  const topicByTitle = new Map(existing.map((t) => [norm(t.title), t] as const));

  return scheme.map((st) => {
    const existingTopic = topicById.get(st.id) ?? topicByTitle.get(norm(st.title));
    const subById = new Map(
      (existingTopic?.subtopics ?? []).map((s) => [s.id, s] as const),
    );
    const subByTitle = new Map(
      (existingTopic?.subtopics ?? []).map((s) => [norm(s.title), s] as const),
    );

    const subtopics: S[] = st.subtopics.map((ss) => {
      const existingSub = subById.get(ss.id) ?? subByTitle.get(norm(ss.title));
      // Keep the existing content, but take the scheme's id + title (verbatim).
      return existingSub
        ? ({ ...existingSub, id: ss.id, title: ss.title } as S)
        : emptySub(ss.id, ss.title);
    });

    return existingTopic
      ? ({ ...existingTopic, id: st.id, title: st.title, subtopics } as T)
      : emptyTopic(st.id, st.title, subtopics);
  });
}
