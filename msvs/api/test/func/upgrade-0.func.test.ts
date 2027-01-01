import DbConnector from '../../src/database/db-connector.js'
import DbUpgrader from '../../src/database/db-upgrader.js'
import DbUtil from './util/db-util.js'
import UpgradeStore from '../../src/database/stores/upgrade-store.js'
import { verifyCollectionNames } from './util/expect-util.js'

describe('upgrade-0', () => {
  beforeEach(async () => {
    await DbUtil.deleteDatabase()
  })
  it('creates collection and indexes', async () => {
    const db = await DbConnector.connect()
    await verifyCollectionNames({
      db,
      names: [],
    })

    await new DbUpgrader({}).run({
      upgrades: [],
    })

    await verifyCollectionNames({
      db,
      names: [UpgradeStore.COLLECTION_NAME],
    })
    await expect(db.indexInformation(UpgradeStore.COLLECTION_NAME)).resolves.toEqual({
      _id_: [['_id', 1]],
    })
  })
})
