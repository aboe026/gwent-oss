import { Combat, FactionKey } from '@gwent-oss/node-client'
import createGameManager from '../util/game-manager.js'
import { E2eCtx, getFixtureCtx, getTestCtx, getScenario } from '../util/e2e-ctx.js'
import { EFFECT_OPERATOR } from '@gwent-oss/constants'
import FullCard from '../components/full-card.js'
import GamePage from '../page-objects/game-page.js'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Game Effect Horn')

test('Horn unit does not effect itself', async (t) => {
  const unitName = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName],
    },
  })
  await gameManager.initialize({})

  const deckUnit = await gameManager.deploy({ unitName, horning: [] })
  await GamePage.fullscreenCombatCard({
    unitName,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn unit does not effect hero', async (t) => {
  const unitName1 = 'Triss Merigold'
  const unitName2 = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.initialize({})

  const deckUnit2 = await gameManager.deploy({ unitName: unitName2, horning: [] })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn unit does not effect unit not in row', async (t) => {
  const unitName1 = 'Clan Brokvar Archer'
  const unitName2 = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit = await gameManager.deploy({ unitName: unitName1, combat: Combat.Ranged })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.deploy({ unitName: unitName2, horning: [] })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Ranged,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn unit does not effect opponent unit', async (t) => {
  const unitName1 = 'Blueboy Lugos'
  const unitName2 = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName2],
    },
    opponent: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1],
    },
    opponentFirst: true,
  })
  const deckUnit = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.initialize({})

  await gameManager.deploy({ unitName: unitName2, horning: [] })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Close,
    self: false,
  })
  await FullCard.verify({
    unit: deckUnit.unit,
    username: gameManager.opponent.gamePlayer.name,
  })
})

test('Horn unit effects regular unit if played before', async (t) => {
  const unitName1 = 'Dandelion'
  const unitName2 = 'Blueboy Lugos'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1, horning: [] })
  await gameManager.pass({})
  await gameManager.initialize({})

  const deckUnit2 = await gameManager.deploy({
    unitName: unitName2,
    effectiveStrength: 12,
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName2,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName1}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn modifier effects regular unit if played before', async (t) => {
  const unitName1 = "Commander's Horn"
  const unitName2 = 'Blueboy Lugos'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  await gameManager.deploy({ unitName: unitName1, modifier: true, horning: [] })
  await gameManager.pass({})
  await gameManager.initialize({})

  const deckUnit2 = await gameManager.deploy({
    unitName: unitName2,
    effectiveStrength: 12,
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName2,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName1}`,
      },
    ],
  })
})

test('Horn unit effects regular unit if played after', async (t) => {
  const unitName1 = 'Blueboy Lugos'
  const unitName2 = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.initialize({})

  const deckUnit2 = await gameManager.deploy({
    unitName: unitName2,
    horning: [
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
        effectiveStrength: 12,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName2}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn modifier effects regular unit if played after', async (t) => {
  const unitName1 = 'Blueboy Lugos'
  const unitName2 = "Commander's Horn"
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.deploy({
    unitName: unitName2,
    eligibleCombats: [Combat.Close, Combat.Ranged, Combat.Siege],
    modifier: true,
    horning: [
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
        effectiveStrength: 12,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName2}`,
      },
    ],
  })
})

test('Horn unit can effect unit in siege row', async (t) => {
  const unitName1 = 'Holger Blackhand'
  const unitName2 = 'Draig Bon-Dhu'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1, combat: Combat.Siege })
  await gameManager.pass({})
  await gameManager.initialize({})

  const deckUnit2 = await gameManager.deploy({
    unitName: unitName2,
    combat: Combat.Siege,
    horning: [
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Siege,
        effectiveStrength: 8,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Siege,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 8,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 8,
        reason: `Horn from ${unitName2}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn modifier can effect unit in siege row', async (t) => {
  const unitName1 = 'Holger Blackhand'
  const unitName2 = "Commander's Horn"
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1, combat: Combat.Siege })
  await gameManager.pass({})
  await gameManager.initialize({})

  await gameManager.deploy({
    unitName: unitName2,
    combat: Combat.Siege,
    eligibleCombats: [Combat.Close, Combat.Ranged, Combat.Siege],
    modifier: true,
    horning: [
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Siege,
        effectiveStrength: 8,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Siege,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 8,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 8,
        reason: `Horn from ${unitName2}`,
      },
    ],
  })
})

test('Horn can only effect unit once', async (t) => {
  const unitName1 = 'Dandelion'
  const unitName2 = 'Blueboy Lugos'
  const unitName3 = "Commander's Horn"
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2, unitName3],
    },
  })
  const deckUnit1 = await gameManager.deploy({
    unitName: unitName1,
    horning: [],
  })
  await gameManager.pass({})
  await gameManager.initialize({})

  const deckUnit2 = await gameManager.deploy({
    unitName: unitName2,
    effectiveStrength: 12,
  })
  await gameManager.deploy({
    unitName: unitName3,
    eligibleCombats: [Combat.Close, Combat.Ranged, Combat.Siege],
    modifier: true,
    horning: [
      {
        effectiveStrength: 4,
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName2,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName1}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 4,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 4,
        reason: `Horn from ${unitName3}`,
      },
    ],
  })
})

test('Horn effects multiple units with different names', async (t) => {
  const unitName1 = 'Blueboy Lugos'
  const unitName2 = 'Madman Lugos'
  const unitName3 = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.Skellige,
      handUnitNames: [unitName1, unitName2, unitName3],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  const deckUnit2 = await gameManager.deploy({ unitName: unitName2 })
  await gameManager.initialize({})

  const deckUnit3 = await gameManager.deploy({
    unitName: unitName3,
    horning: [
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
        effectiveStrength: 12,
      },
      {
        name: unitName2,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
        effectiveStrength: 12,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName2,
    row: Combat.Close,
    self: true,
  })
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName3}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 12,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 12,
        reason: `Horn from ${unitName3}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit3.unit,
    username: gameManager.self.gamePlayer.name,
  })
})

test('Horn effects multiple units with same names', async (t) => {
  const unitName1 = 'Redanian Foot Soldier'
  const unitName2 = 'Dandelion'
  const gameManager = await createGameManager({
    label: `${getScenario(t)}-${t.ctx.start}`,
    self: {
      faction: FactionKey.NorthernRealms,
      handUnitNames: [unitName1, unitName1, unitName2],
    },
  })
  const deckUnit1 = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.pass({})
  const deckUnit2 = await gameManager.deploy({ unitName: unitName1 })
  await gameManager.initialize({})

  const deckUnit3 = await gameManager.deploy({
    unitName: unitName2,
    horning: [
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
        effectiveStrength: 2,
      },
      {
        name: unitName1,
        player: gameManager.self.gamePlayer,
        row: Combat.Close,
        effectiveStrength: 2,
        instance: 2,
      },
    ],
  })
  await GamePage.fullscreenCombatCard({
    unitName: unitName1,
    row: Combat.Close,
    self: true,
    instance: 2,
  })
  await FullCard.verify({
    unit: deckUnit2.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 2,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 2,
        reason: `Horn from ${unitName2}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit1.unit,
    username: gameManager.self.gamePlayer.name,
    effectiveStrength: 2,
    effects: [
      {
        operator: EFFECT_OPERATOR.Double,
        strength: 2,
        reason: `Horn from ${unitName2}`,
      },
    ],
  })
  await FullCard.previous()
  await FullCard.verify({
    unit: deckUnit3.unit,
    username: gameManager.self.gamePlayer.name,
  })
})
