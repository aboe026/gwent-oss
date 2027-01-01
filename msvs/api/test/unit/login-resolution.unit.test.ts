import { jest } from '@jest/globals'

import LoginResolution from '../../src/graphql/resolvers/mutations/login/login-resolution.js'
import TestUtil from '../util/test-util.js'
import UserResolver from '../../src/graphql/resolvers/types/user-resolver.js'

describe('login-resolution', () => {
  it('returns resolved user', async () => {
    await testLoginResolution({})
  })
  it('logs to trace if enabled', async () => {
    await testLoginResolution({
      traceEnabled: true,
    })
  })
})

async function testLoginResolution({ traceEnabled }: { traceEnabled?: boolean }) {
  const logPrefix = 'log-prefix'
  const user = TestUtil.getDbUser({})
  const resolvedUser = TestUtil.getUserFromDbUser(user)
  const userResolverFromObjectSpy = jest.spyOn(UserResolver, 'fromObject').mockReturnValue(resolvedUser)
  const traceSpy = jest.spyOn(LoginResolution['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(LoginResolution['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  expect(
    LoginResolution.loginResolution({
      logPrefix,
      user,
    })
  ).toEqual(resolvedUser)

  expect(userResolverFromObjectSpy.mock.calls).toEqual([[user]])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled ? [[`${logPrefix} resolvedUser: "${JSON.stringify(resolvedUser)}"`]] : []
  )
}
