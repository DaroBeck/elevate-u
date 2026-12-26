# Reviewed bulk correction release
In explicit Admin View, open **Resource Preflight**, choose the exact course,
and download its current bank JSON. Shared AS/A Level crop prefixes are reviewed
together. Select the revised JSON and flat ZIP of 16-hex-name WebP crop files.
The browser checks the ZIP structure, every CRC, image dimensions and actual image
decode, exact route and source identities, duplicate question IDs, additions,
removals and all changed fields. It rejects new unverified source editions and
question deletions; these need separate editorial work. Review warnings before
downloading the single validated release bundle.

The bundle contains no credentials and does not publish to GitHub or R2. In the
authorised release checkout (Node 24+, Python/Pillow):
`node --import tsx scripts/question-bank/stage-bulk-release.ts elevateu-bank-release.zip /tmp/new-release --reviewed`
The command verifies the current baseline fingerprint, recomputes every checksum,
reruns validation and independently decodes each image, then writes a NEW staging
directory with the exact index filename, images, and release manifest. Existing
repo, storage and live site are untouched. A changed baseline requires a fresh
review. Use existing authorised crop hosting and repository preview flow; do not
promote until images and index are present and verified in preview. Existing local
Cambridge bundle crops need the existing same-origin bundle workflow rather than
a silent R2 overwrite. Do not treat a staged package as published or turn on auth,
storage or other feature flags to make this work.
