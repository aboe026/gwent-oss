import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import CalculateGameEffectiveStrengths, {
  StrengthImpacts,
} from '../../src/graphql/resolvers/mutations/util/calculate-game-effective-strengths.js'
import DiscardRoundUnits from '../../src/graphql/resolvers/mutations/play-pass/discard-round-units.js'
import EffectAvenger from '../../src/graphql/resolvers/mutations/play-unit/effect-avenger.js'
import FactionMonstersAbility from '../../src/graphql/resolvers/mutations/play-pass/faction-monsters-ability.js'
import FactionNilfgaardianEmpireAbility from '../../src/graphql/resolvers/mutations/play-pass/faction-nilfgaardian-empire-ability.js'
import FactionNorthernRealmsAbility from '../../src/graphql/resolvers/mutations/play-pass/faction-northern-realms-ability.js'
import FactionSkelligeAbility from '../../src/graphql/resolvers/mutations/play-pass/faction-skellige-ability.js'
import GameStore from '../../src/database/stores/game-store.js'
import { GameUnitOrigin, MoveReasonType, UnitDbObject } from '@gwent-oss/graphql-schema/database-typings'
import { ImpactsByUnitId } from '../../src/graphql/resolvers/resolver-util.js'
import IsGameOver from '../../src/graphql/resolvers/mutations/play-pass/is-game-over.js'
import IsRoundOver from '../../src/graphql/resolvers/mutations/play-pass/is-round-over.js'
import { GameUnitType, MoveType } from '@gwent-oss/graphql-schema'
import getRoundUnits from '../../src/graphql/resolvers/mutations/util/get-round-units.js'
import getUnitEffects from '../../src/graphql/resolvers/mutations/util/get-unit-effects.js'
import SetGameVictors from '../../src/graphql/resolvers/mutations/play-pass/set-game-victors.js'
import SetNextTurnForCurrentRound from '../../src/graphql/resolvers/mutations/util/set-next-turn-for-current-round.js'
import SetRoundResults from '../../src/graphql/resolvers/mutations/play-pass/set-round-results.js'
import SetTurnForNextRound from '../../src/graphql/resolvers/mutations/play-pass/set-turn-for-next-round.js'
import TestUtil from '../util/test-util.js'
import UpdateHistory from '../../src/graphql/resolvers/mutations/util/update-history.js'

const passCurrentPlayerSpy = jest.fn()
jest.unstable_mockModule('../../src/graphql/resolvers/mutations/play-pass/pass-current-player.js', () => ({
  default: passCurrentPlayerSpy,
}))
const initializeNewRoundSpy = jest.fn()
jest.unstable_mockModule('../../src/graphql/resolvers/mutations/util/initialize-new-round.js', () => ({
  default: initializeNewRoundSpy,
}))
const setGameScoresSpy = jest.fn()
jest.unstable_mockModule('../../src/graphql/resolvers/mutations/util/set-game-scores.js', () => ({
  default: setGameScoresSpy,
}))
const getUnitEffectsSpy = jest.fn<typeof getUnitEffects>()
jest.unstable_mockModule('../../src/graphql/resolvers/mutations/util/get-unit-effects.js', () => ({
  default: getUnitEffectsSpy,
}))
const getRoundUnitsSpy = jest.fn<typeof getRoundUnits>()
jest.unstable_mockModule('../../src/graphql/resolvers/mutations/util/get-round-units.js', () => ({
  default: getRoundUnitsSpy,
}))

const { default: PlayPassImplementation } =
  await import('../../src/graphql/resolvers/mutations/play-pass/play-pass-implementation.js')

describe('play-pass-implementation', () => {
  describe('playPassImplementation', () => {
    const logPrefix = 'log-prefix'
    it('throws error if updated game empty', async () => {
      const message = 'Could not play pass in probable race condition collision.'
      await testPlayPassImplementation({
        logPrefix,
        updatedGameEmpty: true,
        error: Error(message),
        errorCalls: [[`${logPrefix} failed: ${message}`]],
      })
    })
    it('returns objects if no error and round not over', async () => {
      await testPlayPassImplementation({
        logPrefix,
      })
    })
    it('returns objects if no error and round over but game not over and no new unit responses', async () => {
      await testPlayPassImplementation({
        logPrefix,
        roundOver: true,
        monstersAbilityResponse: [],
        skelligeAbilityResponse: [],
        summonAvengersResponse: [],
      })
    })
    it('returns objects if no error and round over but game not over and single monster ability response', async () => {
      await testPlayPassImplementation({
        logPrefix,
        roundOver: true,
        monstersAbilityResponse: [TestUtil.getDbUnit({})],
        skelligeAbilityResponse: [],
        summonAvengersResponse: [],
      })
    })
    it('returns objects if no error and round over but game not over and single skellige ability response', async () => {
      await testPlayPassImplementation({
        logPrefix,
        roundOver: true,
        monstersAbilityResponse: [],
        skelligeAbilityResponse: [TestUtil.getDbUnit({})],
        summonAvengersResponse: [],
      })
    })
    it('returns objects if no error and round over but game not over and single summon avenger response', async () => {
      await testPlayPassImplementation({
        logPrefix,
        roundOver: true,
        monstersAbilityResponse: [],
        skelligeAbilityResponse: [],
        summonAvengersResponse: [TestUtil.getDbUnit({})],
      })
    })
    it('returns objects if no error and round over but game not over and monster ability and skellige ability and summon avenger response', async () => {
      await testPlayPassImplementation({
        logPrefix,
        roundOver: true,
        monstersAbilityResponse: [TestUtil.getDbUnit({})],
        skelligeAbilityResponse: [TestUtil.getDbUnit({})],
        summonAvengersResponse: [TestUtil.getDbUnit({})],
      })
    })
    it('returns objects if no error and round and game over', async () => {
      await testPlayPassImplementation({
        logPrefix,
        roundOver: true,
        gameOver: true,
      })
    })
  })
  describe('summonAvengers', () => {
    it('does not call newUnitIndirect if avengers is empty object', async () => {
      testSummonAvengers({
        avengers: {},
        expected: [],
      })
    })
    it('calls to newUnitIndirect once if avengers is single object with single avengee', async () => {
      const unit = TestUtil.getDbUnit({})
      testSummonAvengers({
        avengers: {
          [new ObjectId().toString()]: [
            {
              user: new ObjectId(),
              unit: TestUtil.getDbGameUnit({
                id: unit._id,
              }),
            },
          ],
        },
        expected: [unit],
      })
    })
    it('calls to newUnitIndirect once if avengers is multiple objects with single avengee', async () => {
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      testSummonAvengers({
        avengers: {
          [new ObjectId().toString()]: [
            {
              user: new ObjectId(),
              unit: TestUtil.getDbGameUnit({
                id: unit1._id,
              }),
            },
          ],
          [new ObjectId().toString()]: [
            {
              user: new ObjectId(),
              unit: TestUtil.getDbGameUnit({
                id: unit2._id,
              }),
            },
          ],
        },
        expected: [unit1, unit2],
      })
    })
  })
})

async function testPlayPassImplementation({
  logPrefix = 'log-prefix',
  roundOver = false,
  gameOver = false,
  updatedGameEmpty,
  monstersAbilityResponse,
  skelligeAbilityResponse,
  summonAvengersResponse,
  error,
  errorCalls = [],
}: {
  logPrefix?: string
  roundOver?: boolean
  gameOver?: boolean
  updatedGameEmpty?: boolean
  monstersAbilityResponse?: UnitDbObject[]
  skelligeAbilityResponse?: UnitDbObject[]
  summonAvengersResponse?: UnitDbObject[]
  error?: Error
  errorCalls?: string[][]
}) {
  const game = TestUtil.getDbGame({})
  const userId = new ObjectId()
  const unitEffects = [TestUtil.getDbEffect({})]
  const nextPlayerId = game.players[1].user
  const updatedGame = updatedGameEmpty
    ? undefined
    : {
        ...game,
        turn: nextPlayerId,
        updated: new Date(game.updated.getTime() + 1),
      }
  const passingDate = new Date()
  const dateSpy = jest.spyOn(global, 'Date').mockImplementation(() => passingDate)
  const addMoveToPlayerSpy = jest.spyOn(UpdateHistory, 'addMoveToPlayer').mockReturnValue()
  const isRoundOverSpy = jest.spyOn(IsRoundOver, 'isRoundOver').mockReturnValue(roundOver)
  const setRoundResultsSpy = jest.spyOn(SetRoundResults, 'setRoundResults').mockReturnValue()
  const nilfgaardianEmpireAbilitySpy = jest
    .spyOn(FactionNilfgaardianEmpireAbility, 'attemptAbility')
    .mockResolvedValue()
  const discardRoundUnitsSpy = jest.spyOn(DiscardRoundUnits, 'discardRoundUnits').mockReturnValue()
  const isGameOverSpy = jest.spyOn(IsGameOver, 'isGameOver').mockReturnValue(gameOver)
  const setGameVictorsSpy = jest.spyOn(SetGameVictors, 'setGameVictors').mockReturnValue()
  const setTurnForNextRoundSpy = jest.spyOn(SetTurnForNextRound, 'setTurnForNextRound').mockReturnValue()
  const monstersAbilitySpy = jest.spyOn(FactionMonstersAbility, 'attemptAbility')
  if (monstersAbilityResponse) {
    monstersAbilitySpy.mockResolvedValue(monstersAbilityResponse)
  }
  const skelligeAbilitySpy = jest.spyOn(FactionSkelligeAbility, 'attemptAbility')
  if (skelligeAbilityResponse) {
    skelligeAbilitySpy.mockResolvedValue(skelligeAbilityResponse)
  }
  const northernRealmsAbilitySpy = jest.spyOn(FactionNorthernRealmsAbility, 'attemptAbility').mockResolvedValue()
  const summonAvengersSpy = jest.spyOn(PlayPassImplementation as any, 'summonAvengers')
  if (summonAvengersResponse) {
    summonAvengersSpy.mockResolvedValue(summonAvengersResponse)
  }
  const calculateEffectiveStrengthsSpy = jest
    .spyOn(CalculateGameEffectiveStrengths, 'calculateEffectiveStrengths')
    .mockReturnValue(undefined as unknown as StrengthImpacts)
  getUnitEffectsSpy.mockResolvedValue(unitEffects)
  const setNextTurnForCurrentRoundSpy = jest
    .spyOn(SetNextTurnForCurrentRound, 'setNextTurnForCurrentRound')
    .mockReturnValue()
  const gameStoreSaveSpy = jest.spyOn(GameStore, 'save').mockResolvedValue(updatedGame)
  const errorSpy = jest.spyOn(PlayPassImplementation['logger'], 'error').mockImplementation(() => {})

  const promise = PlayPassImplementation.playPassImplementation({
    game,
    logPrefix,
    userId,
  })
  if (error) {
    await expect(promise).rejects.toThrow(error)
  } else {
    await expect(promise).resolves.toEqual({
      game: updatedGame,
      roundOver,
    })
  }

  expect(passCurrentPlayerSpy.mock.calls).toEqual([[game]])
  expect(dateSpy.mock.calls).toEqual([[]])
  expect(addMoveToPlayerSpy.mock.calls).toEqual([
    [
      {
        game,
        move: {
          created: passingDate,
          type: MoveType.Pass,
        },
        logPrefix,
        playerId: userId,
      },
    ],
  ])
  expect(isRoundOverSpy.mock.calls).toEqual([
    [
      {
        game,
        logPrefix,
      },
    ],
  ])
  expect(setRoundResultsSpy.mock.calls).toEqual(
    roundOver
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(nilfgaardianEmpireAbilitySpy.mock.calls).toEqual(
    roundOver
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(discardRoundUnitsSpy.mock.calls).toEqual(roundOver ? [[game]] : [])
  expect(isGameOverSpy.mock.calls).toEqual(
    roundOver
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(setGameVictorsSpy.mock.calls).toEqual(
    gameOver
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(setTurnForNextRoundSpy.mock.calls).toEqual(
    roundOver && !gameOver
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(initializeNewRoundSpy.mock.calls).toEqual(
    roundOver && !gameOver
      ? [
          [
            {
              game,
            },
          ],
        ]
      : []
  )
  expect(monstersAbilitySpy.mock.calls).toEqual(
    monstersAbilityResponse
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(skelligeAbilitySpy.mock.calls).toEqual(
    skelligeAbilityResponse
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(northernRealmsAbilitySpy.mock.calls).toEqual(
    roundOver && !gameOver
      ? [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(summonAvengersSpy.mock.calls).toEqual(
    summonAvengersResponse
      ? [
          [
            {
              game,
              logPrefix,
              passingPlayerId: userId,
            },
          ],
        ]
      : []
  )
  const newUnits = [
    ...(monstersAbilityResponse || []),
    ...(skelligeAbilityResponse || []),
    ...(summonAvengersResponse || []),
  ]
  expect(calculateEffectiveStrengthsSpy.mock.calls).toEqual(
    newUnits.length > 0
      ? [
          [
            {
              game,
              units: newUnits,
              effects: unitEffects,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(setGameScoresSpy.mock.calls).toEqual(newUnits.length > 0 ? [[game]] : [])
  expect(getUnitEffectsSpy.mock.calls).toEqual(
    newUnits.length > 0
      ? [
          [
            {
              units: newUnits,
            },
          ],
        ]
      : []
  )
  expect(setNextTurnForCurrentRoundSpy.mock.calls).toEqual(
    roundOver
      ? []
      : [
          [
            {
              game,
              logPrefix,
            },
          ],
        ]
  )
  expect(gameStoreSaveSpy.mock.calls).toEqual([[game]])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
}

async function testSummonAvengers({ avengers, expected }: { avengers?: ImpactsByUnitId; expected: UnitDbObject[] }) {
  const passingPlayerId = new ObjectId()
  const game = TestUtil.getDbGame({
    players: [
      TestUtil.getDbGamePlayer({
        user: passingPlayerId,
        rounds: [
          TestUtil.getDbPlayerRound({
            close: TestUtil.getDbPlayerCombatRow({
              units: [TestUtil.getDbFieldUnit({})],
            }),
          }),
        ],
      }),
      TestUtil.getDbGamePlayer({
        rounds: [
          TestUtil.getDbPlayerRound({
            ranged: TestUtil.getDbPlayerCombatRow({
              units: [TestUtil.getDbFieldUnit({})],
            }),
          }),
        ],
      }),
    ],
    round: 2,
  })
  const logPrefix = 'log-prefix'
  const previousRoundUnits = [TestUtil.getDbUnit({})]
  const unitEffects = [TestUtil.getDbEffect({})]
  getRoundUnitsSpy.mockResolvedValue(previousRoundUnits)
  getUnitEffectsSpy.mockResolvedValue(unitEffects)
  const avengeRemovedUnitsSpy = jest.spyOn(EffectAvenger, 'avengeRemovedUnits')
  if (avengers) {
    avengeRemovedUnitsSpy.mockResolvedValue({
      avengedUnits: expected,
      impacts: avengers,
      undiscarded: {},
      unhanded: {},
    })
  }
  const newUnitIndirectSpy = jest.spyOn(UpdateHistory, 'newUnitIndirect').mockReturnValue()
  const created = new Date()
  const dateSpy = jest.spyOn(global, 'Date').mockImplementation(() => created)

  await expect(
    PlayPassImplementation['summonAvengers']({
      game,
      logPrefix,
      passingPlayerId,
    })
  ).resolves.toEqual(expected)

  expect(getRoundUnitsSpy.mock.calls).toEqual([
    [
      {
        game,
        round: game.round - 2,
      },
    ],
  ])
  expect(getUnitEffectsSpy.mock.calls).toEqual([
    [
      {
        units: previousRoundUnits,
      },
    ],
  ])
  expect(avengeRemovedUnitsSpy.mock.calls).toEqual([
    [
      {
        battlefieldUnits: previousRoundUnits,
        effects: unitEffects,
        game,
        logPrefix,
        removedGameUnits: game.players
          .map((player) => {
            const round = player.rounds[game.round - 2]
            return [...round.close.units, ...round.ranged.units, ...round.siege.units].map((unit) => {
              return {
                unit: {
                  ...unit,
                  type: GameUnitType.Field,
                },
                user: player.user,
              }
            })
          })
          .flat(),
      },
    ],
  ])
  const newUnitIndirectCalls = []
  if (avengers) {
    for (const avengerUnitId of Object.keys(avengers)) {
      const avengees = avengers[avengerUnitId]
      for (const avengee of avengees) {
        newUnitIndirectCalls.push([
          {
            created,
            game,
            logPrefix,
            avengers: {
              [avengerUnitId]: [avengee],
            },
            origin: GameUnitOrigin.Nondeck,
            playerId: avengee.user.toString(),
            turnUserId: passingPlayerId,
            reason: {
              type: MoveReasonType.Summon,
              unit: avengee.unit,
            },
            unitId: avengerUnitId,
            targetId: avengee.user,
          },
        ])
      }
    }
  }
  expect(newUnitIndirectSpy.mock.calls).toEqual(newUnitIndirectCalls)
  expect(dateSpy.mock.calls).toEqual([[]])
}
