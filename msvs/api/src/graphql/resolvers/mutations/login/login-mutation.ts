import { GraphQLResolveInfo } from 'graphql'

import { Context } from '@gwent-oss/graphql-schema/context'
import LoginImplementation from './login-implementation.js'
import LoginResolution from './login-resolution.js'
import LoginValidation from './login-validation.js'
import { MutationLoginArgs, User } from '@gwent-oss/graphql-schema/resolver-typings'

/**
 * A class for executing the login GraphQL Mutation.
 */
export default class LoginMutation {
  /**
   * Authenticate a user session.
   *
   * @param args The arguments for logging in a user.
   * @param context The session to add the user to if valid.
   * @param info The information about the GraphQL request.
   * @returns The User that was successfully logged in.
   */
  static async loginMutation(args: MutationLoginArgs, context: Context, info: GraphQLResolveInfo): Promise<User> {
    const {
      logPrefix,
      user, //
    } = await LoginValidation.loginValidation(args, info)

    LoginImplementation.loginImplementation({
      context,
      logPrefix,
      user,
    })

    return LoginResolution.loginResolution({
      logPrefix,
      user,
    })
  }
}
