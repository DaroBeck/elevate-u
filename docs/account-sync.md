# Account sync (Student Hub)

The Student Hub, question banks and past-paper tools keep a student's data in
the browser's localStorage under `elevateu:` keys. For a signed-in student,
`src/components/sync/AccountSync.tsx` (mounted in `ClerkProviderGate`) mirrors
those keys to the `UserStore` table, so they follow the student to any device.

- Rules (which keys, merging, limits): `src/lib/accountSync.ts`.
- Browser side: `src/lib/accountSyncClient.ts`. It pulls when the page opens
  and whenever the tab comes back into view, and pushes changed keys every 8
  seconds and when the tab is hidden or closed.
- Server: `src/app/api/account-sync/route.ts`. Each push names the account
  version it was based on; if another device has saved since, the account's
  value comes back, the browser merges the two (lists and records keep both
  sides' entries; the device wins a clash) and sends the result.
- Left alone: what Study Sync (`src/components/study/StudySync.tsx`, behind
  `STUDY_SYNC_ENABLED`) owns: the study workspace (subjects, mistakes) and
  past-paper completions, plain or under `elevateu:study-account:`. Account
  sync covers everything else: question-bank scores, saved questions, hub
  activity, the planner, exam countdown, daily challenge, weekly goal and
  past-paper attempts.
- Kept on the device: `elevateu:staff…`, `elevateu:focus…` (the running
  timer) and a guest's `…:visitor` keys, which are copied to the account's own
  key the first time a student signs in on that browser.
- Signing out takes the account's copy off the browser, unless something there
  never reached the account. Signing in as someone else starts from that
  account's data.

## Turning it on

It needs Clerk, `DATABASE_URL`, the `UserStore` table and
`ACCOUNT_SYNC_ENABLED=1` (`src/lib/accountSyncConfig.ts`). The repo has no
migration baseline (see `docs/resource-inbox.md`), so apply the additive,
idempotent patch to each environment's own database once:

```
npx prisma db execute --file prisma/patches/user-store.sql --schema prisma/schema.prisma
```

then set `ACCOUNT_SYNC_ENABLED=1`. Until then the endpoint answers
`{ enabled: false }` and everything stays in the browser as before; the Hub's
sidebar says which is the case.
