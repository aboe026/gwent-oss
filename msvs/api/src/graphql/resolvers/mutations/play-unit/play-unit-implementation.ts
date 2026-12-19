import { getLogger } from 'log4js'

import BattlefieldUpdates from './battlefield-updates.js'
import CalculateGameEffectiveStrengths from '../util/calculate-game-effective-strengths.js'
import { DeckUnitDbObject, GameDbObject, GameDeckDbObject } from '@gwent-oss/graphql-schema/database-typings'
import GameStore from '../../../../database/stores/game-store.js'
import getRoundUnits from '../util/get-round-units.js'
import getUnitEffects from '../util/get-unit-effects.js'
import mergeImpacts from './merge-impacts.js'
import { PlayersToDeckUnitDbObjects } from '../util/players-to-deck-units.js'
import PresentableError from '../../../../util/presentable-error.js'
import setGameScores from '../util/set-game-scores.js'
import SetNextTurnForCurrentRound from '../util/set-next-turn-for-current-round.js'
import UpdateHistory from '../util/update-history.js'
import { ValidatedPlayUnit } from './play-unit-validation.js'

/**
 * A class for implementing the playUnit GraphQL Mutation.
 */
export default class PlayUnitImplementation {
  private static logger = getLogger('PlayUnitImplementation')

  /**
   * Play a unit for a user on a game, saving the impacts that has to the game in the database.
   *
   * @param config The configuration used to play the unit.
   * @param config.combat The combat row the unit should be deployed to.
   * @param config.deckUnit The DeckUnit being played.
   * @param config.game The game the unit is being played for.
   * @param config.logPrefix The prefix which should be prefixed on log statements.
   * @param config.unit The Unit being played.
   * @param config.targetId The Unit ID that a potential Decoy card should target.
   * @param config.effects The Effects for the new DeckUnit that have been pre-fetched. If not provided, will be retrieved.
   * @param config.roundUnits The Units for all players in the game round that have been pre-fetched. If not provided, will be retrieved.
   * @param config.isDecoy Whether or not the new unit being played has the Decoy effect.
   * @param config.isSpy Whether or not the new unit being played has the Spy effect.
   * @param config.isWeather Whether or not the new unit being played has the Weather effect.
   * @param config.isMedic Whether or not the new unit being played has the Medic effect.
   * @returns The Game and GameDeck with the unit played for the user.
   * @throws {PresentableError} if known problem playing unit.
   * @throws {Error} if unforseen problem adding the user.
   */
  static async playUnitImplementation({
    combat,
    deckUnit,
    game,
    logPrefix,
    unit,
    targetId,
    effects = [],
    roundUnits = [],
    isDecoy,
    isSpy,
    isWeather,
    isMedic,
  }: ValidatedPlayUnit): Promise<ImplementedPlayUnit> {
    const playerId = game.turn?.toString() // save current player before any modifications to game turn
    if (!playerId) {
      const message = `No current player for turn on game "${game._id}".`
      PlayUnitImplementation.logger.error(`${logPrefix} failed: ${message}`)
      throw Error(message)
    }

    const existingRoundUnits = await getRoundUnits({
      game,
      unitBeingPlayed: unit,
      units: roundUnits,
    })
    const unitEffects = await getUnitEffects({
      units: [unit, ...roundUnits, ...existingRoundUnits],
      effects,
    })

    const {
      mardroemes,
      transformedUnits,
      transformedFieldUnits,
      mardroemingFieldUnit,
      musters,
      musteredUnits,
      musteredOrigins,
      scorches,
      spies,
      avengers,
      avengedUnits,
      decoys,
      deckUnitsAddedToHand,
      discards,
      undiscards,
      unhands,
      weathers: weatherBattlefieldImpacts,
      medics,
      medicingUnit,
    } = await BattlefieldUpdates.modifyBattlefieldWithNewUnit({
      battlefieldUnits: [unit, ...roundUnits, ...existingRoundUnits],
      combat,
      effects: [...effects, ...unitEffects],
      game,
      logPrefix,
      newDeckUnit: deckUnit,
      newUnit: unit,
      targetId,
      isDecoy,
      isSpy,
      isWeather,
      isMedic,
    })

    const musterEffects = await getUnitEffects({
      units: musteredUnits,
      effects: [...effects, ...unitEffects],
    })
    const transformedEffects = await getUnitEffects({
      units: transformedUnits,
      effects: [...effects, ...unitEffects],
    })

    const {
      bonds,
      horns,
      morales,
      weathers: weatherScoreImpacts,
    } = CalculateGameEffectiveStrengths.calculateEffectiveStrengths({
      game,
      units: [unit, ...roundUnits, ...existingRoundUnits, ...musteredUnits, ...transformedUnits, ...avengedUnits],
      effects: [...effects, ...unitEffects, ...musterEffects, ...transformedEffects],
      logPrefix,
      newDeckUnit: deckUnit,
      musteredUnitIds: musteredUnits.map((unit) => unit._id.toString()),
      transformedUnitIds: transformedUnits.map((unit) => unit._id.toString()),
    })

    setGameScores(game)

    UpdateHistory.newUnitDeployed({
      deckUnit,
      game,
      avengers,
      decoys,
      musters,
      musteredOrigins,
      playerId,
      logPrefix,
      spies,
      scorches,
      bonds,
      horns,
      morales,
      weathers: mergeImpacts(weatherBattlefieldImpacts, weatherScoreImpacts),
      mardroemes,
      transformedFieldUnits,
      mardroemingFieldUnit,
      medics,
      isWeather,
      targetId: isSpy ? targetId : undefined,
      combat,
      medicingUnit,
    })

    SetNextTurnForCurrentRound.setNextTurnForCurrentRound({
      game,
      logPrefix,
    })

    const updatedGame = await GameStore.save(game)

    if (PlayUnitImplementation.logger.isTraceEnabled()) {
      PlayUnitImplementation.logger.trace(`${logPrefix} updatedGame: "${JSON.stringify(updatedGame)}"`)
    }

    if (!updatedGame) {
      const message = 'Could not play unit in probable race condition collision.'
      PlayUnitImplementation.logger.error(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }

    const player = updatedGame.players.find((player) => player.user.toString() === playerId)
    if (!player) {
      const message = `Could not find player "${game.turn}" in updated game.`
      PlayUnitImplementation.logger.error(`${logPrefix} failed: ${message}`)
      throw new PresentableError(message)
    }

    return {
      game: updatedGame,
      gameDeck: player.deck,
      handDeckUnitsAdded: deckUnitsAddedToHand,
      discards,
      undiscards,
      unhands,
    }
  }
}

interface ImplementedPlayUnit {
  game: GameDbObject
  gameDeck: GameDeckDbObject
  handDeckUnitsAdded: DeckUnitDbObject[]
  discards: PlayersToDeckUnitDbObjects
  undiscards: PlayersToDeckUnitDbObjects
  unhands: PlayersToDeckUnitDbObjects
}
