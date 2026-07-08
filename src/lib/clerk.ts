// Clerk throws if mounted without valid keys, so the rest of the app
// (header, home, subject pages) needs to keep working before a real
// Clerk project is wired up. Gate any Clerk usage behind this check.
export const isClerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY,
);
