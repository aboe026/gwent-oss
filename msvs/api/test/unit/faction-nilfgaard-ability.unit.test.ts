import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import { FactionDbObject, FactionKey, GameDbObject, RoundResult } from '@gwent-oss/graphql-schema/database-typings'
import FactionNilfgaardianEmpireAbility from '../../src/graphql/resolvers/mutations/play-pass/faction-nilfgaardian-empire-ability.js'
import FactionStore from '../../src/database/stores/faction-store.js'
import { MoveType } from '@gwent-oss/graphql-schema'
import TestUtil from '../util/test-util.js'
import UpdateHistory from '../../src/graphql/resolvers/mutations/util/update-history.js'

describe('FactionNilfgaardianEmpireAbility', () => {
  const logPrefix = 'log-prefix'
  const round = 1

  it('does not trigger if the round is not a draw', async () => {
    const game = TestUtil.getDbGame({
      round,
      players: [
        TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            from: TestUtil.getDbDeck({ faction: new ObjectId() }),
          }),
          rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Won })],
        }),
        TestUtil.getDbGamePlayer({
          deck: TestUtil.getDbGameDeck({
            from: TestUtil.getDbDeck({ faction: new ObjectId() }),
          }),
          rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Lost })],
        }),
      ],
    })

    await testAttemptAbility({
      game,
      logPrefix,
      expectedResults: [RoundResult.Won, RoundResult.Lost],
      traceEnabled: true,
      traceCalls: [[`${logPrefix} round "${round}" roundDrawers: "[]"`]],
      debugCalls: [
        [
          `${logPrefix} no players in draw for round "${game.round}", so cannot trigger Nilfgaardian Empire faction ability.`,
        ],
      ],
    })
  })

  it('logs round drawers and the faction when trace logging is enabled', async () => {
    const factionId = new ObjectId()
    const firstPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const secondPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: new ObjectId() }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const game = TestUtil.getDbGame({ round, players: [firstPlayer, secondPlayer] })
    const faction = TestUtil.getDbFaction({ id: factionId })

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetResponse: faction,
      traceEnabled: true,
      expectedResults: [RoundResult.Won, RoundResult.Lost],
      expectedFactionPlayers: [firstPlayer.user],
      expectedImpacts: [{ user: secondPlayer.user }],
      debugCalls: [
        [
          `${logPrefix} single player in draw for round "${round}" with Nilfgaardian Empire faction, triggering ability and giving that player win and other players in draw as lost.`,
        ],
      ],
      traceCalls: [
        [`${logPrefix} round "${round}" roundDrawers: "${JSON.stringify([firstPlayer, secondPlayer])}"`],
        [`${logPrefix} round "${round}" nilfgaardianEmpire: "${JSON.stringify(faction)}"`],
      ],
    })
  })

  it('makes the single Nilfgaardian Empire player among the drawers win', async () => {
    const factionId = new ObjectId()
    const firstPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const secondPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: new ObjectId() }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const game = TestUtil.getDbGame({ round, players: [firstPlayer, secondPlayer] })

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetResponse: TestUtil.getDbFaction({ id: factionId }),
      expectedResults: [RoundResult.Won, RoundResult.Lost],
      expectedFactionPlayers: [firstPlayer.user],
      expectedImpacts: [{ user: secondPlayer.user }],
      debugCalls: [
        [
          `${logPrefix} single player in draw for round "${round}" with Nilfgaardian Empire faction, triggering ability and giving that player win and other players in draw as lost.`,
        ],
      ],
    })
  })

  it('does not trigger if only a Nilfgaardian Empire player outside the draw exists', async () => {
    const factionId = new ObjectId()
    const firstPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Lost })],
    })
    const secondPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: new ObjectId() }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const game = TestUtil.getDbGame({ round, players: [firstPlayer, secondPlayer] })

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetResponse: TestUtil.getDbFaction({ id: factionId }),
      expectedResults: [RoundResult.Lost, RoundResult.Drew],
      expectedFactionPlayers: [],
      debugCalls: [
        [
          `${logPrefix} no player in draw for round "${round}" used Nilfgaardian Empire faction, so cannot trigger Nilfgaardian Empire faction ability.`,
        ],
      ],
    })
  })

  it('cancels the draw when multiple Nilfgaardian Empire players are among the drawers', async () => {
    const factionId = new ObjectId()
    const firstPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const secondPlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const game = TestUtil.getDbGame({ round, players: [firstPlayer, secondPlayer] })

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetResponse: TestUtil.getDbFaction({ id: factionId }),
      expectedResults: [RoundResult.Drew, RoundResult.Drew],
      expectedFactionPlayers: [firstPlayer.user, secondPlayer.user],
      debugCalls: [
        [
          `${logPrefix} multiple players in draw for round "${round}" with Nilfgaardian Empire faction, not triggering ability.`,
        ],
        [
          `${logPrefix} multiple players in draw for round "${round}" with Nilfgaardian Empire faction, not triggering ability.`,
        ],
      ],
    })
  })

  it('does not count a Nilfgaardian Empire player outside the draw as a canceller', async () => {
    const factionId = new ObjectId()
    const drawer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const otherDrawer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: new ObjectId() }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const outsidePlayer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: factionId }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Won })],
    })
    const game = TestUtil.getDbGame({ round, players: [drawer, otherDrawer, outsidePlayer] })

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetResponse: TestUtil.getDbFaction({ id: factionId }),
      expectedResults: [RoundResult.Won, RoundResult.Lost, RoundResult.Won],
      expectedFactionPlayers: [drawer.user],
      expectedImpacts: [{ user: otherDrawer.user }],
      debugCalls: [
        [
          `${logPrefix} single player in draw for round "${round}" with Nilfgaardian Empire faction, triggering ability and giving that player win and other players in draw as lost.`,
        ],
      ],
    })
  })

  it('throws when a player among the drawers has no deck', async () => {
    const userId = new ObjectId()
    const drawer = TestUtil.getDbGamePlayer({
      user: userId,
      deck: TestUtil.getDbGameDeck({}),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const game = TestUtil.getDbGame({ round, players: [drawer] })
    const message = `Could not get deck for player "${userId}"`

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetResponse: TestUtil.getDbFaction({}),
      error: Error(`${message}.`),
      errorCalls: [[`${logPrefix} round "${round}" failed: ${message}, "${JSON.stringify(drawer)}"`]],
    })
  })

  it('propagates an error from the faction store', async () => {
    const factionError = Error('Could not find faction')
    const drawer = TestUtil.getDbGamePlayer({
      deck: TestUtil.getDbGameDeck({ from: TestUtil.getDbDeck({ faction: new ObjectId() }) }),
      rounds: [TestUtil.getDbPlayerRound({ result: RoundResult.Drew })],
    })
    const game = TestUtil.getDbGame({ round, players: [drawer] })

    await testAttemptAbility({
      game,
      logPrefix,
      factionGetError: factionError,
      error: factionError,
    })
  })
})

async function testAttemptAbility({
  game,
  logPrefix,
  factionGetResponse,
  factionGetError,
  expectedResults,
  expectedFactionPlayers = [],
  expectedImpacts,
  error,
  errorCalls = [],
  debugCalls = [],
  traceCalls = [],
  traceEnabled,
}: {
  game: GameDbObject
  logPrefix: string
  factionGetResponse?: FactionDbObject
  factionGetError?: Error
  expectedResults?: RoundResult[]
  expectedFactionPlayers?: ObjectId[]
  expectedImpacts?: { user: ObjectId }[]
  error?: Error
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceCalls?: string[][]
  traceEnabled?: boolean
}) {
  const factionSpy = jest.spyOn(FactionStore, 'getByKey')
  if (factionGetResponse) {
    factionSpy.mockResolvedValue(factionGetResponse)
  } else if (factionGetError) {
    factionSpy.mockRejectedValue(factionGetError)
  }

  const created = new Date()
  const dateSpy = jest.spyOn(global, 'Date').mockImplementation(() => created)
  const addMoveSpy = jest.spyOn(UpdateHistory, 'addMoveToPlayer').mockReturnValue()
  const errorSpy = jest.spyOn(FactionNilfgaardianEmpireAbility['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(FactionNilfgaardianEmpireAbility['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(FactionNilfgaardianEmpireAbility['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(FactionNilfgaardianEmpireAbility['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = FactionNilfgaardianEmpireAbility.attemptAbility({ game, logPrefix })
  if (error) {
    await expect(promise).rejects.toThrow(error)
  } else {
    await expect(promise).resolves.toEqual(undefined)
  }

  if (expectedResults) {
    expect(game.players.map((player) => player.rounds[0].result)).toEqual(expectedResults)
  }

  expect(factionSpy.mock.calls).toEqual(
    factionGetResponse || factionGetError
      ? [
          [
            {
              key: FactionKey.NilfgaardianEmpire,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(dateSpy.mock.calls).toEqual(expectedFactionPlayers.map(() => []))
  expect(addMoveSpy.mock.calls).toEqual(
    expectedFactionPlayers.map((playerId) => [
      {
        game,
        logPrefix,
        playerId,
        move: {
          created,
          faction: factionGetResponse?._id,
          type: MoveType.Faction,
          impacts: expectedImpacts || [],
        },
      },
    ])
  )
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}
