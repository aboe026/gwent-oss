import { getLogger } from 'log4js'

import { Context } from '@gwent-oss/graphql-schema/context'
import DeckResolver from '../types/deck-resolver.js'
import DeckStore from '../../../database/stores/deck-store.js'
import { Deck } from '@gwent-oss/graphql-schema/resolver-typings'
import { GraphQLResolveInfo } from 'graphql'
import Permissions from '../../permissions.js'
import ResolverUtil from '../resolver-util.js'

/**
 * A class for executing the decks GraphQL Query.
 */
export default class DecksQuery {
  private static logger = getLogger('DecksQuery')

  /**
   * Gets the users Decks they have created.
   *
   * @param context The session containing the user getting their decks.
   * @param info The information about the GraphQL request.
   * @returns The Decks that a user has created.
   */
  static async decks(context: Context, info: GraphQLResolveInfo): Promise<Deck[]> {
    const { _id: userId } = Permissions.isAuthenticated({
      context,
      label: 'decks query',
    })

    const logPrefix = `decks by "${userId}"`
    const resolverUtil = new ResolverUtil({
      logger: DecksQuery.logger,
      logPrefix,
    })
    resolverUtil.logRequestInfo({
      info,
    })

    const decks = await DeckStore.get(userId)
    if (DecksQuery.logger.isTraceEnabled()) {
      DecksQuery.logger.trace(`${logPrefix} decks: "${JSON.stringify(decks)}"`)
    }
    return DeckResolver.fromArray({
      decks,
    })
  }
}
