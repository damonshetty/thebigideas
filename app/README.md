# with-postgres

with-postgres

## Attributes

- **Database**: postgres
- **Storage Adapter**: localDisk

## Built on, For / Against, quick search
- `idea-links` (Built on family tree): only `confirmed` links with an http(s) source and checked-on date, between two published ideas, are ever public (`src/lib/relations.ts`, tested). Leads stay internal. The page shows a text list; a Cytoscape graph is downloaded only when "Show as a graph" is clicked.
- `arguments` (For / Against): `sourced` points need a confirmed fact or a source + checked-on date; `opinion` points come from members via `/actions/argument` (rate-limited, 10–280 chars), always start `pending`, and appear labelled Opinion only after a moderator approves them on /moderation. Opinion points are exported with the account and deleted with it.
- Quick search: Ctrl/Cmd+K or "/" opens a native `<dialog>` combobox using `/actions/similar` (60/min). The Search link remains the no-JS fallback.
