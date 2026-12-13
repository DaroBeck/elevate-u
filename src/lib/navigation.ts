export type NavItem = {
  label: string;
  href: string;
  locked?: boolean;
};

// Top-level exam levels shown inline in the desktop header.
// Each of these opens a subject -> exam board flyout (see subjects.ts).
// HUB is intentionally excluded — it lives in secondaryMenu (hamburger)
// instead, since it isn't an exam level with subjects of its own.
export const levelNav: NavItem[] = [
  { label: "GCSE", href: "/gcse" },
  { label: "IGCSE", href: "/igcse" },
  { label: "O LEVEL", href: "/o-level" },
  { label: "AS", href: "/as-level" },
  { label: "A LEVEL", href: "/a-level" },
  { label: "IB", href: "/ib" },
  { label: "AP", href: "/ap" },
];

// Contents of the "OTHER" dropdown in the desktop header.
export const otherDropdown: NavItem[] = [
  { label: "Level 2", href: "/level-2" },
  { label: "Level 3", href: "/level-3" },
  { label: "University Advice", href: "/university-advice", locked: true },
  { label: "Admissions Test", href: "/admissions-test", locked: true },
  { label: "Personal Statement", href: "/personal-statement", locked: true },
  { label: "Interviews", href: "/interviews", locked: true },
];

// Contents of the hamburger (utility) menu, present at every breakpoint.
export const studyMenu: NavItem[] = [
  { label: "My Subjects", href: "/my-subjects" },
  { label: "Mistake Bank", href: "/mistake-bank" },
];

export const secondaryMenu: NavItem[] = [
  { label: "Hub", href: "/hub" },
  { label: "Articles", href: "/articles" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQ's", href: "/faq" },
  { label: "Support & Volunteering", href: "/support" },
  { label: "Suggestions", href: "/suggestions" },
  { label: "News and Updates", href: "/news" },
  { label: "Privacy Policy and Terms of Service", href: "/legal" },
];
