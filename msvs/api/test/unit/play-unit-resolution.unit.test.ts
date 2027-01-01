import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import DeckUnitResolver from '../../src/graphql/resolvers/types/deck-unit-resolver.js'
import EventManager from '../../src/graphql/event-manager.js'
import GameDeckResolver from '../../src/graphql/resolvers/types/game-deck-resolver.js'
import GameResolver from '../../src/graphql/resolvers/types/game-resolver.js'
import {
  PlayersToDeckUnitDbObjects,
  PlayersToDeckUnits,
} from '../../src/graphql/resolvers/mutations/util/players-to-deck-units.js'
import PlayersToDeckUnitsResolver from '../../src/graphql/resolvers/types/players-to-deck-units-resolver.js'
import PlayUnitResolution from '../../src/graphql/resolvers/mutations/play-unit/play-unit-resolution.js'
import { PubSubEvents } from '@gwent-oss/constants'
import TestUtil from '../util/test-util.js'

describe('play-unit-resolution', () => {
  it('returns objects', async () => {
    await testPlayUnitResolution({})
  })
  it('resolves discarded and undiscards for user', async () => {
    const userId = new ObjectId()
    await testPlayUnitResolution({
      userId,
      discards: {
        [userId.toString()]: [TestUtil.getDbDeckUnit({})],
      },
      undiscards: {
        [userId.toString()]: [TestUtil.getDbDeckUnit({})],
      },
    })
  })
  it('logs to trace if enabled', async () => {
    await testPlayUnitResolution({
      traceEnabled: true,
    })
  })
})

async function testPlayUnitResolution({
  userId = new ObjectId(),
  discards = {},
  undiscards = {},
  unhands = {},
  traceEnabled,
}: {
  userId?: ObjectId
  discards?: PlayersToDeckUnitDbObjects
  undiscards?: PlayersToDeckUnitDbObjects
  unhands?: PlayersToDeckUnitDbObjects
  traceEnabled?: boolean
}) {
  const logPrefix = 'log-prefix'
  const game = TestUtil.getDbGame({})
  const deckUnit = TestUtil.getDbDeckUnit({})
  const gameDeck = TestUtil.getDbGameDeck({})
  const handed = [TestUtil.getDbDeckUnit({})]
  const resolvedGame = TestUtil.getGameFromDbGame({
    game,
  })
  const resolvedDeckUnit = TestUtil.getDeckUnitFromDbDeckUnit({
    deckUnit,
  })
  const resolvedHanded = [TestUtil.getDeckUnit({})]
  const resolvedDiscarded = [TestUtil.getDeckUnit({})]
  const resolvedUndiscarded = [TestUtil.getDeckUnit({})]
  const resolvedGameDeck = TestUtil.getGameDeckFromDbGameDeck(gameDeck)
  const resolvedDiscards: PlayersToDeckUnits = {
    [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
  }
  const resolvedUndiscards: PlayersToDeckUnits = {
    [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
  }
  const resolvedUnhands: PlayersToDeckUnits = {
    [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
  }
  const gameResolverFromObjectSpy = jest.spyOn(GameResolver, 'fromObject').mockResolvedValue(resolvedGame)
  const deckUnitResolverFromObjectSpy = jest.spyOn(DeckUnitResolver, 'fromObject').mockResolvedValue(resolvedDeckUnit)
  const gameDeckResolverFromObjectSpy = jest.spyOn(GameDeckResolver, 'fromObject').mockResolvedValue(resolvedGameDeck)
  const playersToDeckUnitsSpy = jest
    .spyOn(PlayersToDeckUnitsResolver, 'fromObject')
    .mockResolvedValueOnce(resolvedDiscards)
    .mockResolvedValueOnce(resolvedUndiscards)
    .mockResolvedValueOnce(resolvedUnhands)
  const deckUnitFromArraySpy = jest
    .spyOn(DeckUnitResolver, 'fromArray')
    .mockResolvedValueOnce(resolvedHanded)
    .mockResolvedValueOnce(resolvedDiscarded)
    .mockResolvedValueOnce(resolvedUndiscarded)
  const publishSpy = jest.spyOn(EventManager.pubsub, 'publish').mockResolvedValue()
  const traceSpy = jest.spyOn(PlayUnitResolution['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(PlayUnitResolution['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(
    PlayUnitResolution.playUnitResolution({
      deckUnit,
      game,
      gameDeck,
      logPrefix,
      handDeckUnitsAdded: handed,
      userId,
      discards,
      undiscards,
      unhands,
    })
  ).resolves.toEqual(resolvedGame)

  expect(gameResolverFromObjectSpy.mock.calls).toEqual([
    [
      {
        game,
      },
    ],
  ])
  expect(deckUnitResolverFromObjectSpy.mock.calls).toEqual([
    [
      {
        deckUnit,
      },
    ],
  ])
  expect(gameDeckResolverFromObjectSpy.mock.calls).toEqual([
    [
      {
        gameDeck,
      },
    ],
  ])
  expect(playersToDeckUnitsSpy.mock.calls).toEqual([[discards], [undiscards], [unhands]])
  expect(deckUnitFromArraySpy.mock.calls).toEqual([
    [
      {
        deckUnits: handed,
      },
    ],
    [
      {
        deckUnits: discards[userId.toString()] || [],
      },
    ],
    [
      {
        deckUnits: undiscards[userId.toString()] || [],
      },
    ],
  ])
  expect(publishSpy.mock.calls).toEqual([
    [
      PubSubEvents.UnitPlayedOnGame,
      {
        unitPlayedOnGame: {
          game: resolvedGame,
          unit: resolvedDeckUnit,
          discarded: resolvedDiscards,
          undiscarded: resolvedUndiscards,
          unhanded: resolvedUnhands,
        },
      },
    ],
    [
      PubSubEvents.UnitPlayedFromDeck,
      {
        unitPlayedFromDeck: {
          deck: resolvedGameDeck,
          game: resolvedGame,
          unit: resolvedDeckUnit,
          handed: resolvedHanded,
          discarded: resolvedDiscarded,
          undiscarded: resolvedUndiscarded,
        },
      },
    ],
  ])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`${logPrefix} resolvedGame: "${JSON.stringify(resolvedGame)}"`],
          [`${logPrefix} resolvedUnit: "${JSON.stringify(resolvedDeckUnit)}"`],
          [`${logPrefix} resolvedGameDeck: "${JSON.stringify(resolvedGameDeck)}"`],
          [`${logPrefix} handed: "${JSON.stringify(resolvedHanded)}"`],
          [`${logPrefix} discarded: "${JSON.stringify(resolvedDiscarded)}"`],
          [`${logPrefix} undiscarded: "${JSON.stringify(resolvedUndiscarded)}"`],
        ]
      : []
  )
}
