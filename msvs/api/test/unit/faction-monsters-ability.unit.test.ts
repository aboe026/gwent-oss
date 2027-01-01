import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import {
  Combat,
  FactionDbObject,
  FactionKey,
  GameDbObject,
  UnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import FactionStore from '../../src/database/stores/faction-store.js'
import { GameUnitType, MoveType } from '@gwent-oss/graphql-schema'
import type getRoundUnits from '../../src/graphql/resolvers/mutations/util/get-round-units.js'
import TestUtil from '../util/test-util.js'
import UpdateHistory from '../../src/graphql/resolvers/mutations/util/update-history.js'

const getRandomItemSpy = jest.fn()
jest.unstable_mockModule('@gwent-oss/utils', () => ({
  getRandomItem: getRandomItemSpy,
}))
const getRoundUnitsSpy = jest.fn<typeof getRoundUnits>()
jest.unstable_mockModule('../../src/graphql/resolvers/mutations/util/get-round-units.js', () => ({
  default: getRoundUnitsSpy,
}))

const { default: FactionMonstersAbility } =
  await import('../../src/graphql/resolvers/mutations/play-pass/faction-monsters-ability.js')

describe('faction-monsters-ability', () => {
  describe('attemptAbility', () => {
    const logPrefix = 'log-prefix'
    it('throws error if no deck for player', async () => {
      const player = TestUtil.getDbGamePlayer({})
      const message = `Could not get deck for player "${player.user}"`
      await testAttemptAbility({
        logPrefix,
        game: TestUtil.getDbGame({
          round: 2,
          players: [player],
        }),
        expected: Error(`${message}.`),
        errorCalls: [[`${logPrefix} failed: ${message}, "${JSON.stringify(player)}"`]],
      })
    })
    it('throws error if cannot get random game unit', async () => {
      const monstersId = new ObjectId()
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      const fieldUnit1 = TestUtil.getDbFieldUnit({
        id: unit1._id,
      })
      const date1 = new Date()
      const date2 = new Date()
      const userId1 = new ObjectId()
      const userId2 = new ObjectId()
      const previousUnit = TestUtil.getDbFieldUnit({})
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId1,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit1],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            user: userId2,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [previousUnit],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
        ],
      })
      const message = `Could not get game unit for random unit "${unit2._id}" from previous game units for player "${userId2}"`
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monstersId,
        expected: Error(`${message}.`),
        dates: [date1, date2],
        getRoundUnitsResponses: [
          [TestUtil.getDbUnit({}), unit1, TestUtil.getDbUnit({})],
          [TestUtil.getDbUnit({}), unit2, TestUtil.getDbUnit({})],
        ],
        getRandomItemResponses: [unit1, unit2],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId1,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
          [
            {
              game,
              playerId: userId2,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId1,
              move: {
                created: date1,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId1,
                    unit: {
                      ...fieldUnit1,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
        ],
        errorCalls: [[`${logPrefix} failed: ${message}, "${JSON.stringify([previousUnit])}"`]],
        debugCalls: [
          [
            `${logPrefix} player "${userId1}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit1._id}" on battlefield for player "${userId1}".`],
          [
            `${logPrefix} player "${userId2}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit2._id}" on battlefield for player "${userId2}".`],
        ],
      })
    })
    it('does not preserve unit if no eligible units avialable', async () => {
      const monstersId = new ObjectId()
      const unit = TestUtil.getDbUnit({})
      const fieldUnit = TestUtil.getDbFieldUnit({
        id: unit._id,
      })
      const date = new Date()
      const userId = new ObjectId()
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monstersId,
        expected: [],
        updatedGame: {
          ...game,
        },
        dates: [date],
        getRoundUnitsResponses: [[]],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId,
              move: {
                created: date,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${userId}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [
            `${logPrefix} player "${userId}" does not have any eligible units to preserve on the battlefield from the previous round`,
          ],
          [
            `${logPrefix} player "${game.players[1].user}" does not have monsters faction "${monstersId}" so not considering for monster faction ability`,
          ],
        ],
      })
    })
    it('preserves unit for first player if close combat', async () => {
      const monstersId = new ObjectId()
      const unit = TestUtil.getDbUnit({})
      const fieldUnit = TestUtil.getDbFieldUnit({
        id: unit._id,
      })
      const date = new Date()
      const userId = new ObjectId()
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monstersId,
        expected: [unit],
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              rounds: [
                game.players[0].rounds[0],
                {
                  ...game.players[0].rounds[1],
                  close: {
                    ...game.players[0].rounds[1].close,
                    units: [fieldUnit],
                  },
                },
              ],
            },
            game.players[1],
          ],
        },
        dates: [date],
        getRoundUnitsResponses: [[TestUtil.getDbUnit({}), unit, TestUtil.getDbUnit({})]],
        getRandomItemResponses: [unit],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId,
              move: {
                created: date,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId,
                    unit: {
                      ...fieldUnit,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${userId}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit._id}" on battlefield for player "${userId}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have monsters faction "${monstersId}" so not considering for monster faction ability`,
          ],
        ],
      })
    })
    it('preserves unit for first player if ranged combat', async () => {
      const monstersId = new ObjectId()
      const unit = TestUtil.getDbUnit({})
      const fieldUnit = TestUtil.getDbFieldUnit({
        id: unit._id,
        row: Combat.Ranged,
      })
      const date = new Date()
      const userId = new ObjectId()
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                ranged: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monstersId,
        expected: [unit],
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              rounds: [
                game.players[0].rounds[0],
                {
                  ...game.players[0].rounds[1],
                  ranged: {
                    ...game.players[0].rounds[1].ranged,
                    units: [fieldUnit],
                  },
                },
              ],
            },
            game.players[1],
          ],
        },
        dates: [date],
        getRoundUnitsResponses: [[TestUtil.getDbUnit({}), unit, TestUtil.getDbUnit({})]],
        getRandomItemResponses: [unit],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId,
              move: {
                created: date,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId,
                    unit: {
                      ...fieldUnit,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${userId}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit._id}" on battlefield for player "${userId}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have monsters faction "${monstersId}" so not considering for monster faction ability`,
          ],
        ],
      })
    })
    it('preserves unit for first player if siege combat', async () => {
      const monstersId = new ObjectId()
      const unit = TestUtil.getDbUnit({})
      const fieldUnit = TestUtil.getDbFieldUnit({
        id: unit._id,
        row: Combat.Siege,
      })
      const date = new Date()
      const userId = new ObjectId()
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                siege: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monstersId,
        expected: [unit],
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              rounds: [
                game.players[0].rounds[0],
                {
                  ...game.players[0].rounds[1],
                  siege: {
                    ...game.players[0].rounds[1].siege,
                    units: [fieldUnit],
                  },
                },
              ],
            },
            game.players[1],
          ],
        },
        dates: [date],
        getRoundUnitsResponses: [[TestUtil.getDbUnit({}), unit, TestUtil.getDbUnit({})]],
        getRandomItemResponses: [unit],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId,
              move: {
                created: date,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId,
                    unit: {
                      ...fieldUnit,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${userId}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit._id}" on battlefield for player "${userId}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have monsters faction "${monstersId}" so not considering for monster faction ability`,
          ],
        ],
      })
    })
    it('preserves unit for multiple players', async () => {
      const monstersId = new ObjectId()
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      const fieldUnit1 = TestUtil.getDbFieldUnit({
        id: unit1._id,
      })
      const fieldUnit2 = TestUtil.getDbFieldUnit({
        id: unit2._id,
      })
      const date1 = new Date()
      const date2 = new Date()
      const userId1 = new ObjectId()
      const userId2 = new ObjectId()
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId1,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit1],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            user: userId2,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monstersId,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit2],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monstersId,
        expected: [unit1, unit2],
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              rounds: [
                game.players[0].rounds[0],
                {
                  ...game.players[0].rounds[1],
                  close: {
                    ...game.players[0].rounds[1].close,
                    units: [fieldUnit1],
                  },
                },
              ],
            },
            {
              ...game.players[1],
              rounds: [
                game.players[1].rounds[0],
                {
                  ...game.players[1].rounds[1],
                  close: {
                    ...game.players[1].rounds[1].close,
                    units: [fieldUnit2],
                  },
                },
              ],
            },
          ],
        },
        dates: [date1, date2],
        getRoundUnitsResponses: [
          [TestUtil.getDbUnit({}), unit1, TestUtil.getDbUnit({})],
          [TestUtil.getDbUnit({}), unit2, TestUtil.getDbUnit({})],
        ],
        getRandomItemResponses: [unit1, unit2],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId1,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
          [
            {
              game,
              playerId: userId2,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId1,
              move: {
                created: date1,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId1,
                    unit: {
                      ...fieldUnit1,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
          [
            {
              game,
              logPrefix,
              playerId: userId2,
              move: {
                created: date2,
                faction: monstersId,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId2,
                    unit: {
                      ...fieldUnit2,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${userId1}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit1._id}" on battlefield for player "${userId1}".`],
          [
            `${logPrefix} player "${userId2}" has monsters faction "${monstersId}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit2._id}" on battlefield for player "${userId2}".`],
        ],
      })
    })
    it('logs to trace if enabled', async () => {
      const monsters = TestUtil.getDbFaction({})
      const unit = TestUtil.getDbUnit({})
      const fieldUnit = TestUtil.getDbFieldUnit({
        id: unit._id,
      })
      const date = new Date()
      const userId = new ObjectId()
      const randomUnits = [TestUtil.getDbUnit({}), unit, TestUtil.getDbUnit({})]
      const game = TestUtil.getDbGame({
        round: 2,
        players: [
          TestUtil.getDbGamePlayer({
            user: userId,
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: monsters._id,
              }),
            }),
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit],
                }),
              }),
              TestUtil.getDbPlayerRound({}),
            ],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        monsters: monsters,
        expected: [unit],
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              rounds: [
                game.players[0].rounds[0],
                {
                  ...game.players[0].rounds[1],
                  close: {
                    ...game.players[0].rounds[1].close,
                    units: [fieldUnit],
                  },
                },
              ],
            },
            game.players[1],
          ],
        },
        dates: [date],
        getRoundUnitsResponses: [randomUnits],
        getRandomItemResponses: [unit],
        getRoundUnitsCalls: [
          [
            {
              game,
              playerId: userId,
              round: 0,
              heroes: false,
              specials: false,
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: userId,
              move: {
                created: date,
                faction: monsters._id,
                type: MoveType.Faction,
                impacts: [
                  {
                    user: userId,
                    unit: {
                      ...fieldUnit,
                      type: GameUnitType.Field,
                    },
                  },
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${userId}" has monsters faction "${monsters._id}", checking if any units from previous round to carry over to new round`,
          ],
          [`${logPrefix} preserving unit "${unit._id}" on battlefield for player "${userId}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have monsters faction "${monsters._id}" so not considering for monster faction ability`,
          ],
        ],
        traceEnabled: true,
        traceCalls: [
          [`${logPrefix} monsters: "${JSON.stringify(monsters)}"`],
          [`${logPrefix} player "${userId}" deck: "${JSON.stringify(game.players[0].deck.from)}"`],
          [`${logPrefix} player "${userId}" previousRoundUnits: "${JSON.stringify(randomUnits)}"`],
          [`${logPrefix} player "${userId}" randomUnit: "${JSON.stringify(unit)}"`],
          [`${logPrefix} player "${userId}" previousFieldUnits: "${JSON.stringify([fieldUnit])}"`],
          [`${logPrefix} player "${userId}" randomGameUnit: "${JSON.stringify(fieldUnit)}"`],
          [`${logPrefix} player "${game.players[1].user}" deck: "${JSON.stringify(game.players[1].deck.from)}"`],
        ],
      })
    })
  })
})

async function testAttemptAbility({
  game,
  logPrefix,
  monsters = new ObjectId(),
  dates,
  getRoundUnitsResponses,
  getRandomItemResponses,
  expected,
  updatedGame,
  getRoundUnitsCalls = [],
  updateHistoryCalls = [],
  errorCalls = [],
  debugCalls = [],
  traceCalls = [],
  traceEnabled = false,
}: {
  game: GameDbObject
  logPrefix: string
  monsters?: ObjectId | FactionDbObject
  dates?: Date[]
  getRoundUnitsResponses?: UnitDbObject[][]
  getRandomItemResponses?: UnitDbObject[]
  updateHistoryCalls?: any[][]
  expected: UnitDbObject[] | Error
  updatedGame?: GameDbObject
  getRoundUnitsCalls?: any[][]
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceCalls?: string[][]
  traceEnabled?: boolean
}) {
  const monstersFaction = ObjectId.isValid(monsters as any)
    ? TestUtil.getDbFaction({
        id: monsters as ObjectId,
      })
    : (monsters as FactionDbObject)
  const factionGetSpy = jest.spyOn(FactionStore, 'getByKey').mockResolvedValue(monstersFaction)
  if (getRoundUnitsResponses) {
    for (const getRoundUnitsResponse of getRoundUnitsResponses) {
      getRoundUnitsSpy.mockResolvedValueOnce(getRoundUnitsResponse)
    }
  }
  if (getRandomItemResponses) {
    for (const getRandomItemResponse of getRandomItemResponses) {
      getRandomItemSpy.mockReturnValueOnce(getRandomItemResponse)
    }
  }
  const updateHistorySpy = jest.spyOn(UpdateHistory, 'addMoveToPlayer').mockReturnValue()
  const dateSpy = jest.spyOn(global, 'Date')
  if (dates) {
    for (const date of dates) {
      dateSpy.mockImplementationOnce(() => date)
    }
  }
  const errorSpy = jest.spyOn(FactionMonstersAbility['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(FactionMonstersAbility['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(FactionMonstersAbility['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(FactionMonstersAbility['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = FactionMonstersAbility.attemptAbility({
    game,
    logPrefix,
  })
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(game).toEqual(updatedGame || game)
  expect(factionGetSpy.mock.calls).toEqual([
    [
      {
        key: FactionKey.Monsters,
        logPrefix,
      },
    ],
  ])
  expect(getRoundUnitsSpy.mock.calls).toEqual(getRoundUnitsCalls)
  const getRandomItemCalls = []
  if (getRoundUnitsResponses) {
    for (const getRoundUnitsResponse of getRoundUnitsResponses) {
      if (getRoundUnitsResponse.length > 0) {
        getRandomItemCalls.push([
          {
            items: getRoundUnitsResponse,
          },
        ])
      }
    }
  }
  expect(getRandomItemSpy.mock.calls).toEqual(getRandomItemCalls)
  expect(updateHistorySpy.mock.calls).toEqual(updateHistoryCalls)
  expect(dateSpy.mock.calls).toEqual(dates ? dates.map(() => []) : [])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}
