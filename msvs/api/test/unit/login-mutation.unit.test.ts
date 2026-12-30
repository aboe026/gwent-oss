import { jest } from '@jest/globals'

import { Context } from '@gwent-oss/graphql-schema/context'
import LoginImplementation from '../../src/graphql/resolvers/mutations/login/login-implementation.js'
import LoginMutation from '../../src/graphql/resolvers/mutations/login/login-mutation.js'
import LoginValidation from '../../src/graphql/resolvers/mutations/login/login-validation.js'
import LoginResolution from '../../src/graphql/resolvers/mutations/login/login-resolution.js'
import { MutationLoginArgs } from '@gwent-oss/graphql-schema/resolver-typings'
import TestUtil from '../util/test-util.js'

describe('login-mutation', () => {
  describe('loginMutation', () => {
    it('throws error if validation throws error', async () => {
      await testLoginMutation({
        validationError: Error('validation error'),
      })
    })
    it('throws error if implementation throws error', async () => {
      await testLoginMutation({
        implementationError: Error('implementation error'),
      })
    })
    it('throws error if resolution throws error', async () => {
      await testLoginMutation({
        resolutionError: Error('resolution error'),
      })
    })
    it('returns resolution if no errors', async () => {
      await testLoginMutation({})
    })
  })
})

async function testLoginMutation({
  validationError,
  implementationError,
  resolutionError,
}: {
  validationError?: Error
  implementationError?: Error
  resolutionError?: Error
}) {
  const logPrefix = 'log-prefix'
  const args: MutationLoginArgs = {
    name: 'user-name',
    password: 'user-password',
  }
  const context: Context = {
    session: {},
  }
  const user = TestUtil.getDbUser({
    name: args.name,
    password: args.password,
  })
  const resolvedUser = TestUtil.getUserFromDbUser(user)

  const validationSpy = jest.spyOn(LoginValidation, 'loginValidation')
  if (validationError) {
    validationSpy.mockRejectedValue(validationError)
  } else {
    validationSpy.mockResolvedValue({
      logPrefix,
      user,
    })
  }
  const implementationSpy = jest.spyOn(LoginImplementation, 'loginImplementation')
  if (implementationError) {
    implementationSpy.mockImplementation(() => {
      throw implementationError
    })
  } else {
    implementationSpy.mockReturnValue({
      session: {},
    })
  }
  const resolutionSpy = jest.spyOn(LoginResolution, 'loginResolution')
  if (resolutionError) {
    resolutionSpy.mockImplementation(() => {
      throw resolutionError
    })
  } else {
    resolutionSpy.mockReturnValueOnce(resolvedUser)
  }

  const error = validationError || implementationError || resolutionError
  const promise = LoginMutation.loginMutation(args, context, null as any)
  if (error) {
    await expect(promise).rejects.toThrow(error)
  } else {
    await expect(promise).resolves.toEqual(resolvedUser)
  }

  expect(validationSpy.mock.calls).toEqual([[args, null]])
  expect(implementationSpy.mock.calls).toEqual(
    validationError
      ? []
      : [
          [
            {
              context,
              logPrefix,
              user,
            },
          ],
        ]
  )
  expect(resolutionSpy.mock.calls).toEqual(
    validationError || implementationError
      ? []
      : [
          [
            {
              logPrefix,
              user,
            },
          ],
        ]
  )
}
