import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import AddGameImplementation from '../../src/graphql/resolvers/mutations/add-game/add-game-implementation.js'
import GameStore from '../../src/database/stores/game-store.js'
import TestUtil from '../util/test-util.js'

describe('add-game-implementation', () => {
  it('returns game', async () => {
    await testAddGameImplementation({})
  })
  it('logs to trace if enabled', async () => {
    await testAddGameImplementation({
      traceEnabled: true,
    })
  })
})

async function testAddGameImplementation({ traceEnabled }: { traceEnabled?: boolean }) {
  const logPrefix = 'log-prefix'
  const userId = new ObjectId()
  const opponents = [TestUtil.getUser({})]
  const game = TestUtil.getDbGame({})
  const gameStoreAddSpy = jest.spyOn(GameStore, 'add').mockResolvedValue(game)
  const traceSpy = jest.spyOn(AddGameImplementation['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(AddGameImplementation['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(
    AddGameImplementation.AddGameImplementation({
      logPrefix,
      opponents,
      userId,
    })
  ).resolves.toEqual(game)

  expect(gameStoreAddSpy.mock.calls).toEqual([
    [
      {
        creatorId: userId,
        opponentIds: [opponents[0].id],
      },
    ],
  ])
  expect(traceSpy.mock.calls).toEqual(traceEnabled ? [[`${logPrefix} game: "${JSON.stringify(game)}"`]] : [])
}
