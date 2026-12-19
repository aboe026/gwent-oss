import { getLogger } from 'log4js'
import { ObjectId } from 'mongodb'

import CalculateGameEffectiveStrengths from '../util/calculate-game-effective-strengths.js'
import DiscardRoundUnits from './discard-round-units.js'
import EffectAvenger from '../play-unit/effect-avenger.js'
import FactionMonstersAbility from './faction-monsters-ability.js'
import FactionNilfgaardianEmpireAbility from './faction-nilfgaardian-empire-ability.js'
import FactionNorthernRealmsAbility from './faction-northern-realms-ability.js'
import FactionSkelligeAbility from './faction-skellige-ability.js'
import {
  GameDbObject,
  GameUnitOrigin,
  MovePassDbObject,
  MoveReasonType,
  UnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import GameStore from '../../../../database/stores/game-store.js'
import { GameUnitType, MoveType } from '@gwent-oss/graphql-schema'
import getRoundUnits from '../util/get-round-units.js'
import getUnitEffects from '../util/get-unit-effects.js'
import initializeNewRound from '../util/initialize-new-round.js'
import IsGameOver from './is-game-over.js'
import IsRoundOver from './is-round-over.js'
import passCurrentPlayer from './pass-current-player.js'
import PresentableError from '../../../../util/presentable-error.js'
import setGameScores from '../util/set-game-scores.js'
import SetGameVictors from './set-game-victors.js'
import SetNextTurnForCurrentRound from '../util/set-next-turn-for-current-round.js'
import SetRoundResults from './set-round-results.js'
import SetTurnForNextRound from './set-turn-for-next-round.js'
import UpdateHistory from '../util/update-history.js'
import { ValidatedPlayPass } from './play-pass-validation.js'

/**
 * A class for implementing the playPass GraphQL Mutation.
 */
export default class PlayPassImplementation {
  private static logger = getLogger('PlayPassImplementation')

  /**
   * Pass the rest of the round for a user, saving the impact that has on the game to the database.
   *
   * @param config The configuration used to pass on the game.
   * @param config.game The game to pass the rest of the round for the current user.
   * @param config.logPrefix The prefix which should be prefixed on log statements.
   * @param config.userId The User ID of the player passing the round.
   * @returns The Game with the round passed for the user as well as if the round is over or not.
   * @throws {PresentableError} if known problem playing pass.
   */
  static async playPassImplementation({ game, logPrefix, userId }: ValidatedPlayPass): Promise<ImplementedPlayPass> {
    passCurrentPlayer(game)

    UpdateHistory.addMoveToPlayer({
      game,
      move: {
        created: new Date(),
        type: MoveType.Pass,
      } as MovePassDbObject,
      logPrefix,
      playerId: userId,
    })

    const roundOver = IsRoundOver.isRoundOver({
      game,
      logPrefix,
    })
    if (roundOver) {
      SetRoundResults.setRoundResults({
        game,
        logPrefix,
      })
      await FactionNilfgaardianEmpireAbility.attemptAbility({
        game,
        logPrefix,
      })
      DiscardRoundUnits.discardRoundUnits(game)

      const gameOver = IsGameOver.isGameOver({
        game,
        logPrefix,
      })
      if (gameOver) {
        SetGameVictors.setGameVictors({
          game,
          logPrefix,
        })
      } else {
        SetTurnForNextRound.setTurnForNextRound({
          game,
          logPrefix,
        })

        initializeNewRound({
          game,
        })

        const preservedUnits = await FactionMonstersAbility.attemptAbility({
          game,
          logPrefix,
        })
        const revivedUnits = await FactionSkelligeAbility.attemptAbility({
          game,
          logPrefix,
        })

        await FactionNorthernRealmsAbility.attemptAbility({
          game,
          logPrefix,
        })

        const avengedUnits = await PlayPassImplementation.summonAvengers({
          game,
          logPrefix,
          passingPlayerId: userId,
        })

        const newRoundUnits = [...preservedUnits, ...revivedUnits, ...avengedUnits]
        if (newRoundUnits.length > 0) {
          CalculateGameEffectiveStrengths.calculateEffectiveStrengths({
            game,
            units: newRoundUnits,
            effects: await getUnitEffects({
              units: newRoundUnits,
            }),
            logPrefix,
          })

          setGameScores(game)
        }
      }
    } else {
      SetNextTurnForCurrentRound.setNextTurnForCurrentRound({
        game,
        logPrefix,
      })
    }

    const updatedGame = await GameStore.save(game)

    if (!updatedGame) {
      const message = 'Could not play pass in probable race condition collision.'
      PlayPassImplementation.logger.error(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }

    return {
      game: updatedGame,
      roundOver,
    }
  }

  /**
   * Summon avenging units for any potential avenger units removed from the end of the last round.
   *
   * @param config The configuration used to determine potential avengers to summon.
   * @param config.game The game being passed on.
   * @param config.logPrefix What to prepend log statements with.
   * @param config.passingPlayerId The ID of the player performing the pass for the round.
   *
   * @returns Any potential UnitDbObjects that were summoned to the battlefield by avengers.
   */
  private static async summonAvengers({
    game,
    logPrefix,
    passingPlayerId,
  }: {
    game: GameDbObject
    logPrefix: string
    passingPlayerId: ObjectId
  }): Promise<UnitDbObject[]> {
    const previousRoundUnits = await getRoundUnits({
      game,
      round: game.round - 2,
    })
    const unitEffects = await getUnitEffects({
      units: previousRoundUnits,
    })
    const removedGameUnits = game.players
      .map((player) => {
        const round = player.rounds[game.round - 2]
        return [...round.close.units, ...round.ranged.units, ...round.siege.units].map((unit) => {
          return {
            unit: {
              ...unit,
              type: GameUnitType.Field,
            },
            user: player.user,
          }
        })
      })
      .flat()

    const { avengedUnits, impacts: avengers } = await EffectAvenger.avengeRemovedUnits({
      battlefieldUnits: previousRoundUnits,
      effects: unitEffects,
      game,
      logPrefix,
      removedGameUnits,
    })
    const created = new Date()
    for (const avengerUnitId of Object.keys(avengers)) {
      const avengees = avengers[avengerUnitId]
      for (const avengee of avengees) {
        UpdateHistory.newUnitIndirect({
          created,
          game,
          logPrefix,
          avengers: {
            [avengerUnitId]: [avengee],
          },
          origin: GameUnitOrigin.Nondeck,
          playerId: avengee.user.toString(),
          turnUserId: passingPlayerId,
          reason: {
            type: MoveReasonType.Summon,
            unit: avengee.unit,
          },
          unitId: avengerUnitId,
          targetId: avengee.user,
        })
      }
    }

    return avengedUnits
  }
}

interface ImplementedPlayPass {
  game: GameDbObject
  roundOver: boolean
}
