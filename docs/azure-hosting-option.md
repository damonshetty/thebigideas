# An Azure sketch for The Big Ideas

This folder is a larger Container Apps and Azure Postgres drawing. It has not been deployed, and it is **not** the chosen plan.

The chosen plan, from 30 November 2026, is Linux App Service B1 in UK South with a free Supabase database. The steps for that plan are in `docs/deploy-azure-appservice.md`. The slim Bicep is in `infra/azure-appservice/`. Do not apply `infra/azure-option/` for that deploy.

This note is for Damon. It describes a drawing of one way the site could run on Microsoft Azure Container Apps with Azure Database for PostgreSQL. The drawing is in `infra/azure-option/`. Nothing in that folder has been created in Azure. No one signed in. No subscription was used. No money has been spent.

## What each part is for

The example region is **UK South** (`uksouth`). The example names start with `tbi` and `exam`. A real name would still have to be unique in Azure. The files do not reserve a name.

**A private network.** The database has no public address. The website containers and the optional weekly job would sit in the same network so they can reach it.

**The website.** One container app for the Next.js and Payload site. Visitors would use HTTPS. The example sets the minimum number of copies to zero, so a deploy would let the site sleep until someone asks for a page. You can raise that number. This sketch does not build the website image and does not change DNS for thebigideas.org.

**The assistant tool.** A second container for the C# server in `mcp/AskSources.Mcp`. It is not published to the internet. Inside the network it listens on port 8741. It still wants the bearer token. That token is a secret, so it is not written in these files.

**The database.** Azure Database for PostgreSQL Flexible Server, Burstable size B1ms, 32 GB, version 16 unless you pass 17. The server parameter `azure.extensions` is set to `VECTOR`, which is the allow-list name for pgvector. New connections must use TLS. There is no rule that opens the database to every address on the internet. Backups stay in the same region for 7 days. A second copy in another region is not switched on. High availability is not switched on. The maintenance window in the file is Sunday at 02:00 UTC.

Allow-listing the extension is the Azure switch. Creating it inside the database is still a migration, the same kind of step draft pull request 5 describes for Supabase. This sketch does not run that migration.

The site would sign in to the database with a password, the way it does now. Microsoft Entra sign-in is also switched on. The example administrator id is all zeros. That is not a person. Replace it before any deploy.

**The vault.** Azure Key Vault, opened with roles rather than the older access list. The app’s identity may read secrets. It may not change them. The database password, the Payload secret, the assistant-tool token, the database connection string, and the Application Insights connection string are secrets. They are parameters you supply at deploy time, or references to a vault. They are not written in git. The vault keeps deleted secrets for 90 days, and purge protection means a deleted vault cannot be wiped on the spot. The vault does not accept public network traffic. The containers would read it through a private endpoint.

The person who ran a deploy would need permission to create those secrets and to grant the app permission to read them. The app itself only gets the reader role.

The database connection string is built from the password. Use a password made of letters and numbers so it can sit inside a URL.

**The image store.** A Basic container registry. The admin account is off, so a password to the registry is not created. This sketch does not push an image. A deploy would fail until an image exists.

**Logging.** A Log Analytics workspace and an Application Insights component in UK South. Logs and metrics from the containers, the database, the vault, the registry, and the optional function are sent there. See the tracing section.

**The weekly source check.** Optional. The flag `deployFreshnessMonitor` is false in the main example and true only in `main.freshness.example.bicepparam`. When it is true, the file describes a Flex Consumption function app (.NET 8 isolated) and a storage account. Reports would go in a private blob container named `freshness-reports`. The timer in the file is Monday 06:00 UTC, which is the example already used by draft pull request 17. The function is not given a public website. `SOURCE_CHECKER_ALLOW_REMOTE` is set to `false`, so the checker code from that draft would still refuse a database that is not on your own computer, until you change that on purpose.

## How this compares with pull request 5

Draft pull request 5 prepares the site for Vercel’s Hobby plan and a Supabase Postgres project in London. It says those are the free plans. This note does not check those prices. It does not create a Vercel project or a Supabase project either. That draft is the one to follow if you decide to go live.

This sketch puts the site and the assistant tool in Azure containers, the database in Azure Database for PostgreSQL in UK South, and the secrets in Key Vault. Pull request 5 does not describe a hosted copy of the assistant tool. This sketch does. Pull request 5’s database is Supabase in London. This one is Azure in UK South. Both notes say the database password stays out of git.

Nothing here says one plan is cheaper, faster, or safer. Those are decisions, and this note does not make them.

## Tracing

Two drafts already talk about traces. They are not merged, and this folder does not copy their files.

On the current master branch, Ask the sources can post a trace when three settings are present: `ASK_SOURCES_OTEL_EXPORTER` is `azure`, `APPLICATIONINSIGHTS_CONNECTION_STRING` is set, and `ASK_SOURCES_AZURE_OTLP_TRACES_URL` is an https address. The post is OpenTelemetry JSON. The instrumentation key is added only on that outbound copy. If the post fails, the person still gets their answer or their refusal. Placeholders are ignored. That behaviour is already described in `docs/ai-quality-dashboard.md`.

This sketch stores the connection string in Key Vault and sets those three variables on the website container. It also sets `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` to the same traces address, and `OTEL_EXPORTER_OTLP_PROTOCOL` to `http/json` on the website and `http/protobuf` on the assistant tool.

The traces address is built from the data collection endpoint and the rule this file would create. The path uses the stream name `Microsoft-OTel-Traces-Spans` from Microsoft’s published manual template for OpenTelemetry. Microsoft’s own page also shows a stream name `Microsoft-OTLP-Traces` for a rule that Application Insights creates in the portal. If those two addresses ever differ, the address shown in the portal is the one to trust. This sketch has not been deployed, so that portal page does not exist.

Azure’s OpenTelemetry intake expects a Microsoft Entra sign-in. The identity in this sketch is given the Monitoring Metrics Publisher role on the rule, which is the role Microsoft documents for that send. The website code on master does not send an Entra token. It sends the instrumentation key inside the trace. A refused send does not change the answer. This sketch does not change that code, and it does not turn local authentication off, because the current sender needs the instrumentation key.

Draft pull request 16 (`cursor/otel-aspire-tracing-216a`, `docs/tracing.md`) is a local timeline. It stays off until `OTEL_EXPORTER_OTLP_ENDPOINT` points at a machine you control. That draft ignores an Azure address on purpose. Pointing that variable at Application Insights would do nothing until that code is changed on purpose. This sketch does not depend on that branch.

The question text is still not what those traces are for. The current code keeps a hash and a length. This infrastructure file does not change that.

## What a deploy would take

This pull request does not deploy.

A deploy would need all of the following, and it would be your decision:

- Your own Azure account, and your yes. Creating these resources can cost money. The checks in this pull request do not sign in and do not spend anything.
- The three secrets, supplied in the shell when the parameter file is used, or already stored in a Key Vault you control. They must not be committed.
- A real Entra object id in place of the all-zero example, if you want an administrator on the database.
- Images in the registry. This sketch does not build them.
- Permission for the person running the deploy to create role assignments and to write the vault secrets.
- A separate decision about DNS. These files do not change thebigideas.org.
- For the weekly checker, a yes to create the function, and a separate yes before `SOURCE_CHECKER_ALLOW_REMOTE` is turned on. The checker code is still draft pull request 17. It is not in this branch.

The commands that would create resources are not in the workflow. The workflow only compiles and checks the files.

## Checks

`infra/azure-option/check.sh` does three offline checks. The GitHub workflow `.github/workflows/azure-option.yml` runs that script. It does not run `az login`, what-if, or a deployment.

- Bicep CLI **0.49.2** compiles `main.bicep` with no errors.
- `bicep lint` is clean. In `bicepconfig.json`, the rules for secure parameters, hardcoded Azure host names, unused parameters, and secret handling are errors.
- PSRule for Azure **1.47.0** (`Microsoft.PSRule.Rules.Azure`) expands the compiled template with a parameter file that points secrets at a fake vault. It does not read that vault. On this run it reported **198 passes** and no failures.

Some rules are suppressed in `infra/azure-option/ps-rule.yaml`, with a reason next to each one. In short, they are the choices this sketch does not make: a larger registry, zone-redundant copies, a second region of logs, two always-on container copies, a public IP ban on the website, password-less database sign-in, a network security group on the platform subnets, and a default region taken from the resource group instead of UK South. The website code’s instrumentation key is also left on, for the reason in the tracing section.

## Cost

Checked on **28 November 2026**. Region **UK South**. Currency **GBP**. Source: the Azure Retail Prices API, `https://prices.azure.com/api/retail/prices`. These are the unit prices the API returned. They are not a monthly bill. This note does not multiply them by hours or gigabytes.

A monthly total was not calculated. **Cost not yet checked; use the Azure Pricing Calculator** (`https://azure.microsoft.com/pricing/calculator/`) for a total.

| What the API calls it | Unit price returned | Query |
| --- | --- | --- |
| Azure Database for PostgreSQL Flexible Server Burstable BS Series Compute, SKU B1MS, meter B1MS | 0.0143 GBP per hour | `armRegionName eq 'uksouth' and contains(productName, 'PostgreSQL')` |
| Azure Database for PostgreSQL Flex Server Storage, meter Storage Data Stored | 0.1 GBP per GB per month | same PostgreSQL query |
| Azure Database for PostgreSQL Flexible Server Backup Storage, meter Backup Storage LRS Data Stored | 0.0752 GBP per GB per month | same PostgreSQL query |
| Azure Container Apps, Environment Management Hour | 0.0752 GBP per hour | `serviceName eq 'Azure Container Apps' and armRegionName eq 'uksouth'` |
| Azure Container Apps, Standard Requests | 0.3007 GBP per 1 million | same Container Apps query |
| Azure Container Apps, Standard vCPU Active Usage and Idle Usage | 0 GBP per second | same Container Apps query |
| Azure Container Apps, Standard Memory Active Usage and Idle Usage | 0 GBP per GiB second | same Container Apps query |
| Key Vault, Standard, Operations | 0.0226 GBP per 10,000 | `serviceName eq 'Key Vault' and armRegionName eq 'uksouth'` |
| Log Analytics, Analytics Logs Data Ingestion | two meters: 0 GBP per GB and 2.1653 GBP per GB | `serviceName eq 'Log Analytics' and armRegionName eq 'uksouth'` |
| Log Analytics, Analytics Logs Data Retention | 0.0977 GBP per GB per month | same Log Analytics query |
| Container Registry, Basic Registry Unit | 0.1253 GBP per day | `serviceName eq 'Container Registry' and skuName eq 'Basic' and armRegionName eq 'uksouth'` |
| Container Registry, Basic, Data Stored | 0.0752 GBP per GB per month | same registry query |

The zero prices are what the API returned for those meters. They are not a claim that the whole service is free. The environment-management meter on the same page is not zero. The log ingestion query returned two meters, and this note does not choose between them.

The function-app query `contains(productName, 'Azure Functions')` for UK South returned no rows. **Cost not yet checked; use the Azure Pricing Calculator.** Microsoft’s functions page, without a number copied from it, is `https://azure.microsoft.com/pricing/details/functions/`.

No Hot LRS “data stored” price for the function’s storage account is stated here. **Cost not yet checked; use the Azure Pricing Calculator.**

Draft pull request 5 calls the Vercel Hobby plan and the Supabase project free. This note does not check those prices.

## What this does not change

The public site, the pages, and the app code are not part of this change. Nothing on the site says it is hosted on Azure. Local development stays on port 3210 and Postgres on port 5544. Pull request 5 remains the go-live plan.
