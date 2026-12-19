import { getLogger } from 'log4js'

import DbConnector from '../db-connector.js'
import GameStore from '../stores/game-store.js'
import Upgrade from './upgrade.js'

/**
 * Creates collection and indexes for Games.
 */
export default class Upgrade5 extends Upgrade {
  static logger = getLogger('Upgrade5')

  /**
   * Run these upgrade operations against the database.
   */
  async run() {
    Upgrade5.logger.debug('Connecting to database')
    const db = await DbConnector.connect()
    Upgrade5.logger.debug(`Creating collection "${GameStore.COLLECTION_NAME}"`)
    await db.createCollection(GameStore.COLLECTION_NAME)
    Upgrade5.logger.debug(`Creating index on collection "${GameStore.COLLECTION_NAME}" for players.user:1`)
    await db.createIndex(GameStore.COLLECTION_NAME, {
      'players.user': 1,
    })
  }
}
