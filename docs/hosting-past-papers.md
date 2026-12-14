# Hosting past papers in R2

ElevateU serves its own copy of every past paper, mark scheme, examiner's
report and insert in the catalogue (about 57,000 files across 973 subject
pages). The copies live in Cloudflare R2, which is cloud file storage. The
exam board stays credited: each archive keeps its "Official resources" link,
and the page notes that the files are reproduced from the board's releases.

Until a file has been copied, the site keeps using the board's link, so the
pages work at every stage.

## One-time setup (about 10 minutes)

1. Sign in to [Cloudflare](https://dash.cloudflare.com) (a free account is
   fine) and open **R2 Object Storage**. Cloudflare asks for a card to enable
   R2. The first 10 GB are free; storing every paper (roughly 25–40 GB) costs
   about 50p a month, and downloads are free.
2. **Create bucket**, e.g. `elevateu-papers`.
3. In the bucket's **Settings**, under **Public access**, enable the
   **R2.dev subdomain** (or connect a custom domain such as
   `files.elevateu.app`). Copy that public URL.
4. Back on the R2 overview, **Manage API tokens → Create API token**, with
   **Object Read & Write** permission for that bucket. Copy the Access Key ID
   and Secret Access Key (the secret is only shown once).
5. Put these in `.env` (and in the hosting provider's environment settings):

   ```
   R2_ACCOUNT_ID="…"          # shown on the R2 overview page
   R2_ACCESS_KEY_ID="…"
   R2_SECRET_ACCESS_KEY="…"
   R2_BUCKET_NAME="elevateu-papers"
   R2_PUBLIC_URL="https://pub-….r2.dev"
   ```

These same settings also turn on PDF uploads in Staff → Past Papers.

## Or: a single Cloudflare API token

Instead of the five R2 settings, the script can work from one Cloudflare API
token with **Account → Workers R2 Storage → Edit** permission (Cloudflare →
My Profile → API Tokens → Create Token → Custom token). Put it in
`CLOUDFLARE_API_TOKEN`, or, in a Claude cloud session, save it as a network
secret for `api.cloudflare.com` in the environment's settings. On first run the
script creates the `elevateu-papers` bucket and turns on its public r2.dev
address.

## Copying the papers

```bash
npm run papers:mirror:plan          # counts files per website, changes nothing
npm run papers:mirror -- --limit 20 # quick trial
npm run papers:mirror               # everything (a few hours)
```

`--only gcse/biology` limits a run to routes starting with that path and
`--concurrency 6` sets how many downloads run at once.

The script can be stopped and re-run at any time: copied files are skipped.
It records each copy in `src/lib/paperArchives/mirror/files.json` (official
URL → file in the bucket) and the public URL in `mirror/base.json`. Commit
those two files and redeploy; the site then serves the hosted copies, which
also open inside the timed exam desk.

Files that could not be copied (a board removed them, or the link is a web
page rather than a PDF) are listed in `.paper-mirror/failures.json` and keep
their original link.

## Files that can't be fetched automatically

`docs/missing-past-papers.xlsx` lists every catalogue file the mirror couldn't
copy (CCEA and IB block cloud servers, some links are dead or too large) and
the exact name each should have. Download each one in a browser, upload it to
the `manual/` folder of the bucket under that name, then run:

```
npm run papers:mirror -- --adopt
```

It checks `manual/` for each failed link's file, points the link at it, and
removes it from `.paper-mirror/failures.json`. Commit the updated
`src/lib/paperArchives/mirror/files.json` to publish. Don't use the Staff
upload page for these: a route with any staff-uploaded paper shows only those
papers.
