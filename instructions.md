# LNbits

## Documentation

- [Start9 Bitcoin Guides](https://docs.start9.com/bitcoin-guides/) — connecting wallets and dashboards to a Lightning node on StartOS.
- [LNbits documentation](https://docs.lnbits.org/) — the upstream user and operator guide, including the API reference and extension catalogue.

## What you get on StartOS

- A **Web UI** interface running LNbits, the wallet and accounts system itself plus its built-in admin panel and API.
- An LNbits instance backed by **your own Lightning node** — LND, Core Lightning, phoenixd or Eclair on this server, connected as the funding source and wired up for you. With LND or Core Lightning, LNbits gets a credential that can only create invoices and make payments, never one that can close channels or move on-chain funds. It never sees the node's seed.
- The option to point LNbits somewhere else entirely, and configure that yourself from its Admin UI.
- Local SQLite storage on the `main` volume — no separate database to provision.

## Getting set up

LNbits posts a critical task after install. You can't start the service until it's done.

1. Install **LND**, **Core Lightning**, **phoenixd** or **Eclair** first and wait for it to be running and synced. With LND, unlock its wallet at least once — LNbits cannot reach it before that. With Eclair, run its **Set API Password** action first — LNbits authenticates with that password.
2. Run the **Lightning Implementation** task and pick the node you installed. LNbits records the choice in its environment and starts depending on that node.
3. Start LNbits and wait for its **Web Interface** health check to pass.
4. Run the **Create Super User** task. It shows the super user's (admin) username and password; save the password somewhere safe, since it is shown once.
5. Open the **Web UI** interface and sign in with those credentials.

Not using a node on this server? Pick **None / External** at step 2 instead, skip step 1, and set the funding source up yourself from the Admin UI once you've signed in.

## Using LNbits

### Web UI

Day-to-day use happens inside the LNbits Web UI: create wallets, share or invite users to them, send and receive Lightning payments, and install LNbits extensions from the built-in marketplace. The super user manages global settings and other accounts from LNbits' own **Admin UI**, reached from inside the Web UI once you're signed in as that account.

Once the super user exists, LNbits closes its sign-up screen. To give someone else an account, create it from the Admin UI's **Users** page, or turn new sign-ups back on in the Admin UI's user settings.

> One exception: when you've picked a node on this server, the **funding source connection** (the node endpoint, certificate, and macaroon under the Admin UI's "Funding" page) is managed by StartOS and re-applied every time the service starts. You don't need to set it, and any change you make there will revert on the next restart. Use the **Lightning Implementation** action to choose your backend instead.

If your node isn't ready when LNbits starts, after a server restart for instance, LNbits waits for it. Its **Web Interface** health check shows **Waiting for LND** (or your node) and the Web UI stays closed until the node responds. LNbits then opens on its own.

### Using an external funding source

Choosing **None / External** hands the "Funding" page back to you. LNbits' own list of backends opens up there — a node running somewhere other than this server, a phone-friendly service over Nostr Wallet Connect, a third-party custodial account, or the fake wallet for testing — and StartOS stops managing the connection.

What that means in practice:

- **Whatever you pick is yours to run and keep working.** StartOS has no dependency on it, cannot check it, and cannot tell you when it breaks — LNbits will simply fall back to a void wallet, where nothing can send or receive.
- **A custodial service holds your money.** Alby, ZBD, OpenNode, Strike and the like are third parties with your funds; the sovereignty you get from a node on this server does not apply to them.
- **Changing the backend inside the Admin UI does not clear the database.** Wallet balances belong to the node that held them, so after a switch LNbits will show balances it cannot actually spend. Start clean instead.
- **A node using a self-signed certificate cannot be reached.** LNbits needs to trust the certificate, and there is nowhere to put one here — the node needs a publicly issued certificate, or one of the connection methods that doesn't use one.

### Actions

- **Lightning Implementation** — choose which node funds LNbits: LND, Core Lightning, phoenixd or Eclair on this server, or None / External. **Changing this after LNbits has been used wipes the LNbits database**, removing every account and wallet stored on this instance. Funds on the underlying Lightning node are unaffected, but anything that lived only in LNbits (extension data, internal wallets, invoices) is gone. Only use this when you really mean to start over. Afterwards, run **Create Super User** again to sign in.
- **Create Super User** — creates the super user (admin) account and shows its username and password once, masked and copyable. Run it once LNbits is running, after install or after changing the Lightning implementation.
- **Reset Password** — generates a new random password for the super user and returns it once, masked and copyable. It asks for confirmation first, since your current password stops working. Use it if you've lost the super user password; before the super user exists, run **Create Super User** instead. Browsers and apps already signed in stay signed in unless you turn on **Sign Out All Sessions**, which signs out everyone and restarts LNbits; use it if you think someone else has access. Wallet API keys keep working either way, so regenerate any that may have leaked in LNbits. Turning it on breaks Zapwall receipts and Tunnel Me Out client notes made before the reset.

## Limitations

- **Four Lightning nodes are supported as managed funding backends.** LND, Core Lightning, phoenixd and Eclair are the ones StartOS packages and can wire up for you. Everything else upstream LNbits supports is reachable only through **None / External**, where the connection is yours to configure and maintain.
- **SQLite only.** Upstream supports PostgreSQL and CockroachDB as alternative databases; the StartOS package uses the embedded SQLite database and does not expose that switch.
- **Username and password sign-in only.** Other LNbits auth methods (Google OAuth, etc.) are disabled in this package.
- **With a node on this server, the connection is managed by StartOS.** The funding source endpoint, certificate, macaroon and password are set for you and re-applied on every start, so editing them in the LNbits Admin UI has no lasting effect. Only **None / External** lifts this.
