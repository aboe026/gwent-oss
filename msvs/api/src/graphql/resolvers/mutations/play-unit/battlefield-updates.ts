import { getLogger } from 'log4js'

import {
  Combat,
  DeckUnitDbObject,
  EffectDbObject,
  FieldUnitDbObject,
  GameDbObject,
  GameUnitDbObject,
  UnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import EffectAvenger from './effect-avenger.js'
import EffectDecoy from './effect-decoy.js'
import EffectMardroeme from './effect-mardroeme.js'
import EffectMedic from './effect-medic.js'
import EffectMuster, { MusteredOrigins } from './effect-muster.js'
import EffectScorch from './effect-scorch.js'
import EffectSpy from './effect-spy.js'
import EffectWeather from './effect-weather.js'
import { ImpactsByUnitId } from '../../resolver-util.js'
import { PlayersToDeckUnitDbObjects, mergePlayersToDeckUnitDbObjects } from '../util/players-to-deck-units.js'

/**
 * A class for altering the units present on the battlefield due to a player move.
 */
export default class BattlefieldUpdates {
  private static logger = getLogger('BattlefieldUpdates')

  /**
   * Modifies the battlefield of the current round in a game due to the deployment of a new unit. Other units on or off the battlefield may be impacted by unit effects.
   *
   * @param config The configuration used to determine the impact the new unit has on the battlefield.
   * @param config.battlefieldUnits All of the Units currently on the battlefield.
   * @param config.combat The combat row the unit is being deployed to.
   * @param config.effects The effects that any unit might have.
   * @param config.game The game whose battlefield should have the units deployment applied to it.
   * @param config.logPrefix What to prepend log statements with.
   * @param config.newDeckUnit The new DeckUnit being introduced to the battlefield.
   * @param config.newUnit The new Unit being introduced to the battlefield.
   * @param config.targetId The ID of a potential Unit being targeted by the new battlefield unit. Used for Decoy and Spies.
   * @param config.isDecoy Whether or not the new unit being played has the Decoy effect.
   * @param config.isSpy Whether or not the new unit being played has the Spy effect.
   * @param config.isWeather Whether or not the new unit being played has the Weather effect.
   * @param config.isMedic Whether or not the new unit being played has the Medic effect.
   * @returns Any impacts the new unit has on the battlefield.
   */
  static async modifyBattlefieldWithNewUnit({
    battlefieldUnits,
    combat,
    effects,
    game,
    logPrefix,
    newDeckUnit,
    newUnit,
    targetId,
    isDecoy,
    isSpy,
    isWeather,
    isMedic,
  }: {
    battlefieldUnits: UnitDbObject[]
    combat?: Combat | null
    effects: EffectDbObject[]
    game: GameDbObject
    logPrefix: string
    newDeckUnit: DeckUnitDbObject
    newUnit: UnitDbObject
    targetId: string | undefined | null
    isDecoy: boolean
    isSpy: boolean
    isWeather: boolean
    isMedic: boolean
  }): Promise<ModificationImpacts> {
    const deckUnitsAddedToHand: DeckUnitDbObject[] = []
    let discards: PlayersToDeckUnitDbObjects = {}
    let undiscards: PlayersToDeckUnitDbObjects = {}
    let unhands: PlayersToDeckUnitDbObjects = {}

    const weatherImpacts = EffectWeather.weatherBattlefield({
      game,
      logPrefix,
      newDeckUnit,
      newUnit,
      isWeather,
    })

    const { deckUnitsAddedToHand: spiedUnitsAddedToHand, impacts: spyImpacts } = EffectSpy.spyBattlefield({
      combat,
      game,
      isSpy,
      logPrefix,
      newDeckUnit,
      targetId,
    })
    deckUnitsAddedToHand.push(...spiedUnitsAddedToHand)

    BattlefieldUpdates.addNewUnitToBattlefield({
      combat,
      logPrefix,
      game,
      newDeckUnit,
      newUnit,
      weather: isWeather,
      spy: isSpy,
    })

    const { impacts: medicImpacts, medicingUnit } = await EffectMedic.deployMedicOrReviveUnit({
      game,
      isMedic,
      isSpy,
      targetId,
      logPrefix,
      newDeckUnit,
    })

    const { impacts: scorches, discards: scorchDiscards } = EffectScorch.scorchBattlefield({
      battlefieldUnits,
      effects,
      game,
      logPrefix,
      newDeckUnit,
    })
    discards = mergePlayersToDeckUnitDbObjects(discards, scorchDiscards)

    const {
      avengedUnits,
      impacts: avengers,
      undiscarded: avengerUndiscards,
      unhanded: avengerUnhands,
    } = await EffectAvenger.avengeRemovedUnits({
      battlefieldUnits,
      effects,
      game,
      logPrefix,
      removedGameUnits: Object.values(scorches)
        .flat()
        .map((scorch) => {
          return {
            user: scorch.user,
            unit: scorch.unit,
          }
        }),
    })
    undiscards = mergePlayersToDeckUnitDbObjects(undiscards, avengerUndiscards)
    unhands = mergePlayersToDeckUnitDbObjects(unhands, avengerUnhands)

    const {
      impacts: musterImpacts,
      musteredUnits,
      musteredOrigins,
    } = await EffectMuster.musterBattlefield({
      battlefieldUnits,
      effects,
      combat,
      game,
      logPrefix,
      newDeckUnit,
    })
    const {
      impacts: mardroemeImpacts,
      transformedUnits,
      transformedFieldUnits,
      mardroemingFieldUnit,
    } = await EffectMardroeme.transformBerserkers({
      battlefieldUnits: [...battlefieldUnits, ...musteredUnits],
      effects,
      game,
      logPrefix,
      newDeckUnit,
      combat,
    })
    const { deckUnitAddedToHand, impacts: decoyImpacts } = EffectDecoy.decoyFromBattlefield({
      game,
      logPrefix,
      newDeckUnit,
      combat,
      targetId,
      isDecoy,
    })
    if (deckUnitAddedToHand) {
      deckUnitsAddedToHand.push(deckUnitAddedToHand)
    }

    return {
      avengers,
      avengedUnits,
      decoys: decoyImpacts,
      deckUnitsAddedToHand,
      discards,
      undiscards,
      unhands,
      scorches,
      musters: musterImpacts,
      musteredUnits,
      musteredOrigins,
      mardroemes: mardroemeImpacts,
      spies: spyImpacts,
      transformedUnits,
      transformedFieldUnits,
      mardroemingFieldUnit,
      weathers: weatherImpacts,
      medics: medicImpacts,
      medicingUnit,
    }
  }

  /**
   * Adds a new DeckUnit to the battlefield.
   *
   * @param config The configuration used to add the DeckUnit to the battlefield.
   * @param config.combat The row on the battlefield to add the DeckUnit to.
   * @param config.game The Game whose battlefield the DeckUnit should be added to.
   * @param config.logPrefix What to prepend log statements with.
   * @param config.newDeckUnit The DeckUnit to add to the battlefield.
   * @param config.newUnit The new Unit being introduced to the battlefield.
   * @param config.weather Whether or not the new unit being added to the battlefield has the Weather effect.
   * @param config.spy Whether or not the new unit being added to the battlefield has the Spy effect.
   */
  static addNewUnitToBattlefield({
    combat,
    game,
    logPrefix,
    newDeckUnit,
    newUnit,
    weather,
    spy,
  }: {
    combat?: Combat | null
    game: GameDbObject
    logPrefix: string
    newDeckUnit: DeckUnitDbObject
    newUnit: UnitDbObject
    weather: boolean
    spy: boolean
  }) {
    for (const player of game.players) {
      const round = player.rounds[game.round - 1]
      if (player.user.toString() === game.turn?.toString()) {
        if (player.reviving) {
          const index = player.deck.discard.findIndex(
            (discardUnit) => discardUnit.unit.toString() === newDeckUnit.unit.toString()
          )
          if (index < 0) {
            const message = `Could not find unit "${newDeckUnit.unit}" in discard to play`
            BattlefieldUpdates.logger.error(`${logPrefix} failed: ${message}, "${JSON.stringify(game)}"`)
            throw Error(`${message}.`)
          }
          player.deck.discard.splice(index, 1)
        } else {
          const index = player.deck.hand.findIndex(
            (handUnit) => handUnit.unit.toString() === newDeckUnit.unit.toString()
          )
          if (index < 0) {
            const message = `Could not find unit "${newDeckUnit.unit}" in hand to play`
            BattlefieldUpdates.logger.error(`${logPrefix} failed: ${message}, "${JSON.stringify(game)}"`)
            throw Error(`${message}.`)
          }
          player.deck.hand.splice(index, 1)
        }
        if (!weather && !spy && combat) {
          const fieldUnit: FieldUnitDbObject = {
            ...newDeckUnit,
            effectiveStrength: undefined,
            effects: [],
            row: combat,
          }
          if (combat === Combat.Close) {
            if (newUnit.modifier) {
              round.close.modifier = fieldUnit
            } else {
              round.close.units.push(fieldUnit)
            }
          } else if (combat === Combat.Ranged) {
            if (newUnit.modifier) {
              round.ranged.modifier = fieldUnit
            } else {
              round.ranged.units.push(fieldUnit)
            }
          } else {
            if (newUnit.modifier) {
              round.siege.modifier = fieldUnit
            } else {
              round.siege.units.push(fieldUnit)
            }
          }
        }
      }
    }
  }
}

interface ModificationImpacts {
  avengers: ImpactsByUnitId
  avengedUnits: UnitDbObject[]
  decoys: ImpactsByUnitId
  deckUnitsAddedToHand: DeckUnitDbObject[]
  discards: PlayersToDeckUnitDbObjects
  undiscards: PlayersToDeckUnitDbObjects
  unhands: PlayersToDeckUnitDbObjects
  scorches: ImpactsByUnitId
  musters: ImpactsByUnitId
  musteredUnits: UnitDbObject[]
  musteredOrigins: MusteredOrigins
  mardroemes: ImpactsByUnitId
  spies: ImpactsByUnitId
  transformedUnits: UnitDbObject[]
  transformedFieldUnits: FieldUnitDbObject[]
  mardroemingFieldUnit: FieldUnitDbObject | undefined
  medics: ImpactsByUnitId
  medicingUnit: GameUnitDbObject | undefined
  weathers: ImpactsByUnitId
}
