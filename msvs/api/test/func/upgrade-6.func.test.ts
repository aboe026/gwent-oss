import AdminDb from '../../src/database/upgrades/admin-db.js'
import allUpgrades from '../../src/database/upgrades/all-upgrades.js'
import DbConnector from '../../src/database/db-connector.js'
import DbUpgrader from '../../src/database/db-upgrader.js'
import DbUtil from './util/db-util.js'

describe('upgrade-6', () => {
  const upgradeNumber = 6
  let fcv: string
  beforeAll(async () => {
    await DbConnector.connect()
    fcv = await AdminDb.getFeatureCompatibilityVersion()
  })
  beforeEach(async () => {
    await DbUtil.deleteDatabase()
  })
  afterAll(async () => {
    await AdminDb.setFeatureCompatibilityVersion(fcv)
  })
  it('does not upgrade fcv if less than desired by sync fcv false', async () => {
    const ogSyncFcvVal = process.env.SYNC_FCV
    try {
      process.env.SYNC_FCV = 'false'
      const upgrader = new DbUpgrader({})
      await upgrader.run({
        upgrades: allUpgrades.slice(0, upgradeNumber - 1),
      })

      await AdminDb.setFeatureCompatibilityVersion('8.3')
      await expect(AdminDb.getFeatureCompatibilityVersion()).resolves.toEqual('8.3')

      await upgrader.run({
        upgrades: allUpgrades.slice(0, upgradeNumber),
      })

      await expect(AdminDb.getFeatureCompatibilityVersion()).resolves.toEqual('8.3')
    } finally {
      if (ogSyncFcvVal === undefined) {
        delete process.env.SYNC_FCV
      } else {
        process.env.SYNC_FCV = ogSyncFcvVal
      }
    }
  })
  it('fcv remains unchanged if already at desired', async () => {
    const upgrader = new DbUpgrader({})
    await upgrader.run({
      upgrades: allUpgrades.slice(0, upgradeNumber - 1),
    })

    await AdminDb.setFeatureCompatibilityVersion('9.0')
    await expect(AdminDb.getFeatureCompatibilityVersion()).resolves.toEqual('9.0')

    await upgrader.run({
      upgrades: allUpgrades.slice(0, upgradeNumber),
    })

    await expect(AdminDb.getFeatureCompatibilityVersion()).resolves.toEqual('9.0')
  })
  it('updates fcv if it is less than desired', async () => {
    const upgrader = new DbUpgrader({})
    await upgrader.run({
      upgrades: allUpgrades.slice(0, upgradeNumber - 1),
    })

    await AdminDb.setFeatureCompatibilityVersion('8.3')
    await expect(AdminDb.getFeatureCompatibilityVersion()).resolves.toEqual('8.3')

    await upgrader.run({
      upgrades: allUpgrades.slice(0, upgradeNumber),
    })

    await expect(AdminDb.getFeatureCompatibilityVersion()).resolves.toEqual('9.0')
  })
})
