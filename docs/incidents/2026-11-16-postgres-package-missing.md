# Incident: local Postgres down, server package missing (16 Nov 2026)

Status: resolved. Local test environment only; the live site was not affected (it is not deployed yet). Blameless review, written from evidence on the box. All times UK (GMT).

## Summary
At the 18:21 run of the scheduled backup routine on 16 Nov, the local database on 127.0.0.1:5544 was not running. The PostgreSQL 17 server package was not installed. The client package was. The cluster's data directory (`.pgdata/data`) was intact. The routine installed `postgresql-17` and started the cluster. Database and research-record fingerprints matched the last backup (`20261116-124517`), so no new dump was needed, and no data was lost. The next run, at 22:21, found the database up.

## Timeline
| Time (UK) | Event | Source |
|---|---|---|
| 13 Nov 17:59 | Earliest entry in the box's package log. The base image installs `postgresql-client-17`, not the server. | `/var/log/dpkg.log`, `/var/log/apt/history.log` |
| 16 Nov 12:45 | Last backup before the incident: `thebigideas-20261116-124517.dump` plus research tarball. Both were later recorded as copied to Damon's PC. | `backups/`, `backups/copied-to-pc.txt` |
| 16 Nov 15:10–15:11 | Every file in `backups/` has a modification time in this window, whatever date its name carries. This suggests the workspace was restored or copied at this point. **Unverified.** | `ls -la backups/` |
| 16 Nov 18:21 | Backup routine run: the database is down and the server binaries are missing. | routine report |
| 16 Nov 18:23:55–18:24:00 | `apt-get install -y -q --no-download postgresql-17` (requested by user `box`) installs `postgresql-17 17.12-0+deb13u1` and `postgresql-common`. | apt history, dpkg log |
| 16 Nov 18:24:05 | `.pgdata/data/postmaster.pid` written: cluster started. | file mtime |
| 16 Nov 18:2x | Fingerprints unchanged since `20261116-124517`, so no new dump. | routine report, `backups/last-fingerprint.txt` |
| 16 Nov 22:21 | Backup routine run: database up. | routine report |

## Impact
- The local database was unavailable for an unknown period, ending about 18:24 on 16 Nov. The start of the outage is **unknown**.
- No data loss. Fingerprints matched the last verified backup.
- No user impact. The site is local and test only.
- Disk use was reported as rising from 46% to 55% around this time. The evidence does not link that rise to this incident: the PostgreSQL package is tens of MB on a 128 GB disk. Cause **unknown** (60% at the time of writing).

## Detection
The scheduled backup routine noticed. Nothing checks the database between routine runs, so an outage can go unnoticed for up to one run interval.

## Response
The routine reinstalled the server package from the apt cache (`--no-download`, the fallback path also used in `scripts/start-local.sh`) and started the private cluster on :5544. It then compared fingerprints against the last backup before deciding whether to dump.

## Root cause
- **Known:** the PostgreSQL 17 server binaries (`/usr/lib/postgresql/17/bin`) were absent while the data directory survived. The environment's base package set (13 Nov) includes only the client. The README already records that "a restart can drop the server binaries, node_modules, .next and the empty Postgres directories; .pgdata/data survives."
- **Unknown:** what removed the package and exactly when. Whether the 15:10–15:11 file times mark the reset. How the server had been installed between 13 Nov and 16 Nov: the package log shows no earlier server install, but the log itself may have been reset. There is no shell history (`~/.bash_history` is absent).

## What went well
- The data directory survived, and backups were current and copied off the box.
- The fingerprint comparison showed quickly that no data had changed or been lost.
- Recovery was automatic and took a few seconds of package install.

## Follow-up proposals (for Damon's decision)
1. **Pre-flight check in `app/scripts/serve.sh` and `scripts/backup.sh`.** Before doing anything, check that `$BIN/postgres` exists and that `pg_isready -h 127.0.0.1 -p 5544` succeeds. If either fails, print one clear line and either call `scripts/start-local.sh` (which is idempotent) or exit non-zero.
2. **Monitoring alert.** Run a lightweight scheduled check (for example every 30 minutes, local only) of `pg_isready`, the app on :3210 and disk use, reporting only on change. It should alert when the database is down or disk use crosses a threshold (say 80%), so an outage is not only found by the next backup run.
3. Have the routine write a one-line log to `backups/` (gitignored) for each run: time, DB up or down, action taken. Then the next review has its own evidence.

## Note: a separate disruption the same evening
The box restarted at 21:10:53 (process 1 start time). `node_modules` and `/tmp` were missing afterwards. `scripts/start-local.sh` was run from 23:38:33 to 23:39:20 (exit 0). Its verify step then confirmed the database against `thebigideas-20261116-124517.dump` (sha256 OK, 33 tables match). The running Postgres process started at 22:51:35. What started it is **unknown**. This does not fit neatly with the 22:21 "up" report after a 21:10 restart, and the discrepancy is unexplained. The server package was not reinstalled: the package log has no second install.
