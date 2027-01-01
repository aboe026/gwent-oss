import { jest } from '@jest/globals'

import {
  Combat,
  FactionDbObject,
  FactionKey,
  GameDbObject,
  RoundResult,
  UnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import deepClone from '../util/deep-clone.js'
import FactionStore from '../../src/database/stores/faction-store.js'
import { GameUnitType, MoveType } from '@gwent-oss/graphql-schema'
import TestUtil from '../util/test-util.js'
import UnitStore from '../../src/database/stores/unit-store.js'
import UpdateHistory from '../../src/graphql/resolvers/mutations/util/update-history.js'

const getRandomItemSpy = jest.fn()
jest.unstable_mockModule('@gwent-oss/utils', () => ({
  getRandomItem: getRandomItemSpy,
}))

const { default: FactionSkelligeAbility } =
  await import('../../src/graphql/resolvers/mutations/play-pass/faction-skellige-ability.js')

describe('FactionSkelligeAbility', () => {
  describe('attemptAbility', () => {
    const logPrefix = 'log-prefix'
    it('throws error if cannot get deck for player', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: undefined,
              discard: [gameUnit1],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const message = `Could not get deck for player "${game.players[0].user}"`
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        expected: Error(`${message}.`),
        errorCalls: [[`${logPrefix} failed: ${message}, "${JSON.stringify(game.players[0])}"`]],
      })
    })
    it('throws error if cannot get game unit for random unit to revive', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({})
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const message = `Could not find revived unit "${unit1._id}" in previous discards`
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1]],
        dates: [date1],
        getRandomItemResponses: [unit1],
        expected: Error(`${message}.`),
        getUnitsCalls: [
          [
            {
              ids: [gameUnit1.unit],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1],
            },
          ],
        ],
        errorCalls: [[`${logPrefix} failed: ${message}: "${JSON.stringify([gameUnit1])}"`]],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
        ],
      })
    })
    it('throws error if invalid row for reviving unit', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const invalidRow = 'INVALID'
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
        row: invalidRow as Combat,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const message = `Invalid row "${invalidRow}" to revived with Skellige faction ability for unit "${gameUnit1.unit}".`
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1]],
        dates: [date1],
        getRandomItemResponses: [unit1],
        expected: Error(message),
        getUnitsCalls: [
          [
            {
              ids: [unit1._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1],
            },
          ],
        ],
        errorCalls: [[`${logPrefix} failed: ${message}`]],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
        ],
      })
    })
    it('throws error if game unit to revive is not DeckUnit', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
        type: GameUnitType.Deck,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const message = `Invalid GameUnit "${gameUnit1.unit}" to revived with Skellige faction ability, not FieldUnit: "${gameUnit1.type}".`
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1]],
        dates: [date1],
        getRandomItemResponses: [unit1],
        expected: Error(message),
        getUnitsCalls: [
          [
            {
              ids: [unit1._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1],
            },
          ],
        ],
        errorCalls: [[`${logPrefix} failed: ${message}`]],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
        ],
      })
    })
    it('does nothing if round not valid', async () => {
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        isRoundValid: false,
        expected: [],
        debugCalls: [
          [`${logPrefix} game "${game._id}" round "${game.round}" is not eligible to trigger Skellige faction ability`],
        ],
      })
    })
    it('does nothing if nobody skellige faction', async () => {
      const faction = TestUtil.getDbFaction({})
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        expected: [],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
      })
    })
    it('adds to history without impacts if skellige faction and 0 eligible discards', async () => {
      const faction = TestUtil.getDbFaction({})
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[]],
        dates: [date1],
        expected: [],
        getUnitsCalls: [
          [
            {
              ids: [],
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
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [
            `${logPrefix} player "${game.players[0].user}" does not have any eligible units to revive to the battlefield from their lost pile`,
          ],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
      })
    })
    it('adds to history if skellige faction and 1 eligible close discard', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const ogGame = deepClone(game)
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1]],
        dates: [date1],
        getRandomItemResponses: [unit1],
        expected: [unit1],
        updatedGame: {
          ...ogGame,
          players: [
            {
              ...ogGame.players[0],
              deck: {
                ...ogGame.players[0].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[0].rounds[0],
                  close: {
                    ...ogGame.players[0].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit1)],
                  },
                },
              ],
            },
            ogGame.players[1],
          ],
        },
        getUnitsCalls: [
          [
            {
              ids: [unit1._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1],
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit1,
                  }),
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
      })
    })
    it('adds to history if skellige faction and 2 eligible close discards', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
      })
      const gameUnit2 = TestUtil.getDbGameUnit({
        id: unit2._id,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1, gameUnit2],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const ogGame = deepClone(game)
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1, unit2]],
        dates: [date1],
        getRandomItemResponses: [unit1, unit2],
        expected: [unit1, unit2],
        updatedGame: {
          ...ogGame,
          players: [
            {
              ...ogGame.players[0],
              deck: {
                ...ogGame.players[0].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[0].rounds[0],
                  close: {
                    ...ogGame.players[0].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit1), TestUtil.unwindDbGameUnit(gameUnit2)],
                  },
                },
              ],
            },
            ogGame.players[1],
          ],
        },
        getUnitsCalls: [
          [
            {
              ids: [unit1._id, unit2._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1, unit2],
            },
          ],
          [
            {
              items: [unit2],
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit1,
                  }),
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit2,
                  }),
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
          [`${logPrefix} reviving unit "${unit2._id}" to battlefield for player "${game.players[0].user}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
      })
    })
    it('adds to history if skellige faction and 2 eligible ranged discards', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
        row: Combat.Ranged,
      })
      const gameUnit2 = TestUtil.getDbGameUnit({
        id: unit2._id,
        row: Combat.Ranged,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1, gameUnit2],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const ogGame = deepClone(game)
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1, unit2]],
        dates: [date1],
        getRandomItemResponses: [unit1, unit2],
        expected: [unit1, unit2],
        updatedGame: {
          ...ogGame,
          players: [
            {
              ...ogGame.players[0],
              deck: {
                ...ogGame.players[0].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[0].rounds[0],
                  ranged: {
                    ...ogGame.players[0].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit1), TestUtil.unwindDbGameUnit(gameUnit2)],
                  },
                },
              ],
            },
            ogGame.players[1],
          ],
        },
        getUnitsCalls: [
          [
            {
              ids: [unit1._id, unit2._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1, unit2],
            },
          ],
          [
            {
              items: [unit2],
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit1,
                  }),
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit2,
                  }),
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
          [`${logPrefix} reviving unit "${unit2._id}" to battlefield for player "${game.players[0].user}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
      })
    })
    it('adds to history if skellige faction and 2 eligible siege discards', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
        row: Combat.Siege,
      })
      const gameUnit2 = TestUtil.getDbGameUnit({
        id: unit2._id,
        row: Combat.Siege,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1, gameUnit2],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const ogGame = deepClone(game)
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1, unit2]],
        dates: [date1],
        getRandomItemResponses: [unit1, unit2],
        expected: [unit1, unit2],
        updatedGame: {
          ...ogGame,
          players: [
            {
              ...ogGame.players[0],
              deck: {
                ...ogGame.players[0].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[0].rounds[0],
                  siege: {
                    ...ogGame.players[0].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit1), TestUtil.unwindDbGameUnit(gameUnit2)],
                  },
                },
              ],
            },
            ogGame.players[1],
          ],
        },
        getUnitsCalls: [
          [
            {
              ids: [unit1._id, unit2._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1, unit2],
            },
          ],
          [
            {
              items: [unit2],
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit1,
                  }),
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit2,
                  }),
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
          [`${logPrefix} reviving unit "${unit2._id}" to battlefield for player "${game.players[0].user}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
      })
    })
    it('adds to history if both multiple players skellige faction and 2 eligible close discards', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const unit2 = TestUtil.getDbUnit({})
      const unit3 = TestUtil.getDbUnit({})
      const unit4 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
      })
      const gameUnit2 = TestUtil.getDbGameUnit({
        id: unit2._id,
      })
      const gameUnit3 = TestUtil.getDbGameUnit({
        id: unit3._id,
      })
      const gameUnit4 = TestUtil.getDbGameUnit({
        id: unit4._id,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1, gameUnit2],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit3, gameUnit4],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
        ],
      })
      const date1 = new Date()
      const date2 = new Date()
      const ogGame = deepClone(game)
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [
          [unit1, unit2],
          [unit3, unit4],
        ],
        dates: [date1, date2],
        getRandomItemResponses: [unit1, unit2, unit3, unit4],
        expected: [unit1, unit2, unit3, unit4],
        updatedGame: {
          ...ogGame,
          players: [
            {
              ...ogGame.players[0],
              deck: {
                ...ogGame.players[0].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[0].rounds[0],
                  close: {
                    ...ogGame.players[0].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit1), TestUtil.unwindDbGameUnit(gameUnit2)],
                  },
                },
              ],
            },
            {
              ...ogGame.players[1],
              deck: {
                ...ogGame.players[1].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[1].rounds[0],
                  close: {
                    ...ogGame.players[1].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit3), TestUtil.unwindDbGameUnit(gameUnit4)],
                  },
                },
              ],
            },
          ],
        },
        getUnitsCalls: [
          [
            {
              ids: [unit1._id, unit2._id],
              heroes: false,
              specials: false,
            },
          ],
          [
            {
              ids: [unit3._id, unit4._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1, unit2],
            },
          ],
          [
            {
              items: [unit2],
            },
          ],
          [
            {
              items: [unit3, unit4],
            },
          ],
          [
            {
              items: [unit4],
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit1,
                  }),
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit2,
                  }),
                ],
              },
            },
          ],
          [
            {
              game,
              logPrefix,
              playerId: game.players[1].user,
              move: {
                created: date2,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[1].user,
                    unit: gameUnit3,
                  }),
                  TestUtil.getDbImpact({
                    user: game.players[1].user,
                    unit: gameUnit4,
                  }),
                ],
              },
            },
          ],
        ],
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
          [`${logPrefix} reviving unit "${unit2._id}" to battlefield for player "${game.players[0].user}".`],
          [
            `${logPrefix} player "${game.players[1].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit3._id}" to battlefield for player "${game.players[1].user}".`],
          [`${logPrefix} reviving unit "${unit4._id}" to battlefield for player "${game.players[1].user}".`],
        ],
      })
    })
    it('logs to trace if enabled', async () => {
      const faction = TestUtil.getDbFaction({})
      const unit1 = TestUtil.getDbUnit({})
      const gameUnit1 = TestUtil.getDbGameUnit({
        id: unit1._id,
      })
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({
                faction: faction._id,
              }),
              discard: [gameUnit1],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          }),
          TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              from: TestUtil.getDbDeck({}),
            }),
          }),
        ],
      })
      const date1 = new Date()
      const ogGame = deepClone(game)
      await testAttemptAbility({
        logPrefix,
        game,
        getFactionResponses: faction,
        getUnitsResponses: [[unit1]],
        dates: [date1],
        getRandomItemResponses: [unit1],
        expected: [unit1],
        updatedGame: {
          ...ogGame,
          players: [
            {
              ...ogGame.players[0],
              deck: {
                ...ogGame.players[0].deck,
                discard: [],
              },
              rounds: [
                {
                  ...ogGame.players[0].rounds[0],
                  close: {
                    ...ogGame.players[0].rounds[0].close,
                    units: [TestUtil.unwindDbGameUnit(gameUnit1)],
                  },
                },
              ],
            },
            ogGame.players[1],
          ],
        },
        getUnitsCalls: [
          [
            {
              ids: [unit1._id],
              heroes: false,
              specials: false,
            },
          ],
        ],
        getRandomItemCalls: [
          [
            {
              items: [unit1],
            },
          ],
        ],
        updateHistoryCalls: [
          [
            {
              game,
              logPrefix,
              playerId: game.players[0].user,
              move: {
                created: date1,
                faction: faction._id,
                type: MoveType.Faction,
                impacts: [
                  TestUtil.getDbImpact({
                    user: game.players[0].user,
                    unit: gameUnit1,
                  }),
                ],
              },
            },
          ],
        ],
        traceEnabled: true,
        debugCalls: [
          [
            `${logPrefix} player "${game.players[0].user}" has skellige faction "${faction._id}", checking if any units in lost pile to revive`,
          ],
          [`${logPrefix} reviving unit "${unit1._id}" to battlefield for player "${game.players[0].user}".`],
          [
            `${logPrefix} player "${game.players[1].user}" does not have skellige faction "${faction._id}" so not considering for skellige faction ability`,
          ],
        ],
        traceCalls: [
          [`${logPrefix} skellige: "${JSON.stringify(faction)}"`],
          [`${logPrefix} player "${game.players[0].user}" deck: "${JSON.stringify(game.players[0].deck.from)}"`],
          [`${logPrefix} player "${game.players[0].user}" discardUnits: "${JSON.stringify([unit1])}"`],
          [`${logPrefix} player "${game.players[0].user}" unitToRevive: "${JSON.stringify(unit1)}"`],
          [`${logPrefix} player "${game.players[1].user}" deck: "${JSON.stringify(game.players[1].deck.from)}"`],
        ],
      })
    })
  })
  describe('isRoundValid', () => {
    describe('2 player, 2 lives', () => {
      it('return false if both have 2 lives', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the other has 1 from loss', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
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
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the other has 1 from draw', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return true if both have 1 life from losses', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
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
          )
        ).toEqual(true)
      })
      it('return true if both have 1 life from draws', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
    })
    describe('3 players, 2 lives', () => {
      it('return false if all have 2 lives', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 2 have 2 lives and the other have 1 from loss', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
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
          )
        ).toEqual(false)
      })
      it('return false if 2 have 2 lives and the other have 1 from draw', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the others have 1 from loss', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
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
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the others have 1 from loss', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('returns true if all have 1 life from losses', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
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
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
      it('returns true if all have 1 life from draws', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
      it('returns true if 2 have 1 life from losses and the other has none', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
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
          )
        ).toEqual(true)
      })
      it('returns true if 2 have 1 life from draws and the other has none', () => {
        expect(
          FactionSkelligeAbility['isRoundValid'](
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
    })
  })
})

async function testAttemptAbility({
  game,
  logPrefix,
  isRoundValid = true,
  getFactionResponses: getFactionResponse,
  dates,
  getUnitsResponses,
  getRandomItemResponses,
  expected,
  updatedGame,
  getUnitsCalls = [],
  getRandomItemCalls = [],
  updateHistoryCalls = [],
  traceEnabled,
  errorCalls = [],
  debugCalls = [],
  traceCalls = [],
}: {
  game: GameDbObject
  logPrefix: string
  isRoundValid?: boolean
  getFactionResponses?: FactionDbObject
  dates?: Date[]
  getUnitsResponses?: UnitDbObject[][]
  getRandomItemResponses?: UnitDbObject[]
  expected: UnitDbObject[] | Error
  updatedGame?: GameDbObject
  getUnitsCalls?: any[][]
  getRandomItemCalls?: any[][]
  updateHistoryCalls?: any[][]
  traceEnabled?: boolean
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceCalls?: string[][]
}) {
  if (!updatedGame) {
    updatedGame = deepClone(game)
  }
  const isRoundValidSpy = jest.spyOn(FactionSkelligeAbility as any, 'isRoundValid').mockReturnValue(isRoundValid)
  const getFactionSpy = jest.spyOn(FactionStore, 'getByKey')
  if (getFactionResponse) {
    getFactionSpy.mockResolvedValue(getFactionResponse)
  }
  const getUnitsSpy = jest.spyOn(UnitStore, 'get')
  if (getUnitsResponses) {
    for (const getUnitsResponse of getUnitsResponses) {
      getUnitsSpy.mockResolvedValueOnce(getUnitsResponse)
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
  const errorSpy = jest.spyOn(FactionSkelligeAbility['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(FactionSkelligeAbility['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(FactionSkelligeAbility['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(FactionSkelligeAbility['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = FactionSkelligeAbility.attemptAbility({
    game,
    logPrefix,
  })
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(game).toEqual(updatedGame)
  expect(isRoundValidSpy.mock.calls).toEqual([[game]])
  expect(getFactionSpy.mock.calls).toEqual(
    isRoundValid
      ? [
          [
            {
              key: FactionKey.Skellige,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(getUnitsSpy.mock.calls).toEqual(getUnitsCalls)
  expect(getRandomItemSpy.mock.calls).toEqual(getRandomItemCalls)
  expect(updateHistorySpy.mock.calls).toEqual(updateHistoryCalls)
  expect(dateSpy.mock.calls).toEqual(dates ? dates.map(() => []) : [])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}
