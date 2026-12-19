import { Combat, FactionKey } from '@gwent-oss/node-client'
import createGameManager from '../util/game-manager.js'
import { E2eCtx, getFixtureCtx, getScenario, getTestCtx } from '../util/e2e-ctx.js'
import GamePage from '../page-objects/game-page.js'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Game Faction Skellige Ability')

test('Ignores heroes and specials', async (t) => {
  const unitName1 = 'Hjalmar'
  const unitName2 = 'Skellige Storm'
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
  await gameManager.deploy({
    unitName: unitName1,
    combat: Combat.Ranged,
    hero: true,
  })
  await gameManager.pass({})
  await gameManager.deploy({
    unitName: unitName2,
    weather: true,
    weathering: [],
  })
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
        impacts: 0,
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
        impacts: [],
      },
    ],
  })
})

test('No revivals if no discards', async (t) => {
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
    },
    opponent: {
      faction: FactionKey.ScoiaTael,
    },
  })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 0,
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
        impacts: [],
      },
    ],
  })
})

test('Revives 1 unit if only available', async (t) => {
  const unitName1 = 'Donar an Hindar'
  const unitName3 = 'Dennis Cranmer'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1],
    },
    opponent: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName3],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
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
        impacts: 1,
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
        ],
      },
    ],
  })
})

test('Revives 2 units discarded in first round', async (t) => {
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

test('Revives 2 units discarded in second round', async (t) => {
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

test('Revives 2 units for opponent only', async (t) => {
  const unitName1 = 'Donar an Hindar'
  const unitName2 = 'Madman Lugos'
  const unitName3 = 'Dennis Cranmer'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName3],
    },
    opponent: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
    opponentFirst: true,
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
  })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName3 })
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
    ],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.opponent.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Skellige',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.opponent.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Skellige',
        factionKey: FactionKey.Skellige,
        impacts: [
          {
            unitName: unitName1,
            username: gameManager.opponent.gamePlayer.name,
          },
          {
            unitName: unitName2,
            username: gameManager.opponent.gamePlayer.name,
          },
        ],
      },
    ],
  })
})

test('Revives 2 units for both self and opponent in third round', async (t) => {
  const unitName1 = 'Donar an Hindar'
  const unitName2 = 'Madman Lugos'
  const unitName3 = 'Clan Heymaey Skald'
  const unitName4 = 'Blueboy Lugos'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
    opponent: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName3, unitName4],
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
  await gameManager.deploy({ unitName: unitName4 })
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
      {
        gamePlayer: gameManager.opponent.gamePlayer,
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
  await GamePage.toggleImpacts({
    userName: gameManager.opponent.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Skellige',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.opponent.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Skellige',
        factionKey: FactionKey.Skellige,
        impacts: [
          {
            unitName: unitName4,
            username: gameManager.opponent.gamePlayer.name,
          },
          {
            unitName: unitName3,
            username: gameManager.opponent.gamePlayer.name,
          },
        ],
      },
    ],
  })
})

test('Revives 2 units both self and opponent when both tie in first round', async (t) => {
  const unitName1 = 'Donar an Hindar'
  const unitName2 = 'Madman Lugos'
  const unitName3 = 'Clan Heymaey Skald'
  const unitName4 = 'Blueboy Lugos'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
    opponent: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName3, unitName4],
    },
  })
  await gameManager.initialize({})
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.deploy({ unitName: unitName3 })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.deploy({ unitName: unitName4 })
  await gameManager.pass({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
      {
        gamePlayer: gameManager.opponent.gamePlayer,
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
  await GamePage.toggleImpacts({
    userName: gameManager.opponent.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Skellige',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.opponent.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Skellige',
        factionKey: FactionKey.Skellige,
        impacts: [
          {
            unitName: unitName4,
            username: gameManager.opponent.gamePlayer.name,
          },
          {
            unitName: unitName3,
            username: gameManager.opponent.gamePlayer.name,
          },
        ],
      },
    ],
  })
})
