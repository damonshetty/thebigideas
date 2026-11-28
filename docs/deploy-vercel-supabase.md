# Deploy The Big Ideas on Vercel and Supabase

Nothing in this file has been done yet. No Supabase project has been created, no Vercel project has been linked, no domain or DNS has been changed, and nothing has been paid for. Do these steps only after you say yes. Set aside about an hour.

The site stays out of search engines. It stays read-only (portfolio mode). Ask the sources stays on the offline path, with no live model. The weight sliders stay off.

Checked against the vendors’ own docs on **28 Nov 2026**.

## What you are setting up

- The Next.js app in `app/`, on Vercel’s free Hobby plan.
- A new free Postgres project in your existing Supabase organisation, in London.
- The domain thebigideas.org, added only after the `*.vercel.app` preview looks right.
- Local development is unchanged: the site on port 3210, Postgres on port 5544, uploads in `app/media`.

## Docs checked

Payload:

- [Production deployment](https://payloadcms.com/docs/production/deployment) — a host with a temporary disk needs a storage adapter, or uploads disappear.
- [Postgres](https://payloadcms.com/docs/database/postgres) — `@payloadcms/db-postgres` is the adapter this app uses. The separate Vercel Postgres adapter is for Vercel’s own database, not Supabase.
- [Migrations](https://payloadcms.com/docs/database/migrations) — do not run migrations on every serverless cold start. Payload says that slows Vercel down.
- [Storage adapters](https://payloadcms.com/docs/upload/storage-adapters) — S3 adapter, switched on only when the bucket variables are set. Vercel rejects an upload larger than 4.5 MB through the server.

Vercel:

- [Functions limits](https://vercel.com/docs/functions/limitations) — Hobby: 300 seconds maximum duration, 2 GB memory, 250 MB uncompressed function size, request body 4.5 MB.
- [Hobby plan](https://vercel.com/docs/plans/hobby) — included usage, and that going over it does not charge you.
- [Function regions](https://vercel.com/docs/functions/regions) and [region list](https://vercel.com/docs/regions) — default is Washington, D.C. (`iad1`). London is `lhr1` (`eu-west-2`). Hobby can use one region.
- [Request headers](https://vercel.com/docs/headers/request-headers) — `x-forwarded-for` is the visitor’s public IP. Vercel overwrites it so a visitor cannot fake it. `x-real-ip` is the same address.
- [Managing DNS records](https://vercel.com/docs/domains/managing-dns-records), [Working with DNS](https://vercel.com/docs/domains/working-with-dns), [Pre-generate SSL](https://vercel.com/docs/domains/pre-generating-ssl-certs) — an A record for the bare domain and a CNAME for `www`. Copy the values from this project’s Domains page.
- [Runtimes](https://vercel.com/docs/functions/runtimes) — the function disk is read-only apart from `/tmp`, so uploaded files cannot live on the server.
- [Limits](https://vercel.com/docs/limits) — a Hobby account cannot connect a Git repository that belongs to a GitHub organisation. This repo is `damonshetty/thebigideas`, a personal repo, so Hobby can connect it.
- [Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing) — Blob is also free within a small allowance. This deploy does not use it. See “Where uploads go” below.

Supabase:

- [Connect to your database](https://supabase.com/docs/guides/database/connecting-to-postgres) — transaction pooler, port 6543, for the running site. Direct connection or session pooler, port 5432, for migrations and dumps. The pooler hostname cannot be guessed; copy it from the Connect dialog.
- [Serverless drivers](https://supabase.com/docs/guides/database/connecting-to-postgres/serverless-drivers) — same pooling rules.
- [Billing](https://supabase.com/docs/guides/platform/billing-on-supabase) — two free projects; a paused project does not count. Database 500 MB per project. File storage 1 GB. Egress 5 GB. A new project in your org was priced at $0 a month.
- [Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) — a quiet free project is paused after about a week.
- [Storage size](https://supabase.com/docs/guides/platform/manage-your-usage/storage-size) — 1 GB included on the free plan.
- [S3 authentication](https://supabase.com/docs/guides/storage/s3/authentication) — endpoint `https://<project-ref>.storage.supabase.co/storage/v1/s3`, `forcePathStyle`, keys for the server only.
- [pgvector](https://supabase.com/docs/guides/database/extensions/pgvector) — the extension is named `vector`. The migration `20261128_153200_search_embeddings` runs `CREATE EXTENSION IF NOT EXISTS vector` and creates `search_embeddings`. Supabase includes this extension on the free plan.

## Where uploads go, and why

Uploaded images use **Supabase Storage**, through Payload’s official S3 adapter (`@payloadcms/storage-s3`).

Supabase’s free plan includes 1 GB of file storage in the same project as the database. Payload’s S3 adapter speaks the S3 API Supabase documents, with `forcePathStyle` turned on. The bucket stays private. The server reads files with a key that never goes in the browser or in git.

Vercel Blob is also free on Hobby (1 GB of storage, then a pause rather than a bill). It is a second product, with its own allowance, and this site does not need it. One Supabase project covers the database and the files.

Local development does not set the S3 variables, so uploads stay in `app/media` on your machine.

Hobby refuses a request body over 4.5 MB ([Vercel](https://vercel.com/docs/functions/limitations), and [Payload](https://payloadcms.com/docs/upload/storage-adapters) says the same). Portfolio mode is read-only, so nobody uploads at launch. A picture under that size can be uploaded later from the admin. Larger files would need Payload’s client uploads and a CORS rule on the bucket. That is not switched on.

## How big the app is, next to Hobby’s limits

Hobby functions run for up to **300 seconds**, with **2 GB** of memory, and the deployed function must stay under **250 MB** uncompressed. The default duration is already 300 seconds, which is the Hobby maximum, so `vercel.json` does not raise it. Ordinary pages finish in seconds.

`vercel.json` sets one thing: the function region **`lhr1`** (London). The default is Washington, D.C. The database is in London, and Hobby allows a single region. Static files are still served from the CDN near the visitor.

`npm run predeploy:check` builds the app the way production will and measures each traced server function. After merging meaning search, the largest traced function was about **72 MB** (the Ask page, which can load the local embedding runtime) and `.next/server` was **82 MB**. Hobby’s limit is 250 MB uncompressed per function. Both are under it. The check fails if a traced function grows past 250 MB.

## What stays switched off

- Search engines: `X-Robots-Tag: noindex, nofollow, noarchive` on every response, `noindex` in the page, and `Disallow: /` in `robots.txt`. Do not follow `docs/LAUNCH-INDEXING.md` until you say, in your own words, that the site may be indexed.
- Writes: `PORTFOLIO_MODE=true`. Sign-up, sign-in, voting, comments and submissions are refused. Account export and deletion stay available.
- Ask the sources: leave `ASK_SOURCES_PROVIDER` unset, or set it to `mock`. Do not set `ASK_SOURCES_ALLOW_LIVE`. Do not create Azure keys. The page says the answer was chosen offline.
- Weight sliders: leave `TBI_WEIGHT_EXPLORER` unset. The page `/method/explore` stays a 404. Turn the sliders on only after at least five ideas are confirmed. None are confirmed yet (`docs/launch-ideas/status.md`, 14 Nov 2026).
- Email: leave `MAIL_PROVIDER` unset. Nothing is sent. Portfolio mode already blocks the forms that would send mail.
- Turnstile: leave it off. No site key, no secret.

## Environment variables

Set these in the Vercel project for **Production and Preview**. Preview and production share this one database, because a second Supabase project would use your other free slot. Portfolio mode blocks writes, so a preview cannot sign people up.

Leave every one of them unset on your local machine. Placeholders only appear in `app/.env.example`. Never commit a real value.

| Name | Example (not a real value) | Where it is set | Secret |
| --- | --- | --- | --- |
| `DATABASE_URL` | `postgresql://postgres.YOUR_PROJECT_REF:YOUR_DATABASE_PASSWORD@aws-0-eu-west-2.pooler.supabase.com:6543/postgres` | Vercel Production and Preview. The running site only. Port **6543**, transaction pooler. Copy the host from Supabase → Connect. | Yes |
| `MIGRATE_DATABASE_URL` | `postgresql://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres` | Your PC, in the shell, only while you migrate or take a dump. Not on Vercel. Port **5432**. If your network has no IPv6, use the session pooler instead (also port 5432, username `postgres.YOUR_PROJECT_REF`, host copied from Connect). | Yes |
| `PAYLOAD_SECRET` | a long random string from `openssl rand -base64 32` | Vercel Production and Preview, and in the shell for `npm run deploy:content`. The same value in both places. | Yes |
| `NEXT_PUBLIC_SITE_URL` | `https://thebigideas.org` | Vercel Production and Preview | No |
| `PORTFOLIO_MODE` | `true` | Vercel Production and Preview | No |
| `TBI_CLIENT_IP_HEADER` | `x-forwarded-for` | Vercel Production and Preview. Vercel sets this header to the visitor’s IP and overwrites a forged one. `x-real-ip` is the same address; either header name works. This app is set to `x-forwarded-for`. | No |
| `S3_BUCKET` | `media` | Vercel Production and Preview | No |
| `S3_ENDPOINT` | `https://YOUR_PROJECT_REF.storage.supabase.co/storage/v1/s3` | Vercel Production and Preview | No |
| `S3_REGION` | `eu-west-2` | Vercel Production and Preview. Copy the region Supabase shows on the Storage S3 page. | No |
| `S3_ACCESS_KEY_ID` | the access key id from Supabase Storage → S3 | Vercel Production and Preview | Yes |
| `S3_SECRET_ACCESS_KEY` | the secret shown once when you create the key | Vercel Production and Preview | Yes |
| `ASK_SOURCES_PROVIDER` | leave unset, or `mock` | Do not set `azure` | No |
| `ASK_SOURCES_ALLOW_LIVE` | leave unset | Must not be `true` | No |
| `AZURE_OPENAI_ENDPOINT` | leave unset | Do not create | Yes if set |
| `AZURE_OPENAI_API_KEY` | leave unset | Do not create | Yes |
| `AZURE_OPENAI_DEPLOYMENT` | leave unset | Do not create | No |
| `AZURE_OPENAI_API_VERSION` | leave unset | Do not create | No |
| `TBI_WEIGHT_EXPLORER` | leave unset | Set to `on` only after five ideas are confirmed | No |
| `EMBEDDINGS_PROVIDER` | `local`, or leave unset | Vercel Production and Preview. The free local model. Do not set `azure`. | No |
| `EMBEDDINGS_ALLOW_LIVE` | leave unset | Must not be `true`. Portfolio mode would stay local anyway. | No |
| `EMBEDDINGS_CACHE_DIR` | `/tmp/transformers` | Vercel Production and Preview. The function disk is read-only. `/tmp` is the writable place for the model files. | No |
| `EMBEDDINGS_OFFLINE` | leave unset | Do not set `1` on Vercel. The model is not packed into the function. The first search on an instance downloads the public model into `/tmp`. | No |
| `AZURE_OPENAI_EMBEDDINGS_ENDPOINT` | leave unset | Do not create | Yes if set |
| `AZURE_OPENAI_EMBEDDINGS_API_KEY` | leave unset | Do not create | Yes |
| `AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT` | leave unset | Do not create | No |
| `AZURE_OPENAI_EMBEDDINGS_API_VERSION` | leave unset | Do not create | No |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | empty, until you want the tag. The public ID is `G-ZQQ4WZ7BN0` | Vercel Production and Preview, only if you want Google Analytics. It is not a secret. Next.js bakes it in at build time, so changing it needs a new deploy. See `docs/analytics-and-cookies.md`. | No |
| `ASK_SOURCES_OTEL_EXPORTER` | leave unset, or `local` | Do not set `azure`. Quality traces stay on the server. They are not sent to Azure Monitor. | No |
| `ASK_SOURCES_TRACE_DIR` | `/tmp/ask-traces` | Optional. Vercel can write here for the life of one instance. It is not a backup. | No |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | leave unset | Do not create | Yes |
| `ASK_SOURCES_AZURE_OTLP_TRACES_URL` | leave unset | Do not create | Yes if it is a real endpoint |
| `MAIL_PROVIDER` | leave unset | Stays the local file transport, which sends nothing | No |
| `RESEND_API_KEY` | leave unset | Do not create | Yes |
| `TBI_TURNSTILE` | leave unset | Off | No |
| `TURNSTILE_SECRET` | leave unset | Do not create | Yes |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | leave unset | Do not create | No |

`VERCEL` is set by Vercel itself. Do not add it. On Vercel the database pool is one connection per warm function. Locally it is not.

The rate limiter uses a lock that lasts for one database transaction (`pg_advisory_xact_lock`). The transaction pooler allows that. It does not use a session lock.

Payload uses `pg` (node-postgres). Supabase’s `prepare: false` switch belongs to a different driver, Postgres.js, and `pg` does not have that switch. `pg` sends one unnamed statement per query. If the live site ever reports `prepared statement already exists`, change `DATABASE_URL` on Vercel to the **session** pooler string (port 5432 on the pooler host). Do not point the running site at the direct `db.` host unless you have IPv6 from Vercel. The direct host on the free plan is IPv6 only. The IPv4 add-on is paid. Do not buy it.

## Cost

Both bills stay at **$0** if you stay inside the free allowances and do not upgrade.

Supabase, free plan, from the billing page checked 28 Nov 2026:

- A new project in `damonshetty's Org` was priced at **$0 / month**.
- You may have **two** free projects. A paused project does not count. You already have one active project (another site) and one paused project, so this new one is the second active free project.
- Included: 500 MB database, 1 GB file storage, 5 GB egress, 50,000 monthly active users.
- Going past a free quota does not silently charge you. Supabase emails you and then restricts the project. Do not turn off a spend cap by upgrading.

You start paying Supabase if you:

- Upgrade the organisation to Pro.
- Add the IPv4 add-on, point-in-time recovery, or a larger database computer.
- Unpause the other project as well, so you have three active projects. The third one cannot stay on the free allowance. Leave that other project paused.

Vercel Hobby, from the Hobby page checked 28 Nov 2026, includes at $0: 100 GB Fast Data Transfer, 10 GB Fast Origin Transfer, 1,000,000 CDN requests, 1,000,000 function invocations, 4 CPU-hours, 360 GB-hours of memory. If you go past an included amount, Hobby does not charge you. The feature waits until the window resets (usually 30 days).

You start paying Vercel if you:

- Upgrade to Pro. Developer seats are $20 per person per month. Do not click Upgrade, and do not start a Pro trial that asks for a card.
- Turn on a paid add-on. Password Protection is listed at $20 per month per project on Pro. Do not turn it on.
- Add Blob, Analytics, or Speed Insights if you do not want another allowance to watch. This deploy does not need them.

## Steps, when you say yes

### 1. Create the Supabase project

1. Open [supabase.com/dashboard](https://supabase.com/dashboard) and the organisation **damonshetty's Org**.
2. New project. Name it **thebigideas**.
3. Region: **London** (`eu-west-2`). Do not pick a US region. The Vercel functions are set to London to match.
4. Choose a database password. Save it in your password manager. It is shown once. If you lose it, reset it from the Connect dialog. A reset breaks anything still using the old password.
5. Leave the plan on Free. Do not add the IPv4 add-on. Do not enable Point in Time Recovery. Do not upgrade the organisation.
6. Wait until the project status is healthy.

### 2. Copy the two database URLs

In the project, click **Connect**.

- **Transaction pooler**, port **6543**. This becomes `DATABASE_URL` on Vercel. The username looks like `postgres.<project-ref>`. The host looks like `aws-0-eu-west-2.pooler.supabase.com` or `aws-1-…`. Copy it. Do not invent the host from the region name.
- **Direct connection**, port **5432**, host `db.<project-ref>.supabase.co`. This is for migrations and dumps, from a machine that has IPv6. If the connection fails with a network error, use **Session pooler** instead (port 5432 on the pooler host, username `postgres.<project-ref>`). That path is IPv4.

Replace `[YOUR-DATABASE-PASSWORD]` with the password. If the password contains `@`, `#`, `?`, or a space, encode that character (`@` becomes `%40`).

Do not put either URL in a file inside this repo.

### 3. Create the file bucket

1. Storage → New bucket. Name it **`media`**. Leave it private.
2. Storage → S3 (or Configuration → S3). Turn the S3 protocol on.
3. Create an access key. Copy the access key id and the secret immediately. The secret is shown once. These keys can read and write every bucket. They stay in Vercel only.
4. Copy the endpoint. Use `https://<project-ref>.storage.supabase.co/storage/v1/s3`. Copy the region shown there (expect `eu-west-2`).

### 4. Load the database from your machine

On the machine that has this repo, in `app/`:

```bash
export PAYLOAD_SECRET="$(openssl rand -base64 32)"
export MIGRATE_DATABASE_URL='postgresql://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres'
npm run deploy:content
```

Save that `PAYLOAD_SECRET` in your password manager. You will paste the same value into Vercel. Do not invent a second one.

The command refuses port 6543. It runs Payload’s migrations, then loads `app/deploy/published-content.json`.

One of those migrations is `20261128_153200_search_embeddings`. It turns on the pgvector extension (`CREATE EXTENSION IF NOT EXISTS vector`) and creates the empty table `search_embeddings`, with an HNSW index for idea rows and another for passages. Each vector is 384 numbers. The table stays empty until the next step. If the migration stops with a permission error on the extension, open Database → Extensions, enable **vector**, and run the command again. That extension is included on the free plan.

That file has method v0.1 and the categories, so `/method` and the category list work. It has **no ideas**. None of the 32 researched ideas is published or confirmed, and the file deliberately leaves out the EXAMPLE layout ideas. It has no users and no passwords.

To see what it would do without touching a database:

```bash
npm run deploy:content -- --dry-run
```

If the local database later has published, non-EXAMPLE ideas you want copied, run this on that machine **before** step 4 and commit the new file only after you have read it and confirmed it has no emails or passwords:

```bash
npm run deploy:export
```

### 4a. Build the meaning-search vectors, on your machine, with the local model

Do this after step 4, still in `app/`, with the same port 5432 URL. Do not set any Azure variable.

```bash
export MIGRATE_DATABASE_URL='postgresql://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres'
npm run embeddings:reindex -- --allow-remote
```

This refuses port 6543, and it refuses to run if `EMBEDDINGS_PROVIDER` is `azure`. The numbers come from the free local model `Xenova/all-MiniLM-L6-v2` (Apache-2.0, 384 numbers per text). The first run on a machine downloads that public model once. No key is used. A second run should report that nothing changed.

The website embeds the visitor’s search text with that same local model. It does not call Azure. Portfolio mode forces the local model even if someone later sets the Azure switch without `EMBEDDINGS_ALLOW_LIVE=true`. Until this reindex has run, search still works as spelling search only.

On Vercel, set `EMBEDDINGS_CACHE_DIR=/tmp/transformers` and leave `EMBEDDINGS_PROVIDER` unset or `local`. The function disk cannot store the model. The first search on a fresh instance downloads it into `/tmp`. If that download fails, spelling search still answers.

Do not mix Azure vectors into this table. A later switch to Azure would need a fresh reindex and a deployment that returns exactly 384 numbers. That is not part of this launch.

### 5. Take the first backup, onto your PC only

Before you point the world at the database, dump it.

```bash
export MIGRATE_DATABASE_URL='postgresql://…port 5432…'
export BACKUP_DIR='/path/outside/this/repo'
bash scripts/backup-supabase.sh
```

On your PC, `BACKUP_DIR` can be `%USERPROFILE%\Documents\thebigideas-backup` if the shell can see that folder. Otherwise copy the `.dump` and the `.sha256` file there yourself.

Check the hash in PowerShell:

```powershell
Get-FileHash %USERPROFILE%\Documents\thebigideas-backup\thebigideas-YYYYMMDD-HHMMSS.dump -Algorithm SHA256
```

It must match the `.sha256` file. Do not put the dump in this git repo, on GitHub, or on Google Drive, OneDrive, Dropbox, or iCloud. `backups/` stays git-ignored. The free plan does not include Pro’s daily backups. This dump is the backup you control.

The local database still uses `scripts/backup.sh`. Do not point that script at Supabase.

### 6. Connect the GitHub repo to Vercel

1. [vercel.com/new](https://vercel.com/new) with your personal Hobby account. Do not upgrade.
2. Import **damonshetty/thebigideas**. If Vercel asks for a team on the Pro plan, stop.
3. Set the root directory to **`app`**. The framework is Next.js. Leave the install command as `npm ci` and the build command as `npm run build`. Do not replace the build with a bare `next build`: the build copies the Ask the sources records into the function.
4. Node.js 22.
5. Add every Vercel row from the table above, for Production and for Preview. Paste `DATABASE_URL` (port 6543), `PAYLOAD_SECRET`, the five `S3_` values, `PORTFOLIO_MODE=true`, `NEXT_PUBLIC_SITE_URL=https://thebigideas.org`, `TBI_CLIENT_IP_HEADER=x-forwarded-for`, and `EMBEDDINGS_CACHE_DIR=/tmp/transformers`.
6. Leave `NEXT_PUBLIC_GA_MEASUREMENT_ID` empty unless you have decided the first deploy should load Google Analytics. The public ID, when you want it, is `G-ZQQ4WZ7BN0`. Changing it later needs a new deploy. Do not add `MIGRATE_DATABASE_URL`. Do not add Azure, Resend, Turnstile, or Application Insights.
7. Deploy.

The first build does not migrate the database. You already did that in step 4.

### 7. Check the preview before you touch the domain

Open the `*.vercel.app` URL Vercel gives you. If Vercel asks you to log in to view a preview, log in with your Vercel account. Do not turn on Password Protection.

Check:

- The yellow bar says portfolio mode, and the lists are empty because no idea is confirmed yet.
- View source or the response headers: `X-Robots-Tag` contains `noindex`. `https://<name>.vercel.app/robots.txt` contains `Disallow: /`.
- `/ask` loads, lists ideas including Penicillin, and an answer says it was chosen offline. It must not say a live model was allowed.
- `/method/explore` is a 404. The sliders are off.
- `/method` shows method v0.1, marked as a trial.
- Sign-up and sign-in pages say they are turned off.
- `/admin` loads a login page. There is no user yet. Creating the first admin is a separate decision: do it only when you want to log in, and do not put the password in git. Until then the public site does not need an admin, because it is read-only.

If any of that is wrong, use **Rollback** below. Do not add the domain.

### 8. Add the domain in Vercel

1. Project → Settings → Domains.
2. Add `thebigideas.org`.
3. Add `www.thebigideas.org`.
4. Make `thebigideas.org` the main one, and redirect `www` to it. The site URL is the bare domain.
5. Leave this tab open. The next step needs the values it shows.

### 9. DNS at 123-reg

Do this at 123-reg, not by moving the domain’s nameservers to Vercel. Log in, open **thebigideas.org**, and open its DNS settings (123-reg labels this DNS or Manage DNS).

Add the records Vercel shows on the Domains page. Vercel’s docs say:

- An **A** record for the bare domain (`@`, or a blank host). The docs illustrate the address `76.76.21.21`, and they also say each project can be given a different address, so copy the address from **this** project’s Settings → Domains. Do not copy it from another project or from this paragraph.
- A **CNAME** record for `www`. The docs illustrate `cname.vercel-dns.com` and, in one example, `cname.vercel-dns-0.com`. Copy the hostname Vercel shows for this project.

| Host at 123-reg | Type | Value |
| --- | --- | --- |
| `@` (thebigideas.org) | A | The IPv4 address on this project’s Domains page |
| `www` | CNAME | The hostname on this project’s Domains page |

If 123-reg already has an A record, an AAAA record, or a parking CNAME on `@` or `www`, change it or remove it. Two A records for `@` will fight. Do not add an AAAA record: Vercel does not serve this site over IPv6.

If the Domains page also shows a TXT record for verification, add that too.

Save, wait, and click Verify or Refresh on Vercel’s Domains page. Certificates can take a few minutes and DNS can take longer. Then open `https://thebigideas.org` and `https://www.thebigideas.org` (www should send you to the bare domain) and repeat the checks in step 7.

## Rollback

**Code.** In Vercel → Deployments, open the previous deployment and choose Promote to Production. The `*.vercel.app` name and the domain both go back to that build. You do not need to change DNS.

**Database.** Restore the dump you copied to `%USERPROFILE%\Documents\thebigideas-backup`, using the port 5432 URL:

```bash
pg_restore --no-owner --no-privileges --clean --if-exists --dbname="$MIGRATE_DATABASE_URL" thebigideas-YYYYMMDD-HHMMSS.dump
```

`--clean` drops objects in that database before recreating them. Read the dump’s filename twice before you press enter. You do not have a spare free Supabase project to practise on: this project plus the other site already use both free slots. The local `scripts/restore-test.sh` still rehearses dumps against the local Postgres.

Take a fresh dump before every later migration.

## If Supabase pauses the project

A free project with too little database traffic for about a week is paused. Supabase emails you about a week before, then again when it pauses. Opening the site a few times a week is enough, because each page reads the database. Opening the project in the Supabase dashboard also counts.

If it does pause: Supabase → the paused project → **Resume project**. You have a year. The data comes back as it was. Resuming is free. Upgrading to Pro also stops the pause, and it costs money. Do not upgrade just to avoid this.

A paused project does not count towards the two free projects. Do not unpause the other paused project as well, or you will be over the free limit.

## Meaning search and Google Analytics

Meaning search is on this branch. The migration creates the empty `search_embeddings` table. Step 4a fills it with the local model. The running site uses that same model for the words someone types. Azure embeddings stay off.

Google Analytics stays off until `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set and the site is rebuilt. The consent banner and the tag are described in `docs/analytics-and-cookies.md`. The Google account steps in that file are still yours. This preparation does not sign in to Google.

The Ask quality figures on `/data-quality` read a trace file on the server. Leave the exporter local. `/tmp/ask-traces` lasts only as long as that function instance. Do not send those traces to Azure.

## After it is up

- `npm run predeploy:check` is in GitHub Actions (the “Production preflight” job). It builds with portfolio mode on, the mock Ask path, the local embedding model, no Google tag, no sliders, and no secrets, then checks noindex, `/ask`, and `/method/explore`.
- Do not follow `docs/LAUNCH-INDEXING.md` until you say the site may be indexed.
- The admin login, the first real published idea, and turning the sliders on are separate decisions. None of them is required for this preview.
