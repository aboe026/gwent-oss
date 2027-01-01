import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import { GameDbObject, RoundResult } from '@gwent-oss/graphql-schema/database-typings'
import SetTurnForNextRound from '../../src/graphql/resolvers/mutations/play-pass/set-turn-for-next-round.js'
import TestUtil from '../util/test-util.js'

describe('set-turn-for-next-round', () => {
  const userId = new ObjectId()
  const gameId = new ObjectId()
  const logPrefix = `playPass by "${userId}" on game "${gameId}"`
  it('returns last round winner if first player won', () => {
    const game = TestUtil.getDbGame({
      id: gameId,
      round: 1,
      players: [
        TestUtil.getDbGamePlayer({
          user: userId,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Won,
            }),
          ],
        }),
        TestUtil.getDbGamePlayer({
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Lost,
            }),
          ],
        }),
      ],
    })
    testSetTurnForNextRound({
      game,
      logPrefix,
      expected: userId,
      debugCalls: [[`${logPrefix} single user "${userId}" won round "1", setting them as player for round "2"`]],
      traceCalls: [[`${logPrefix} nextRound: "2"`]],
    })
  })
  it('returns last round winner if last player won', () => {
    const game = TestUtil.getDbGame({
      id: gameId,
      round: 1,
      players: [
        TestUtil.getDbGamePlayer({
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Lost,
            }),
          ],
        }),
        TestUtil.getDbGamePlayer({
          user: userId,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Won,
            }),
          ],
        }),
      ],
    })
    testSetTurnForNextRound({
      game,
      logPrefix,
      expected: userId,
      debugCalls: [[`${logPrefix} single user "${userId}" won round "1", setting them as player for round "2"`]],
      traceCalls: [[`${logPrefix} nextRound: "2"`]],
    })
  })
  it('returns first game order player if both drew last round', () => {
    const game = TestUtil.getDbGame({
      id: gameId,
      round: 1,
      players: [
        TestUtil.getDbGamePlayer({
          order: 0,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Drew,
            }),
          ],
        }),
        TestUtil.getDbGamePlayer({
          user: userId,
          order: 1,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Drew,
            }),
          ],
        }),
      ],
    })
    testSetTurnForNextRound({
      game,
      logPrefix,
      expected: userId,
      debugCalls: [
        [
          `${logPrefix} no single user won round "1", setting next player as "${userId}" for round "2" based on game order`,
        ],
      ],
      traceCalls: [[`${logPrefix} nextRound: "2"`]],
    })
  })
  it('returns second game order player if both drew last round', () => {
    const game = TestUtil.getDbGame({
      id: gameId,
      round: 1,
      players: [
        TestUtil.getDbGamePlayer({
          order: 1,
          user: userId,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Drew,
            }),
          ],
        }),
        TestUtil.getDbGamePlayer({
          order: 0,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Drew,
            }),
          ],
        }),
      ],
    })
    testSetTurnForNextRound({
      game,
      logPrefix,
      expected: userId,
      debugCalls: [
        [
          `${logPrefix} no single user won round "1", setting next player as "${userId}" for round "2" based on game order`,
        ],
      ],
      traceCalls: [[`${logPrefix} nextRound: "2"`]],
    })
  })
  it('returns last round winner if first player won', () => {
    const game = TestUtil.getDbGame({
      id: gameId,
      round: 1,
      players: [
        TestUtil.getDbGamePlayer({
          user: userId,
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Won,
            }),
          ],
        }),
        TestUtil.getDbGamePlayer({
          rounds: [
            TestUtil.getDbPlayerRound({
              result: RoundResult.Lost,
            }),
          ],
        }),
      ],
    })
    testSetTurnForNextRound({
      game,
      logPrefix,
      expected: userId,
      debugCalls: [[`${logPrefix} single user "${userId}" won round "1", setting them as player for round "2"`]],
      traceEnabled: true,
      traceCalls: [
        [`${logPrefix} nextRound: "2"`],
        [`${logPrefix} usersByOrder: "${JSON.stringify([game.players[0], game.players[1]])}"`],
        [`${logPrefix} roundWinners: "${JSON.stringify([userId])}"`],
      ],
    })
  })
})

function testSetTurnForNextRound({
  game,
  logPrefix,
  expected,
  debugCalls = [],
  traceEnabled = false,
  traceCalls = [],
}: {
  game: GameDbObject
  logPrefix: string
  expected: ObjectId
  debugCalls?: string[][]
  traceEnabled?: boolean
  traceCalls?: string[][]
}) {
  const debugSpy = jest.spyOn(SetTurnForNextRound['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(SetTurnForNextRound['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(SetTurnForNextRound['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  expect(
    SetTurnForNextRound.setTurnForNextRound({
      game,
      logPrefix,
    })
  ).toEqual(undefined)
  expect(game.turn).toEqual(expected)

  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}
