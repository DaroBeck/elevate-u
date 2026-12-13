# Reviewing Course Overviews

The Course Overview is maintained by **catalogue route**, not subject name alone. One route may contain multiple official specifications, levels, tiers, examination dates, or assessment pathways. A shared framework can be used only where the board’s qualification list and published specification establish the match.

1. From the repository, run `node --import tsx scripts/audit-course-overviews.ts "$PWD" /tmp/elevateu-overview-audit`. Treat a specification candidate or unreviewed existing overview as something to verify, not confirmation that its contents apply.
2. Confirm the exact course code and assessment years on the exam board’s qualification page and current specification. Distinguish optional and separately reported components from compulsory ones. Use the board’s exam-cycle updates when they supersede old material.
3. Summarise paper durations, raw marks where published, weighting, topics and subtopics, assessment mapping, and practical/coursework requirements. If the board does not publish a number, omit the field or explicitly say it has not been published. Do not infer a paper split from topic order. Link the official qualification page and specification or syllabus sections.
4. Use separate pathway variants when papers or official weights differ. For a topic taught but not on an exam, an empty `assessedIn` is acceptable only with a clear explanation. Do not convert examination alternatives into extra compulsory papers.
5. Add exact active routes to the registry and run the coverage audit, unit tests, production build, and a browser or HTTP smoke test through the subject-page Course Overview button. Leave unmatched or uncertain courses as Coming soon. Keep official evidence notes distinct from student-facing data.
6. Report route counts for verified pages, staging, and production separately; do not promote an unapproved staging batch.
