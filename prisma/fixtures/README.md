# Canopy private leaderboard preview

On an isolated test database, apply `canopy-preview.sql`, `canopy-study-preview.sql` and `canopy-collaboration-preview.sql`, then `canopy-private-board-preview.sql` from `prisma/patches`. The leaderboard is off until the same private preview has working Clerk, Canopy and database settings plus `CANOPY_PRIVATE_BOARD_ENABLED=1`. Do not add that flag or run the patch on production for preview testing.

Open Student Hub → Canopy → an invite-only group → Board. Join the leaderboard, complete a shared stopwatch log, and check the rank from a second group member. Then make the log private, leave the leaderboard, and check that your row disappears. Check a public group and a nonmember account cannot load this endpoint.

`canopy-private-board-privacy.sql` runs fixture assertions inside a rolled back transaction. It checks membership and expiry restrictions, opt-in, past/private/manually recorded/unfinished log exclusion, public-room rejection, and row removal after privacy or membership changes. It requires the base, study, collaboration and leaderboard patches on a disposable database.
