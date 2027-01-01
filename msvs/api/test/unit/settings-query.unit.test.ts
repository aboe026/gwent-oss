import { jest } from '@jest/globals'

import { Context } from '@gwent-oss/graphql-schema/context'
import Permissions from '../../src/graphql/permissions.js'
import { SettingKey, SettingType } from '@gwent-oss/graphql-schema/resolver-typings'
import TestUtil from '../util/test-util.js'
import { UserDbObject } from '@gwent-oss/graphql-schema/database-typings'

const envSpy = jest.fn()
jest.unstable_mockModule('../../src/env.js', () => ({
  default: envSpy,
}))

const { default: SettingsQuery } = await import('../../src/graphql/resolvers/queries/settings-query.js')

describe('settings-query', () => {
  describe('settings', () => {
    it('throws error if isAuthenticated throws error', async () => {
      await testSettings({
        isAuthenticatedResponse: Error('isAuthenticated error'),
      })
    })
    it('returns settings with values from env', () => {
      testSettings({
        isAuthenticatedResponse: TestUtil.getDbUser({}),
      })
    })
    it('logs to trace if enabled', () => {
      testSettings({
        isAuthenticatedResponse: TestUtil.getDbUser({}),
        traceEnabled: true,
      })
    })
  })
})

function testSettings({
  isAuthenticatedResponse,
  traceEnabled,
}: {
  isAuthenticatedResponse: UserDbObject | Error
  traceEnabled?: boolean
}) {
  const context: Context = {
    session: {
      user: isAuthenticatedResponse instanceof Error ? undefined : isAuthenticatedResponse,
    },
  }
  const logPrefix = `settings by "${context.session?.user?._id}"`
  const sessionTimeout = 30
  const isAuthenticatedSpy = jest.spyOn(Permissions, 'isAuthenticated').mockImplementation(() => {
    if (isAuthenticatedResponse instanceof Error) {
      throw isAuthenticatedResponse
    } else {
      return isAuthenticatedResponse
    }
  })
  envSpy.mockReturnValue({
    SESSION_TIMEOUT_SECONDS: sessionTimeout,
  })
  const traceSpy = jest.spyOn(SettingsQuery['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(SettingsQuery['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  if (isAuthenticatedResponse instanceof Error) {
    expect(() => SettingsQuery.settings(context, null as any)).toThrow(isAuthenticatedResponse)
  } else {
    expect(SettingsQuery.settings(context, null as any)).toEqual([
      {
        key: SettingKey.SessionTimeoutSeconds,
        type: SettingType.Number,
        label: 'Session Timeout (seconds)',
        value: sessionTimeout.toString(),
      },
    ])
  }

  expect(isAuthenticatedSpy.mock.calls).toEqual([
    [
      {
        context,
        label: 'settings query',
      },
    ],
  ])
  expect(envSpy.mock.calls).toEqual(isAuthenticatedResponse instanceof Error ? [] : [[]])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`${logPrefix} args: "{}"`],
          [`${logPrefix} requested fields: "[]"`],
          [`${logPrefix} requested arguments: "[]"`],
        ]
      : []
  )
}
