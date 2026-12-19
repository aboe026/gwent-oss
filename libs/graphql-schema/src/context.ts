import { UserDbObject } from '../generated/database-typings.js'

/**
 * The context of an API connection.
 */
export interface Context {
  session?: {
    user?: UserDbObject
  }
}
