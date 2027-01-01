import { GraphQLResolveInfo } from 'graphql'

import { Context } from '@gwent-oss/graphql-schema/context'
import LogoutImplementation from './logout-implementation.js'
import LogoutValidation from './logout-validation.js'

/**
 * A class for executing the logout GraphQL Mutation.
 */
export default class LogoutMutation {
  /**
   * Remove a user's session.
   *
   * @param context The session to remove the user from valid.
   * @param info The information about the GraphQL request.
   * @returns True if the user was successfully removed from the session, false otherwise.
   */
  static logoutMutation(context: Context, info: GraphQLResolveInfo): boolean {
    const {
      logPrefix,
      userId, //
    } = LogoutValidation.logoutValidation(context, info)

    return LogoutImplementation.logoutImplementation({
      context,
      logPrefix,
      userId,
    })
  }
}
