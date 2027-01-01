import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'
import type { withFilter } from 'graphql-subscriptions'

import { Context } from '@gwent-oss/graphql-schema/context'
import { Deck, Game } from '@gwent-oss/graphql-schema/resolver-typings'
import {
  DeckAddedPayload,
  DeckSetPayload,
  GameAddedPayload,
  GameReadyPayload,
  GameSetPayload,
  OrderSetPayload,
  PassPlayedPayload,
  RoundEndedForDeckPayload,
  UnitPlayedFromDeckPayload,
  UnitPlayedOnGamePayload,
  UnitRedrawnPayload,
} from '../../src/graphql/resolvers/subscription-resolver.js'
import EventManager from '../../src/graphql/event-manager.js'
import { PubSubEvents } from '@gwent-oss/constants'
import TestUtil from '../util/test-util.js'

const withFilterSpy = jest.fn<typeof withFilter>()
jest.unstable_mockModule('graphql-subscriptions', () => ({
  withFilter: withFilterSpy,
}))
const getNestedPropertySpy = jest.fn()
jest.unstable_mockModule('@gwent-oss/utils', () => ({
  getNestedProperty: getNestedPropertySpy,
}))

const { default: SubscriptionResolver } = await import('../../src/graphql/resolvers/subscription-resolver.js')

describe('subscription-resolver', () => {
  describe('getResolvers', () => {
    it('returns subscriptions with calls to withFilter', () => {
      withFilterSpy.mockReturnValue(async function* () {})
      const asyncIteratorSpy = jest.spyOn(EventManager.pubsub, 'asyncIterableIterator').mockReturnValue('' as any)
      const filterDeckOwnerSpy = jest.spyOn(SubscriptionResolver as any, 'filterDeckOwner').mockResolvedValue('')
      const filterPlayerOnGameSpy = jest.spyOn(SubscriptionResolver as any, 'filterPlayerOnGame').mockResolvedValue('')
      const scopeToUserSpy = jest.spyOn(SubscriptionResolver as any, 'scopeToUser').mockReturnValue({})
      const result = SubscriptionResolver.getResolvers()
      expect(result).toEqual({
        deckAdded: {
          subscribe: expect.any(Function),
        },
        deckSet: {
          subscribe: expect.any(Function),
        },
        gameAdded: {
          subscribe: expect.any(Function),
        },
        gameReady: {
          subscribe: expect.any(Function),
        },
        gameSet: {
          subscribe: expect.any(Function),
        },
        orderSet: {
          subscribe: expect.any(Function),
        },
        passPlayed: {
          subscribe: expect.any(Function),
          resolve: expect.any(Function),
        },
        roundEndedForDeck: {
          subscribe: expect.any(Function),
        },
        unitPlayedFromDeck: {
          subscribe: expect.any(Function),
        },
        unitPlayedOnGame: {
          subscribe: expect.any(Function),
          resolve: expect.any(Function),
        },
        unitRedrawn: {
          subscribe: expect.any(Function),
        },
      })

      if (
        result.deckAdded &&
        result.deckSet &&
        result.gameAdded &&
        result.gameReady &&
        result.gameSet &&
        result.orderSet &&
        result.passPlayed &&
        result.roundEndedForDeck &&
        result.unitPlayedFromDeck &&
        result.unitPlayedOnGame &&
        result.unitRedrawn
      ) {
        const subscriptions = [
          result.deckAdded,
          result.deckSet,
          result.gameAdded,
          result.gameReady,
          result.gameSet,
          result.orderSet,
          result.passPlayed,
          result.roundEndedForDeck,
          result.unitPlayedFromDeck,
          result.unitPlayedOnGame,
          result.unitRedrawn,
        ]

        for (const subscription of subscriptions) {
          const iterator = (subscription as any).subscribe()

          expect(iterator[Symbol.asyncIterator]()).toBe(iterator)
        }

        expect(withFilterSpy.mock.calls).toEqual([
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
          [expect.any(Function), expect.any(Function)],
        ])
        expect(asyncIteratorSpy.mock.calls).toEqual([])

        withFilterSpy.mock.calls[0][0]()
        withFilterSpy.mock.calls[1][0]()
        withFilterSpy.mock.calls[2][0]()
        withFilterSpy.mock.calls[3][0]()
        withFilterSpy.mock.calls[4][0]()
        withFilterSpy.mock.calls[5][0]()
        withFilterSpy.mock.calls[6][0]()
        withFilterSpy.mock.calls[7][0]()
        withFilterSpy.mock.calls[8][0]()
        withFilterSpy.mock.calls[9][0]()
        withFilterSpy.mock.calls[10][0]()

        expect(asyncIteratorSpy.mock.calls).toEqual([
          [[PubSubEvents.DeckAdded]],
          [[PubSubEvents.DeckSet]],
          [[PubSubEvents.GameAdded]],
          [[PubSubEvents.GameReady]],
          [[PubSubEvents.GameSet]],
          [[PubSubEvents.OrderSet]],
          [[PubSubEvents.PassPlayed]],
          [[PubSubEvents.RoundEndedForDeck]],
          [[PubSubEvents.UnitPlayedFromDeck]],
          [[PubSubEvents.UnitPlayedOnGame]],
          [[PubSubEvents.UnitRedrawn]],
        ])
        expect(filterDeckOwnerSpy.mock.calls).toEqual([])
        expect(filterPlayerOnGameSpy.mock.calls).toEqual([])

        const deckAddedPayload: DeckAddedPayload = { deckAdded: TestUtil.getDeck({}) }
        const deckSetPayload: DeckSetPayload = {
          deckSet: {
            deck: TestUtil.getGameDeck({}),
            game: TestUtil.getGame({}),
          },
        }
        const gameAddedPayload: GameAddedPayload = { gameAdded: TestUtil.getGame({}) }
        const gameReadyPayload: GameReadyPayload = { gameReady: TestUtil.getGame({}) }
        const gameSetPayload: GameSetPayload = { gameSet: TestUtil.getGame({}) }
        const orderSetPayload: OrderSetPayload = { orderSet: TestUtil.getGame({}) }
        const passPlayedPayload: PassPlayedPayload = { passPlayed: TestUtil.getGame({}) }
        const roundEndedForDeckPayload: RoundEndedForDeckPayload = {
          roundEndedForDeck: {
            deck: TestUtil.getGameDeck({}),
            game: TestUtil.getGame({}),
          },
        }
        const unitPlayedFromDeckPayload: UnitPlayedFromDeckPayload = {
          unitPlayedFromDeck: {
            deck: TestUtil.getGameDeck({}),
            game: TestUtil.getGame({}),
            unit: TestUtil.getDeckUnit({}),
            handed: [TestUtil.getDeckUnit({})],
          },
        }
        const unitPlayedOnGamePayload: UnitPlayedOnGamePayload = {
          unitPlayedOnGame: {
            game: TestUtil.getGame({}),
            unit: TestUtil.getDeckUnit({}),
            discarded: [TestUtil.getDeckUnit({})],
            undiscarded: [TestUtil.getDeckUnit({})],
            unhanded: [TestUtil.getDeckUnit({})],
          },
        }
        const unitRedrawnPayload: UnitRedrawnPayload = {
          unitRedrawn: {
            from: TestUtil.getDeckUnit({}),
            deck: TestUtil.getGameDeck({}),
            game: TestUtil.getGame({}),
            to: TestUtil.getDeckUnit({}),
          },
        }
        const context: Context = {
          session: {
            user: TestUtil.getDbUser({}),
          },
        }
        withFilterSpy.mock.calls[0][1](deckAddedPayload, undefined, context)
        withFilterSpy.mock.calls[1][1](deckSetPayload, undefined, context)
        withFilterSpy.mock.calls[2][1](gameAddedPayload, undefined, context)
        withFilterSpy.mock.calls[3][1](gameReadyPayload, undefined, context)
        withFilterSpy.mock.calls[4][1](gameSetPayload, undefined, context)
        withFilterSpy.mock.calls[5][1](orderSetPayload, undefined, context)
        withFilterSpy.mock.calls[6][1](passPlayedPayload, undefined, context)
        withFilterSpy.mock.calls[7][1](roundEndedForDeckPayload, undefined, context)
        withFilterSpy.mock.calls[8][1](unitPlayedFromDeckPayload, undefined, context)
        withFilterSpy.mock.calls[9][1](unitPlayedOnGamePayload, undefined, context)
        withFilterSpy.mock.calls[10][1](unitRedrawnPayload, undefined, context)

        expect((result.passPlayed as any).resolve(passPlayedPayload, undefined, context)).toEqual({})
        expect((result.unitPlayedOnGame as any).resolve(unitPlayedOnGamePayload, undefined, context)).toEqual({})

        expect(filterDeckOwnerSpy.mock.calls).toEqual([
          [
            {
              ctx: context,
              payload: deckAddedPayload,
              subscriptionName: 'deckAdded',
            },
          ],
          [
            {
              ctx: context,
              payload: deckSetPayload,
              subscriptionName: 'deckSet',
              nestedDeckPath: 'deck.from',
            },
          ],
          [
            {
              ctx: context,
              payload: roundEndedForDeckPayload,
              subscriptionName: 'roundEndedForDeck',
              nestedDeckPath: 'deck.from',
            },
          ],
          [
            {
              ctx: context,
              payload: unitPlayedFromDeckPayload,
              subscriptionName: 'unitPlayedFromDeck',
              nestedDeckPath: 'deck.from',
            },
          ],
          [
            {
              ctx: context,
              payload: unitRedrawnPayload,
              subscriptionName: 'unitRedrawn',
              nestedDeckPath: 'deck.from',
            },
          ],
        ])
        expect(filterPlayerOnGameSpy.mock.calls).toEqual([
          [
            {
              ctx: context,
              payload: deckSetPayload,
              subscriptionName: 'deckSet',
              nestedGamePath: 'game',
            },
          ],
          [
            {
              ctx: context,
              payload: gameAddedPayload,
              subscriptionName: 'gameAdded',
            },
          ],
          [
            {
              ctx: context,
              payload: gameReadyPayload,
              subscriptionName: 'gameReady',
            },
          ],
          [
            {
              ctx: context,
              payload: gameSetPayload,
              subscriptionName: 'gameSet',
            },
          ],
          [
            {
              ctx: context,
              payload: orderSetPayload,
              subscriptionName: 'orderSet',
            },
          ],
          [
            {
              ctx: context,
              payload: passPlayedPayload,
              subscriptionName: 'passPlayed',
            },
          ],
          [
            {
              ctx: context,
              payload: roundEndedForDeckPayload,
              subscriptionName: 'roundEndedForDeck',
              nestedGamePath: 'game',
            },
          ],
          [
            {
              ctx: context,
              payload: unitPlayedFromDeckPayload,
              subscriptionName: 'unitPlayedFromDeck',
              nestedGamePath: 'game',
            },
          ],
          [
            {
              ctx: context,
              payload: unitPlayedOnGamePayload,
              subscriptionName: 'unitPlayedOnGame',
              nestedGamePath: 'game',
            },
          ],
          [
            {
              ctx: context,
              payload: unitRedrawnPayload,
              subscriptionName: 'unitRedrawn',
              nestedGamePath: 'game',
            },
          ],
        ])
        expect(scopeToUserSpy.mock.calls).toEqual([
          [
            {
              ctx: context,
              payload: passPlayedPayload,
              subscriptionName: 'passPlayed',
            },
          ],
          [
            {
              ctx: context,
              payload: unitPlayedOnGamePayload,
              subscriptionName: 'unitPlayedOnGame',
              nestedDiscardPath: 'discarded',
              nestedUndiscardPath: 'undiscarded',
              nestedUnhandPath: 'unhanded',
            },
          ],
        ])
      } else {
        expect('should not get here').toEqual(undefined)
      }
    })
  })
  describe('filterDeckOwner', () => {
    const subscriptionName = 'test'
    const userId = new ObjectId()
    const deck = TestUtil.getDeck({
      user: TestUtil.getUser({
        id: userId,
      }),
    })
    const payload = {
      [subscriptionName]: {},
    }
    it('throws error if deck not found in payload', () => {
      const message = `Could not find deck in payload for subscription "${subscriptionName}"`
      testFilterDeckOwner({
        subscriptionName,
        payload,
        deck: undefined,
        error: Error(`${message}.`),
        errorCalls: [[`${message}, nestedProperty: "${subscriptionName}", payload: "${JSON.stringify(payload)}"`]],
      })
    })
    it('returns false if no user on context', () => {
      const deck = TestUtil.getDeck({})
      testFilterDeckOwner({
        subscriptionName,
        payload,
        deck,
        expected: false,
        debugCalls: [[`Not publishing ${subscriptionName} for deck "${deck.id}": No user on context.`]],
      })
    })
    it('returns false if user not deck owner', () => {
      const unownedDeck = TestUtil.getDeck({})
      testFilterDeckOwner({
        subscriptionName,
        payload,
        userId,
        deck: unownedDeck,
        expected: false,
        debugCalls: [
          [
            `Not publishing ${subscriptionName} for deck "${unownedDeck.id}": User "${userId}" is not the deck owner "${unownedDeck.user.id}".`,
          ],
        ],
      })
    })
    it('returns true if user is deck owner', () => {
      testFilterDeckOwner({
        subscriptionName,
        payload,
        userId,
        deck,
        expected: true,
        debugCalls: [[`Publishing ${subscriptionName} for deck "${deck.id}" to user "${userId}".`]],
      })
    })
    it('uses correct nestedProperty if nestedDeckPath specified', () => {
      testFilterDeckOwner({
        subscriptionName,
        payload,
        userId,
        deck,
        nestedDeckPath: 'nested',
        expected: true,
        debugCalls: [[`Publishing ${subscriptionName} for deck "${deck.id}" to user "${userId}".`]],
      })
    })
    it('logs to trace if enabled', () => {
      testFilterDeckOwner({
        subscriptionName,
        payload,
        userId,
        deck,
        expected: true,
        debugCalls: [[`Publishing ${subscriptionName} for deck "${deck.id}" to user "${userId}".`]],
        traceEnabled: true,
      })
    })
  })
  describe('filterPlayerOnGame', () => {
    const subscriptionName = 'test'
    const userId = new ObjectId()
    const game = TestUtil.getGame({
      players: [
        TestUtil.getGamePlayer({
          user: TestUtil.getUser({
            id: userId,
          }),
        }),
      ],
    })
    const payload = {
      [subscriptionName]: {},
    }
    it('throws error if game not found in payload', () => {
      const message = `Could not find game in payload for subscription "${subscriptionName}"`
      testFilterPlayerOnGame({
        subscriptionName,
        payload,
        game: undefined,
        error: Error(`${message}.`),
        errorCalls: [[`${message}, nestedProperty: "${subscriptionName}", payload: "${JSON.stringify(payload)}"`]],
      })
    })
    it('returns false if no user on context', () => {
      testFilterPlayerOnGame({
        subscriptionName,
        payload,
        game,
        expected: false,
        debugCalls: [[`Not publishing ${subscriptionName} for game "${game.id}": No user on context.`]],
      })
    })
    it('returns false if user not game player', () => {
      const nonPlayerGame = TestUtil.getGame({})
      testFilterPlayerOnGame({
        subscriptionName,
        payload,
        userId,
        game: nonPlayerGame,
        expected: false,
        debugCalls: [
          [`Not publishing ${subscriptionName} for game "${nonPlayerGame.id}": User "${userId}" not a player on game.`],
        ],
      })
    })
    it('returns true if user game player', () => {
      testFilterPlayerOnGame({
        subscriptionName,
        payload,
        userId,
        game,
        expected: true,
        debugCalls: [[`Publishing ${subscriptionName} for game "${game.id}" to user "${userId}".`]],
      })
    })
    it('uses correct nestedProperty if nestedDeckPath specified', () => {
      testFilterPlayerOnGame({
        subscriptionName,
        payload,
        userId,
        game,
        nestedGamePath: 'nested',
        expected: true,
        debugCalls: [[`Publishing ${subscriptionName} for game "${game.id}" to user "${userId}".`]],
      })
    })
    it('returns true if user game player', () => {
      testFilterPlayerOnGame({
        subscriptionName,
        payload,
        userId,
        game,
        expected: true,
        debugCalls: [[`Publishing ${subscriptionName} for game "${game.id}" to user "${userId}".`]],
        traceEnabled: true,
      })
    })
  })
  describe('scopeToUser', () => {
    it('throws error if no user on context', () => {
      const payload = {
        testSubscriptionName: TestUtil.getGame({}),
      }
      const message = `Could not find user in context for subscription "testSubscriptionName"`
      testScopeToUser({
        ctx: {
          session: {},
        },
        payload,
        subscriptionName: 'testSubscriptionName',
        expected: Error(`${message}.`),
        errorCalls: [[`${message}, payload: "${JSON.stringify(payload)}"`]],
      })
    })
    it('returns masked game if no errors without nestedGamePath', () => {
      const game = TestUtil.getGame({})
      testScopeToUser({
        ctx: {
          session: {
            user: TestUtil.getDbUser({}),
          },
        },
        payload: {
          testSubscriptionName: game,
        },
        subscriptionName: 'testSubscriptionName',
        expected: game,
      })
    })
    it('returns masked game if no errors with nested deck paths if nothing for user', () => {
      const game = TestUtil.getGame({})
      const userId = new ObjectId().toString()
      testScopeToUser({
        ctx: {
          session: {
            user: TestUtil.getDbUser({
              id: userId,
            }),
          },
        },
        payload: {
          testSubscriptionName: {
            game,
            discarded: {
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
            },
            undiscarded: {
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
            },
            unhanded: {
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
            },
          },
        },
        subscriptionName: 'testSubscriptionName',
        nestedDiscardPath: 'discarded',
        nestedUndiscardPath: 'undiscarded',
        nestedUnhandPath: 'unhanded',
        expected: {
          game,
          discarded: [],
          undiscarded: [],
          unhanded: [],
        },
      })
    })
    it('returns masked game if no errors with nested deck paths filtering to user', () => {
      const game = TestUtil.getGame({})
      const userId = new ObjectId().toString()
      const deckUnit1 = TestUtil.getDeckUnit({})
      const deckUnit2 = TestUtil.getDeckUnit({})
      const deckUnit3 = TestUtil.getDeckUnit({})
      testScopeToUser({
        ctx: {
          session: {
            user: TestUtil.getDbUser({
              id: userId,
            }),
          },
        },
        payload: {
          testSubscriptionName: {
            game,
            discarded: {
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
              [userId]: [deckUnit1],
            },
            undiscarded: {
              [userId]: [deckUnit2],
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
            },
            unhanded: {
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
              [userId]: [deckUnit3],
              [new ObjectId().toString()]: [TestUtil.getDeckUnit({})],
            },
          },
        },
        subscriptionName: 'testSubscriptionName',
        nestedDiscardPath: 'discarded',
        nestedUndiscardPath: 'undiscarded',
        nestedUnhandPath: 'unhanded',
        expected: {
          game,
          discarded: [deckUnit1],
          undiscarded: [deckUnit2],
          unhanded: [deckUnit3],
        },
      })
    })
    it('logs to trace if enabled', () => {
      const ctx = {
        session: {
          user: TestUtil.getDbUser({}),
        },
      }
      const payload = {
        testSubscriptionName: {
          game: TestUtil.getGame({}),
        },
      }
      testScopeToUser({
        ctx,
        payload,
        subscriptionName: 'testSubscriptionName',
        expected: {
          game: payload.testSubscriptionName.game,
        },
        traceEnabled: true,
        traceCalls: [
          [`testSubscriptionName scopeToUser payload: "${JSON.stringify(payload)}"`],
          [`testSubscriptionName scopeToUser ctx: "${JSON.stringify(ctx)}"`],
        ],
      })
    })
  })
})

function testFilterDeckOwner({
  userId,
  payload,
  nestedDeckPath,
  subscriptionName,
  deck,
  expected,
  error,
  errorCalls = [],
  debugCalls = [],
  traceEnabled,
}: {
  userId?: ObjectId
  payload: any
  nestedDeckPath?: string
  subscriptionName: string
  deck?: Deck
  expected?: boolean
  error?: Error
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceEnabled?: boolean
}) {
  const ctx: Context = {
    session: {},
  }
  if (userId && ctx.session) {
    ctx.session.user = TestUtil.getDbUser({
      id: userId,
    })
  }

  getNestedPropertySpy.mockReturnValue(deck)

  const errorSpy = jest.spyOn(SubscriptionResolver['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(SubscriptionResolver['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(SubscriptionResolver['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(SubscriptionResolver['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  if (error) {
    expect(() =>
      SubscriptionResolver['filterDeckOwner']({
        ctx,
        nestedDeckPath,
        payload,
        subscriptionName,
      })
    ).toThrow(error)
  } else {
    expect(
      SubscriptionResolver['filterDeckOwner']({
        ctx,
        nestedDeckPath,
        payload,
        subscriptionName,
      })
    ).toEqual(expected)
  }

  expect(getNestedPropertySpy.mock.calls).toEqual([
    [
      {
        obj: payload,
        nestedProperty: `${subscriptionName}${nestedDeckPath ? `.${nestedDeckPath}` : ''}`,
      },
    ],
  ])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`${subscriptionName} filterDeckOwner payload: "${JSON.stringify(payload)}"`],
          [`${subscriptionName} filterDeckOwner ctx: "${JSON.stringify(ctx)}"`],
          [`${subscriptionName} filterDeckOwner subscriptionName: "${subscriptionName}"`],
          [`${subscriptionName} filterDeckOwner nestedDeckPath: "${nestedDeckPath}"`],
        ]
      : []
  )
}

function testFilterPlayerOnGame({
  userId,
  payload,
  nestedGamePath,
  subscriptionName,
  game,
  expected,
  error,
  errorCalls = [],
  debugCalls = [],
  traceEnabled,
}: {
  userId?: ObjectId
  payload: any
  nestedGamePath?: string
  subscriptionName: string
  game?: Game
  expected?: boolean
  error?: Error
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceEnabled?: boolean
}) {
  const ctx: Context = {
    session: {},
  }
  if (userId && ctx.session) {
    ctx.session.user = TestUtil.getDbUser({
      id: userId,
    })
  }

  getNestedPropertySpy.mockReturnValue(game)

  const errorSpy = jest.spyOn(SubscriptionResolver['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(SubscriptionResolver['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(SubscriptionResolver['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(SubscriptionResolver['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  if (error) {
    expect(() =>
      SubscriptionResolver['filterPlayerOnGame']({
        ctx,
        nestedGamePath,
        payload,
        subscriptionName,
      })
    ).toThrow(error)
  } else {
    expect(
      SubscriptionResolver['filterPlayerOnGame']({
        ctx,
        nestedGamePath,
        payload,
        subscriptionName,
      })
    ).toEqual(expected)
  }

  expect(getNestedPropertySpy.mock.calls).toEqual([
    [
      {
        obj: payload,
        nestedProperty: `${subscriptionName}${nestedGamePath ? `.${nestedGamePath}` : ''}`,
      },
    ],
  ])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`${subscriptionName} filterPlayerOnGame payload: "${JSON.stringify(payload)}"`],
          [`${subscriptionName} filterPlayerOnGame ctx: "${JSON.stringify(ctx)}"`],
          [`${subscriptionName} filterPlayerOnGame subscriptionName: "${subscriptionName}"`],
          [`${subscriptionName} filterPlayerOnGame nestedGamePath: "${nestedGamePath}"`],
        ]
      : []
  )
}

function testScopeToUser({
  payload,
  ctx,
  subscriptionName,
  nestedDiscardPath,
  nestedUndiscardPath,
  nestedUnhandPath,
  expected,
  traceEnabled,
  errorCalls = [],
  traceCalls = [],
}: {
  payload: any
  ctx: Context
  subscriptionName: string
  nestedDiscardPath?: string
  nestedUndiscardPath?: string
  nestedUnhandPath?: string
  expected?: any | Error
  traceEnabled?: boolean
  errorCalls?: string[][]
  traceCalls?: string[][]
}) {
  const errorSpy = jest.spyOn(SubscriptionResolver['logger'], 'error').mockImplementation(() => {})
  const traceSpy = jest.spyOn(SubscriptionResolver['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(SubscriptionResolver['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  if (expected instanceof Error) {
    expect(() =>
      SubscriptionResolver['scopeToUser']({
        ctx,
        payload,
        subscriptionName,
        nestedDiscardPath,
        nestedUndiscardPath,
        nestedUnhandPath,
      })
    ).toThrow(expected)
  } else {
    expect(
      SubscriptionResolver['scopeToUser']({
        ctx,
        payload,
        subscriptionName,
        nestedDiscardPath,
        nestedUndiscardPath,
        nestedUnhandPath,
      })
    ).toEqual(expected)
  }
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}
