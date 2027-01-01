import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import AddGameResolution from '../../src/graphql/resolvers/mutations/add-game/add-game-resolution.js'
import EventManager from '../../src/graphql/event-manager.js'
import GameResolver from '../../src/graphql/resolvers/types/game-resolver.js'
import { PubSubEvents } from '@gwent-oss/constants'
import TestUtil from '../util/test-util.js'
import UserResolver from '../../src/graphql/resolvers/types/user-resolver.js'

describe('add-game-resolution', () => {
  it('returns resolved game', async () => {
    await testAddGameResolution({})
  })
  it('logs to trace if enabled', async () => {
    await testAddGameResolution({
      traceEnabled: true,
    })
  })
})

async function testAddGameResolution({ traceEnabled }: { traceEnabled?: boolean }) {
  const logPrefix = 'log-prefix'
  const creatorId = new ObjectId()
  const creator = TestUtil.getUser({
    id: creatorId,
  })
  const game = TestUtil.getDbGame({
    creator: creatorId,
  })
  const opponents = [TestUtil.getUser({})]
  const resolvedGame = TestUtil.getGameFromDbGame({
    game,
  })
  const gameResolverFromObjectSpy = jest.spyOn(GameResolver, 'fromObject').mockResolvedValue(resolvedGame)
  const userFromIdSpy = jest.spyOn(UserResolver, 'fromId').mockResolvedValue(creator)
  const publishSpy = jest.spyOn(EventManager.pubsub, 'publish').mockResolvedValue()
  const traceSpy = jest.spyOn(AddGameResolution['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(AddGameResolution['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(
    AddGameResolution.addGameResolution({
      game,
      logPrefix,
      opponents,
      creatorId: creatorId,
    })
  ).resolves.toEqual(resolvedGame)

  expect(gameResolverFromObjectSpy.mock.calls).toEqual([
    [
      {
        game,
        users: [...opponents, creator],
      },
    ],
  ])
  expect(userFromIdSpy.mock.calls).toEqual([[creatorId]])
  expect(publishSpy.mock.calls).toEqual([
    [
      PubSubEvents.GameAdded,
      {
        gameAdded: resolvedGame,
      },
    ],
  ])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled ? [[`${logPrefix} resolvedGame: "${JSON.stringify(resolvedGame)}"`]] : []
  )
}
