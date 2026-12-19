import * as index from '../../src/index.js'
import { EffectReasonType } from '../../src/effect-reason-type.js'
import { GameUnitType } from '../../src/game-unit-type.js'
import { MoveType } from '../../src/move-type.js'
import RequestedFields from '../../src/requested-fields.js'
import scalars from '../../src/scalars.js'
import { typeDefs } from '../../generated/typeDefs.js'

describe('index', () => {
  it('index exposes correct properties', () => {
    expect(index).toEqual({
      EffectReasonType,
      GameUnitType,
      MoveType,
      RequestedFields,
      typeDefs,
      scalars,
    })
  })
})
