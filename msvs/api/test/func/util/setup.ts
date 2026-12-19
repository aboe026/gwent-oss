import allUpgrades from '../../../src/database/upgrades/all-upgrades.js'
import DbConnector from '../../../src/database/db-connector.js'
import DbUpgrader from '../../../src/database/db-upgrader.js'
import DbUtil from './db-util.js'

beforeEach(async () => {
  await DbUtil.deleteDatabase()
  await new DbUpgrader({}).run({
    upgrades: allUpgrades,
  })
})
afterAll(async () => {
  await DbConnector.disconnect()
})
