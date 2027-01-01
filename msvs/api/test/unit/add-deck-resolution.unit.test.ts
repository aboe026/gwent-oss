import { jest } from '@jest/globals'

import AddDeckResolution from '../../src/graphql/resolvers/mutations/add-deck/add-deck-resolution.js'
import DeckResolver from '../../src/graphql/resolvers/types/deck-resolver.js'
import EventManager from '../../src/graphql/event-manager.js'
import FactionResolver from '../../src/graphql/resolvers/types/faction-resolver.js'
import LeaderResolver from '../../src/graphql/resolvers/types/leader-resolver.js'
import { PubSubEvents } from '@gwent-oss/constants'
import TestUtil from '../util/test-util.js'

describe('add-deck-resolution', () => {
  it('returns resolved deck', async () => {
    await testAddDeckResolution({})
  })
  it('logs to trace if enabled', async () => {
    await testAddDeckResolution({
      traceEnabled: true,
    })
  })
})

async function testAddDeckResolution({ traceEnabled }: { traceEnabled?: boolean }) {
  const logPrefix = 'log-prefix'
  const faction = TestUtil.getDbFaction({})
  const leader = TestUtil.getDbLeader({
    faction: faction._id,
  })
  const deck = TestUtil.getDbDeck({
    faction: faction._id,
    leader: leader._id,
  })
  const deckUnits = [TestUtil.getDeckUnit({}), TestUtil.getDeckUnit({})]
  const resolvedFaction = TestUtil.getFactionFromDbFaction(faction)
  const resolvedLeader = TestUtil.getLeaderFromDbLeader(leader)
  const resolvedDeck = TestUtil.getDeckFromDbDeck({
    deck,
    faction: resolvedFaction,
  })
  const factionResolveSpy = jest.spyOn(FactionResolver, 'fromObject').mockResolvedValue(resolvedFaction)
  const leaderResolveSpy = jest.spyOn(LeaderResolver, 'fromObject').mockResolvedValue(resolvedLeader)
  const deckResolveSpy = jest.spyOn(DeckResolver, 'fromObject').mockResolvedValue(resolvedDeck)
  const publishSpy = jest.spyOn(EventManager.pubsub, 'publish').mockResolvedValue()
  const traceSpy = jest.spyOn(AddDeckResolution['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(AddDeckResolution['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(
    AddDeckResolution.addDeckResolution({
      deck,
      deckUnits,
      faction,
      leader,
      logPrefix,
    })
  ).resolves.toEqual(resolvedDeck)

  expect(factionResolveSpy.mock.calls).toEqual([
    [
      {
        faction,
      },
    ],
  ])
  expect(leaderResolveSpy.mock.calls).toEqual([
    [
      {
        leader,
        faction: resolvedFaction,
      },
    ],
  ])
  expect(deckResolveSpy.mock.calls).toEqual([
    [
      {
        deck,
        faction: resolvedFaction,
        leader: resolvedLeader,
        units: deckUnits,
      },
    ],
  ])
  expect(publishSpy.mock.calls).toEqual([
    [
      PubSubEvents.DeckAdded,
      {
        deckAdded: resolvedDeck,
      },
    ],
  ])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`${logPrefix} resolvedFaction: "${JSON.stringify(resolvedFaction)}"`],
          [`${logPrefix} resolvedDeck: "${JSON.stringify(resolvedDeck)}"`],
        ]
      : []
  )
}
