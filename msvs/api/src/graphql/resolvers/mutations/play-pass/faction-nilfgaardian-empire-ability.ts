import { getLogger } from 'log4js'

import {
  FactionKey,
  GameDbObject,
  GamePlayerDbObject,
  MoveFactionDbObject,
  RoundResult,
} from '@gwent-oss/graphql-schema/database-typings'
import FactionStore from '../../../../database/stores/faction-store.js'
import { MoveType } from '@gwent-oss/graphql-schema'
import UpdateHistory from '../util/update-history.js'

/**
 * A class to handle the ability of the Nilfgaardian Empire faction.
 */
export default class FactionNilfgaardianEmpireAbility {
  private static logger = getLogger('FactionNilfgaardianEmpireAbility')

  /**
   * If applicable, trigger the faction ability for Nilfgaardian Empire and make a single Nilfgaardian Empire player win a round that ended in a draw.
   *
   * @param config The configuration used to attempt the faction ability.
   * @param config.game The game the faction ability attempt is being made for.
   * @param config.logPrefix What to prepend log statements with.
   */
  static async attemptAbility({ game, logPrefix }: { game: GameDbObject; logPrefix: string }) {
    const roundDrawers: GamePlayerDbObject[] = []
    for (const player of game.players) {
      const round = player.rounds[game.round - 1]
      if (round.result === RoundResult.Drew) {
        roundDrawers.push(player)
      }
    }
    if (FactionNilfgaardianEmpireAbility.logger.isTraceEnabled()) {
      FactionNilfgaardianEmpireAbility.logger.trace(
        `${logPrefix} round "${game.round}" roundDrawers: "${JSON.stringify(roundDrawers)}"`
      )
    }
    if (roundDrawers.length > 0) {
      const nilfgaardianEmpire = await FactionStore.getByKey({
        key: FactionKey.NilfgaardianEmpire,
        logPrefix,
      })
      if (FactionNilfgaardianEmpireAbility.logger.isTraceEnabled()) {
        FactionNilfgaardianEmpireAbility.logger.trace(
          `${logPrefix} round "${game.round}" nilfgaardianEmpire: "${JSON.stringify(nilfgaardianEmpire)}"`
        )
      }

      const nilfgaardianEmpirePlayers = roundDrawers.filter((player) => {
        const deck = player.deck.from
        if (!deck) {
          const message = `Could not get deck for player "${player.user}"`
          FactionNilfgaardianEmpireAbility.logger.error(
            `${logPrefix} round "${game.round}" failed: ${message}, "${JSON.stringify(player)}"`
          )
          throw Error(`${message}.`)
        }
        return deck.faction.toString() === nilfgaardianEmpire._id.toString()
      })

      if (nilfgaardianEmpirePlayers.length > 0) {
        for (const nilfgaardianEmpirePlayer of nilfgaardianEmpirePlayers) {
          const factionMove: MoveFactionDbObject = {
            created: new Date(),
            faction: nilfgaardianEmpire._id,
            type: MoveType.Faction,
            impacts: [],
          }
          if (nilfgaardianEmpirePlayers.length === 1) {
            FactionNilfgaardianEmpireAbility.logger.debug(
              `${logPrefix} single player in draw for round "${game.round}" with Nilfgaardian Empire faction, triggering ability and giving that player win and other players in draw as lost.`
            )
            for (const player of roundDrawers) {
              if (player.user.toString() === nilfgaardianEmpirePlayer.user.toString()) {
                player.rounds[game.round - 1].result = RoundResult.Won
              } else {
                player.rounds[game.round - 1].result = RoundResult.Lost
                factionMove.impacts?.push({
                  user: player.user,
                })
              }
            }
          } else {
            FactionNilfgaardianEmpireAbility.logger.debug(
              `${logPrefix} multiple players in draw for round "${game.round}" with Nilfgaardian Empire faction, not triggering ability.`
            )
          }
          UpdateHistory.addMoveToPlayer({
            game,
            logPrefix,
            playerId: nilfgaardianEmpirePlayer.user,
            move: factionMove,
          })
        }
      } else {
        FactionNilfgaardianEmpireAbility.logger.debug(
          `${logPrefix} no player in draw for round "${game.round}" used Nilfgaardian Empire faction, so cannot trigger Nilfgaardian Empire faction ability.`
        )
      }
    } else {
      FactionNilfgaardianEmpireAbility.logger.debug(
        `${logPrefix} no players in draw for round "${game.round}", so cannot trigger Nilfgaardian Empire faction ability.`
      )
    }
  }
}
