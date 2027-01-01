import { jest } from '@jest/globals'

import AddGameValidation from '../../src/graphql/resolvers/mutations/add-game/add-game-validation.js'
import { Context } from '@gwent-oss/graphql-schema/context'
import { MutationAddGameArgs, User } from '@gwent-oss/graphql-schema/resolver-typings'
import Permissions from '../../src/graphql/permissions.js'
import { PLAYER_COUNTS } from '@gwent-oss/constants'
import ResolverUtil from '../../src/graphql/resolvers/resolver-util.js'
import TestUtil from '../util/test-util.js'
import { UserDbObject } from '@gwent-oss/graphql-schema/database-typings'
import UserResolver from '../../src/graphql/resolvers/types/user-resolver.js'
import UserStore from '../../src/database/stores/user-store.js'

describe('add-game-validation', () => {
  const user = TestUtil.getDbUser({})
  const logPrefix = `addGame by "${user._id}"`
  it('throws error if isAuthenticated throws error', async () => {
    const message = 'getContextUserSpy error'
    await testAddGameValidation({
      isAuthenticatedResponse: Error(message),
    })
  })
  it('throws error if duplicate opponentNames', async () => {
    const opponentNames = ['opponent-one', 'opponent-one']
    const message = `Opponent(s) ["${opponentNames[0]}"] are duplicates.`
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames,
      expectedError: Error(message),
      warnCalls: [[`${logPrefix} failed: ${message}`]],
    })
  })
  it('throws error if opponentNames includes creator', async () => {
    const opponentNames = [user.name]
    const message = 'Opponents cannot include self.'
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames,
      expectedError: Error(message),
      warnCalls: [[`${logPrefix} failed: ${message}`]],
    })
  })
  it('throws error if not enough opponents', async () => {
    const opponentNames: string[] = []
    const message = `Not enough opponents at "0", minimum is "${PLAYER_COUNTS.Min - 1}".`
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames,
      expectedError: Error(message),
      warnCalls: [[`${logPrefix} failed: ${message}`]],
    })
  })
  it('throws error if too many opponents', async () => {
    const opponentNames = ['opponent-one', 'opponent-two']
    const message = `Excessive opponent count of "2", maximum is "${PLAYER_COUNTS.Max - 1}".`
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames,
      expectedError: Error(message),
      warnCalls: [[`${logPrefix} failed: ${message}`]],
    })
  })
  it('throws error if opponent with name does not exist', async () => {
    const opponentNames = ['opponent-one']
    const message = `User with name "${opponentNames[0]}" does not exist.`
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames,
      opponents: [TestUtil.getDbUser({})],
      expectedError: Error(message),
      warnCalls: [[`${logPrefix} failed: ${message}`]],
    })
  })
  it('returns objects if no errors', async () => {
    const opponentName = 'opponent-one'
    const opponent = TestUtil.getDbUser({
      name: opponentName,
    })
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames: [opponentName],
      opponents: [opponent],
      resolvedOpponents: [TestUtil.getUserFromDbUser(opponent)],
    })
  })
  it('logs to trace if enabled', async () => {
    const opponentName = 'opponent-one'
    const opponent = TestUtil.getDbUser({
      name: opponentName,
    })
    await testAddGameValidation({
      isAuthenticatedResponse: user,
      opponentNames: [opponentName],
      opponents: [opponent],
      resolvedOpponents: [TestUtil.getUserFromDbUser(opponent)],
      traceEnabled: true,
    })
  })
})

async function testAddGameValidation({
  isAuthenticatedResponse,
  opponentNames = [],
  opponents,
  resolvedOpponents,
  expectedError,
  warnCalls = [],
  traceEnabled,
}: {
  isAuthenticatedResponse: UserDbObject | Error
  opponentNames?: string[]
  opponents?: UserDbObject[]
  resolvedOpponents?: User[]
  expectedError?: Error
  warnCalls?: string[][]
  traceEnabled?: boolean
}) {
  const logPrefix = `addGame by "${isAuthenticatedResponse instanceof Error ? '' : isAuthenticatedResponse._id}"`
  const args: MutationAddGameArgs = {
    opponentNames,
  }
  const context: Context = {
    session: {
      user: isAuthenticatedResponse instanceof Error ? undefined : isAuthenticatedResponse,
    },
  }
  const isAuthenticatedSpy = jest.spyOn(Permissions, 'isAuthenticated').mockImplementation(() => {
    if (isAuthenticatedResponse instanceof Error) {
      throw isAuthenticatedResponse
    } else {
      return isAuthenticatedResponse
    }
  })
  const logRequestInfoSpy = jest.spyOn(ResolverUtil.prototype, 'logRequestInfo').mockReturnValue()
  const userStoreGetByNamesSpy = jest.spyOn(UserStore, 'getByNames')
  if (opponents) {
    userStoreGetByNamesSpy.mockResolvedValue(opponents)
  }
  const userResolverFromObjectSpy = jest.spyOn(UserResolver, 'fromObject')
  if (resolvedOpponents) {
    for (const resolvedOpponent of resolvedOpponents) {
      userResolverFromObjectSpy.mockReturnValueOnce(resolvedOpponent)
    }
  }
  const warnSpy = jest.spyOn(AddGameValidation['logger'], 'warn').mockImplementation(() => {})
  const traceSpy = jest.spyOn(AddGameValidation['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(AddGameValidation['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  let error = expectedError
  if (!error && isAuthenticatedResponse instanceof Error) {
    error = isAuthenticatedResponse
  }
  const promise = AddGameValidation.addGameValidation(args, context, null as any)
  if (error) {
    await expect(promise).rejects.toThrow(error)
  } else {
    await expect(promise).resolves.toEqual({
      logPrefix,
      opponents: resolvedOpponents,
      userId: isAuthenticatedResponse instanceof Error ? '' : isAuthenticatedResponse?._id,
    })
  }

  expect(isAuthenticatedSpy.mock.calls).toEqual([
    [
      {
        context,
        label: 'addGame mutation',
      },
    ],
  ])
  expect(logRequestInfoSpy.mock.calls).toEqual(
    isAuthenticatedResponse instanceof Error
      ? []
      : [
          [
            {
              args,
              info: null,
            },
          ],
        ]
  )
  expect(userStoreGetByNamesSpy.mock.calls).toEqual(opponents ? [[opponentNames]] : [])
  expect(userResolverFromObjectSpy.mock.calls).toEqual(resolvedOpponents ? [opponents] : [])
  expect(warnSpy.mock.calls).toEqual(warnCalls)
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`${logPrefix} opponents: "${JSON.stringify(opponents)}"`],
          [`${logPrefix} resolvedOpponents: "${JSON.stringify(resolvedOpponents)}"`],
        ]
      : []
  )
}
