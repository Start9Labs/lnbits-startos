# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **`sync-funding-settings` overwrites the funding rows and never deletes them**, since LNbits resolves a missing row to its default rather than to the `.env` value; it returns before touching the path when no database exists, or `sqlite3` creates an empty one.
- **Delete `LND_REST_ENDPOINT` when LND's address is unresolved; never leave it stale or fabricate one**, so LNbits fails its backend connection instead of dialing an address that does not exist.
- **Lightning Implementation deletes the database on a real change only.** Don't soften it into a merge, and don't let it fire when the selection is unchanged.
- **Force `HOST` to `0.0.0.0` in `main`, not only in the seed**, because the service is reached over the bridge.
- **Keep `--no-sync` on `primary`'s `uv run`**, since a sync restores upstream's lock and removes the patched Pillow from `/app/.venv`.
