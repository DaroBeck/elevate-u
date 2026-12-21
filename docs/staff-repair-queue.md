# Admin View repair queue

Open Staff Overview, select **Admin View**, then **Repair Queue**. Suspected crop and tier issues come from the question index or student reports. Missing inserts require an explicit report (not every paper has an insert). Source link failures use the conclusive editorial check snapshot; blocked, redirected or untested links are not marked broken. Resolve or dismiss student reports through the existing Resource Inbox; index findings disappear after the catalogue is repaired.

For built-in aggregate traffic ranking, apply `prisma/patches/resource-usage.sql` to the target database and set the server-only `STAFF_REPAIR_COUNT_VIEWS=1`. No individual browsing history is saved: only the validated course resource path, UTC date and a count. The counter honors Do Not Track and Global Privacy Control and counts a page at most once per 30 minutes per tab. These are measured page loads, not unique students. The queue uses the last 28 UTC days and falls back to evidence when there are no measurements.

To use existing analytics instead, take an **aggregate per-page** export from the site's analytics and set the server-only `STAFF_REPAIR_USAGE_JSON` deployment environment variable (no user IDs, URL parameters or event data):

```json
{"from":"2026-12-01","through":"2026-12-20","pageViews":{"/gcse/biology/aqa/question-bank":230}}
```

Use actual counts, not estimates, with the same reporting period across routes. The queue discards malformed or more-than-45-day-old snapshots. If no data is connected, it ranks confirmed findings above reports, never calling report counts page views. No counting is enabled by default. The queue never fetches links entered in reports.
