import createGameManager from '../util/game-manager'
import { E2eCtx, getFixtureCtx, getScenario, getTestCtx } from '../util/e2e-ctx'
import { FactionKey } from '@gwent-oss/node-client'
import GamePage from '../page-objects/game-page'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Game Faction Skellige Ability')

test('Moves 2 random units from discard in first round onto battlefield at start of third round if only 2 valid discards available', async (t) => {
  const unitName1 = 'Donar an Hindar'
  const unitName2 = 'Madman Lugos'
  const unitName3 = 'Dennis Cranmer'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
    opponent: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName3],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
  })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName3 })
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
    ],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.self.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Skellige',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.self.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Skellige',
        factionKey: FactionKey.Skellige,
        impacts: [
          {
            unitName: unitName1,
            username: gameManager.self.gamePlayer.name,
          },
          {
            unitName: unitName2,
            username: gameManager.self.gamePlayer.name,
          },
        ],
      },
    ],
  })
})

test('Moves 2 random units from discard in second round onto battlefield at start of third round if only 2 valid discards available', async (t) => {
  const unitName1 = 'Donar an Hindar'
  const unitName2 = 'Madman Lugos'
  const unitName3 = 'Dennis Cranmer'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
    opponent: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName3],
    },
  })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName3 })
  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
  })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
    ],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.self.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Skellige',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.self.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Skellige',
        factionKey: FactionKey.Skellige,
        impacts: [
          {
            unitName: unitName1,
            username: gameManager.self.gamePlayer.name,
          },
          {
            unitName: unitName2,
            username: gameManager.self.gamePlayer.name,
          },
        ],
      },
    ],
  })
})
