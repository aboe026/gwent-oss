import { GameDbObject } from '@gwent-oss/graphql-schema/database-typings'
import { GameUnitType } from '@gwent-oss/graphql-schema'

/**
 * A class to discard players battlefield units for the current game round.
 */
export default class DiscardRoundUnits {
  /**
   * Moves all units on the battlefield (Field - including modifiers - and Weather) to the discard pile of each player for the current game round.
   *
   * @param game The game to move units from players combat rows to their discards for the current round.
   */
  static discardRoundUnits(game: GameDbObject) {
    for (const player of game.players) {
      const round = player.rounds[game.round - 1]

      player.deck.discard.push(
        ...[
          ...round.close.units,
          round.close.modifier,
          ...round.ranged.units,
          round.ranged.modifier,
          ...round.siege.units,
          round.siege.modifier,
        ]
          .filter((fieldUnit) => fieldUnit !== undefined)
          .map((fieldUnit) => {
            return {
              ...fieldUnit,
              type: GameUnitType.Field,
            }
          })
      )

      for (const weather of round.weathers) {
        player.deck.discard.push({
          ...weather,
          type: GameUnitType.Weather,
        })
      }
    }
  }
}
