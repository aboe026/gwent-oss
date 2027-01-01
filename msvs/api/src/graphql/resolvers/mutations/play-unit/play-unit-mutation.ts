import { GraphQLResolveInfo } from 'graphql'

import { Context } from '@gwent-oss/graphql-schema/context'
import { Game, MutationPlayUnitArgs } from '@gwent-oss/graphql-schema/resolver-typings'
import PlayUnitImplementation from './play-unit-implementation.js'
import PlayUnitResolution from './play-unit-resolution.js'
import PlayUnitValidation from './play-unit-validation.js'

/**
 * A class for executing the playUnit GraphQL Mutation.
 */
export default class PlayUnitMutation {
  /**
   * Play a unit for a user on a game.
   *
   * @param args The arguments for playing the unit.
   * @param context The session containing the user playing the unit.
   * @param info The information about the GraphQL request.
   * @returns The Game with the unit played for the user.
   */
  static async playUnitMutation(args: MutationPlayUnitArgs, context: Context, info: GraphQLResolveInfo): Promise<Game> {
    const {
      combat,
      deckUnit,
      game,
      logPrefix,
      unit,
      targetId,
      roundUnits,
      effects,
      isDecoy,
      isSpy,
      isWeather,
      isMedic,
      userId,
    } = await PlayUnitValidation.playUnitValidation(args, context, info)

    const {
      game: updatedGame,
      gameDeck,
      handDeckUnitsAdded,
      discards,
      undiscards,
      unhands,
    } = await PlayUnitImplementation.playUnitImplementation({
      combat,
      deckUnit,
      game,
      logPrefix,
      unit,
      targetId,
      roundUnits,
      effects,
      isDecoy,
      isSpy,
      isWeather,
      isMedic,
      userId,
    })

    return PlayUnitResolution.playUnitResolution({
      deckUnit,
      game: updatedGame,
      gameDeck,
      logPrefix,
      handDeckUnitsAdded,
      discards,
      undiscards,
      unhands,
      userId,
    })
  }
}
