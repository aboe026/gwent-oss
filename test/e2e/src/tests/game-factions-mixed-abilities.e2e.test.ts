import createGameManager from '../util/game-manager.js'
import { E2eCtx, getFixtureCtx, getScenario, getTestCtx } from '../util/e2e-ctx.js'
import { FactionKey } from '@gwent-oss/node-client'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Game Factions Mixed Abilities')

test('Monster and Nilfgaardian Empire abilities can be triggered at the same time', async (t) => {
  const unitName1 = 'Rainfarn'
  const unitName2 = 'Botchling'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NilfgaardianEmpire,
      handUnitNames: [unitName1],
    },
    opponent: {
      faction: FactionKey.Monsters,
      handUnitNames: [unitName2],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.NilfgaardianEmpire,
        impacts: 1,
      },
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.Monsters,
        impacts: 1,
      },
    ],
  })
})

test('Monster and Northern Realms abilities can be triggered at the same time', async (t) => {
  const unitName1 = 'Ves'
  const unitName2 = 'Foglet'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NorthernRealms,
      handUnitNames: [unitName1],
    },
    opponent: {
      faction: FactionKey.Monsters,
      handUnitNames: [unitName2],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.Monsters,
        impacts: 1,
      },
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.NorthernRealms,
        impacts: 1,
      },
    ],
  })
})

test('Monster and Skellige abilities can be triggered at the same time', async (t) => {
  const unitName1 = 'Svanrige'
  const unitName2 = 'Botchling'
  const unitName3 = 'Blueboy Lugos'
  const unitName4 = 'Fiend'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName3],
    },
    opponent: {
      faction: FactionKey.Monsters,
      handUnitNames: [unitName2, unitName4],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.deploy({ unitName: unitName3 })
  await gameManager.deploy({ unitName: unitName4 })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.Monsters,
        impacts: 1,
      },
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
    ],
  })
})

test('Nilfgaardian Empire and Northern Realms abilities cannot be triggered at the same time', async (t) => {
  const unitName1 = 'Sile de Tansarville'
  const unitName2 = 'Rainfarn'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NorthernRealms,
      handUnitNames: [unitName1],
    },
    opponent: {
      faction: FactionKey.NilfgaardianEmpire,
      handUnitNames: [unitName2],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.NilfgaardianEmpire,
        impacts: 1,
      },
    ],
  })
})

test('Nilfgaardian Empire and Skellige abilities can be triggered at the same time', async (t) => {
  const unitName1 = 'Udalryk'
  const unitName2 = 'Svanrige'
  const unitName3 = 'Rainfarn'
  const unitName4 = 'Madman Lugos'
  const unitName5 = 'Cahir Mawr Dyffryn aep Ceallach'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2, unitName4],
    },
    opponent: {
      faction: FactionKey.NilfgaardianEmpire,
      handUnitNames: [unitName3, unitName5],
    },
  })
  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
  })
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.deploy({ unitName: unitName3 })
  await gameManager.deploy({ unitName: unitName4 })
  await gameManager.deploy({ unitName: unitName5 })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.NilfgaardianEmpire,
        impacts: 1,
      },
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.Skellige,
        impacts: 2,
      },
    ],
  })
})

test('Northern Realms and Skellige abilities can be triggered at the same time', async (t) => {
  const unitName1 = 'Svanrige'
  const unitName2 = 'Blueboy Lugos'
  const unitName3 = 'Ves'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
    opponent: {
      faction: FactionKey.NorthernRealms,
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
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.NorthernRealms,
        impacts: 1,
      },
    ],
  })
})
