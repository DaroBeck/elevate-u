import { deskHref, deskSubjectsHref, libraryHref, bookmarksHref, mistakeBankHref } from "./deskNavigation";
import { qualificationArchivePath } from "./qualificationArchive";

export type NavItem = {
  label: string;
  href: string;
  locked?: boolean;
};

// Top-level exam levels shown inline in the desktop header.
// Each of these opens a subject -> exam board flyout (see subjects.ts).
// My Desk lives in the study menu (hamburger)
// instead, since it isn't an exam level with subjects of its own.
export const levelNav: NavItem[] = [
  { label: "GCSE", href: "/gcse" },
  { label: "IGCSE", href: "/igcse" },
  { label: "O LEVEL", href: "/o-level" },
  { label: "AS", href: "/as-level" },
  { label: "A LEVEL", href: "/a-level" },
  { label: "IB", href: "/ib" },
  { label: "AP", href: "/ap" },
  { label: "NATIONAL 5", href: "/national-5" },
  { label: "HIGHER", href: "/higher" },
  { label: "ADVANCED HIGHER", href: "/advanced-higher" },
];

// The desktop header's level menus. Related levels share one menu, so its
// name says plainly that both are offered. GCSE & IGCSE share subject
// flyouts; AS & A Level and Scottish levels retain the qualification switch.
export type HeaderLevelMenu = { label: string; levels: NavItem[] };

const navItem = (href: string) => levelNav.find((item) => item.href === href)!;

export const headerLevelMenus: HeaderLevelMenu[] = [
  { label: "GCSE & IGCSE", levels: [{ label: "GCSE", href: "/gcse" }, { label: "IGCSE", href: "/igcse" }] },
  { label: "O LEVEL", levels: [navItem("/o-level")] },
  { label: "AS & A LEVEL", levels: [{ label: "AS Level", href: "/as-level" }, { label: "A Level", href: "/a-level" }] },
  { label: "IB", levels: [navItem("/ib")] },
  { label: "AP", levels: [navItem("/ap")] },
  {
    label: "SCOTLAND",
    levels: [
      { label: "National 5", href: "/national-5" },
      { label: "Higher", href: "/higher" },
      { label: "Advanced Higher", href: "/advanced-higher" },
    ],
  },
];

// Contents of the "OTHER" dropdown in the desktop header.
export const otherDropdown: NavItem[] = [
  { label: "Level 2", href: "/level-2" },
  { label: "Level 3", href: "/level-3" },
  { label: "T Levels", href: "/t-levels" },
  { label: "BTECs", href: "/btecs" },
  { label: "Archive", href: qualificationArchivePath },
  { label: "University Advice", href: "/university-advice", locked: true },
  { label: "Admissions", href: "/admissions-test", locked: true },
  { label: "Personal Statement", href: "/personal-statement", locked: true },
  { label: "Interviews", href: "/interviews", locked: true },
];

// Contents of the hamburger (utility) menu, present at every breakpoint.
export const studyMenu: NavItem[] = [
  { label: "My Desk", href: deskHref },
  { label: "Start studying", href: "/hub?view=focus" },
  { label: "Assignments", href: "/hub?view=assignments" },
  { label: "Revision Arcade", href: "/arcade" },
  { label: "Library", href: libraryHref },
  { label: "Subjects on my desk", href: deskSubjectsHref },
  { label: "Bookmarks", href: bookmarksHref },
  { label: "Mistake Bank", href: mistakeBankHref },
];

export const secondaryMenu: NavItem[] = [
  { label: "Articles", href: "/articles" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQ's", href: "/faq" },
  { label: "Support & Volunteering", href: "/support" },
  { label: "Suggestions", href: "/suggestions" },
  { label: "Updates", href: "/updates" },
  { label: "Privacy Policy and Terms of Service", href: "/legal" },
];
