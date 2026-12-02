import { utils } from '@start9labs/start-sdk'
import { envFile } from '../fileModels/env'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { uiPort } from '../utils'

export const createSuperUser = sdk.Action.withoutInput(
  'create-super-user',

  {
    name: i18n('Create Super User'),
    description: i18n(
      'Create the LNbits super user (admin) account with a generated password',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  },

  async ({ effects }) => {
    const username = 'admin'
    const password = utils.getDefaultString({
      charset: 'a-z,A-Z,0-9',
      len: 32,
    })
    const res = await fetch(
      `http://127.0.0.1:${uiPort}/api/v1/auth/first_install`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          password_repeat: password,
          first_install_token: await envFile
            .read((e) => e.FIRST_INSTALL_TOKEN)
            .once(),
        }),
      },
    ).catch(() => null)

    if (!res)
      throw new Error(
        i18n(
          'LNbits is not ready yet. Wait for its Web Interface health check to pass, then run this action again.',
        ),
      )
    if (res.status === 403)
      return {
        version: '1',
        title: i18n('Super User Exists'),
        message: i18n(
          'The super user has already been created. Run Reset Password if you have lost its password.',
        ),
        result: null,
      }
    if (!res.ok)
      throw new Error(
        i18n('LNbits could not create the super user: ${error}', {
          error: `${res.status} ${await res.text()}`,
        }),
      )

    return {
      version: '1',
      title: i18n('Super User Created'),
      message: i18n(
        'Sign in to LNbits with these credentials. The password is shown once; Reset Password generates a new one.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: username,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
