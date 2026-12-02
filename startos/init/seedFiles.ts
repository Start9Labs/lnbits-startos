import { utils } from '@start9labs/start-sdk'
import { envFile } from '../fileModels/env'
import { sdk } from '../sdk'

export const seedFiles = sdk.setupOnInit(async (effects, kind) => {
  await envFile.merge(effects, {
    ...(kind === 'install' && {
      LNBITS_BACKEND_WALLET_CLASS: 'VoidWallet' as const,
    }),
    // Never rotate: LNbits resets its admin settings when a confirmed token changes.
    FIRST_INSTALL_TOKEN:
      (await envFile.read((e) => e.FIRST_INSTALL_TOKEN).once()) ||
      utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 }),
  })
})
