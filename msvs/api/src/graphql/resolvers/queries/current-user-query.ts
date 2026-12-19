import log4js from 'log4js'

import { Context } from '@gwent-oss/graphql-schema/context'
import { GraphQLResolveInfo } from 'graphql'
import Permissions from '../../permissions.js'
import ResolverUtil from '../resolver-util.js'
import { User } from '@gwent-oss/graphql-schema/resolver-typings'
import UserResolver from '../types/user-resolver.js'

/**
 * A class for executing the currentUser GraphQL Query.
 */
export default class CurrentUserQuery {
  private static logger = log4js.getLogger('CurrentUserQuery')

  /**
   * Gets the user on the session, if authenticated.
   *
   * @param context The session containing the user to retrieve.
   * @param info The information about the GraphQL request.
   * @returns The authenticated User.
   * @throws {PresentableError} if problem getting session user.
   */
  static currentUser(context: Context, info: GraphQLResolveInfo): User {
    const user = Permissions.isAuthenticated({
      context,
      label: 'currentUser query',
    })

    const logPrefix = `currentUser by "${user?._id}"`
    const resolverUtil = new ResolverUtil({
      logger: CurrentUserQuery.logger,
      logPrefix,
    })
    resolverUtil.logRequestInfo({
      info,
    })

    return UserResolver.fromObject(user)
  }
}
