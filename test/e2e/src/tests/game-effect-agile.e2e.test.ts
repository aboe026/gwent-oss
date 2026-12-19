import { Combat, FactionKey } from '@gwent-oss/node-client'
import createGameManager from '../util/game-manager.js'
import { E2eCtx, getFixtureCtx, getTestCtx, getScenario } from '../util/e2e-ctx.js'
import GamePage from '../page-objects/game-page.js'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Game Effect Agile')

test('Agile unit can be deployed as Close combat', async (t) => {
  const unitName = 'Barclay Els'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName],
    },
  })
  await gameManager.initialize({})

  await gameManager.deploy({
    unitName,
    combat: Combat.Close,
    eligibleCombats: [Combat.Close, Combat.Ranged],
  })
})

test('Agile unit can be deployed as Ranged combat', async (t) => {
  const unitName = 'Barclay Els'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName],
    },
  })
  await gameManager.initialize({})

  await gameManager.deploy({
    unitName,
    combat: Combat.Ranged,
    eligibleCombats: [Combat.Close, Combat.Ranged],
  })
})

test('Agile unit cannot be deployed as Siege combat', async (t) => {
  const unitName = 'Barclay Els'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName],
    },
  })
  await gameManager.initialize({})

  await GamePage.selectHandUnit({ unitName })
  await GamePage.selectCombatRow({ combat: Combat.Siege })
  await gameManager.verify({
    highlightedHandCard: {
      unitName,
      rows: [Combat.Close, Combat.Ranged],
    },
  })
})
