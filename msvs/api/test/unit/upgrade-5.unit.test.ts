import { Collection, Db } from 'mongodb'
import { jest } from '@jest/globals'

import DbConnector from '../../src/database/db-connector.js'
import GameStore from '../../src/database/stores/game-store.js'
import Upgrade5 from '../../src/database/upgrades/upgrade-5.js'

describe('upgrade-5', () => {
  it('calls to create game collections and indexes', async () => {
    const debugSpy = jest.fn()
    Upgrade5.logger = {
      debug: debugSpy,
    } as any
    const createCollectionSpy = jest.fn<Db['createCollection']>().mockResolvedValue(undefined as unknown as Collection)
    const createIndexSpy = jest.fn<Db['createIndex']>().mockResolvedValue('')
    jest.spyOn(DbConnector, 'connect').mockResolvedValue({
      createCollection: createCollectionSpy,
      createIndex: createIndexSpy,
    } as any)

    await expect(new Upgrade5().run()).resolves.toEqual(undefined)

    expect(debugSpy.mock.calls).toEqual([
      ['Connecting to database'],
      [`Creating collection "${GameStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${GameStore.COLLECTION_NAME}" for players.user:1`],
    ])
    expect(createCollectionSpy.mock.calls).toEqual([[GameStore.COLLECTION_NAME]])
    expect(createIndexSpy.mock.calls).toEqual([
      [
        GameStore.COLLECTION_NAME,
        {
          'players.user': 1,
        },
      ],
    ])
  })
})
