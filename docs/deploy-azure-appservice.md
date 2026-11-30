# Deploy The Big Ideas on Azure App Service B1 and Supabase

Chosen plan, 30 November 2026 (Europe/London). Nothing in this file has been created in Azure yet. Do not run the script, create a Supabase project, or change DNS until you have confirmed the monthly cost and said yes.

The site runs as a Linux container on Azure App Service Basic B1 in **UK South**. The database and media stay on a **free Supabase** project in London. The container image is built in GitHub Actions and stored in GitHub Container Registry (GHCR). The image is not deployed by CI.

The site stays out of search engines. It stays read-only (portfolio mode). Ask the sources stays on the offline path. The local embedding model is baked into the image, so meaning-based search does not call Azure.

Monthly list price for the B1 plan, from the Azure Retail Prices API on 30 November 2026, UK South, GBP: **Azure App Service Basic Plan - Linux, meter B1, 0.0135 GBP per hour**, which is **about £9.86 a month** (730 hours). Supabase free and GHCR stay at £0 if you stay inside their free allowances. Do not pick the Windows B1 plan (that one is about £51.61 a month).

## What you will have at the end

- Resource group `rg-thebigideas-uk-south` in your existing Azure subscription, with one B1 Linux plan and one web app that pulls `ghcr.io/damonshetty/thebigideas-web`.
- A free Supabase Postgres database in London and a private `media` bucket.
- A preview at an `azurewebsites.net` hostname, still noindex. DNS for thebigideas.org is last.

## Your checklist

Do these steps in this order. Stop and ask if a screen wants a paid upgrade, a card charge, or the Azure spending limit turned off.

### 1. Confirm the cost and check the trial

1. You already have an Azure Free Trial subscription named **Azure subscription 1**, signed in as damonerazer@hotmail.com, created on 26 November 2026. Golf Assist already uses this subscription, with a £10 monthly budget alert called `ukgolfmap-monthly`.
2. Open the Azure portal and check:
   - How much free credit is left.
   - The trial end date (a free account usually lasts 30 days, so around 26 December 2026).
   - That the spending limit is still on, so the card is not charged.
   - Whether you want to keep Golf Assist and this site after the trial. That would mean upgrading to pay-as-you-go, which removes the spending limit.
3. Confirm you are happy with about **£9.86 a month** for the B1 plan, plus the usual warning that a pay-as-you-go upgrade can bill the card. Say yes before anything is created.

### 2. Add a £15 budget for this site

1. In Cost Management, add a monthly budget named **`tbi-monthly`** for **£15**.
2. Set alerts at **50%, 80% and 100%**, emailed to you.
3. Keep this budget separate from `ukgolfmap-monthly`.
4. A budget only sends email. It does not stop resources. The free-account spending limit is the only hard cap, and it goes away if you upgrade to pay-as-you-go.

### 3. Create the free Supabase project

Use your existing organisation **damonshetty's Org**. You may have two active free projects; leave the paused project paused.

1. New project, name **thebigideas**, region **London** (`eu-west-2`).
2. Stay on the Free plan. Do not add the IPv4 add-on. Do not turn on Point in Time Recovery. Do not upgrade the organisation.
3. Choose a database password and save it in your password manager. It is shown once.
4. When the project is healthy, open **Connect** and copy:
   - **Session pooler**, port **5432**, username like `postgres.<project-ref>`. This becomes `DATABASE_URL` for the running site.
   - **Direct connection**, port **5432**, host `db.<project-ref>.supabase.co`, for migrations and the embeddings reindex from your PC. If that fails because your network has no IPv6, use the session pooler for those steps too.
5. Do not use the transaction pooler (port 6543) for this App Service. The container stays running, so the session pooler is the better fit.
6. Storage → New bucket named **`media`**, left private. Turn the S3 protocol on, create an access key, and copy the key id, the secret (shown once), the endpoint `https://<project-ref>.storage.supabase.co/storage/v1/s3`, and the region (expect `eu-west-2`).
7. From the project's Database settings, download the **SSL certificate**. Save the PEM next to your other secrets, not in git. You will pass it to the app as `DATABASE_SSL_CA` so the container verifies the database certificate.

### 4. Build the image in GitHub, then make a read token

1. In the `thebigideas` GitHub repo, open **Actions** → **GHCR web image** → **Run workflow**. Leave the Google measurement ID empty unless you want the tag. Wait until it finishes. Note the image tag (the short commit, or the tag you typed).
2. The image is `ghcr.io/damonshetty/thebigideas-web:<tag>`. It is private while the repo is private.
3. Create a GitHub token with **`read:packages`** only, so App Service can pull the image. Save it in your password manager. This is `TBI_GHCR_READ_TOKEN`. You can revoke it later.

Do not run this workflow on every push. It is manual (or a `tbi-web-v*` git tag) on purpose, to save Actions minutes.

### 5. Create a Payload secret and load the database from your PC

On the machine that has this repo, in `app/`:

```bash
export PAYLOAD_SECRET="$(openssl rand -base64 32)"
export MIGRATE_DATABASE_URL='postgresql://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres'
npm run deploy:content
npm run embeddings:reindex -- --allow-remote
```

Save `PAYLOAD_SECRET` in your password manager. You will paste the same value into Azure. The commands refuse port 6543 and refuse Azure embeddings. If the `vector` extension needs a permission, enable **vector** under Database → Extensions and run the content load again.

Then take a dump of the hosted database and copy it only to your PC, at `C:\Users\damon\Documents\thebigideas-backup`. Do not put the dump on GitHub or a cloud drive.

```bash
BACKUP_DIR='/c/Users/damon/Documents/thebigideas-backup' \
  MIGRATE_DATABASE_URL='postgresql://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres' \
  bash scripts/backup-supabase.sh
```

If that folder is not visible from the shell, write the dump somewhere temporary and copy the `.dump` and `.sha256` files to `C:\Users\damon\Documents\thebigideas-backup` yourself. Check the hash there (in PowerShell: `Get-FileHash <file> -Algorithm SHA256`).

### 6. Sign in and run the script

1. Install the Azure CLI if you need it, then `az login` as damonerazer@hotmail.com.
2. Check that the subscription is **Azure subscription 1**.
3. From the repo, with secrets only in the shell (never in git):

```bash
export TBI_WEB_IMAGE='ghcr.io/damonshetty/thebigideas-web:YOUR_TAG'
export TBI_GHCR_READ_TOKEN='YOUR_READ_TOKEN'
export DATABASE_URL='postgresql://postgres.YOUR_PROJECT_REF:YOUR_DATABASE_PASSWORD@aws-0-eu-west-2.pooler.supabase.com:5432/postgres'
export DATABASE_SSL_CA_FILE='/path/to/supabase-project-ca.crt'
export PAYLOAD_SECRET='THE_SAME_SECRET_AS_THE_CONTENT_LOAD'
export S3_ENDPOINT='https://YOUR_PROJECT_REF.storage.supabase.co/storage/v1/s3'
export S3_ACCESS_KEY_ID='YOUR_ACCESS_KEY_ID'
export S3_SECRET_ACCESS_KEY='YOUR_SECRET_ACCESS_KEY'
# Copy the real pooler host from the Supabase Connect dialog. Do not invent it.
# DATABASE_SSL_CA_FILE is the certificate you downloaded in step 3. The script
# reads it into DATABASE_SSL_CA and does not print it.
./infra/azure-appservice/deploy.sh
```

The script creates `rg-thebigideas-uk-south` if it is missing, then a B1 Linux plan and the web app. It sets `PORTFOLIO_MODE=true`, `TBI_CLIENT_IP_HEADER=x-forwarded-for` (the app uses the rightmost address, which is the one App Service appends), `DATABASE_SSL_CA`, and the local-model paths. It turns off SCM and FTP basic publishing credentials. It does **not** set any `AZURE_OPENAI_*` key, `ASK_SOURCES_ALLOW_LIVE`, `EMBEDDINGS_ALLOW_LIVE`, or Application Insights. noindex stays on in the app itself (`X-Robots-Tag` in `app/next.config.ts`). Health checks use `/robots.txt`.

4. Open the `azurewebsites.net` hostname from the script output. Check all of these:
   - the home page loads
   - the site is still read-only (portfolio mode)
   - search works
   - `/robots.txt` still disallows crawlers
   - the UK legal pages load: `/legal/privacy-policy`, `/legal/terms-of-service`, `/legal/cookie-notice`, `/legal/community-guidelines`, `/legal/copyright-takedown`, `/legal/online-safety-risk-assessment`, `/legal/disclaimer`, `/legal/complaints`, `/legal/young-people`, `/legal/childrens-code-assessment`, `/legal/dpia`, `/legal/submission-licence`

### 7. DNS last

Only after the preview looks right:

1. Add `thebigideas.org` (and `www` if you want it) as a custom domain on the web app.
2. At your DNS host, add the records Azure shows (an A record for the apex, a CNAME for `www`).
3. Bind the **free** App Service managed certificate. Do not buy a certificate.
4. Leave noindex on until you decide the site can be public.

## Memory on B1

B1 has **1.75 GiB** of memory. The production image bakes the quantized local model so a cold start does not download it. Always On is turned on in the template so the model can stay loaded.

Run a local check, with Docker, from the repo root (this does not use Azure):

```bash
./infra/azure-appservice/check-b1-memory.sh
```

The script applies Payload migrations to a throwaway local Postgres, inserts one dummy embedding row (otherwise search skips the model), starts the image with a 1750m cap, and hits `/` and `/search?q=vaccine`. The report is written to `infra/azure-appservice/memory-check-last.txt` (that file is a local output, not something you have to commit).

Measured on 30 November 2026 (Europe/London) from this repo: uncompressed image **1655.1 MiB** (about **602 MiB** gzipped), peak container memory **228.8 MiB** of 1.709 GiB after the search request returned HTTP 200. The container was not killed for being out of memory. That leaves comfortable headroom on B1 for this catalogue. The check used an empty database plus the dummy row, not the full live content.

If a later check is killed for being out of memory, stop and say so before scaling up. The next Linux size, B2, is 0.0263 GBP per hour, about **£19.20 a month**. Do not scale up without a yes.

## What this does not do

- It does not sign in to Azure for you, and GitHub Actions will not run `deploy.sh`.
- It does not create Application Insights, a virtual network, Key Vault, or Azure Postgres.
- It does not change DNS by itself.
- It does not turn on a live Azure model.

Vercel remains an alternative if your Vercel account is later released. That guide is still in `docs/deploy-vercel-supabase.md`. The larger Azure Container Apps sketch in `infra/azure-option/` is not this plan and should not be applied for this deploy.
