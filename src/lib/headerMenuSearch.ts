// Match common learner wording without changing canonical names, links or order.
export function normaliseHeaderSearch(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/\b(?:comp(?:uter)?\s*sci(?:ence)?|cs)\b/g, "computer science")
    .replace(/\bmath(?:s|ematics)?\b/g, "mathematics")
    .replace(/\bfm\b/g, "further mathematics")
    .replace(/\beng\s*lit\b/g, "english literature")
    .replace(/\beng\s*lang\b/g, "english language")
    .replace(/[^a-z0-9]+/g, " ").trim();
}
type Link = {label:string; href:string};
type Entry = {label:string; directHref?:string; links:Link[]; section?:string};
type Group = {key:string; label:string; entries:Entry[]};
export function headerSearchMatches(query:string, ...fields:string[]) {
  const tokens = normaliseHeaderSearch(query).split(" ").filter(Boolean);
  const haystack = normaliseHeaderSearch(fields.join(" "));
  return tokens.every(token => haystack.includes(token));
}
export function filterHeaderGroups<T extends Group>(groups:T[], query:string) {
  if (!normaliseHeaderSearch(query)) return groups;
  return groups.flatMap(group => {
    if (headerSearchMatches(query, group.label)) return [group];
    const entries = group.entries.flatMap(entry => {
      if(headerSearchMatches(query, group.label, entry.section ?? "", entry.label, entry.directHref ?? "")) return [entry];
      const links = entry.links.filter(link=>headerSearchMatches(query, group.label, entry.section ?? "", entry.label, link.label, link.href));
      return links.length ? [{...entry, links}] : [];
    });
    return entries.length ? [{...group, entries}] : [];
  });
}
