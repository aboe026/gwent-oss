import createGameManager from '../util/game-manager.js'
import { E2eCtx, getFixtureCtx, getScenario, getTestCtx } from '../util/e2e-ctx.js'
import { FactionKey } from '@gwent-oss/node-client'
import GamePage from '../page-objects/game-page.js'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Game Faction Nilfgaardian Empire Ability')

test('Does not trigger on a win instead of a draw', async (t) => {
  const unitName = 'Rainfarn'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NilfgaardianEmpire,
      handUnitNames: [unitName],
    },
  })

  await gameManager.deploy({ unitName })
  await gameManager.pass({})
  await gameManager.initialize({})
  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
  })
})

test('Does not trigger on a loss instead of a draw', async (t) => {
  const unitName = 'Dennis Cranmer'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NilfgaardianEmpire,
    },
    opponent: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName],
    },
  })

  await gameManager.pass({})
  await gameManager.deploy({ unitName })
  await gameManager.initialize({})
  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
  })
})

test('Changes draw to win for self', async (t) => {
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NilfgaardianEmpire,
    },
    opponentFirst: true,
  })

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
    ],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.self.gamePlayer.name,
    round: gameManager.round - 1,
    unitName: 'Nilfgaardian Empire',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.self.gamePlayer.name,
        round: gameManager.round - 1,
        unitName: 'Nilfgaardian Empire',
        factionKey: FactionKey.NilfgaardianEmpire,
        impacts: [
          {
            username: gameManager.opponent.gamePlayer.name,
          },
        ],
      },
    ],
  })
})

test('Changes draw to win for opponent', async (t) => {
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    opponent: {
      faction: FactionKey.NilfgaardianEmpire,
    },
  })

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

  await GamePage.toggleImpacts({
    userName: gameManager.opponent.gamePlayer.name,
    round: gameManager.round - 1,
    unitName: 'Nilfgaardian Empire',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.opponent.gamePlayer.name,
        round: gameManager.round - 1,
        unitName: 'Nilfgaardian Empire',
        factionKey: FactionKey.NilfgaardianEmpire,
        impacts: [
          {
            username: gameManager.self.gamePlayer.name,
          },
        ],
      },
    ],
  })
})

test('Draws remain if both Nilfgaardian Empire', async (t) => {
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NilfgaardianEmpire,
    },
    opponent: {
      faction: FactionKey.NilfgaardianEmpire,
    },
  })

  await gameManager.pass({})
  await gameManager.initialize({})
  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
    factionAbilities: [
      {
        gamePlayer: gameManager.self.gamePlayer,
        key: FactionKey.NilfgaardianEmpire,
        impacts: 0,
      },
      {
        gamePlayer: gameManager.opponent.gamePlayer,
        key: FactionKey.NilfgaardianEmpire,
        impacts: 0,
      },
    ],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.self.gamePlayer.name,
    round: gameManager.round - 1,
    unitName: 'Nilfgaardian Empire',
  })
  await GamePage.toggleImpacts({
    userName: gameManager.opponent.gamePlayer.name,
    round: gameManager.round - 1,
    unitName: 'Nilfgaardian Empire',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.self.gamePlayer.name,
        round: gameManager.round - 1,
        unitName: 'Nilfgaardian Empire',
        factionKey: FactionKey.NilfgaardianEmpire,
        impacts: [],
      },
      {
        userName: gameManager.opponent.gamePlayer.name,
        round: gameManager.round - 1,
        unitName: 'Nilfgaardian Empire',
        factionKey: FactionKey.NilfgaardianEmpire,
        impacts: [],
      },
    ],
  })
})

test('Can end game by self breaking draw', async (t) => {
  const unitName1 = 'Rainfarn'
  const unitName2 = 'Dennis Cranmer'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NilfgaardianEmpire,
      handUnitNames: [unitName1],
    },
    opponent: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName2],
    },
  })

  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
  })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
  })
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
    ],
    victors: [gameManager.self.gamePlayer.name],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.self.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Nilfgaardian Empire',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.self.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Nilfgaardian Empire',
        factionKey: FactionKey.NilfgaardianEmpire,
        impacts: [
          {
            username: gameManager.opponent.gamePlayer.name,
          },
        ],
      },
    ],
  })
})

test('Can end game by opponent breaking draw', async (t) => {
  const unitName1 = 'Dennis Cranmer'
  const unitName2 = 'Rainfarn'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.ScoiaTael,
      handUnitNames: [unitName1],
    },
    opponent: {
      faction: FactionKey.NilfgaardianEmpire,
      handUnitNames: [unitName2],
    },
  })

  await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.pass({
    switchTurnsWith: gameManager.self.gamePlayer,
  })
  await gameManager.pass({})
  await gameManager.deploy({ unitName: unitName2 })
  await gameManager.pass({
    switchTurnsWith: gameManager.opponent.gamePlayer,
  })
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
    victors: [gameManager.opponent.gamePlayer.name],
  })

  await GamePage.toggleImpacts({
    userName: gameManager.opponent.gamePlayer.name,
    round: gameManager.round,
    unitName: 'Nilfgaardian Empire',
  })
  await GamePage.verifyImpacts({
    moves: [
      {
        userName: gameManager.opponent.gamePlayer.name,
        round: gameManager.round,
        unitName: 'Nilfgaardian Empire',
        factionKey: FactionKey.NilfgaardianEmpire,
        impacts: [
          {
            username: gameManager.self.gamePlayer.name,
          },
        ],
      },
    ],
  })
})
