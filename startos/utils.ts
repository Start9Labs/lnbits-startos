import { T } from '@start9labs/start-sdk'
import { access } from 'fs/promises'
import { sdk } from './sdk'

export const uiPort = 5000
export const proxyIps = '10.0.3.1,fd00:3::1'
export const db = '/app/data/database.sqlite3'
export const authKeyFile = '/app/data/.lnbits_auth_key_v1'

export const lndMountpoint = '/mnt/lnd'
export const clnMountpoint = '/mnt/cln'
export const clnrestHostId = 'clnrest'
export const rootCaFile = '/app/data/startos-root-ca.pem'
export const phoenixdMountpoint = '/mnt/phoenixd'
export const eclairMountpoint = '/mnt/eclair'

// LNbits' back-off overflows a float past 1023 retries.
export const fundingSourceMaxRetries = 1023
// Must stay below the ~17 h those retries take.
export const waitingRestartMs = 12 * 60 * 60_000
// LNbits retries its node about once a minute.
export const nodeConnectMs = 3 * 60_000

export const fundingNodes = {
  // `lnd` passes before LND answers RPCs; `sync-progress` leaves `starting` once it does.
  LndRestWallet: {
    packageId: 'lnd',
    name: 'LND',
    check: 'sync-progress',
    ready: ['success', 'loading'],
  },
  CLNRestWallet: {
    packageId: 'c-lightning',
    name: 'Core Lightning',
    check: 'lightningd',
    ready: ['success'],
  },
  EclairWallet: {
    packageId: 'eclair',
    name: 'Eclair',
    check: 'eclair',
    ready: ['success'],
  },
  PhoenixdWallet: {
    packageId: 'phoenixd',
    name: 'phoenixd',
    check: 'primary',
    ready: ['success'],
  },
} as const

export type FundingNode = (typeof fundingNodes)[keyof typeof fundingNodes]

export async function nodeIsReady(effects: T.Effects, node: FundingNode) {
  const [dep] = await sdk.checkDependencies(effects, {
    packageIds: [node.packageId],
  })
  const result = dep?.healthChecks[node.check]?.result
  return (
    !!dep?.isRunning && (node.ready as readonly string[]).includes(result ?? '')
  )
}

export const mainMounts = sdk.Mounts.of().mountVolume({
  volume: sdk.volumes.main,
  mountpoint: '/app/data',
  readonly: false,
  subpath: null,
  type: 'directory',
})

export async function superUserPending(effects: T.Effects) {
  try {
    await access(sdk.volumes.main.subpath('database.sqlite3'))
  } catch {
    return true
  }
  return (
    (await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'lnbits' },
      mainMounts,
      'super-user-check',
      async (subc) =>
        (
          await subc.exec([
            'sqlite3',
            db,
            "select json_extract(a.extra, '$.provider') from accounts a join system_settings s on a.id = json_extract(s.value, '$') where s.id = 'super_user' and s.tag = 'core';",
          ])
        ).stdout
          .toString()
          .trim(),
    )) === 'env'
  )
}
