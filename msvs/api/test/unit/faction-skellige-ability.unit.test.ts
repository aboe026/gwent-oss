import { RoundResult } from '@gwent-oss/graphql-schema/database-typings'
import FactionSkelligeAbility from '../../src/graphql/resolvers/mutations/play-pass/faction-skellige-ability'
import TestUtil from '../util/test-util'

describe('FactionSkelligeAbility', () => {
  describe('mustBeLastRound', () => {
    describe('2 player, 2 lives', () => {
      it('return false if both have 2 lives', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the other has 1 from loss', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the other has 1 from draw', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return true if both have 1 life from losses', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
      it('return true if both have 1 life from draws', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
    })
    describe('3 players, 2 lives', () => {
      it('return false if all have 2 lives', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 2 have 2 lives and the other have 1 from loss', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 2 have 2 lives and the other have 1 from draw', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the others have 1 from loss', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('return false if 1 has 2 lives and the others have 1 from loss', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(false)
      })
      it('returns true if all have 1 life from losses', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
      it('returns true if all have 1 life from draws', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
      it('returns true if 2 have 1 life from losses and the other has none', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Lost,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
      it('returns true if 2 have 1 life from draws and the other has none', () => {
        expect(
          FactionSkelligeAbility.mustBeLastRound(
            TestUtil.getDbGame({
              startingLives: 2,
              players: [
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
                TestUtil.getDbGamePlayer({
                  rounds: [
                    TestUtil.getDbPlayerRound({
                      result: RoundResult.Drew,
                    }),
                  ],
                }),
              ],
            })
          )
        ).toEqual(true)
      })
    })
  })
})
