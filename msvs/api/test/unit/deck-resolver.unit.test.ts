import { jest } from '@jest/globals'

import { Deck, DeckUnit, Faction, Leader, Unit, User } from '@gwent-oss/graphql-schema/resolver-typings'
import { DeckDbObject, FactionDbObject } from '@gwent-oss/graphql-schema/database-typings'
import DeckResolver from '../../src/graphql/resolvers/types/deck-resolver.js'
import DeckUnitResolver from '../../src/graphql/resolvers/types/deck-unit-resolver.js'
import FactionResolver from '../../src/graphql/resolvers/types/faction-resolver.js'
import FactionStore from '../../src/database/stores/faction-store.js'
import LeaderResolver from '../../src/graphql/resolvers/types/leader-resolver.js'
import { getUniqueItems } from '@gwent-oss/utils'
import TestUtil from '../util/test-util.js'
import UnitResolver from '../../src/graphql/resolvers/types/unit-resolver.js'
import UserResolver from '../../src/graphql/resolvers/types/user-resolver.js'

describe('deck-resolver', () => {
  describe('fromObject', () => {
    const deck = TestUtil.getDbDeck({})
    it('does not call to external resolvers if fields provided', async () => {
      const faction = TestUtil.getFaction({
        id: deck.faction,
      })
      await testResolveFromObject({
        deck,
        faction,
        leader: TestUtil.getLeader({
          id: deck.leader,
          faction,
        }),
        units: [
          {
            artStyle: 1,
            unit: TestUtil.getUnit({
              faction,
            }),
          },
        ],
        user: TestUtil.getUser({
          id: deck.user,
        }),
        factionResolverCalled: false,
        leaderResolverCalled: false,
        userResolverCalled: false,
      })
    })
    it('calls to external resolvers if only deck provided', async () => {
      await testResolveFromObject({
        deck,
      })
    })
  })
  describe('fromArray', () => {
    const deck = TestUtil.getDbDeck({})
    const faction = TestUtil.getDbFaction({
      id: deck.faction,
    })
    const resolvedFaction = TestUtil.getFactionFromDbFaction(faction)
    const leader = TestUtil.getLeader({
      id: deck.leader,
    })
    const units = deck.units.map((deckUnit) =>
      TestUtil.getUnit({
        id: deckUnit.unit,
        faction: resolvedFaction,
      })
    )
    const user = TestUtil.getUser({
      id: deck.user,
    })
    const deckUnits = units.map((unit) => {
      return {
        artStyle: 1,
        unit,
      }
    })
    it('returns resolved deck', async () => {
      await testResolveFromArray({
        decks: [deck],
        factionsGetResponse: [faction],
        factionsResolveResponse: [resolvedFaction],
        leadersResolveResponse: [leader],
        unitsResolveResponse: units,
        userResolveResponse: [user],
        resolvedDecks: [
          TestUtil.getDeckFromDbDeck({
            deck,
            faction: resolvedFaction,
            leader,
            units: deckUnits,
            user,
          }),
        ],
        deckResolveCalls: [
          [
            {
              deck,
              faction: resolvedFaction,
              leader,
              units: deckUnits,
              user,
            },
          ],
        ],
      })
    })
  })
})

async function testResolveFromObject({
  deck,
  faction,
  leader,
  units,
  user,
  factionResolverCalled = true,
  leaderResolverCalled = true,
  userResolverCalled = true,
}: {
  deck: DeckDbObject
  faction?: Faction
  leader?: Leader
  units?: DeckUnit[]
  user?: User
  factionResolverCalled?: boolean
  leaderResolverCalled?: boolean
  userResolverCalled?: boolean
}) {
  const retrievedFaction = TestUtil.getFaction({
    id: deck.faction,
  })
  const factionResolverSpy = jest.spyOn(FactionResolver, 'fromId').mockResolvedValue(retrievedFaction)
  const retrievedLeader = TestUtil.getLeader({
    id: deck.leader,
    faction: faction || retrievedFaction,
  })
  const leaderResolverSpy = jest.spyOn(LeaderResolver, 'fromId').mockResolvedValue(retrievedLeader)
  const retrievedUnits: DeckUnit[] = deck.units.map((deckUnit) => {
    return {
      artStyle: 1,
      unit: TestUtil.getUnit({
        id: deckUnit.unit,
        faction: faction || retrievedFaction,
      }),
    }
  })
  const deckUnitResolverSpy = jest.spyOn(DeckUnitResolver, 'fromArray').mockResolvedValue(units || retrievedUnits)
  const retrievedUser = TestUtil.getUser({
    id: deck.user,
  })
  const userResolverSpy = jest.spyOn(UserResolver, 'fromId').mockResolvedValue(retrievedUser)

  await expect(
    DeckResolver.fromObject({
      deck,
      faction,
      leader,
      units,
      user,
    })
  ).resolves.toEqual({
    created: deck.created,
    faction: faction || retrievedFaction,
    id: deck._id.toString(),
    leader: leader || retrievedLeader,
    name: deck.name,
    stats: deck.stats,
    units: units || retrievedUnits,
    user: user || retrievedUser,
  })

  expect(factionResolverSpy.mock.calls).toEqual(
    factionResolverCalled
      ? [
          [
            {
              id: deck.faction,
            },
          ],
        ]
      : []
  )
  expect(leaderResolverSpy.mock.calls).toEqual(
    leaderResolverCalled
      ? [
          [
            {
              id: deck.leader,
            },
          ],
        ]
      : []
  )
  expect(deckUnitResolverSpy.mock.calls).toEqual(
    units
      ? []
      : [
          [
            {
              deckUnits: deck.units,
            },
          ],
        ]
  )
  expect(userResolverSpy.mock.calls).toEqual(userResolverCalled ? [[deck.user]] : [])
}

async function testResolveFromArray({
  decks,
  factionsGetResponse = [],
  factionsResolveResponse = [],
  leadersResolveResponse = [],
  unitsResolveResponse = [],
  userResolveResponse = [],
  resolvedDecks = [],
  deckResolveCalls = [],
}: {
  decks: DeckDbObject[]
  factionsGetResponse?: FactionDbObject[]
  factionsResolveResponse?: Faction[]
  leadersResolveResponse?: Leader[]
  unitsResolveResponse?: Unit[]
  userResolveResponse?: User[]
  resolvedDecks?: Deck[]
  deckResolveCalls?: any[][]
}) {
  const factionGetSpy = jest.spyOn(FactionStore, 'get').mockResolvedValue(factionsGetResponse)
  const factionResolveSpy = jest.spyOn(FactionResolver, 'fromArray').mockResolvedValue(factionsResolveResponse)
  const leaderResolverSpy = jest.spyOn(LeaderResolver, 'fromIds').mockResolvedValue(leadersResolveResponse)
  const unitResolverSpy = jest.spyOn(UnitResolver, 'fromIds').mockResolvedValue(unitsResolveResponse)
  const userResolverSpy = jest.spyOn(UserResolver, 'fromIds').mockResolvedValue(userResolveResponse)
  const deckResolverSpy = jest.spyOn(DeckResolver, 'fromObject')
  if (resolvedDecks) {
    for (const resolvedDeck of resolvedDecks) {
      deckResolverSpy.mockResolvedValueOnce(resolvedDeck)
    }
  }

  await expect(
    DeckResolver.fromArray({
      decks,
    })
  ).resolves.toEqual(resolvedDecks)

  expect(factionGetSpy.mock.calls).toEqual([
    [
      {
        ids: decks.map((deck) => deck.faction),
      },
    ],
  ])
  expect(factionResolveSpy.mock.calls).toEqual([
    [
      {
        factions: factionsGetResponse,
      },
    ],
  ])
  expect(leaderResolverSpy.mock.calls).toEqual([
    [
      {
        ids: decks.map((deck) => deck.leader),
        factions: factionsGetResponse,
      },
    ],
  ])
  const unitIds: string[] = []
  for (const deck of decks) {
    unitIds.push(...deck.units.map((unit) => unit.unit.toString()))
  }
  expect(unitResolverSpy.mock.calls).toEqual([
    [
      {
        ids: getUniqueItems<string>(unitIds),
        factions: factionsGetResponse,
      },
    ],
  ])
  expect(userResolverSpy.mock.calls).toEqual([[decks.map((deck) => deck.user)]])
  expect(deckResolverSpy.mock.calls).toEqual(deckResolveCalls)
}
