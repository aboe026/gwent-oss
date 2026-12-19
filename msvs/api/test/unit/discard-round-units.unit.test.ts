import deepClone from '../util/deep-clone.js'
import DiscardRoundUnits from '../../src/graphql/resolvers/mutations/play-pass/discard-round-units.js'
import { GameDbObject } from '@gwent-oss/graphql-schema/database-typings'
import { GameUnitType } from '@gwent-oss/graphql-schema'
import TestUtil from '../util/test-util.js'

describe('discard-round-units', () => {
  describe('discardRoundUnits', () => {
    it('adds nothing to discards if no field units or weathers', () => {
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            rounds: [TestUtil.getDbPlayerRound({})],
            deck: TestUtil.getDbGameDeck({}),
          }),
          TestUtil.getDbGamePlayer({
            rounds: [TestUtil.getDbPlayerRound({})],
            deck: TestUtil.getDbGameDeck({}),
          }),
        ],
      })
      testDiscardRoundUnits({
        game: deepClone(game),
        updatedGame: game,
      })
    })
    it('adds field units and discards', () => {
      const fieldUnit1 = TestUtil.getDbFieldUnit({})
      const fieldUnit2 = TestUtil.getDbFieldUnit({})
      const fieldUnit3 = TestUtil.getDbFieldUnit({})
      const fieldUnit4 = TestUtil.getDbFieldUnit({})
      const fieldUnit5 = TestUtil.getDbFieldUnit({})
      const fieldUnit6 = TestUtil.getDbFieldUnit({})
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit1],
                }),
                ranged: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit2],
                }),
                siege: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit3],
                }),
              }),
            ],
            deck: TestUtil.getDbGameDeck({}),
          }),
          TestUtil.getDbGamePlayer({
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit4],
                }),
                ranged: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit5],
                }),
                siege: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit6],
                }),
              }),
            ],
            deck: TestUtil.getDbGameDeck({}),
          }),
        ],
      })
      testDiscardRoundUnits({
        game: deepClone(game),
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              deck: TestUtil.getDbGameDeck({
                discard: [
                  TestUtil.convertToDbGameUnit(fieldUnit1),
                  TestUtil.convertToDbGameUnit(fieldUnit2),
                  TestUtil.convertToDbGameUnit(fieldUnit3),
                ],
              }),
            },
            {
              ...game.players[1],
              deck: TestUtil.getDbGameDeck({
                discard: [
                  TestUtil.convertToDbGameUnit(fieldUnit4),
                  TestUtil.convertToDbGameUnit(fieldUnit5),
                  TestUtil.convertToDbGameUnit(fieldUnit6),
                ],
              }),
            },
          ],
        },
      })
    })

    it('adds weathers to discards', () => {
      const weatherUnit1 = TestUtil.getDbWeatherUnit({})
      const weatherUnit2 = TestUtil.getDbWeatherUnit({})
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            rounds: [
              TestUtil.getDbPlayerRound({
                weathers: [weatherUnit1],
              }),
            ],
            deck: TestUtil.getDbGameDeck({}),
          }),
          TestUtil.getDbGamePlayer({
            rounds: [
              TestUtil.getDbPlayerRound({
                weathers: [weatherUnit2],
              }),
            ],
            deck: TestUtil.getDbGameDeck({}),
          }),
        ],
      })
      testDiscardRoundUnits({
        game: deepClone(game),
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              deck: TestUtil.getDbGameDeck({
                discard: [TestUtil.convertToDbGameUnit(weatherUnit1, GameUnitType.Weather)],
              }),
            },
            {
              ...game.players[1],
              deck: TestUtil.getDbGameDeck({
                discard: [TestUtil.convertToDbGameUnit(weatherUnit2, GameUnitType.Weather)],
              }),
            },
          ],
        },
      })
    })
    it('adds field units and weathers to discards', () => {
      const fieldUnit1 = TestUtil.getDbFieldUnit({})
      const fieldUnit2 = TestUtil.getDbFieldUnit({})
      const fieldUnit3 = TestUtil.getDbFieldUnit({})
      const weatherUnit1 = TestUtil.getDbWeatherUnit({})
      const fieldUnit4 = TestUtil.getDbFieldUnit({})
      const fieldUnit5 = TestUtil.getDbFieldUnit({})
      const fieldUnit6 = TestUtil.getDbFieldUnit({})
      const weatherUnit2 = TestUtil.getDbWeatherUnit({})
      const game = TestUtil.getDbGame({
        round: 1,
        players: [
          TestUtil.getDbGamePlayer({
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit1],
                }),
                ranged: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit2],
                }),
                siege: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit3],
                }),
                weathers: [weatherUnit1],
              }),
            ],
            deck: TestUtil.getDbGameDeck({}),
          }),
          TestUtil.getDbGamePlayer({
            rounds: [
              TestUtil.getDbPlayerRound({
                close: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit4],
                }),
                ranged: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit5],
                }),
                siege: TestUtil.getDbPlayerCombatRow({
                  units: [fieldUnit6],
                }),
                weathers: [weatherUnit2],
              }),
            ],
            deck: TestUtil.getDbGameDeck({}),
          }),
        ],
      })
      testDiscardRoundUnits({
        game: deepClone(game),
        updatedGame: {
          ...game,
          players: [
            {
              ...game.players[0],
              deck: TestUtil.getDbGameDeck({
                discard: [
                  TestUtil.convertToDbGameUnit(fieldUnit1),
                  TestUtil.convertToDbGameUnit(fieldUnit2),
                  TestUtil.convertToDbGameUnit(fieldUnit3),
                  TestUtil.convertToDbGameUnit(weatherUnit1, GameUnitType.Weather),
                ],
              }),
            },
            {
              ...game.players[1],
              deck: TestUtil.getDbGameDeck({
                discard: [
                  TestUtil.convertToDbGameUnit(fieldUnit4),
                  TestUtil.convertToDbGameUnit(fieldUnit5),
                  TestUtil.convertToDbGameUnit(fieldUnit6),
                  TestUtil.convertToDbGameUnit(weatherUnit2, GameUnitType.Weather),
                ],
              }),
            },
          ],
        },
      })
    })
  })
})

function testDiscardRoundUnits({ game, updatedGame }: { game: GameDbObject; updatedGame: GameDbObject }) {
  expect(DiscardRoundUnits.discardRoundUnits(game)).toEqual(undefined)

  expect(game).toEqual(updatedGame)
}
