import { createSuperUser } from '../actions/createSuperUser'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { superUserPending } from '../utils'

export const taskCreateSuperUser = sdk.setupOnInit(async (effects) => {
  if (await superUserPending(effects))
    await sdk.action.createOwnTask(effects, createSuperUser, 'important', {
      reason: i18n('Create the super user to sign in to LNbits'),
    })
})
