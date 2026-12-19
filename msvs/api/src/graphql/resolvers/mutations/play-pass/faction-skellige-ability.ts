import { getLogger } from 'log4js'
import { ObjectId } from 'mongodb'

import {
  Combat,
  FactionKey,
  FieldUnitDbObject,
  GameDbObject,
  MoveFactionDbObject,
  RoundResult,
  UnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import FactionStore from '../../../../database/stores/faction-store.js'
import { getRandomItem } from '@gwent-oss/utils'
import { GameUnitType, MoveType } from '@gwent-oss/graphql-schema'
import UnitStore from '../../../../database/stores/unit-store.js'
import UpdateHistory from '../util/update-history.js'

/**
 * A class to handle the ability of the Skellige faction.
 */
export default class FactionSkelligeAbility {
  private static logger = getLogger('FactionSkelligeAbility')

  /**
   * If applicable, trigger the faction ability for Skellige and revive 2 random units from the graveyard at the start of the last round.
   *
   * @param config The configuration used to attempt the faction ability.
   * @param config.game The game the faction ability attempt is being made for.
   * @param config.logPrefix What to prepend log statements with.
   *
   * @returns An array of UnitDbObjects that were revived due to the Skellige faction Ability.
   */
  static async attemptAbility({ game, logPrefix }: { game: GameDbObject; logPrefix: string }): Promise<UnitDbObject[]> {
    const revivedUnits: UnitDbObject[] = []

    const isRoundValid = FactionSkelligeAbility.isRoundValid(game)
    if (isRoundValid) {
      const skellige = await FactionStore.getByKey({
        key: FactionKey.Skellige,
        logPrefix,
      })
      if (FactionSkelligeAbility.logger.isTraceEnabled()) {
        FactionSkelligeAbility.logger.trace(`${logPrefix} skellige: "${JSON.stringify(skellige)}"`)
      }

      for (const player of game.players) {
        const from = player.deck.from
        if (FactionSkelligeAbility.logger.isTraceEnabled()) {
          FactionSkelligeAbility.logger.trace(`${logPrefix} player "${player.user}" deck: "${JSON.stringify(from)}"`)
        }
        if (!from) {
          const message = `Could not get deck for player "${player.user}"`
          FactionSkelligeAbility.logger.error(`${logPrefix} failed: ${message}, "${JSON.stringify(player)}"`)
          throw Error(`${message}.`)
        }
        if (from.faction.toString() === skellige._id.toString()) {
          const previousDiscards = player.deck.discard
          FactionSkelligeAbility.logger.debug(
            `${logPrefix} player "${player.user}" has skellige faction "${skellige._id}", checking if any units in lost pile to revive`
          )
          const factionMove: MoveFactionDbObject = {
            created: new Date(),
            faction: skellige._id,
            type: MoveType.Faction,
            impacts: [],
          }
          const discardUnits = await UnitStore.get({
            ids: previousDiscards.map((discard) => discard.unit),
            heroes: false,
            specials: false,
          })
          if (FactionSkelligeAbility.logger.isTraceEnabled()) {
            FactionSkelligeAbility.logger.trace(
              `${logPrefix} player "${player.user}" discardUnits: "${JSON.stringify(discardUnits)}"`
            )
          }
          const revivedIdsForPlayer: string[] = []
          for (let i = 0; i < discardUnits.length && revivedIdsForPlayer.length < 2; i++) {
            const unitToRevive = getRandomItem({
              items: discardUnits.filter((discardUnit) => !revivedIdsForPlayer.includes(discardUnit._id.toString())),
            })
            if (FactionSkelligeAbility.logger.isTraceEnabled()) {
              FactionSkelligeAbility.logger.trace(
                `${logPrefix} player "${player.user}" unitToRevive: "${JSON.stringify(unitToRevive)}"`
              )
            }
            FactionSkelligeAbility.logger.debug(
              `${logPrefix} reviving unit "${unitToRevive._id}" to battlefield for player "${player.user}".`
            )
            revivedIdsForPlayer.push(unitToRevive._id.toString())

            const discardIndex = previousDiscards.findIndex(
              (discard) => discard.unit.toString() === unitToRevive._id.toString()
            )
            if (discardIndex < 0) {
              const message = `Could not find revived unit "${unitToRevive._id}" in previous discards`
              FactionSkelligeAbility.logger.error(
                `${logPrefix} failed: ${message}: "${JSON.stringify(previousDiscards)}"`
              )
              throw Error(`${message}.`)
            }
            const gameUnitToRevive = previousDiscards[discardIndex]

            if (gameUnitToRevive.type === GameUnitType.Field) {
              const currentRound = player.rounds[game.round - 1]
              const gameUnitAsFieldUnit = gameUnitToRevive as FieldUnitDbObject
              const fieldUnitToRevive: FieldUnitDbObject = {
                artStyle: gameUnitAsFieldUnit.artStyle,
                row: gameUnitAsFieldUnit.row,
                unit: gameUnitAsFieldUnit.unit,
                effectiveStrength: gameUnitAsFieldUnit.effectiveStrength,
                effects: gameUnitAsFieldUnit.effects,
              }
              if (gameUnitAsFieldUnit.row === Combat.Close) {
                currentRound.close.units.push(fieldUnitToRevive)
              } else if (gameUnitAsFieldUnit.row === Combat.Ranged) {
                currentRound.ranged.units.push(fieldUnitToRevive)
              } else if (gameUnitAsFieldUnit.row === Combat.Siege) {
                currentRound.siege.units.push(fieldUnitToRevive)
              } else {
                const message = `Invalid row "${gameUnitAsFieldUnit.row}" to revived with Skellige faction ability for unit "${gameUnitToRevive.unit}".`
                FactionSkelligeAbility.logger.error(`${logPrefix} failed: ${message}`)
                throw Error(message)
              }
              player.deck.discard.splice(discardIndex, 1)
            } else {
              const message = `Invalid GameUnit "${gameUnitToRevive.unit}" to revived with Skellige faction ability, not FieldUnit: "${gameUnitToRevive.type}".`
              FactionSkelligeAbility.logger.error(`${logPrefix} failed: ${message}`)
              throw Error(message)
            }

            revivedUnits.push(unitToRevive)

            factionMove.impacts?.push({
              user: player.user,
              unit: gameUnitToRevive,
            })
          }

          if (revivedIdsForPlayer.length === 0) {
            FactionSkelligeAbility.logger.debug(
              `${logPrefix} player "${player.user}" does not have any eligible units to revive to the battlefield from their lost pile`
            )
          }

          UpdateHistory.addMoveToPlayer({
            game,
            logPrefix,
            playerId: player.user,
            move: factionMove,
          })
        } else {
          FactionSkelligeAbility.logger.debug(
            `${logPrefix} player "${player.user}" does not have skellige faction "${skellige._id}" so not considering for skellige faction ability`
          )
        }
      }
    } else {
      FactionSkelligeAbility.logger.debug(
        `${logPrefix} game "${game._id}" round "${game.round}" is not eligible to trigger Skellige faction ability`
      )
    }

    return revivedUnits
  }

  /**
   * Determines whether or not the game can last past the current round. Only true if no players have multiple lives left.
   *
   * @param game The game to determine whether it can last past the current round.
   * @returns True if the game must be won in the current round, false otherwise.
   */
  private static isRoundValid(game: GameDbObject): boolean {
    const startingLives = game.config.lives

    const playersLives: {
      id: ObjectId
      lives: number
    }[] = game.players.map((player) => {
      const lostLives = player.rounds.filter(
        (round) => round.result === RoundResult.Lost || round.result === RoundResult.Drew
      ).length
      return {
        id: player.user,
        lives: startingLives - lostLives,
      }
    })

    const playersWithMultipleLives = playersLives.filter((player) => player.lives > 1)

    return playersWithMultipleLives.length === 0
  }
}
