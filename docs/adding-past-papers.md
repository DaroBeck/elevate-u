# Adding past papers to ElevateU

1. Sign in to ElevateU using a staff account and open **Staff → Past Papers** (`/staff/past-papers`). **Manage these papers** on a subject page takes you to the manager with the subject already selected.
2. Pick the **level**, **subject**, and **board**, then select **Load**. For example, use **GCSE → Computer Science → AQA**.
3. Under **Add one**, enter **Year**, **Session**, **Paper / Unit / Module**, and **Title**. Add the question-paper and mark-scheme links (and an examiner's report if available). Paper code, maximum marks and variants are optional.
4. Admins and editors can select **Publish immediately**, or publish from the list after saving. Contributors submit a draft for an editor or admin to review. Drafts never unlock the public card.
5. Open the subject page while signed out to check the result. **Past Papers** becomes clickable when a published paper for that level, subject and board has at least one linked resource.

Use **Add multiple** for several papers with shared details, one row per paper. This accepts links, not files. Prefer direct exam-board links to documents that are already public; check that they open without signing in and only upload files you have permission to redistribute.

The staff dashboard shows whether the database and file storage are configured. Saving requires the database even when you paste links. Uploading PDFs directly also requires Cloudflare R2. If uploading, use distinct titles for different papers or sessions within the same subject and year so uploaded filenames do not collide. Links are also preferable for large PDFs.

If the deployed staff page says authentication is not configured, the production deployment needs its Clerk keys set before staff can sign in. A standard student account does not have staff access.
