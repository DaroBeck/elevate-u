# Publishing PDF revision notes

1. In a test environment, connect the existing database and Clerk staff account.
2. Create a **private** R2 bucket (not the public paper uploads bucket). Keep public access and custom public domains off. Set `R2_PRIVATE_NOTES_BUCKET`, and grant the existing `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` credentials read/write access only to the required buckets.
3. From Staff → Revision Notes, pick the exact course and subtopic. Upload a PDF up to 4 MB and 60 pages; split larger notes. The staff browser prepares readable preview pages as part of the upload. Add a typed version for screen-reader users when possible, then save.
4. Check a Bronze sample, a Silver reader and Gold download in test mode. Bronze gets the first subtopic, Silver can read all notes, and paid Gold can download. Unpaid Gold trials have no original-PDF download. This is not screen-capture protection: anything a student can read on screen can be captured.
5. Migrate old PDF links by uploading the source file to the private bucket, then remove the old public file or restrict access **only after checking other references**. Old links are not embedded for learners, because embedding would expose the original. Existing typed notes still render; old HTTPS originals remain linked only through the Gold action until migrated.
6. Failed or abandoned uploads can leave unreferenced objects under `notes/<course>/<bundle-id>/`. Remove unreferenced bundles after checking existing saved notes, not by applying a blanket expiry to the whole prefix.

Flashcards and Mind Maps intentionally render only a course-specific topic browser, with no generated content. The public Full Course uses individually arranged lessons from Staff → Admin View → Full Course. The chapter order is independent from the specification. Verify video sharing and attachment links before publishing. This batch does not enable payments, create storage, or configure production Clerk.

## One PDF for the whole course

- Upload the PDF as usual, then select **Use as the full-course notes PDF** on one upload. This reader starts at its cover (first PDF page) and the next pages follow by scrolling or using the arrows. The full document is Silver and Gold only, even when it is the first upload. A paid Gold member can download the original.
- The right-hand chapters are taken from the PDF's bookmarks. Edit the map in Staff if needed: enter the PDF page number, a vertical bar and the title (e.g. `5 | Atomic structure`). Indent subtopics by two spaces. Use PDF page numbers counted from the cover, not the printed page labels. Cover and Contents entries are excluded from the sidebar.
- Actual links to pages in the PDF are preserved as clickable areas. A printed topic name or number without an embedded link will not behave like a link. Re-upload older PDFs to pick up bookmarks and page links. The web reader still never exposes the original PDF to non-downloadable memberships.

## Tier and format

Revision Notes starts with the student's saved choice in My Subjects. Header switches only change the current visit; they do not overwrite the saved tier or format. Where a course has separate syllabus outlines, the right-hand chapters follow that selection.

In Staff → Revision Notes, leave the subtopic's audience set to **Shared** to use the same material in multiple versions, or choose a format or tier when it needs different notes. A matching specialised version takes precedence over a shared version with the same topic and subtopic title. For a complete course PDF, the matching specialised full PDF takes precedence over a shared full PDF. Existing untargeted uploads remain shared.
