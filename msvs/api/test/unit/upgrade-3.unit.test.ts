import { Collection, Db } from 'mongodb'
import { jest } from '@jest/globals'

import DbConnector from '../../src/database/db-connector.js'
import Upgrade3 from '../../src/database/upgrades/upgrade-3.js'
import UserStore from '../../src/database/stores/user-store.js'

describe('upgrade-3', () => {
  it('calls to create user collection and indexes', async () => {
    const debugSpy = jest.spyOn(Upgrade3['logger'], 'debug').mockImplementation(() => {})
    const createCollectionSpy = jest.fn<Db['createCollection']>().mockResolvedValue(undefined as unknown as Collection)
    const createIndexSpy = jest.fn<Db['createIndex']>().mockResolvedValue('')
    jest.spyOn(DbConnector, 'connect').mockResolvedValue({
      createCollection: createCollectionSpy,
      createIndex: createIndexSpy,
    } as any)

    await expect(new Upgrade3().run()).resolves.toEqual(undefined)

    expect(debugSpy.mock.calls).toEqual([
      ['Connecting to database'],
      [`Creating collection "${UserStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${UserStore.COLLECTION_NAME}" for name:1 unique`],
    ])
    expect(createCollectionSpy.mock.calls).toEqual([[UserStore.COLLECTION_NAME]])
    expect(createIndexSpy.mock.calls).toEqual([
      [
        UserStore.COLLECTION_NAME,
        {
          name: 1,
        },
        {
          unique: true,
        },
      ],
    ])
  })
})
