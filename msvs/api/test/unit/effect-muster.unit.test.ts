import { jest } from '@jest/globals'
import { ObjectId } from 'mongodb'

import {
  Combat,
  DeckUnitDbObject,
  EffectDbObject,
  EffectKey,
  GameDbObject,
  GameUnitOrigin,
  UnitDbObject,
} from '@gwent-oss/graphql-schema/database-typings'
import deepClone from '../util/deep-clone.js'
import EffectMuster, {
  MusterForPlayer,
  Musterings,
} from '../../src/graphql/resolvers/mutations/play-unit/effect-muster.js'
import { GameUnitType } from '@gwent-oss/graphql-schema'
import GetEffectWithKey from '../../src/graphql/resolvers/mutations/play-unit/get-effect-with-key.js'
import TestUtil from '../util/test-util.js'
import UnitStore from '../../src/database/stores/unit-store.js'

describe('effect-muster', () => {
  describe('musterBattlefield', () => {
    const logPrefix = 'log-prefix'
    const game = TestUtil.getDbGame({})
    it('throws error if newDeckUnit not apart of battlefieldUnits', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      const message = `Could not find unit for new deck unit "${newDeckUnit.unit}"`
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [],
        newDeckUnit,
        expected: Error(`${message}.`),
        getEffectWithKeyCalled: false,
        errorCalls: [[`${logPrefix} failed: ${message}, battlefieldUnits: "[]"`]],
      })
    })
    it('throws error if musterableUnit does not have combat', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      const musterEffect = TestUtil.getDbEffect({})
      const newUnit = TestUtil.getDbUnit({
        id: newDeckUnit.unit,
        effects: [musterEffect._id],
      })
      const musterableUnit = TestUtil.getDbUnit({})
      const combat = Combat.Close
      const message = `Cannot muster unit "${musterableUnit._id}" without combat`
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [newUnit],
        newDeckUnit,
        combat,
        musterEffect,
        musterableUnits: [musterableUnit],
        getMusterImpactResponses: [
          {
            impact: {
              unit: TestUtil.getDbGameUnit({
                id: musterableUnit._id,
              }),
              user: new ObjectId(),
            },
            origin: GameUnitOrigin.Hand,
          },
        ],
        expected: Error(`${message}.`),
        unitStoreGetCalls: [
          [
            {
              namePrefix: undefined,
              names: [newUnit.name],
              ignoreIds: [newUnit._id],
            },
          ],
        ],
        getMusterImpactCalls: [
          [
            {
              game,
              combat,
              logPrefix,
              potentialMuster: musterableUnit,
            },
          ],
        ],
        errorCalls: [[`${logPrefix} ${message}`]],
        debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
      })
    })
    it('throws error if mustered unit not found for impact', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      const musterEffect = TestUtil.getDbEffect({})
      const newUnit = TestUtil.getDbUnit({
        id: newDeckUnit.unit,
        effects: [musterEffect._id],
      })
      const musterableUnit = TestUtil.getDbUnit({
        combats: [Combat.Close],
      })
      const impact = TestUtil.getDbImpact({
        unit: TestUtil.getDbGameUnit({}),
      })
      const combat = Combat.Close
      const message = `Could not find unit "${impact.unit?.unit}" from muster impact`
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [newUnit],
        newDeckUnit,
        combat,
        musterEffect,
        musterableUnits: [musterableUnit],
        getMusterImpactResponses: [
          {
            impact,
            origin: GameUnitOrigin.Hand,
          },
        ],
        expected: Error(`${message}.`),
        unitStoreGetCalls: [
          [
            {
              namePrefix: undefined,
              names: [newUnit.name],
              ignoreIds: [newUnit._id],
            },
          ],
        ],
        getMusterImpactCalls: [
          [
            {
              game,
              combat,
              logPrefix,
              potentialMuster: musterableUnit,
            },
          ],
        ],
        debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        errorCalls: [[`${logPrefix} ${message}, impact: "${JSON.stringify(impact)}"`]],
      })
    })
    it('throws error if unit not found for impact', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      const musterEffect = TestUtil.getDbEffect({})
      const newUnit = TestUtil.getDbUnit({
        id: newDeckUnit.unit,
        effects: [musterEffect._id],
      })
      const musterableUnit = TestUtil.getDbUnit({
        combats: [Combat.Close],
      })
      const impact = {
        user: new ObjectId(),
      }
      const combat = Combat.Close
      const message = `Impact for muster does not have unit: "${JSON.stringify(impact)}"`
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [newUnit],
        newDeckUnit,
        combat,
        musterEffect,
        musterableUnits: [musterableUnit],
        getMusterImpactResponses: [
          {
            impact,
            origin: GameUnitOrigin.Hand,
          },
        ],
        expected: Error(`${message}.`),
        unitStoreGetCalls: [
          [
            {
              namePrefix: undefined,
              names: [newUnit.name],
              ignoreIds: [newUnit._id],
            },
          ],
        ],
        getMusterImpactCalls: [
          [
            {
              game,
              combat,
              logPrefix,
              potentialMuster: musterableUnit,
            },
          ],
        ],
        debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        errorCalls: [[`${logPrefix} ${message}, impact: "${JSON.stringify(impact)}"`]],
      })
    })
    it('returns empty values if no effect with muster', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [
          TestUtil.getDbUnit({
            id: newDeckUnit.unit,
          }),
        ],
        newDeckUnit,
        expected: {
          impacts: {},
          musteredUnits: [],
          musteredOrigins: {},
        },
      })
    })
    it('returns empty values if musterEffect but newUnit does not have effects', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [
          TestUtil.getDbUnit({
            id: newDeckUnit.unit,
          }),
        ],
        newDeckUnit,
        musterEffect: TestUtil.getDbEffect({}),
        expected: {
          impacts: {},
          musteredUnits: [],
          musteredOrigins: {},
        },
      })
    })
    it('returns empty values if musterEffect but newUnit does not have muster effect', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [
          TestUtil.getDbUnit({
            id: newDeckUnit.unit,
            effects: [new ObjectId()],
          }),
        ],
        newDeckUnit,
        musterEffect: TestUtil.getDbEffect({}),
        expected: {
          impacts: {},
          musteredUnits: [],
          musteredOrigins: {},
        },
      })
    })
    it('returns empty values if no combat specified', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      const musterEffect = TestUtil.getDbEffect({})
      const newUnit = TestUtil.getDbUnit({
        id: newDeckUnit.unit,
        effects: [musterEffect._id],
      })
      const musterableUnit = TestUtil.getDbUnit({})
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [newUnit],
        newDeckUnit,
        musterEffect,
        musterableUnits: [musterableUnit],
        getMusterImpactResponses: [
          {
            impact: undefined,
            origin: undefined,
          },
        ],
        expected: {
          impacts: {},
          musteredUnits: [],
          musteredOrigins: {},
        },
      })
    })
    describe('close', () => {
      const combat = Combat.Close
      it('returns empty values if getMusterImpact returns empty values', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact: undefined,
              origin: undefined,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [],
            },
            musteredUnits: [],
            musteredOrigins: {},
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('sets impact on musterable unit if it also has muster effect', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
          effects: [musterEffect._id],
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact: undefined,
              origin: undefined,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [],
              [musterableUnit._id.toString()]: [],
            },
            musteredUnits: [],
            musteredOrigins: {},
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for single muster without effectPrefix', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit._id,
          }),
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact,
              origin: GameUnitOrigin.Hand,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact],
            },
            musteredUnits: [musterableUnit],
            musteredOrigins: {
              [musterableUnit._id.toString()]: GameUnitOrigin.Hand,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact.unit,
                origin: GameUnitOrigin.Hand,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for single muster with effectPrefix', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
          effectPrefix: 'effect-prefix',
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit._id,
          }),
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact,
              origin: GameUnitOrigin.Undrawn,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact],
            },
            musteredUnits: [musterableUnit],
            musteredOrigins: {
              [musterableUnit._id.toString()]: GameUnitOrigin.Undrawn,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: '"effect-prefix"',
                names: undefined,
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact.unit,
                origin: GameUnitOrigin.Undrawn,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for multiple musters and sorts by origin', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit1 = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact1 = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit1._id,
          }),
          source: {
            origin: GameUnitOrigin.Undrawn,
          },
        })
        const musterableUnit2 = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact2 = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit2._id,
          }),
          source: {
            origin: GameUnitOrigin.Hand,
          },
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit1, musterableUnit2],
          getMusterImpactResponses: [
            {
              impact: impact1,
              origin: GameUnitOrigin.Undrawn,
            },
            {
              impact: impact2,
              origin: GameUnitOrigin.Hand,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact2, impact1],
            },
            musteredUnits: [musterableUnit1, musterableUnit2],
            musteredOrigins: {
              [musterableUnit1._id.toString()]: GameUnitOrigin.Undrawn,
              [musterableUnit2._id.toString()]: GameUnitOrigin.Hand,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit1,
              },
            ],
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit2,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact2.unit,
                origin: GameUnitOrigin.Hand,
              },
            ],
            [
              {
                combat,
                game,
                muster: impact1.unit,
                origin: GameUnitOrigin.Undrawn,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
    })
    describe('ranged', () => {
      const combat = Combat.Ranged
      it('returns empty values if getMusterImpact returns empty values', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact: undefined,
              origin: undefined,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [],
            },
            musteredUnits: [],
            musteredOrigins: {},
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('sets impact on musterable unit if it also has muster effect', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
          effects: [musterEffect._id],
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact: undefined,
              origin: undefined,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [],
              [musterableUnit._id.toString()]: [],
            },
            musteredUnits: [],
            musteredOrigins: {},
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for single muster without effectPrefix', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit._id,
          }),
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact,
              origin: GameUnitOrigin.Hand,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact],
            },
            musteredUnits: [musterableUnit],
            musteredOrigins: {
              [musterableUnit._id.toString()]: GameUnitOrigin.Hand,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact.unit,
                origin: GameUnitOrigin.Hand,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for single muster with effectPrefix', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
          effectPrefix: 'effect-prefix',
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit._id,
          }),
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact,
              origin: GameUnitOrigin.Undrawn,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact],
            },
            musteredUnits: [musterableUnit],
            musteredOrigins: {
              [musterableUnit._id.toString()]: GameUnitOrigin.Undrawn,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: '"effect-prefix"',
                names: undefined,
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact.unit,
                origin: GameUnitOrigin.Undrawn,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for multiple musters and sorts by origin', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit1 = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact1 = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit1._id,
          }),
          source: {
            origin: GameUnitOrigin.Undrawn,
          },
        })
        const musterableUnit2 = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact2 = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit2._id,
          }),
          source: {
            origin: GameUnitOrigin.Hand,
          },
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit1, musterableUnit2],
          getMusterImpactResponses: [
            {
              impact: impact1,
              origin: GameUnitOrigin.Undrawn,
            },
            {
              impact: impact2,
              origin: GameUnitOrigin.Hand,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact2, impact1],
            },
            musteredUnits: [musterableUnit1, musterableUnit2],
            musteredOrigins: {
              [musterableUnit1._id.toString()]: GameUnitOrigin.Undrawn,
              [musterableUnit2._id.toString()]: GameUnitOrigin.Hand,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit1,
              },
            ],
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit2,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact2.unit,
                origin: GameUnitOrigin.Hand,
              },
            ],
            [
              {
                combat,
                game,
                muster: impact1.unit,
                origin: GameUnitOrigin.Undrawn,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
    })
    describe('siege', () => {
      const combat = Combat.Siege
      it('returns empty values if getMusterImpact returns empty values', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact: undefined,
              origin: undefined,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [],
            },
            musteredUnits: [],
            musteredOrigins: {},
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('sets impact on musterable unit if it also has muster effect', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
          effects: [musterEffect._id],
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact: undefined,
              origin: undefined,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [],
              [musterableUnit._id.toString()]: [],
            },
            musteredUnits: [],
            musteredOrigins: {},
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for single muster without effectPrefix', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit._id,
          }),
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact,
              origin: GameUnitOrigin.Hand,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact],
            },
            musteredUnits: [musterableUnit],
            musteredOrigins: {
              [musterableUnit._id.toString()]: GameUnitOrigin.Hand,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact.unit,
                origin: GameUnitOrigin.Hand,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for single muster with effectPrefix', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
          effectPrefix: 'effect-prefix',
        })
        const musterableUnit = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit._id,
          }),
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit],
          getMusterImpactResponses: [
            {
              impact,
              origin: GameUnitOrigin.Undrawn,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact],
            },
            musteredUnits: [musterableUnit],
            musteredOrigins: {
              [musterableUnit._id.toString()]: GameUnitOrigin.Undrawn,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: '"effect-prefix"',
                names: undefined,
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact.unit,
                origin: GameUnitOrigin.Undrawn,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
      it('returns values for multiple musters and sorts by origin', async () => {
        const newDeckUnit = TestUtil.getDbDeckUnit({})
        const musterEffect = TestUtil.getDbEffect({})
        const newUnit = TestUtil.getDbUnit({
          id: newDeckUnit.unit,
          effects: [musterEffect._id],
        })
        const musterableUnit1 = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact1 = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit1._id,
          }),
          source: {
            origin: GameUnitOrigin.Undrawn,
          },
        })
        const musterableUnit2 = TestUtil.getDbUnit({
          combats: [combat],
        })
        const impact2 = TestUtil.getDbImpact({
          unit: TestUtil.getDbGameUnit({
            id: musterableUnit2._id,
          }),
          source: {
            origin: GameUnitOrigin.Hand,
          },
        })
        await testMusterBattlefield({
          logPrefix,
          game,
          battlefieldUnits: [newUnit],
          newDeckUnit,
          combat,
          musterEffect,
          musterableUnits: [musterableUnit1, musterableUnit2],
          getMusterImpactResponses: [
            {
              impact: impact1,
              origin: GameUnitOrigin.Undrawn,
            },
            {
              impact: impact2,
              origin: GameUnitOrigin.Hand,
            },
          ],
          expected: {
            impacts: {
              [newDeckUnit.unit.toString()]: [impact2, impact1],
            },
            musteredUnits: [musterableUnit1, musterableUnit2],
            musteredOrigins: {
              [musterableUnit1._id.toString()]: GameUnitOrigin.Undrawn,
              [musterableUnit2._id.toString()]: GameUnitOrigin.Hand,
            },
          },
          unitStoreGetCalls: [
            [
              {
                namePrefix: undefined,
                names: [newUnit.name],
                ignoreIds: [newUnit._id],
              },
            ],
          ],
          getMusterImpactCalls: [
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit1,
              },
            ],
            [
              {
                game,
                combat,
                logPrefix,
                potentialMuster: musterableUnit2,
              },
            ],
          ],
          musterUnitToBattlefieldSpyCalls: [
            [
              {
                combat,
                game,
                muster: impact2.unit,
                origin: GameUnitOrigin.Hand,
              },
            ],
            [
              {
                combat,
                game,
                muster: impact1.unit,
                origin: GameUnitOrigin.Undrawn,
              },
            ],
          ],
          debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        })
      })
    })
    it('logs to trace if enabled', async () => {
      const newDeckUnit = TestUtil.getDbDeckUnit({})
      const musterEffect = TestUtil.getDbEffect({})
      const newUnit = TestUtil.getDbUnit({
        id: newDeckUnit.unit,
        effects: [musterEffect._id],
      })
      const musterableUnit = TestUtil.getDbUnit({
        combats: [Combat.Close],
      })
      const combat = Combat.Close
      await testMusterBattlefield({
        logPrefix,
        game,
        battlefieldUnits: [newUnit],
        newDeckUnit,
        combat,
        musterEffect,
        musterableUnits: [musterableUnit],
        getMusterImpactResponses: [
          {
            impact: undefined,
            origin: undefined,
          },
        ],
        expected: {
          impacts: {
            [newUnit._id.toString()]: [],
          },
          musteredUnits: [],
          musteredOrigins: {},
        },
        unitStoreGetCalls: [
          [
            {
              namePrefix: undefined,
              names: [newUnit.name],
              ignoreIds: [newUnit._id],
            },
          ],
        ],
        getMusterImpactCalls: [
          [
            {
              game,
              combat,
              logPrefix,
              potentialMuster: musterableUnit,
            },
          ],
        ],
        debugCalls: [[`${logPrefix} unit "${newUnit.name}" has muster effect, applying it`]],
        traceCalls: [
          [`${logPrefix} newUnit: "${JSON.stringify(newUnit)}"`],
          [`${logPrefix} musterEffect: "${JSON.stringify(musterEffect)}"`],
          [`${logPrefix} hasMusterEffect: "true"`],
          [`${logPrefix} musterableUnits: "${JSON.stringify([musterableUnit])}"`],
        ],
        traceEnabled: true,
      })
    })
  })
  describe('getMusterImpact', () => {
    const logPrefix = 'log-prefix'
    const combat = Combat.Close
    it('throws error if potential muster found in both hand and undrawn', () => {
      const potentialMuster = TestUtil.getDbUnit({})
      const player = TestUtil.getDbGamePlayer({
        deck: TestUtil.getDbGameDeck({
          hand: [
            TestUtil.getDbDeckUnit({
              id: potentialMuster._id,
            }),
          ],
          undrawn: [
            TestUtil.getDbDeckUnit({
              id: potentialMuster._id,
            }),
          ],
        }),
      })
      const message = `Unit "${potentialMuster._id}" found in both hand and undrawn`
      testgetMusterImpact({
        game: TestUtil.getDbGame({
          players: [player],
          turn: player.user,
        }),
        combat,
        potentialMuster,
        logPrefix,
        expected: Error(`${message}.`),
        errorCalls: [[`${logPrefix} failed: ${message}`]],
      })
    })
    it('returns undefineds if no unit to muster', () => {
      const potentialMuster = TestUtil.getDbUnit({})
      const player = TestUtil.getDbGamePlayer({
        deck: TestUtil.getDbGameDeck({}),
      })
      testgetMusterImpact({
        game: TestUtil.getDbGame({
          players: [player],
          turn: player.user,
        }),
        combat,
        potentialMuster,
        logPrefix,
        expected: {
          impact: undefined,
          origin: undefined,
        },
      })
    })
    describe('player 1', () => {
      describe('round 1', () => {
        const round = 1
        it('returns impact and origin if undrawn unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              undrawn: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [player, TestUtil.getDbGamePlayer({})],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Undrawn,
                },
              },
              origin: GameUnitOrigin.Undrawn,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
          })
        })
        it('returns impact and origin if hand unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              hand: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [player, TestUtil.getDbGamePlayer({})],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Hand,
                },
              },
              origin: GameUnitOrigin.Hand,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in hand to muster`]],
          })
        })
      })
      describe('round 2', () => {
        const round = 2
        it('returns impact and origin if undrawn unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              undrawn: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [player, TestUtil.getDbGamePlayer({})],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Undrawn,
                },
              },
              origin: GameUnitOrigin.Undrawn,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
          })
        })
        it('returns impact and origin if hand unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              hand: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [player, TestUtil.getDbGamePlayer({})],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Hand,
                },
              },
              origin: GameUnitOrigin.Hand,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in hand to muster`]],
          })
        })
      })
      describe('round 3', () => {
        const round = 3
        it('returns impact and origin if undrawn unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              undrawn: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [player, TestUtil.getDbGamePlayer({})],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Undrawn,
                },
              },
              origin: GameUnitOrigin.Undrawn,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
          })
        })
        it('returns impact and origin if hand unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              hand: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [player, TestUtil.getDbGamePlayer({})],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Hand,
                },
              },
              origin: GameUnitOrigin.Hand,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in hand to muster`]],
          })
        })
      })
    })
    describe('player 2', () => {
      describe('round 1', () => {
        const round = 1
        it('returns impact and origin if undrawn unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              undrawn: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [TestUtil.getDbGamePlayer({}), player],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Undrawn,
                },
              },
              origin: GameUnitOrigin.Undrawn,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
          })
        })
        it('returns impact and origin if hand unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              hand: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [TestUtil.getDbGamePlayer({}), player],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Hand,
                },
              },
              origin: GameUnitOrigin.Hand,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in hand to muster`]],
          })
        })
      })
      describe('round 2', () => {
        const round = 2
        it('returns impact and origin if undrawn unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              undrawn: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [TestUtil.getDbGamePlayer({}), player],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Undrawn,
                },
              },
              origin: GameUnitOrigin.Undrawn,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
          })
        })
        it('returns impact and origin if hand unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              hand: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [TestUtil.getDbGamePlayer({}), player],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Hand,
                },
              },
              origin: GameUnitOrigin.Hand,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in hand to muster`]],
          })
        })
      })
      describe('round 3', () => {
        const round = 3
        it('returns impact and origin if undrawn unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              undrawn: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [TestUtil.getDbGamePlayer({}), player],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Undrawn,
                },
              },
              origin: GameUnitOrigin.Undrawn,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
          })
        })
        it('returns impact and origin if hand unit', () => {
          const potentialMuster = TestUtil.getDbUnit({})
          const deckUnit = TestUtil.getDbDeckUnit({
            id: potentialMuster._id,
          })
          const player = TestUtil.getDbGamePlayer({
            deck: TestUtil.getDbGameDeck({
              hand: [deckUnit],
            }),
            rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
          })
          testgetMusterImpact({
            game: TestUtil.getDbGame({
              players: [TestUtil.getDbGamePlayer({}), player],
              round,
              turn: player.user,
            }),
            combat,
            potentialMuster,
            logPrefix,
            expected: {
              impact: {
                unit: TestUtil.getDbGameUnit({
                  id: deckUnit.unit,
                  artStyle: deckUnit.artStyle,
                  row: combat,
                  type: GameUnitType.Field,
                }),
                user: player.user,
                source: {
                  origin: GameUnitOrigin.Hand,
                },
              },
              origin: GameUnitOrigin.Hand,
            },
            debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in hand to muster`]],
          })
        })
      })
    })
    it('logs to trace if enabled', () => {
      const potentialMuster = TestUtil.getDbUnit({})
      const deckUnit = TestUtil.getDbDeckUnit({
        id: potentialMuster._id,
      })
      const player = TestUtil.getDbGamePlayer({
        deck: TestUtil.getDbGameDeck({
          undrawn: [deckUnit],
        }),
        rounds: [TestUtil.getDbPlayerRound({})],
      })
      testgetMusterImpact({
        game: TestUtil.getDbGame({
          players: [player],
          round: 1,
          turn: player.user,
        }),
        combat,
        potentialMuster,
        logPrefix,
        expected: {
          impact: {
            unit: TestUtil.getDbGameUnit({
              id: deckUnit.unit,
              artStyle: deckUnit.artStyle,
              row: combat,
              type: GameUnitType.Field,
            }),
            user: player.user,
            source: {
              origin: GameUnitOrigin.Undrawn,
            },
          },
          origin: GameUnitOrigin.Undrawn,
        },
        debugCalls: [[`${logPrefix} found unit "${potentialMuster._id}" in undrawn pile to muster`]],
        traceCalls: [[`${logPrefix} unitToMuster: "${JSON.stringify(deckUnit)}"`]],
        traceEnabled: true,
      })
    })
  })
  describe('musterUnitToBattlefield', () => {
    const muster = TestUtil.getDbDeckUnit({})
    describe('player 1', () => {
      describe('round 1', () => {
        const round = 1
        describe('close', () => {
          const combat = Combat.Close
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[0].rounds[0],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[0].rounds[0],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
        describe('ranged', () => {
          const combat = Combat.Ranged
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[0].rounds[0],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[0].rounds[0],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
        describe('siege', () => {
          const combat = Combat.Siege
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[0].rounds[0],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[0].rounds[0],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
      })
      describe('round 2', () => {
        const round = 2
        describe('close', () => {
          const combat = Combat.Close
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      {
                        ...ogGame.players[0].rounds[1],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      {
                        ...ogGame.players[0].rounds[1],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
        describe('ranged', () => {
          const combat = Combat.Ranged
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      {
                        ...ogGame.players[0].rounds[1],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      {
                        ...ogGame.players[0].rounds[1],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
        describe('siege', () => {
          const combat = Combat.Siege
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      {
                        ...ogGame.players[0].rounds[1],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      {
                        ...ogGame.players[0].rounds[1],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
      })
      describe('round 3', () => {
        const round = 3
        describe('close', () => {
          const combat = Combat.Close
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      ogGame.players[0].rounds[1],
                      {
                        ...ogGame.players[0].rounds[2],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      ogGame.players[0].rounds[1],
                      {
                        ...ogGame.players[0].rounds[2],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
        describe('ranged', () => {
          const combat = Combat.Ranged
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      ogGame.players[0].rounds[1],
                      {
                        ...ogGame.players[0].rounds[2],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      ogGame.players[0].rounds[1],
                      {
                        ...ogGame.players[0].rounds[2],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
        describe('siege', () => {
          const combat = Combat.Siege
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      ogGame.players[0].rounds[1],
                      {
                        ...ogGame.players[0].rounds[2],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [player, TestUtil.getDbGamePlayer({})],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  {
                    ...ogGame.players[0],
                    deck: {
                      ...ogGame.players[0].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[0].rounds[0],
                      ogGame.players[0].rounds[1],
                      {
                        ...ogGame.players[0].rounds[2],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                  ogGame.players[1],
                ],
              },
            })
          })
        })
      })
    })
    describe('player 2', () => {
      describe('round 1', () => {
        const round = 1
        describe('close', () => {
          const combat = Combat.Close
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[1].rounds[0],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[1].rounds[0],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
        describe('ranged', () => {
          const combat = Combat.Ranged
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[1].rounds[0],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[1].rounds[0],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
        describe('siege', () => {
          const combat = Combat.Siege
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[1].rounds[0],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      {
                        ...ogGame.players[1].rounds[0],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
      })
      describe('round 2', () => {
        const round = 2
        describe('close', () => {
          const combat = Combat.Close
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      {
                        ...ogGame.players[1].rounds[1],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      {
                        ...ogGame.players[1].rounds[1],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
        describe('ranged', () => {
          const combat = Combat.Ranged
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      {
                        ...ogGame.players[1].rounds[1],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      {
                        ...ogGame.players[1].rounds[1],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
        describe('siege', () => {
          const combat = Combat.Siege
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      {
                        ...ogGame.players[1].rounds[1],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      {
                        ...ogGame.players[1].rounds[1],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
      })
      describe('round 3', () => {
        const round = 3
        describe('close', () => {
          const combat = Combat.Close
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      ogGame.players[1].rounds[1],
                      {
                        ...ogGame.players[1].rounds[2],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      ogGame.players[1].rounds[1],
                      {
                        ...ogGame.players[1].rounds[2],
                        close: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
        describe('ranged', () => {
          const combat = Combat.Ranged
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      ogGame.players[1].rounds[1],
                      {
                        ...ogGame.players[1].rounds[2],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      ogGame.players[1].rounds[1],
                      {
                        ...ogGame.players[1].rounds[2],
                        ranged: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
        describe('siege', () => {
          const combat = Combat.Siege
          it('removes unit from hand and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                hand: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Hand,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      hand: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      ogGame.players[1].rounds[1],
                      {
                        ...ogGame.players[1].rounds[2],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
          it('removes unit from undrawn and adds it to battlefield', () => {
            const player = TestUtil.getDbGamePlayer({
              deck: TestUtil.getDbGameDeck({
                undrawn: [
                  TestUtil.getDbDeckUnit({
                    id: muster.unit,
                  }),
                ],
              }),
              rounds: [TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({}), TestUtil.getDbPlayerRound({})],
            })
            const game = TestUtil.getDbGame({
              round,
              players: [TestUtil.getDbGamePlayer({}), player],
              turn: player.user,
            })
            const ogGame = deepClone(game)
            testMusterUnitToBattlefield({
              combat,
              game,
              muster,
              origin: GameUnitOrigin.Undrawn,
              updatedGame: {
                ...ogGame,
                players: [
                  ogGame.players[0],
                  {
                    ...ogGame.players[1],
                    deck: {
                      ...ogGame.players[1].deck,
                      undrawn: [],
                    },
                    rounds: [
                      ogGame.players[1].rounds[0],
                      ogGame.players[1].rounds[1],
                      {
                        ...ogGame.players[1].rounds[2],
                        siege: TestUtil.getDbPlayerCombatRow({
                          units: [
                            TestUtil.getDbFieldUnit({
                              artStyle: muster.artStyle,
                              id: muster.unit,
                              row: combat,
                            }),
                          ],
                        }),
                      },
                    ],
                  },
                ],
              },
            })
          })
        })
      })
    })
  })
})

async function testMusterBattlefield({
  battlefieldUnits,
  logPrefix,
  game,
  newDeckUnit,
  combat,
  musterEffect,
  musterableUnits = [],
  getMusterImpactResponses = [],
  expected,
  getEffectWithKeyCalled = true,
  unitStoreGetCalls = [],
  getMusterImpactCalls = [],
  musterUnitToBattlefieldSpyCalls = [],
  errorCalls = [],
  debugCalls = [],
  traceCalls = [],
  traceEnabled,
}: {
  battlefieldUnits: UnitDbObject[]
  logPrefix: string
  game: GameDbObject
  newDeckUnit: DeckUnitDbObject
  combat?: Combat
  musterEffect?: EffectDbObject
  musterableUnits?: UnitDbObject[]
  getMusterImpactResponses?: MusterForPlayer[]
  expected: Musterings | Error
  getEffectWithKeyCalled?: boolean
  unitStoreGetCalls?: any[][]
  getMusterImpactCalls?: any[][]
  musterUnitToBattlefieldSpyCalls?: any[][]
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceCalls?: string[][]
  traceEnabled?: boolean
}) {
  const effects = [TestUtil.getDbEffect({})]
  const getEffectWithKeySpy = jest.spyOn(GetEffectWithKey, 'getEffectWithKey').mockReturnValue(musterEffect)
  const unitStoreGetSpy = jest.spyOn(UnitStore, 'get').mockResolvedValue(musterableUnits)
  const getMusterImpactSpy = jest.spyOn(EffectMuster as any, 'getMusterImpact')
  const musterUnitToBattlefieldSpy = jest
    .spyOn(EffectMuster as any, 'musterUnitToBattlefield')
    .mockReturnValue(undefined)
  for (const getMusterImpactResponse of getMusterImpactResponses) {
    getMusterImpactSpy.mockReturnValueOnce(getMusterImpactResponse)
  }
  const errorSpy = jest.spyOn(EffectMuster['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(EffectMuster['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(EffectMuster['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(EffectMuster['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = EffectMuster.musterBattlefield({
    battlefieldUnits,
    combat,
    effects,
    game,
    logPrefix,
    newDeckUnit,
  })
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(getEffectWithKeySpy.mock.calls).toEqual(
    getEffectWithKeyCalled
      ? [
          [
            {
              effectKey: EffectKey.Muster,
              effects,
              logPrefix,
            },
          ],
        ]
      : []
  )
  expect(unitStoreGetSpy.mock.calls).toEqual(unitStoreGetCalls)
  expect(getMusterImpactSpy.mock.calls).toEqual(getMusterImpactCalls)
  expect(musterUnitToBattlefieldSpy.mock.calls).toEqual(musterUnitToBattlefieldSpyCalls)
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}

function testgetMusterImpact({
  game,
  combat,
  logPrefix,
  potentialMuster,
  expected,
  errorCalls = [],
  debugCalls = [],
  traceCalls = [],
  traceEnabled,
}: {
  game: GameDbObject
  combat: Combat
  logPrefix: string
  potentialMuster: UnitDbObject
  expected: MusterForPlayer | Error
  errorCalls?: string[][]
  debugCalls?: string[][]
  traceCalls?: string[][]
  traceEnabled?: boolean
}) {
  const errorSpy = jest.spyOn(EffectMuster['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(EffectMuster['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(EffectMuster['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(EffectMuster['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  if (expected instanceof Error) {
    expect(() =>
      EffectMuster['getMusterImpact']({
        game,
        combat,
        logPrefix,
        potentialMuster,
      })
    ).toThrow(expected)
  } else {
    expect(
      EffectMuster['getMusterImpact']({
        game,
        combat,
        logPrefix,
        potentialMuster,
      })
    ).toEqual(expected)
  }

  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}

function testMusterUnitToBattlefield({
  combat,
  game,
  origin,
  muster,
  updatedGame,
}: {
  combat: Combat
  game: GameDbObject
  origin: GameUnitOrigin
  muster: DeckUnitDbObject
  updatedGame: GameDbObject
}) {
  expect(
    EffectMuster['musterUnitToBattlefield']({
      combat,
      game,
      origin,
      muster,
    })
  ).toEqual(undefined)

  expect(game).toEqual(updatedGame)
}
