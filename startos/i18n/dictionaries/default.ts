export const DEFAULT_LANG = 'en_US'

const dict = {
  'Core Lightning': 0,
  'Could not read the phoenixd http-password': 1,
  'DB has not been initialized': 2,
  Eclair: 3,
  'Eclair has no API password set. Run its Set API Password action first.': 4,
  'Eclair is not yet reachable on the internal network. Ensure Eclair is installed and running.': 5,
  'Existing LN implementation does not match input. Resetting DB...': 6,
  'If the LN implementation is changed after using LNbits this will delete all LNbits accounts and wallets related to the previously configured LN implementation! All LN funds will still be available on the underlying LN implementation.': 7,
  LND: 8,
  'LNbits needs a funding source before it can start!': 9,
  'Lightning Implementation': 10,
  'None / External': 11,
  'Reset Password': 12,
  'Reset Password for the super_user in the event of a lost or forgotten password': 13,
  'Select the Lightning Implementation for LNbits to utilize': 14,
  'Starting LNbits!': 15,
  Success: 16,
  "The Lightning node LNbits draws on for funds. For a node on this server, StartOS manages the connection.\n- LND: LND on this server. Its wallet must have been unlocked at least once.\n- Core Lightning: Core Lightning on this server.\n- phoenixd: phoenixd on this server.\n- Eclair: Eclair on this server. Run its Set API Password action first.\n- None / External: no node on this server. You choose and configure the funding source in LNbits' own Admin UI, including nodes elsewhere and third-party custodial services.": 17,
  'The new Super User password is below. Browsers and apps already signed in stay signed in; run this action with Sign Out All Sessions on to sign them out.': 18,
  'The web interface is not ready': 19,
  'The web interface is ready': 20,
  'The web interface of LNbits': 21,
  'Web Interface': 22,
  'Web UI': 23,
  phoenixd: 24,
  'phoenixd is not yet reachable on the internal network. Ensure phoenixd is installed and running.': 25,
  "The super user's current password stops working. The new password is shown once and cannot be recovered afterwards.": 26,
  'Waiting for ${node}': 27,
  'LNbits requires CLNRest enabled in Core Lightning': 28,
  'Sign Out All Sessions': 29,
  'Also sign out every browser and app signed in to LNbits by replacing the key that signs their sessions, then restart LNbits. Wallet API keys keep working; regenerate any that may have leaked in LNbits. Extensions that use this key break for data made before the change: Zapwall receipts and Tunnel Me Out client notes stop verifying.': 30,
  'The new Super User password is below. Every session was signed out and LNbits is restarting.': 31,
  'Create Super User': 32,
  'Create the LNbits super user (admin) account with a generated password': 33,
  'LNbits is not ready yet. Wait for its Web Interface health check to pass, then run this action again.': 34,
  'Super User Exists': 35,
  'The super user has already been created. Run Reset Password if you have lost its password.': 36,
  'LNbits could not create the super user: ${error}': 37,
  'Super User Created': 38,
  'Sign in to LNbits with these credentials. The password is shown once; Reset Password generates a new one.': 39,
  Username: 40,
  Password: 41,
  'Create the super user to sign in to LNbits': 42,
  'The super user has not been created yet. Run Create Super User instead.': 43,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
