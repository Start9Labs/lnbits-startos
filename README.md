<p align="center">
  <img src="icon.svg" alt="LNbits Logo" width="21%">
</p>

# LNbits on StartOS

> Everything not listed in this document should behave the same as upstream
> LNbits. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[LNbits](https://github.com/lnbits/lnbits) is an account system and extension platform built on top of a Lightning node. On StartOS it runs against the LND, Core Lightning, phoenixd or Eclair already on this server, with the connection to that node managed by the package rather than typed in — or, at the user's choice, against a funding source they configure themselves in LNbits' own admin UI.

- **Upstream repo:** <https://github.com/lnbits/lnbits>
- **Wrapper repo:** <https://github.com/Start9Labs/lnbits-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The image is upstream's with `sqlite3` added, since the package reads and writes LNbits' own database directly.

| Property      | Value                                                           |
| ------------- | --------------------------------------------------------------- |
| Image         | Built from `Dockerfile`, `FROM lnbits/lnbits`                   |
| Architectures | x86_64, aarch64                                                 |
| Command       | `uv --offline run --no-sync lnbits`                             |
| Subcontainer  | `lnbits-sub` — the `primary` daemon, and the one to `attach` to |

`sync-funding-settings`, the password action's short-lived `reset-pass` subcontainer, and the short-lived `super-user-check` subcontainer (init, and the password action) use it; the password action hashes the new password with the bcrypt in LNbits' own `/app/.venv`.

The build upgrades Debian's `ca-certificates` to distrust the compromised eMudhra certificate chains. It also replaces the Pillow in LNbits' `/app/.venv` with a release that fixes CVE-2026-112900, CVE-2026-112393 and CVE-2026-112403.

It also patches LNbits' `lnbits/wallets/clnrest.py` so the Core Lightning backend (`CLNRestWallet`) requests a description hash (`deschashonly`) for Lightning address and zap invoices, as upstream's unmerged lnbits/lnbits#4397 does.

One oneshot, `sync-funding-settings`, runs before the daemon — see [File Models](#file-models).

## Volume and Data Layout

One volume, plus a read-only view of the chosen Lightning node's.

| Volume | Mount Point | Purpose                             |
| ------ | ----------- | ----------------------------------- |
| `main` | `/app/data` | `.env`, and LNbits' SQLite database |

The selected node's credentials are mounted **read-only**. Each node exports what LNbits needs to its own `public` volume, and LNbits mounts only that directory, never the node's data directory:

- **LND:** `public/payments` at `/mnt/lnd` — `payments.macaroon` (an allowlist of the invoice and payment RPCs LNbits calls) and `tls.cert`.
- **Core Lightning:** `public/payments` at `/mnt/cln` — a `rune` limited to `listfunds`, `invoice`, `pay`, `listinvoices`, `listpays` and `waitanyinvoice`. LNbits uses it over CLNRest (`CLNRestWallet`), at CLNRest's TLS bridge address, trusting the StartOS root CA it writes to `startos-root-ca.pem` on each start.
- **phoenixd:** `public/full` at `/mnt/phoenixd` — `http-password`.
- **Eclair:** `public/api` at `/mnt/eclair` — `password`, its single API password.

Nothing is mounted when the funding source is external. LNbits' database holds the CLN rune, as its funding settings.

## File Models

One model, and a second store the package has to reconcile against it.

| File   | Format | Modelled               | Written by                                  |
| ------ | ------ | ---------------------- | ------------------------------------------- |
| `.env` | env    | Yes — `FileHelper.env` | Install, every init, and the backend action |

**Enforced** — rewritten to a fixed value whenever the package writes the file: `PORT`, `FORWARDED_ALLOW_IPS`, `LNBITS_DATA_FOLDER`, `CLNREST_CA`, and LND's certificate and macaroon paths. The CLNRest URL and rune are set in memory on each start, from CLN's bridge address and its mounted rune, and never written to `.env`.

`LNBITS_ALLOWED_FUNDING_SOURCES` is LNbits' own restriction on what its admin UI may select, and the backend action owns it: set to the single chosen class for a managed node, and **removed** when the source is external, so LNbits falls through to its own set of every funding source it supports rather than a list this package would have to keep current. Removal is why that action rewrites the file instead of merging — a merge cannot drop a key — and why it does not blank the value instead, which LNbits reads as nothing allowed. LNbits treats the key as read-only: it comes from the environment and cannot be edited from inside the app.

`HOST` is additionally forced to all interfaces on every start, so the server is reachable over the service bridge.

**Generated once:** `FIRST_INSTALL_TOKEN`, a random 32-character token written by init whenever the file has none and never changed afterwards. LNbits' first-install endpoint accepts only a request carrying it, and only **Create Super User** sends it; the token is not shown anywhere. Changing it on a database that completed setup with it would make LNbits reset its admin settings.

**Derived:** `LND_REST_ENDPOINT` is written by `main` from LND's own binding when LND is the backend, `PHOENIXD_API_ENDPOINT` / `PHOENIXD_API_PASSWORD` from phoenixd's binding and the `http-password` on its mount, and `ECLAIR_URL` / `ECLAIR_PASS` from Eclair's binding and the `password` on its mount. With any managed node, `FUNDING_SOURCE_MAX_RETRIES` is set to 1023 (see [Health Checks](#health-checks)). None of them is persisted to the file; all are computed on every start.

The backends fail differently on purpose. LND's REST binding legitimately does not exist until its wallet is first unlocked, so an unresolved address there **deletes** the key rather than leaving it stale, and the health check reads **Waiting for LND** until the binding appears, instead of LNbits dialling something that no longer exists. phoenixd's and Eclair's API bindings exist from the moment they are installed, so the same condition is a real fault and `main` **throws** — which surfaces as a service error rather than a silent void wallet. Eclair throws for a second reason too: it has no API password until its **Set API Password** action has been run, and LNbits cannot authenticate without one.

**Yours:** everything else the file can carry — site title and tagline, themes, the reserve-fee settings, the admin UI toggle. The package models them so they round-trip, but writes none of them, so an untouched install has no line for any of them and LNbits applies its own defaults.

### The database overrides the file, which is why a oneshot exists

With the admin UI enabled, **LNbits persists its funding-source settings in its own database and those values override the `.env` at startup.** With a managed node those paths are not user-configurable — they point at mounted dependency volumes — so the database has to be made to track the file rather than the other way round. The `sync-funding-settings` oneshot rewrites those rows before the daemon starts.

When the funding source is external the oneshot returns without touching anything, which is precisely what leaves the admin UI in charge of it.

It overwrites rather than deletes them, because LNbits feeds every field of its settings row — defaults included — into its live configuration, so a missing row resolves to a default rather than falling back to the environment. On a fresh install, where no database exists yet, it does nothing at all rather than creating a stray empty one.

The case this exists for: an install carried over from the 0.3.x package keeps the old macaroon path in its database. That path no longer exists, so without this LNbits fails to initialise its backend and **silently falls back to a void wallet** rather than reporting an error.

## Dependencies

One at a time, decided by which backend you chose.

| Backend  | Dependency    | Kind      | Health check | Mount                                       |
| -------- | ------------- | --------- | ------------ | ------------------------------------------- |
| LND      | `lnd`         | `running` | `lnd`        | `public/payments` at `/mnt/lnd`, read-only  |
| CLN      | `c-lightning` | `running` | `lightningd` | `public/payments` at `/mnt/cln`, read-only  |
| phoenixd | `phoenixd`    | `running` | `primary`    | `public/full` at `/mnt/phoenixd`, read-only |
| Eclair   | `eclair`      | `running` | `eclair`     | `public/api` at `/mnt/eclair`, read-only    |

All four are declared optional in `startos/dependencies.ts`, each enabled only while it is the chosen backend. Before a backend is chosen, and whenever the funding source is external, none is enabled and the package's own configuration records a void wallet.

**With LND, the REST binding does not exist until its wallet is first unlocked.** Until then the endpoint stays unset and LNbits' health check reads **Waiting for LND**; once the binding appears the package heals with one restart, and the address then survives later lock and unlock cycles.

**With phoenixd, the HTTP password is read from the `http-password` file on its mount** on every start, which phoenixd rewrites from `phoenix.conf`, so a password phoenixd regenerates is picked up without any action here. **With Eclair, the API password is read from the `password` file on its mount**, which Eclair rewrites from `eclair.conf`, so rotating it there reaches LNbits on the next start.

## Network Access and Interfaces

One interface, serving the web UI and LNbits' API. Nothing is exported for dependent services.

| Interface | Id   | Type | Port | Description              |
| --------- | ---- | ---- | ---- | ------------------------ |
| Web UI    | `ui` | ui   | 5000 | The LNbits web interface |

The port is bound on the `main` MultiHost and is not masked.

## Installation and First-Run Flow

Install writes a `.env` configured for a **void wallet** — a deliberate placeholder — and raises a `critical` task to choose a backend.

The order that matters: install and start LND, Core Lightning, phoenixd or Eclair first; with LND, unlock its wallet, and with Eclair, run its **Set API Password** action. Then run [Lightning Implementation](#actions). Choosing **None / External** needs none of that, and leaves the void wallet in the file while LNbits' own database carries whatever the user configures.

The super-user account is created by the [Create Super User](#create-super-user) action, which an `important` task prompts for once the service is running. LNbits' own first-visit setup page is still served until then, but it requires `FIRST_INSTALL_TOKEN`, which the user never sees. After that, public sign-up is closed (`lnbits_allow_new_accounts`, an Admin UI setting stored in the database); further accounts come from the Admin UI's **Users** page or from the super user reopening sign-up.

## Actions

Three actions, all user-facing.

### Lightning Implementation

Chooses which Lightning node LNbits uses — LND, Core Lightning, phoenixd, Eclair, or None / External. The field's description lists what each choice means.

- **What it changes:** the backend class and allowed funding sources in `.env`, and through them the package's dependency, its mount, and whether `sync-funding-settings` asserts anything at all.
- **None / External** writes the void-wallet class and opens the allowed set to everything the image supports, which is what makes LNbits' own "Funding" page editable. The package then holds no dependency and mounts no node.
- **Cost:** seconds, then a restart.
- **This is destructive when changed.** Switching to a different implementation **deletes LNbits' database**, and with it every LNbits account and wallet created against the previous one. The action does this itself, on the reasoning that those wallets are balances on a node that is no longer connected. **Funds are not lost** — they remain on the underlying Lightning node — but the LNbits accounts holding them do not survive.
- **Repeat safety:** re-selecting the same implementation is a no-op; selecting a different one is the destructive path above.

- **Also:** a real change raises the **Create Super User** task again, since the new database has no super user.

### Create Super User

Completes LNbits' first-install step: calls `PUT /api/v1/auth/first_install` on `127.0.0.1:5000` with `FIRST_INSTALL_TOKEN`, username `admin` and a generated 32-character password.

- **Availability:** only while the service is running, and only useful before the super user exists; LNbits must already be listening (the **Web Interface** check passing), or the action fails and asks to retry.
- **Repeat safety:** once the super user exists LNbits refuses the call, and the action says so and points to Reset Password; nothing changes.
- **Outputs:** username (unmasked) and password (masked), both copyable. The password is not recoverable afterwards.

### Reset Password

Generates a new password for the LNbits super user. Run it when locked out. Before the super user exists it refuses and points to **Create Super User**.

- **What it changes:** that account's password hash, written directly into LNbits' database. Existing sessions stay valid unless **Sign Out All Sessions** (off by default) is on: it deletes `data/.lnbits_auth_key_v1`, the key that signs every LNbits session token, and restarts the service so LNbits generates a new one. Wallet API keys are database values and are untouched either way. Extensions that derive data from that key lose it: Zapwall's receipt signatures and Tunnel Me Out's client-note hashes made before the rotation no longer verify.
- **Availability:** only while the service is running.
- **Confirmation:** asks before it runs, since the current password stops working.
- **Repeat safety:** safe to re-run; each run generates a fresh password.
- **Outputs:** the new 32-character password, masked and copyable. It is not recoverable afterwards.

## Tasks

Two tasks.

| Task                     | Severity    | Raised when                                                                                               | Cleared when    |
| ------------------------ | ----------- | --------------------------------------------------------------------------------------------------------- | --------------- |
| Lightning Implementation | `critical`  | At install                                                                                                | The action runs |
| Create Super User        | `important` | Any init with no database, or whose super user has not completed setup; a Lightning Implementation change | The action runs |

`critical` because until a backend is chosen the configured wallet is a void one — LNbits would run, but no wallet in it could send or receive. Choosing None / External clears the task in the same way; what funds LNbits after that is the user's to configure.

Create Super User is `important`, not `critical`, because its action needs LNbits running; until it runs, LNbits' first-install endpoint stays closed to anything without the token.

## Health Checks

One check, on the daemon.

| Check                     | Method                                                          | Grace Period |
| ------------------------- | --------------------------------------------------------------- | ------------ |
| `primary` "Web Interface" | Port 5000 is listening; with a managed node, that node's health | 75 seconds   |

The grace period covers LNbits' startup, which loads its extensions before binding.

**With a managed node, LNbits waits for it.** LNbits tests its funding source while it starts and binds port 5000 only after the test passes or its retries run out, when it falls back to a void wallet. It retries about once a minute, and the package sets its retry budget, `FUNDING_SOURCE_MAX_RETRIES`, to 1023 — the most its back-off arithmetic survives, about 17 hours — so LNbits keeps waiting rather than falling back. LNbits reads that budget from its environment alone: the **Max Retries** field on its admin Funding page is saved but has no effect. While the port is still closed after the grace period and the node's own package reports it not ready (LND's `sync-progress` still `starting`; Core Lightning's `lightningd`, Eclair's `eclair` or phoenixd's `primary` not passing), the check reports `loading` with **Waiting for <node>**, so StartOS shows the service running. LNbits opens by itself within about a minute of the node answering. If the node reports ready and the port is still closed three minutes later, the check fails with **The web interface is not ready**, and the service log shows what LNbits is retrying. After 12 hours of waiting the package restarts LNbits, before its retries can run out.

**With LND or Core Lightning, LNbits is not launched until the node's address is known**, so it cannot fall back to a void wallet in the meantime; the check reports **Waiting for <node>**. LND's appears at its first unlock; Core Lightning's once CLNRest is enabled and the rune exists. Either appearing restarts the service.

**With Core Lightning, LNbits is also not launched until Core Lightning answers.** LNbits builds its Core Lightning wallet by calling the RPC socket, and a refused call sends it straight to a void wallet without spending any of its retries. `primary`'s exec therefore polls Core Lightning's `lightningd` check (a `lightning-cli getinfo`) every 5 seconds and runs `lnbits` only once it passes; meanwhile the port is closed, and the check above reports **Waiting for Core Lightning** as for any node.

**Once LNbits has connected, the check stops following the node.** LNbits keeps its backend through a node outage and reconnects by itself, so the check stays green while the node is away.

**With an external source, LNbits falls back to a void wallet** after its own few seconds of retries and keeps serving, so the admin UI stays reachable to fix the source. A green check there means the web interface is up, not that payments work.

## Backups and Restore

The `main` volume is copied wholesale — `sdk.Backups.ofVolumes('main')`. No dump step and nothing excluded.

- **Included:** `.env` with the backend selection, and LNbits' database with every account, wallet, and extension's data.
- **Not included:** anything belonging to the Lightning node. Channels and funds are that package's backup.
- **Restore:** complete on this side, and the Lightning Implementation task is not raised since the backend selection comes back. The same node must be present — and, for LND, unlocked — before LNbits is usable, and the funding-settings oneshot re-points the restored database at the current mount paths on the first start. An external source is restored with the database that holds it, credentials included.

## Limitations and Differences

1. **Changing the Lightning implementation deletes the LNbits database.** Accounts and wallets do not survive the switch; funds on the node do. Selecting None / External is such a change.
2. **With a managed node the connection is not configurable.** Endpoint, certificate, macaroon, RPC path and password are all managed, and LNbits' own settings for them are overwritten before each start. Only None / External lifts this.
3. **An external funding source is unsupervised.** No dependency, no health check, no reconciliation — it is configured in LNbits and maintained by the user, and a broken one shows up as a void wallet rather than an error.
4. **A node using a self-signed certificate cannot be reached externally.** LNbits verifies against a certificate file, and there is no way to place one on the volume; a remote node needs a publicly issued certificate or a connection method that uses none.
5. **The embedded funding sources keep their seed in LNbits' database.** Breez's two classes run a wallet inside LNbits rather than talking to a node, storing their seed in its settings and their state on the `main` volume — so the LNbits backup carries the keys to those funds, and restoring it elsewhere restores the wallet.
6. **With LND, nothing works until its wallet has been unlocked at least once**, because the REST binding does not exist before then.
7. **While LNbits waits for a managed node, its web interface is closed.** It opens by itself once the node answers.
8. **A void wallet is the install-time default**, which is why the backend task is `critical`.
9. **No riscv64 build.** x86_64 and aarch64 only.

---

## Quick Reference for AI Consumers

```yaml
package_id: lnbits
image: ./Dockerfile # FROM lnbits/lnbits, plus sqlite3
architectures:
  - x86_64
  - aarch64
subcontainers:
  - lnbits-sub # the running daemon
  - reset-pass # temporary; the Reset Password action
  - super-user-check # temporary; init and Reset Password read the super user's setup state
volumes:
  main: /app/data
file_models:
  - /app/data/.env # FIRST_INSTALL_TOKEN generated once, never rotated
startos_managed_env_vars: # set by main on the daemon, on top of .env
  - HOST
  - LND_REST_ENDPOINT
  - CLNREST_URL
  - CLNREST_READONLY_RUNE # the same payments rune for all three
  - CLNREST_INVOICE_RUNE
  - CLNREST_PAY_RUNE
  - PHOENIXD_API_ENDPOINT
  - PHOENIXD_API_PASSWORD
  - ECLAIR_URL
  - ECLAIR_PASS
  - FUNDING_SOURCE_MAX_RETRIES
dependencies: # at most one, decided by the chosen backend; none when external
  - lnd # public/payments at /mnt/lnd, read-only
  - c-lightning # public/payments at /mnt/cln, read-only; raises a task to enable CLNRest
  - phoenixd # public/full at /mnt/phoenixd, read-only
  - eclair # public/api at /mnt/eclair, read-only
interfaces:
  ui: { type: ui, port: 5000 }
actions:
  - set-lightning-implementation # destructive when the backend changes
  - create-super-user # only-running; returns admin username and password
  - reset-password # only-running; refuses before the super user exists
tasks:
  - { action: set-lightning-implementation, severity: critical }
  - { action: create-super-user, severity: important }
health_checks:
  - primary # the daemon's ready check, displayed "Web Interface"; "Waiting for <node>" while LNbits waits
```
