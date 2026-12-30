import { Collection, Db } from 'mongodb'
import { jest } from '@jest/globals'

import DbConnector from '../../src/database/db-connector.js'
import DlcStore from '../../src/database/stores/dlc-store.js'
import EffectStore from '../../src/database/stores/effect-store.js'
import FactionStore from '../../src/database/stores/faction-store.js'
import LeaderStore from '../../src/database/stores/leader-store.js'
import UnitStore from '../../src/database/stores/unit-store.js'
import Upgrade1 from '../../src/database/upgrades/upgrade-1.js'

describe('upgrade-1', () => {
  it('calls to create resource collection and indexes', async () => {
    const debugSpy = jest.fn()
    Upgrade1.logger = {
      debug: debugSpy,
    } as any
    const createCollectionSpy = jest.fn<Db['createCollection']>().mockResolvedValue(undefined as unknown as Collection)
    const createIndexSpy = jest.fn<Db['createIndex']>().mockResolvedValue('')
    jest.spyOn(DbConnector, 'connect').mockResolvedValue({
      createCollection: createCollectionSpy,
      createIndex: createIndexSpy,
    } as any)

    await expect(new Upgrade1().run()).resolves.toEqual(undefined)

    expect(debugSpy.mock.calls).toEqual([
      ['Connecting to database'],
      [`Creating collection "${DlcStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${DlcStore.COLLECTION_NAME}" for name:1 unique`],
      [`Creating index on collection "${DlcStore.COLLECTION_NAME}" for key:1 unique`],
      [`Creating collection "${EffectStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${EffectStore.COLLECTION_NAME}" for name:1 unique`],
      [`Creating index on collection "${EffectStore.COLLECTION_NAME}" for key:1 unique`],
      [`Creating collection "${FactionStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${FactionStore.COLLECTION_NAME}" for name:1 unique`],
      [`Creating index on collection "${FactionStore.COLLECTION_NAME}" for key:1 unique`],
      [`Creating collection "${LeaderStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${LeaderStore.COLLECTION_NAME}" for name:1 unique`],
      [`Creating index on collection "${LeaderStore.COLLECTION_NAME}" for faction:1`],
      [`Creating collection "${UnitStore.COLLECTION_NAME}"`],
      [`Creating index on collection "${UnitStore.COLLECTION_NAME}" for faction:1,deckable:1`],
      [`Creating index on collection "${UnitStore.COLLECTION_NAME}" for name:1,_id:1 with collation locale:en`],
      [`Creating index on collection "${UnitStore.COLLECTION_NAME}" for name:text`],
    ])
    expect(createCollectionSpy.mock.calls).toEqual([
      [DlcStore.COLLECTION_NAME],
      [EffectStore.COLLECTION_NAME],
      [FactionStore.COLLECTION_NAME],
      [LeaderStore.COLLECTION_NAME],
      [UnitStore.COLLECTION_NAME],
    ])
    expect(createIndexSpy.mock.calls).toEqual([
      [
        DlcStore.COLLECTION_NAME,
        {
          name: 1,
        },
        {
          unique: true,
        },
      ],
      [
        DlcStore.COLLECTION_NAME,
        {
          key: 1,
        },
        {
          unique: true,
        },
      ],
      [
        EffectStore.COLLECTION_NAME,
        {
          name: 1,
        },
        {
          unique: true,
        },
      ],
      [
        EffectStore.COLLECTION_NAME,
        {
          key: 1,
        },
        {
          unique: true,
        },
      ],
      [
        FactionStore.COLLECTION_NAME,
        {
          name: 1,
        },
        {
          unique: true,
        },
      ],
      [
        FactionStore.COLLECTION_NAME,
        {
          key: 1,
        },
        {
          unique: true,
        },
      ],
      [
        LeaderStore.COLLECTION_NAME,
        {
          name: 1,
        },
        {
          unique: true,
        },
      ],
      [
        LeaderStore.COLLECTION_NAME,
        {
          faction: 1,
        },
      ],
      [
        UnitStore.COLLECTION_NAME,
        {
          faction: 1,
          deckable: 1,
        },
      ],
      [
        UnitStore.COLLECTION_NAME,
        {
          _id: 1,
          name: 1,
        },
        {
          collation: {
            locale: 'en',
          },
        },
      ],
      [
        UnitStore.COLLECTION_NAME,
        {
          name: 'text',
        },
      ],
    ])
  })
})
