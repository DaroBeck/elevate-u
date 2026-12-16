# Official exam-resource availability
Run the default offline plan to see which exact course links are eligible:
`npx tsx scripts/check-official-resources.ts gcse/biology/aqa`

Add `--check` to run a batch of at most 12 links, one course at a time. The JSON
report can be saved locally and reviewed by staff. See `nextOffset` for the
next manual batch; use `--offset=12`. Wait for the publisher's retry window if
any links are rate-limited. The tool has no scheduled or write mode.

It uses only static catalogue references, excludes query-bearing and non-approved
URLs, sends no account/session data, follows no redirects, and never loads a
whole document for analysis. If HEAD reports 404 or 410, a matching ranged GET
status is needed before the report says **confirmed-dead**. That still merits
manual review before replacing the resource. **Redirected** means a redirect was
reported, not that its destination works. **Restricted**, **rate-limited** and
**transient** must not be treated as dead. **Inconclusive** includes a PDF URL
which responded with HTML or a status that could not be corroborated; **reachable**
describes the response, not the correctness of the document. Unreleased, staff,
and student resources are not queried.
