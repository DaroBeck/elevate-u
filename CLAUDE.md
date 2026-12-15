@AGENTS.md

# ElevateU

Educational platform for exam prep (GCSE, IGCSE, O Level, AS/A Level, IB, AP),
MOOC-style courses, and tuition booking. Dark theme (`#000030` primary).

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4 (CSS-based theme in `src/app/globals.css`, no `tailwind.config.js`)
- PostgreSQL via Prisma, pinned to **v6** (v7 requires driver adapters and
  removes `url` from the schema's `datasource` block — not worth the churn
  yet; revisit when the ecosystem catches up)
- Clerk for auth, gated behind `isClerkConfigured` so the app runs fully
  without real keys

## Project structure

```
prisma/
  schema.prisma        # all models
  seed.ts               # seed script (npm run db:seed)
src/
  app/
    [level]/            # /gcse, /igcse, /o-level, /as-level, /a-level, /ib, /ap, ...
      [subject]/[board]/ # e.g. /gcse/biology/aqa — placeholder content page
    dashboard/
    sign-in/[[...sign-in]]/
    sign-up/[[...sign-up]]/
    layout.tsx           # wraps everything in ClerkProviderGate, Header, Footer
    page.tsx              # home/launchpad page
  components/
    header/               # Header, nav dropdowns, mobile menu, auth controls
    home/                 # Hero, FeaturedLevels, OfferingsOverview, CtaSection
    subjects/             # SubjectBoardSelector (toggleable subject -> board list)
    dashboard/
    auth/                 # AuthNotConfigured placeholder
    layout/                # Footer
    providers/             # ClerkProviderGate
  lib/
    navigation.ts          # nav data: levelNav, otherDropdown, secondaryMenu
    subjects.ts             # levels, exam boards per level, GCSE subject list, slugify
    clerk.ts                 # isClerkConfigured
    prisma.ts                 # Prisma client singleton
  middleware.ts               # protects /dashboard, no-ops if Clerk isn't configured
```

## Conventions

- Path alias `@/*` → `src/*`.
- Nav/subject data lives in `src/lib/navigation.ts` and `src/lib/subjects.ts`,
  not hardcoded in components — both the header and the `/[level]` selector
  read from the same source.
- Anything that touches Clerk must check `isClerkConfigured` first (from
  `@/lib/clerk`) so the app doesn't crash when `.env` has no keys yet. Server
  components can read `CLERK_SECRET_KEY` directly; client components (like
  `Header`) can't (Next strips non-`NEXT_PUBLIC_` vars from the client
  bundle), so `isClerkConfigured` is computed server-side in `layout.tsx` and
  passed down as a prop.
- Dropdowns (`NavDropdown`, `SubjectBoardSelector`) are click-toggled, not
  hover-based — mixing hover-open with a click handler causes the click to
  immediately re-close a dropdown that hover just opened.
- Dark theme colors are CSS variables in `globals.css`
  (`--color-primary`, `--color-accent`, `--color-gold`, `--color-secondary`)
  exposed to Tailwind via `@theme inline`, used as `bg-primary`, `text-accent`, etc.
- Brand palette, also in `globals.css`: plum `#160533` (`bg-plum`,
  `bg-plum-light`) and the logo's brain pink (`text-brain`), cap blue
  (`text-cap`) and diploma cream (`text-diploma`), each with a light-mode
  value. Use them as accents (eyebrow labels, icons, section tints); blue
  `accent` stays the colour of buttons and links. `.brand-stripe` (a thin
  pink-blue-cream line) and `.brand-underline` (under page titles) carry the
  logo's colours.
- Student data (hub, question-bank scores, saved questions, past-paper progress)
  lives in localStorage under `elevateu:` keys and is mirrored to the account
  for signed-in students (`docs/account-sync.md`, behind `ACCOUNT_SYNC_ENABLED`;
  the study workspace and paper completions are Study Sync's instead). New student data should use
  an `elevateu:` key and tell its widgets on a "storage" event, so it syncs and
  refreshes for free; keys that must stay on the device go in `LOCAL_ONLY` in
  `src/lib/accountSync.ts`.
- `gcseSubjects` in `src/lib/subjects.ts` is currently the master subject list
  reused across all levels (header mega-menu, `/[level]` selector) since only
  GCSE has a full subject list from the spec. Splitting this into true
  per-level subject lists is the natural next step before this goes further
  than Phase 1.

## Common commands

```
npm run dev          # start dev server
npm run build         # production build
npm run lint            # eslint

npm run db:generate      # regenerate Prisma client after schema changes
npm run db:migrate        # create + apply a migration (needs DATABASE_URL)
npm run db:seed             # run prisma/seed.ts
npm run db:studio            # open Prisma Studio

npm run papers:mirror         # copy catalogue PDFs into R2 (docs/hosting-past-papers.md)
```

## Adding a new feature

- **New exam level or subject**: edit `src/lib/subjects.ts`
  (`levelLabels`, `examBoardsByLevel`, `gcseSubjects`) — the header dropdown
  and `/[level]` pages update automatically.
- **New top-level nav item**: edit `src/lib/navigation.ts`.
- **New page under a level** (e.g. real subject content instead of the
  "coming soon" placeholder): replace the body of
  `src/app/[level]/[subject]/[board]/page.tsx`, backed by `Topic`/`Content`
  Prisma models.
- **New Prisma model**: edit `prisma/schema.prisma`, run
  `npm run db:generate`, then `npm run db:migrate` once `DATABASE_URL` is set.

## Environment

Copy `.env.example` to `.env`. `DATABASE_URL` is required for any Prisma
command that touches a real database. `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` +
`CLERK_SECRET_KEY` are required for real auth — until then, `/sign-in`,
`/sign-up`, and `/dashboard` render a themed "not configured" placeholder
instead of crashing.
