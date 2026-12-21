export type UpdateCategory = "resources" | "feature" | "improvement" | "fix";

export type SiteUpdate = {
  id: string;
  date: string; // YYYY-MM-DD
  category: UpdateCategory;
  title: string;
  body: string;
  tags?: string[];
  link?: { href: string; label: string };
  pinned?: boolean;
};

export const updateCategories: Record<UpdateCategory, { label: string; plural: string }> = {
  resources: { label: "New resources", plural: "Resources" },
  feature: { label: "New feature", plural: "Features" },
  improvement: { label: "Improvement", plural: "Improvements" },
  fix: { label: "Fix", plural: "Fixes" },
};
