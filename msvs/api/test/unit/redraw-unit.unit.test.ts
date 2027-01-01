import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import deepClone from '../util/deep-clone.js'
import { DeckUnitDbObject, GameDbObject, RedrawDbObject } from '@gwent-oss/graphql-schema/database-typings'
import TestUtil from '../util/test-util.js'

const getRandomSubsetSpy = jest.fn()
jest.unstable_mockModule('@gwent-oss/utils', () => ({
  getRandomSubset: getRandomSubsetSpy,
}))

const { default: RedrawUnit } = await import('../../src/graphql/resolvers/mutations/redraw/redraw-unit.js')

describe('redraw-unit', () => {
  describe('redrawUnit', () => {
    const logPrefix = 'unit-test-log-prefix'
    it('throws error if player not found', () => {
      const self = TestUtil.getDbGamePlayer({})
      const invalidUser = new ObjectId()
      const game = TestUtil.getDbGame({
        players: [self, TestUtil.getDbGamePlayer({})],
      })
      const message = `Could not find player "${invalidUser}" on game "${game._id}" to redraw unit "${game.round}" for.`

      testRedrawUnit({
        game,
        logPrefix,
        unitId: new ObjectId().toString(),
        userId: invalidUser,
        expected: Error(message),
        errorCalls: [[`${logPrefix} failed: ${message}`]],
      })
    })
    describe('first player', () => {
      it('throws error if unit not in hand', () => {
        const self = TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            hand: [TestUtil.getDbDeckUnit({})],
          }),
        })
        const game = TestUtil.getDbGame({
          players: [self, TestUtil.getDbGamePlayer({})],
        })
        const message = 'Unit not in hand.'

        testRedrawUnit({
          game,
          logPrefix,
          userId: self.user,
          unitId: new ObjectId().toString(),
          expected: Error(message),
          warnCalls: [[`${logPrefix} failed: ${message}`]],
        })
      })
      it('replaces unit from hand with random unit in undrawn, adding transaction to deck redraws', () => {
        const unitId = new ObjectId()
        const previousRedraw = TestUtil.getDbDeckUnit({})
        const from = TestUtil.getDbDeckUnit({
          id: unitId,
        })
        const to = TestUtil.getDbDeckUnit({})
        const self = TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            hand: [from],
            undrawn: [to],
            redraws: [
              {
                from: previousRedraw,
                to: TestUtil.getDbDeckUnit({}),
              },
            ],
          }),
        })
        const game = TestUtil.getDbGame({
          players: [self, TestUtil.getDbGamePlayer({})],
        })

        testRedrawUnit({
          game,
          logPrefix,
          unitId: unitId.toString(),
          userId: self.user,
          getRandomSubsetResponse: [to],
          redrawPool: [to],
          expected: {
            from: deepClone(from),
            to: deepClone(to),
          },
          expectedHand: [deepClone(to)],
          expectedUndrawn: [deepClone(from)],
        })
      })
      it('logs to trace if enabled', () => {
        const unitId = new ObjectId()
        const previousRedraw = TestUtil.getDbDeckUnit({})
        const from = TestUtil.getDbDeckUnit({
          id: unitId,
        })
        const to = TestUtil.getDbDeckUnit({})
        const self = TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            hand: [from],
            undrawn: [to],
            redraws: [
              {
                from: previousRedraw,
                to: TestUtil.getDbDeckUnit({}),
              },
            ],
          }),
        })
        const game = TestUtil.getDbGame({
          players: [self, TestUtil.getDbGamePlayer({})],
        })
        const redrawPool = [deepClone(to)]

        testRedrawUnit({
          game,
          logPrefix,
          unitId: unitId.toString(),
          userId: self.user,
          getRandomSubsetResponse: [deepClone(to)],
          redrawPool,
          expected: {
            from: deepClone(from),
            to: deepClone(to),
          },
          expectedHand: [deepClone(to)],
          expectedUndrawn: [deepClone(from)],
          traceEnabled: true,
          traceCalls: [
            [`${logPrefix} redrawFrom: "${JSON.stringify(deepClone(from))}"`],
            [`${logPrefix} redrawPool: "${JSON.stringify(redrawPool)}"`],
            [`${logPrefix} redrawTo: "${JSON.stringify(deepClone(to))}"`],
          ],
        })
      })
    })
    describe('second player', () => {
      it('throws error if unit not in hand', () => {
        const self = TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            hand: [TestUtil.getDbDeckUnit({})],
          }),
        })
        const game = TestUtil.getDbGame({
          players: [TestUtil.getDbGamePlayer({}), self],
        })
        const message = 'Unit not in hand.'

        testRedrawUnit({
          game,
          logPrefix,
          userId: self.user,
          unitId: new ObjectId().toString(),
          expected: Error(message),
          warnCalls: [[`${logPrefix} failed: ${message}`]],
        })
      })
      it('replaces unit from hand with random unit in undrawn, adding transaction to deck redraws', () => {
        const unitId = new ObjectId()
        const previousRedraw = TestUtil.getDbDeckUnit({})
        const from = TestUtil.getDbDeckUnit({
          id: unitId,
        })
        const to = TestUtil.getDbDeckUnit({})
        const self = TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            hand: [from],
            undrawn: [to],
            redraws: [
              {
                from: previousRedraw,
                to: TestUtil.getDbDeckUnit({}),
              },
            ],
          }),
        })
        const game = TestUtil.getDbGame({
          players: [TestUtil.getDbGamePlayer({}), self],
        })

        testRedrawUnit({
          game,
          logPrefix,
          unitId: unitId.toString(),
          userId: self.user,
          getRandomSubsetResponse: [to],
          redrawPool: [to],
          expected: {
            from: deepClone(from),
            to: deepClone(to),
          },
          expectedHand: [deepClone(to)],
          expectedUndrawn: [deepClone(from)],
        })
      })
      it('logs to trace if enabled', () => {
        const unitId = new ObjectId()
        const previousRedraw = TestUtil.getDbDeckUnit({})
        const from = TestUtil.getDbDeckUnit({
          id: unitId,
        })
        const to = TestUtil.getDbDeckUnit({})
        const self = TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            hand: [from],
            undrawn: [to],
            redraws: [
              {
                from: previousRedraw,
                to: TestUtil.getDbDeckUnit({}),
              },
            ],
          }),
        })
        const game = TestUtil.getDbGame({
          players: [TestUtil.getDbGamePlayer({}), self],
        })
        const redrawPool = [deepClone(to)]

        testRedrawUnit({
          game,
          logPrefix,
          unitId: unitId.toString(),
          userId: self.user,
          getRandomSubsetResponse: [deepClone(to)],
          redrawPool,
          expected: {
            from: deepClone(from),
            to: deepClone(to),
          },
          expectedHand: [deepClone(to)],
          expectedUndrawn: [deepClone(from)],
          traceEnabled: true,
          traceCalls: [
            [`${logPrefix} redrawFrom: "${JSON.stringify(deepClone(from))}"`],
            [`${logPrefix} redrawPool: "${JSON.stringify(redrawPool)}"`],
            [`${logPrefix} redrawTo: "${JSON.stringify(deepClone(to))}"`],
          ],
        })
      })
    })
  })
})

function testRedrawUnit({
  game,
  logPrefix,
  unitId,
  userId,
  getRandomSubsetResponse,
  redrawPool,
  expectedHand,
  expectedUndrawn,
  expected,
  errorCalls = [],
  warnCalls = [],
  traceCalls = [],
  traceEnabled,
}: {
  game: GameDbObject
  logPrefix: string
  unitId: string
  userId: ObjectId
  getRandomSubsetResponse?: DeckUnitDbObject[]
  redrawPool?: DeckUnitDbObject[]
  expectedUndrawn?: DeckUnitDbObject[]
  expectedHand?: DeckUnitDbObject[]
  expected: Error | RedrawDbObject
  errorCalls?: string[][]
  warnCalls?: string[][]
  traceCalls?: string[][]
  traceEnabled?: boolean
}) {
  if (getRandomSubsetResponse) {
    getRandomSubsetSpy.mockReturnValue(getRandomSubsetResponse)
  }
  const errorSpy = jest.spyOn(RedrawUnit['logger'], 'error').mockImplementation(() => {})
  const warnSpy = jest.spyOn(RedrawUnit['logger'], 'warn').mockImplementation(() => {})
  const traceSpy = jest.spyOn(RedrawUnit['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(RedrawUnit['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))
  const origGame = deepClone(game)

  if (expected instanceof Error) {
    expect(() => {
      RedrawUnit.redrawUnit({
        game,
        logPrefix,
        unitId,
        userId,
      })
    }).toThrow(expected)
  } else {
    expect(
      RedrawUnit.redrawUnit({
        game,
        logPrefix,
        unitId,
        userId,
      })
    ).toEqual(expected)
  }

  const selfIndex = origGame.players.findIndex((player) => player.user.toString() === userId.toString())
  const updatedSelf =
    selfIndex >= 0
      ? {
          ...origGame.players[selfIndex],
          deck: {
            ...origGame.players[selfIndex].deck,
            undrawn: expectedUndrawn,
            hand: expectedHand,
            redraws: [...origGame.players[selfIndex].deck.redraws, expected],
          },
        }
      : origGame.players[0]
  expect(game).toEqual(
    expected instanceof Error
      ? origGame
      : {
          ...origGame,
          players: [
            selfIndex === 0 ? updatedSelf : origGame.players[0],
            selfIndex === 1 ? updatedSelf : origGame.players[1],
          ],
        }
  )
  expect(getRandomSubsetSpy.mock.calls).toEqual(
    expected instanceof Error
      ? []
      : [
          [
            {
              items: redrawPool,
              size: 1,
            },
          ],
        ]
  )
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(warnSpy.mock.calls).toEqual(warnCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}
