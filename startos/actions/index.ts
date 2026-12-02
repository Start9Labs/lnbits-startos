import { sdk } from '../sdk'
import { createSuperUser } from './createSuperUser'
import { setLnImplementation } from './lightningImplementation'
import { resetPassword } from './resetPassword'

export const actions = sdk.Actions.of()
  .addAction(setLnImplementation)
  .addAction(createSuperUser)
  .addAction(resetPassword)
