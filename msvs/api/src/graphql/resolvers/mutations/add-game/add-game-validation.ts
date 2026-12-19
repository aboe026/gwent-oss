import { getLogger } from 'log4js'
import { ObjectId } from 'mongodb'

import { Context } from '@gwent-oss/graphql-schema/context'
import { getDuplicateItems } from '@gwent-oss/utils'
import { GraphQLResolveInfo } from 'graphql'
import { MutationAddGameArgs, User } from '@gwent-oss/graphql-schema/resolver-typings'
import { PLAYER_COUNTS } from '@gwent-oss/constants'
import Permissions from '../../../permissions.js'
import PresentableError from '../../../../util/presentable-error.js'
import ResolverUtil from '../../resolver-util.js'
import UserResolver from '../../types/user-resolver.js'
import UserStore from '../../../../database/stores/user-store.js'

/**
 * A class for validating the addGame GraphQL Mutation.
 */
export default class AddGameValidation {
  private static logger = getLogger('AddGameValidation')

  /**
   * Validates the inputs for adding a new game.
   *
   * @param args The arguments for adding a game.
   * @param context The session containing the user adding the game.
   * @param info The information about the GraphQL request.
   * @returns The information needed to add the game.
   * @throws {PresentableError} if known problem adding game.
   */
  static async addGameValidation(
    args: MutationAddGameArgs,
    context: Context,
    info: GraphQLResolveInfo
  ): Promise<ValidatedAddGame> {
    const { _id: userId, name: creatorName } = Permissions.isAuthenticated({
      context,
      label: 'addGame mutation',
    })

    const logPrefix = `addGame by "${userId}"`
    const resolverUtil = new ResolverUtil({
      logger: AddGameValidation.logger,
      logPrefix,
    })
    resolverUtil.logRequestInfo({
      args,
      info,
    })

    // validate opponents
    const opponentNames = args.opponentNames
    const duplicateNames = getDuplicateItems(opponentNames)
    if (duplicateNames.length > 0) {
      const message = `Opponent(s) ${JSON.stringify(duplicateNames)} are duplicates.`
      AddGameValidation.logger.warn(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }
    if (opponentNames.includes(creatorName)) {
      const message = 'Opponents cannot include self.'
      AddGameValidation.logger.warn(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }
    if (opponentNames.length < PLAYER_COUNTS.Min - 1) {
      const message = `Not enough opponents at "${opponentNames.length}", minimum is "${PLAYER_COUNTS.Min - 1}".`
      AddGameValidation.logger.warn(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }
    if (opponentNames.length > PLAYER_COUNTS.Max - 1) {
      const message = `Excessive opponent count of "${opponentNames.length}", maximum is "${PLAYER_COUNTS.Max - 1}".`
      AddGameValidation.logger.warn(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }
    const opponents = await UserStore.getByNames(opponentNames)
    if (AddGameValidation.logger.isTraceEnabled()) {
      AddGameValidation.logger.trace(`${logPrefix} opponents: "${JSON.stringify(opponents)}"`)
    }
    const resolvedOpponents: User[] = []
    const errors = []
    for (const opponentName of opponentNames) {
      const opponent = opponents.find((opponent) => opponent.name === opponentName)
      if (!opponent) {
        errors.push(`User with name "${opponentName}" does not exist`)
      } else {
        resolvedOpponents.push(UserResolver.fromObject(opponent))
      }
    }
    if (errors.length > 0) {
      const message = `${errors.join(',')}.`
      AddGameValidation.logger.warn(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }

    if (AddGameValidation.logger.isTraceEnabled()) {
      AddGameValidation.logger.trace(`${logPrefix} resolvedOpponents: "${JSON.stringify(resolvedOpponents)}"`)
    }

    return {
      logPrefix,
      opponents: resolvedOpponents,
      userId,
    }
  }
}

export interface ValidatedAddGame {
  logPrefix: string
  opponents: User[]
  userId: ObjectId
}
