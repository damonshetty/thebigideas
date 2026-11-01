# Cycle 1 changelog (1 Nov 2026, local)

## Reviewer must-fixes
1. **Fact confirmation** (dfb56af): imported facts are now 'unconfirmed'; 135 existing imports migrated (data migration 20261101_022700). Staff "Confirm fact" action on the draft preview (records confirmedBy, confirmedAt, note; written to moderation log; 'lead' sources refused). Publishing an idea is blocked server-side while any fact is unconfirmed (admin shows "Cannot publish: N facts are still unconfirmed…"). Public fact reads require confirmed + published idea.
2. **ethw.org = secondary** (IEEE wiki) in the importer and existing rows (16 facts).
3. **Under-18 names**: 13–17s appear as "Member" on comments and For/Against points (route + existing rows).
4. **Draft DPIA** (56ba61b): /legal/dpia, marked DRAFT, operator/ICO/named person/sign-off placeholders; linked from privacy policy, Children's Code assessment (standard 2 now "partly met") and footer.

## Cycle items (530e4a1, 0e3f738)
- Staff /data-quality page: gaps per idea with "Missing X" filters, preview/edit links.
- Proper 404 and error pages; print CSS; Facts admin tidy (date-only checkedOn, http(s) source URLs, search).
- .gitignore covers .env*, credentials, .pgdata, .mail, backups, dumps.
- check.sh fixed (pipefail made it stop silently before build/e2e).

## Checks
tsc clean; 50 unit tests pass; e2e all pass; a11y 0 violations; JS ≤150 KB per page. Screenshots 35–40 in screenshots/.

## Backup
backups/thebigideas-20261101-023405.dump, sha256 9047b5d954277fcec7ad988df9b13e7cea8017e711a168c3b538e599678e440c

## Still Damon TODOs
Operator name/address, ICO number, named person, complaints contact, DPIA consultation and sign-off, retention periods, indexing.
