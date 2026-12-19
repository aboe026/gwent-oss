import ApiClient from './api-client.js'
import {
  AvengingExpected,
  BondingExpected,
  DecoyingExpected,
  E2eHelper,
  MardroemingExpected,
  MoralingExpected,
  MusteringExpected,
  ScorchingExpected,
  SpyingExpected,
  WeatheringExpected,
} from './e2e-helper.js'
import {
  Combat,
  DeckUnit,
  EffectKey,
  FactionKey,
  FieldUnit,
  Game,
  GameDeck,
  GameUnit,
  GameUnitOrigin,
  MoveReasonType,
  WeatherUnit,
} from '@gwent-oss/node-client'
import E2eUtil from './e2e-util.js'
import { ensureUnitsInHand, setTurnOrder } from '@gwent-oss/test-utils'
import env from './e2e-env.js'
import GamePage, {
  GamePlayerExpected,
  HighlightedBattlefieldCard,
  HighlightedHandCard,
  HighlightedHistory,
  HistoryImpactMoves,
  HistoryMove,
  HistoryPass,
  RoundScores,
} from '../page-objects/game-page.js'
import { GameUnitType } from '@gwent-oss/graphql-schema'
import LoginPage from '../page-objects/login-page.js'
import { PlayerTurn } from '../components/game-player-info.js'
import { RedrawPair } from '../components/redraw-units.js'
import { STARTING_HAND_SIZE } from '@gwent-oss/constants'
import { toTitleCase } from '@gwent-oss/utils'

export class GameManager {
  public gameId: string
  public self: GameManagerPlayer
  public opponent: GameManagerPlayer
  public moves: (HistoryMove | HistoryPass)[][]
  public shouldVerify: boolean
  public apiDriven: boolean
  public round: number
  public victors?: string[]

  constructor({
    gameId,
    self,
    opponent,
    verify = false,
    apiDriven = true,
    moves = [[]],
  }: {
    gameId: string
    self: GameManagerPlayer
    opponent: GameManagerPlayer
    verify?: boolean
    apiDriven?: boolean
    moves?: (HistoryMove | HistoryPass)[][]
  }) {
    this.gameId = gameId
    this.self = {
      ...self,
      roundScores: [],
    }
    this.opponent = {
      ...opponent,
      roundScores: [],
    }
    this.moves = moves
    this.shouldVerify = verify
    this.apiDriven = apiDriven
    this.round = 1
  }

  async initialize({ verify = true, apiDriven = false }: { verify?: boolean; apiDriven?: boolean }) {
    this.shouldVerify = verify
    this.apiDriven = apiDriven
    if (await E2eHelper.isLoggedIn()) {
      await E2eHelper.switchToUser({
        username: this.self.gamePlayer.name,
      })
    } else {
      await E2eUtil.goTo(LoginPage.getUrl())
      await LoginPage.login({
        username: this.self.gamePlayer.name,
      })
    }
    await E2eUtil.goTo(GamePage.getUrl(this.gameId))
    if (verify) {
      await GamePage.verify({
        opponent: this.opponent.gamePlayer,
        self: this.self.gamePlayer,
        hand: this.self.deck.hand,
        moves: this.moves,
        round: this.round,
      })
    }
  }

  async deploy({
    unitName,
    combat,
    eligibleCombats,
    effectiveStrength,
    hero,
    scorching,
    moraling,
    horning,
    mardroeming,
    mustering,
    bonding,
    impacts,
    decoying,
    avenging,
    spying,
    weathering,
    medicing,
    revivedBy,
    modifier,
    weather,
    verify,
    deckPartSelected,
  }: {
    unitName: string
    combat?: Combat
    eligibleCombats?: Combat[]
    effectiveStrength?: number
    hero?: boolean
    scorching?: ScorchingExpected[]
    moraling?: MoralingExpected[]
    horning?: MoralingExpected[]
    mardroeming?: MardroemingExpected[]
    mustering?: MusteringExpected[]
    bonding?: BondingExpected[]
    decoying?: DecoyingExpected
    avenging?: AvengingExpected[]
    spying?: SpyingExpected
    weathering?: WeatheringExpected[]
    medicing?: boolean
    revivedBy?: string
    impacts?: number
    modifier?: boolean
    weather?: boolean
    verify?: boolean
    deckPartSelected?: GameUnitOrigin
  }): Promise<DeckUnit | FieldUnit | WeatherUnit> {
    const isSelfTurn = this.self.gamePlayer.turn === PlayerTurn.Current
    const currentPlayer = isSelfTurn ? this.self : this.opponent
    const otherPlayer = isSelfTurn ? this.opponent : this.self

    const pile = revivedBy ? currentPlayer.deck.discard : currentPlayer.deck.hand
    const unitToMove = pile.find((unit) => unit.unit.name === unitName)
    if (!unitToMove) {
      throw Error(`Could not find unit "${unitName}" in hand for player "${currentPlayer.gamePlayer.name}"`)
    }
    const combatRow = combat || (unitToMove.unit.combats ? unitToMove.unit.combats[0] : Combat.Close)

    if (unitToMove.unit.name === 'Scorch') {
      const deckUnit = currentPlayer.deck.hand.find((handUnit) => handUnit.unit.name === 'Scorch')
      if (!deckUnit) {
        throw Error(`Could not find unit "Scorch" in hand.`)
      }
      currentPlayer.deck.discard.push({
        ...deckUnit,
        __typename: 'DeckUnit',
      })
    }
    if (scorching) {
      for (const scorchee of scorching) {
        let scorchedUnit: DeckUnit | FieldUnit | WeatherUnit
        if (scorchee.name === unitName && scorchee.player.name === currentPlayer.gamePlayer.name) {
          if (combat) {
            scorchedUnit = {
              ...unitToMove,
              row: combat,
              __typename: 'FieldUnit',
            }
          } else if (weather) {
            scorchedUnit = {
              ...unitToMove,
              __typename: 'WeatherUnit',
            }
          } else {
            scorchedUnit = {
              ...unitToMove,
              __typename: 'DeckUnit',
            }
          }
        } else {
          scorchedUnit = await currentPlayer.client.getFieldUnit({
            gameId: this.gameId,
            combat: scorchee.row,
            name: scorchee.name,
            playerName: scorchee.player.name,
          })
        }
        const gameDeck = scorchee.player.name === this.self.gamePlayer.name ? this.self.deck : this.opponent.deck
        gameDeck.discard.push(scorchedUnit)
      }
    }
    const previousHandUnitIds = currentPlayer.deck.hand.map((handUnit) => handUnit.unit.id)

    if (isSelfTurn && !this.apiDriven) {
      await GamePage.moveUnit({
        unitName: unitToMove.unit.name,
        row: combatRow,
        modifier,
        decoyTarget: decoying?.name,
        eligibleRows: eligibleCombats,
        weather,
        spy: !!spying,
      })
    } else {
      let targetId: string | undefined = undefined
      if (decoying) {
        const target = await currentPlayer.client.getFieldUnit({
          gameId: this.gameId,
          combat: decoying.row,
          name: decoying.name,
          instance: decoying.instance,
          playerName: decoying.player.name,
        })
        targetId = target.unit.id
      }
      await currentPlayer.client.playUnit({
        gameId: this.gameId,
        unitId: unitToMove.unit.id,
        combat: combatRow,
        target: targetId,
      })
    }
    let nextPlayerTurn = otherPlayer.gamePlayer
    if (otherPlayer.gamePlayer.passed || medicing === true) {
      nextPlayerTurn = currentPlayer.gamePlayer
    }
    E2eHelper.playUnit({
      player: currentPlayer.gamePlayer,
      gameDeck: currentPlayer.deck,
      newDeckUnit: unitToMove,
      row: combatRow,
      hero,
      moves: this.moves[this.moves.length - 1],
      switchTurnsWith: nextPlayerTurn,
      effectiveStrength,
      scorching,
      moraling,
      horning,
      mardroeming,
      mustering,
      medicing,
      revivedBy,
      bonding,
      decoying,
      avenging,
      spying,
      weathering,
      impacts,
    })
    if (spying) {
      const expectedHandCount = currentPlayer.gamePlayer.hand
      currentPlayer.deck.hand = (await currentPlayer.client.getGameDeck(this.gameId)).hand
      if (currentPlayer.deck.hand.length !== expectedHandCount) {
        throw Error(`Expected hand count of "${expectedHandCount}" but got "${currentPlayer.deck.hand.length}"`)
      }
      const newHandUnits = currentPlayer.deck.hand.filter((handUnit) => !previousHandUnitIds.includes(handUnit.unit.id))
      for (const newHandUnit of newHandUnits) {
        currentPlayer.deck.undrawn = currentPlayer.deck.undrawn.filter(
          (deckUnit) => deckUnit.unit.id !== newHandUnit.unit.id
        )
      }
    }
    if (medicing !== undefined) {
      currentPlayer.gamePlayer.reviving = medicing === true
    }
    if (avenging) {
      for (const avenge of avenging) {
        const deck = avenge.newUnitPlayer.name === this.self.gamePlayer.name ? this.self.deck : this.opponent.deck
        if (avenge.origin === GameUnitOrigin.Discard) {
          deck.discard = deck.discard.filter((discardUnit) => discardUnit.unit.name !== avenge.name)
        } else if (avenge.origin === GameUnitOrigin.Hand) {
          deck.hand = deck.hand.filter((handUnit) => handUnit.unit.name !== avenge.name)
        }
      }
    }
    if (this.shouldVerify || verify) {
      let hand: (DeckUnit | FieldUnit | WeatherUnit)[] = this.self.deck.hand
      if (medicing === true) {
        hand = this.self.deck.discard
          .filter((discard) => !discard.unit.hero && !discard.unit.special)
          .map((discard) => E2eHelper.unwindGameUnit(discard))
      } else if (deckPartSelected === GameUnitOrigin.Discard) {
        hand = this.self.deck.discard
      } else if (deckPartSelected === GameUnitOrigin.Undrawn) {
        hand = this.self.deck.undrawn
      }
      await GamePage.verify({
        opponent: this.opponent.gamePlayer,
        self: this.self.gamePlayer,
        hand,
        round: this.round,
        moves: this.moves,
        deckPartSelected: deckPartSelected ? deckPartSelected : medicing ? GameUnitOrigin.Discard : GameUnitOrigin.Hand,
      })
    }
    return revivedBy ? E2eHelper.unwindGameUnit(unitToMove) : unitToMove
  }

  async pass({
    verify,
    switchTurnsWith,
    avenging,
    factionAbilities,
    victors,
    deckPartSelected,
  }: {
    verify?: boolean
    switchTurnsWith?: GamePlayerExpected
    avenging?: AvengingExpected[]
    factionAbilities?: FactionAbility[]
    victors?: string[]
    deckPartSelected?: GameUnitOrigin
  }) {
    const isSelfTurn = this.self.gamePlayer.turn === PlayerTurn.Current
    const currentPlayer = isSelfTurn ? this.self : this.opponent
    const otherPlayer = isSelfTurn ? this.opponent : this.self
    if (victors) {
      this.victors = victors
    }

    E2eHelper.playPass({
      player: currentPlayer.gamePlayer,
      round: this.round,
      switchTurnsWith: switchTurnsWith || otherPlayer.gamePlayer,
      moves: this.moves[this.moves.length - 1],
    })

    if (this.self.gamePlayer.passed && this.opponent.gamePlayer.passed) {
      await this.moveBattlefieldUnitsToDiscard({
        player: this.self,
      })
      await this.moveBattlefieldUnitsToDiscard({
        player: this.opponent,
      })
    }

    if (isSelfTurn && !this.apiDriven) {
      await GamePage.pass({})
    } else {
      await currentPlayer.client.playPass({
        gameId: this.gameId,
      })
    }

    if (this.self.gamePlayer.passed && this.opponent.gamePlayer.passed) {
      if (this.self.roundScores && this.opponent.roundScores) {
        this.self.roundScores.push(this.self.gamePlayer.score || 0)
        this.opponent.roundScores.push(this.opponent.gamePlayer.score || 0)
      }
      const losers: GamePlayerExpected[] = []
      if (this.self.gamePlayer.score !== undefined && this.opponent.gamePlayer.score !== undefined) {
        if (this.self.gamePlayer.score === this.opponent.gamePlayer.score) {
          const nilfgaardianWinner = factionAbilities?.find(
            (factionAbility) => factionAbility.key === FactionKey.NilfgaardianEmpire && factionAbility.impacts > 0
          )?.gamePlayer
          if (nilfgaardianWinner) {
            losers.push(
              nilfgaardianWinner.name === this.self.gamePlayer.name ? this.opponent.gamePlayer : this.self.gamePlayer
            )
          } else {
            losers.push(...[this.self.gamePlayer, this.opponent.gamePlayer])
          }
        } else if (this.self.gamePlayer.score > this.opponent.gamePlayer.score) {
          losers.push(this.opponent.gamePlayer)
        } else {
          losers.push(this.self.gamePlayer)
        }
      }

      if (factionAbilities) {
        for (const factionAbility of factionAbilities) {
          if (factionAbility.key === FactionKey.NilfgaardianEmpire) {
            this.moves[this.moves.length - 1].push({
              userName: factionAbility.gamePlayer.name,
              unitName: 'Nilfgaardian Empire',
              impacts: {
                factionKey: FactionKey.NilfgaardianEmpire,
                number: factionAbility.impacts,
              },
            })
          }
        }
      }

      E2eHelper.endRound({
        self: this.self.gamePlayer,
        opponent: this.opponent.gamePlayer,
        losers,
        gameOver: !!this.victors,
      })
      if (!this.victors) {
        this.moves.push([])
        this.round++
      }
      if (factionAbilities) {
        for (const factionAbility of factionAbilities) {
          if (factionAbility.key === FactionKey.Monsters) {
            if (factionAbility.impacts !== 0) {
              const factionPlayer =
                factionAbility.gamePlayer.name === currentPlayer.gamePlayer.name ? currentPlayer : otherPlayer
              const game = await factionPlayer.client.getGame(this.gameId)
              const gamePlayer = game.players.find((player) => player.user.name === factionAbility.gamePlayer.name)
              if (!gamePlayer) {
                throw Error(`Could not find game player "${factionAbility.gamePlayer.name}" on updated game`)
              }
              const previousRound = gamePlayer.rounds[this.round - 2]
              const previousRoundUnits = [
                ...previousRound.close.units,
                ...previousRound.ranged.units,
                ...previousRound.siege.units,
              ]
              const previousRoundEligibleIds = previousRoundUnits
                .filter((unit) => !unit.unit.hero && !unit.unit.special)
                .map((unit) => unit.unit.id)
              let preservedUnit:
                | {
                    unit: FieldUnit
                    combat: Combat
                  }
                | undefined = undefined
              const closeUnit = gamePlayer.rounds[this.round - 1].close.units.find((unit) =>
                previousRoundEligibleIds.includes(unit.unit.id)
              )
              if (closeUnit) {
                preservedUnit = {
                  combat: Combat.Close,
                  unit: closeUnit,
                }
              } else {
                const rangedUnit = gamePlayer.rounds[this.round - 1].ranged.units.find((unit) =>
                  previousRoundEligibleIds.includes(unit.unit.id)
                )
                if (rangedUnit) {
                  preservedUnit = {
                    combat: Combat.Ranged,
                    unit: rangedUnit,
                  }
                } else {
                  const siegeUnit = gamePlayer.rounds[this.round - 1].siege.units.find((unit) =>
                    previousRoundEligibleIds.includes(unit.unit.id)
                  )
                  if (siegeUnit) {
                    preservedUnit = {
                      combat: Combat.Siege,
                      unit: siegeUnit,
                    }
                  }
                }
              }
              if (!preservedUnit) {
                throw Error(
                  `Could not find preserved unit from previous round units: "${JSON.stringify([...gamePlayer.rounds[this.round - 1].close.units, ...gamePlayer.rounds[this.round - 1].ranged.units, ...gamePlayer.rounds[this.round - 1].siege.units])}"`
                )
              }
              const preservedStrength =
                preservedUnit.unit.effectiveStrength === undefined || preservedUnit.unit.effectiveStrength === null
                  ? preservedUnit.unit.unit.strength || 0
                  : preservedUnit.unit.effectiveStrength
              factionAbility.gamePlayer.score = (factionAbility.gamePlayer.score || 0) + preservedStrength
              if (preservedUnit.combat === Combat.Close && factionAbility.gamePlayer.close?.units) {
                factionAbility.gamePlayer.close.units.push({
                  name: preservedUnit.unit.unit.name,
                  effectiveStrength: preservedUnit.unit.effectiveStrength || preservedUnit.unit.unit.strength || 0,
                  strength: preservedUnit.unit.unit.strength || 0,
                })
                factionAbility.gamePlayer.close.score += preservedStrength
              } else if (preservedUnit.combat === Combat.Ranged && factionAbility.gamePlayer.ranged?.units) {
                factionAbility.gamePlayer.ranged.units.push({
                  name: preservedUnit.unit.unit.name,
                  effectiveStrength: preservedUnit.unit.effectiveStrength || preservedUnit.unit.unit.strength || 0,
                  strength: preservedUnit.unit.unit.strength || 0,
                })
                factionAbility.gamePlayer.ranged.score += preservedStrength
              } else if (preservedUnit.combat === Combat.Siege && factionAbility.gamePlayer.siege?.units) {
                factionAbility.gamePlayer.siege.units.push({
                  name: preservedUnit.unit.unit.name,
                  effectiveStrength: preservedUnit.unit.effectiveStrength || preservedUnit.unit.unit.strength || 0,
                  strength: preservedUnit.unit.unit.strength || 0,
                })
                factionAbility.gamePlayer.siege.score += preservedStrength
              }
            }
            this.moves[this.moves.length - 1].push({
              userName: factionAbility.gamePlayer.name,
              unitName: 'Monsters',
              impacts: {
                factionKey: FactionKey.Monsters,
                number: factionAbility.impacts,
              },
            })
          } else if (factionAbility.key === FactionKey.NorthernRealms) {
            factionAbility.gamePlayer.hand = (factionAbility.gamePlayer.hand || 0) + factionAbility.impacts
            factionAbility.gamePlayer.undrawn = (factionAbility.gamePlayer.undrawn || 0) - factionAbility.impacts
            const factionPlayer =
              factionAbility.gamePlayer.name === currentPlayer.gamePlayer.name ? currentPlayer : otherPlayer
            const previousHands = factionPlayer.deck.hand
            const previousUndrawns = factionPlayer.deck.undrawn
            const newDeck = await factionPlayer.client.getGameDeck(this.gameId)
            if (newDeck.hand.length !== previousHands.length + factionAbility.impacts) {
              throw Error(
                `New deck has "${newDeck.hand.length}" units in hand when "${previousHands.length + factionAbility.impacts}" expected`
              )
            }
            if (newDeck.undrawn.length !== previousUndrawns.length - factionAbility.impacts) {
              throw Error(
                `New deck has "${newDeck.undrawn.length}" units in undrawn when "${previousUndrawns.length - factionAbility.impacts}" expected`
              )
            }
            const undrawnsMoved = previousUndrawns.filter(
              (prevUndrawn) => !newDeck.undrawn.some((undrawn) => undrawn.unit.id === prevUndrawn.unit.id)
            )
            if (undrawnsMoved.length !== factionAbility.impacts) {
              throw Error(`Expected "${factionAbility.impacts}" undrawns moved but found "${undrawnsMoved.length}"`)
            }
            for (const undrawnMoved of undrawnsMoved) {
              if (!newDeck.hand.some((handUnit) => handUnit.unit.id === undrawnMoved.unit.id)) {
                throw Error(`Expected undrawn "${undrawnMoved.unit.name}" to be in hand but not found`)
              }
            }
            factionPlayer.deck.hand = newDeck.hand
            factionPlayer.deck.undrawn = newDeck.undrawn

            this.moves[this.moves.length - 1].push({
              userName: factionAbility.gamePlayer.name,
              unitName: 'Northern Realms',
              impacts: {
                factionKey: FactionKey.NorthernRealms,
                number: factionAbility.impacts,
              },
              origin: GameUnitOrigin.Undrawn,
            })
          } else if (factionAbility.key === FactionKey.Skellige) {
            factionAbility.gamePlayer.discard = (factionAbility.gamePlayer.discard || 0) - factionAbility.impacts
            const factionPlayer =
              factionAbility.gamePlayer.name === currentPlayer.gamePlayer.name ? currentPlayer : otherPlayer
            const previousDiscards = factionPlayer.deck.discard
            const newDeck = await factionPlayer.client.getGameDeck(this.gameId)
            if (newDeck.discard.length !== previousDiscards.length - factionAbility.impacts) {
              throw Error(
                `New deck has "${newDeck.discard.length}" units in discard when "${previousDiscards.length - factionAbility.impacts}" expected`
              )
            }
            if (newDeck.discard.length !== previousDiscards.length - factionAbility.impacts) {
              throw Error(
                `New deck has "${newDeck.discard.length}" units in discard when "${previousDiscards.length - factionAbility.impacts}" expected`
              )
            }
            const discardsRevived = previousDiscards.filter(
              (previousDiscard) => !newDeck.discard.some((discard) => discard.unit.id === previousDiscard.unit.id)
            )
            if (discardsRevived.length !== factionAbility.impacts) {
              throw Error(`Expected "${factionAbility.impacts}" discards revived but found "${discardsRevived.length}"`)
            }
            factionPlayer.deck.discard = newDeck.discard
            for (const discardRevived of discardsRevived) {
              if (discardRevived.__typename === 'FieldUnit') {
                E2eHelper.addUnitToGamePlayer({
                  player: factionPlayer.gamePlayer,
                  row: discardRevived.row,
                  unitName: discardRevived.unit.name,
                  strength: discardRevived.unit.strength || 0,
                })
              } else {
                throw Error(
                  `Invalid discard "${discardRevived.unit.name}", type "${discardRevived.__typename}" not required "${GameUnitType.Field}"`
                )
              }
            }

            this.moves[this.moves.length - 1].push({
              userName: factionAbility.gamePlayer.name,
              unitName: 'Skellige',
              impacts: {
                factionKey: FactionKey.Skellige,
                number: factionAbility.impacts,
              },
            })
          }
        }
      }
      if (avenging) {
        for (const avenge of avenging) {
          E2eHelper.addUnitToGamePlayer({
            player: avenge.newUnitPlayer,
            row: avenge.row,
            unitName: avenge.name,
            strength: avenge.effectiveStrength,
          })
          this.moves[this.moves.length - 1].push({
            userName: avenge.turn.name,
            unitName: avenge.name,
            combatRow: avenge.row,
            reason: {
              name: avenge.name === 'Bovine Defense Force' ? 'Cow' : 'Kambi',
              type: MoveReasonType.Summon,
            },
            impacts: {
              effectKey: EffectKey.Avenger,
              number: 1,
            },
            origin: GameUnitOrigin.Nondeck,
            targetUserName: avenge.newUnitPlayer.name,
          })
          if (avenge.origin === GameUnitOrigin.Hand) {
            avenge.newUnitPlayer.hand = (avenge.newUnitPlayer.hand || STARTING_HAND_SIZE) - 1
            const deck =
              avenge.newUnitPlayer.name === currentPlayer.gamePlayer.name ? currentPlayer.deck : otherPlayer.deck
            deck.hand = deck.hand.filter((deckUnit) => deckUnit.unit.name !== avenge.name)
          } else if (avenge.origin === GameUnitOrigin.Discard) {
            avenge.newUnitPlayer.discard = (avenge.newUnitPlayer.discard || 0) - 1
            const deck =
              avenge.newUnitPlayer.name === currentPlayer.gamePlayer.name ? currentPlayer.deck : otherPlayer.deck
            deck.discard = deck.discard.filter((deckUnit) => deckUnit.unit.name !== avenge.name)
          }
        }
      }
    }

    if (this.shouldVerify || verify) {
      let hand: (DeckUnit | FieldUnit | WeatherUnit)[] = this.self.deck.hand
      if (deckPartSelected === GameUnitOrigin.Discard) {
        hand = this.self.deck.discard.map((discard) => E2eHelper.unwindGameUnit(discard))
      } else if (deckPartSelected === GameUnitOrigin.Undrawn) {
        hand = this.self.deck.undrawn
      }
      await GamePage.verify({
        opponent: this.opponent.gamePlayer,
        self: this.self.gamePlayer,
        hand,
        moves: this.moves,
        round: this.round,
        victors: this.victors,
        rounds: this.getRoundScores(),
        deckPartSelected,
      })
    }
  }

  private async moveBattlefieldUnitsToDiscard({ player }: { player: GameManagerPlayer }) {
    const closeUnits = player.gamePlayer.close?.units || []
    const rangedUnits = player.gamePlayer.ranged?.units || []
    const siegeUnits = player.gamePlayer.siege?.units || []
    const weatherUnitNames = player.gamePlayer.weathering || []
    const gameUnits = await player.client.getGameUnits({
      gameId: this.gameId,
      playerId: (await player.client.currentUser()).id,
    })
    for (const unit of closeUnits) {
      const index = this.getGameUnitIndex({
        name: unit.name,
        combat: Combat.Close,
        gameUnits,
      })
      const gameUnit = gameUnits.splice(index, 1)[0]
      player.deck.discard.push(gameUnit)
    }
    for (const unit of rangedUnits) {
      const index = this.getGameUnitIndex({
        name: unit.name,
        combat: Combat.Ranged,
        gameUnits,
      })
      const gameUnit = gameUnits.splice(index, 1)[0]
      player.deck.discard.push(gameUnit)
    }
    for (const unit of siegeUnits) {
      const index = this.getGameUnitIndex({
        name: unit.name,
        combat: Combat.Siege,
        gameUnits,
      })
      const gameUnit = gameUnits.splice(index, 1)[0]
      player.deck.discard.push(gameUnit)
    }
    for (const weatherUnitName of weatherUnitNames) {
      const index = this.getGameUnitIndex({
        name: weatherUnitName,
        gameUnits,
      })
      const gameUnit = gameUnits.splice(index, 1)[0]
      player.deck.discard.push(gameUnit)
    }
  }

  private getGameUnitIndex({
    name,
    combat,
    gameUnits,
  }: {
    name: string
    combat?: Combat
    gameUnits: GameUnit[]
  }): number {
    const index = gameUnits.findIndex((gameUnit) => {
      if (gameUnit.unit.name === name) {
        if (gameUnit.__typename === 'FieldUnit') {
          const fieldUnit = gameUnit as FieldUnit
          if (fieldUnit.row === combat) {
            return true
          }
        } else {
          return true
        }
      }
    })
    if (index < 0) {
      throw Error(`Could not find GameUnit for unit "${name}"${combat ? ` in ${toTitleCase(combat)} combat` : ''}`)
    }
    return index
  }

  async verify({
    highlightedHandCard,
    highlightedBattlefieldCard,
    highlightedHistory,
    deckPartSelected = GameUnitOrigin.Hand,
    redraws,
    turnOrder,
  }: {
    highlightedHandCard?: HighlightedHandCard
    highlightedBattlefieldCard?: HighlightedBattlefieldCard
    highlightedHistory?: HighlightedHistory
    impacts?: HistoryImpactMoves[]
    deckPartSelected?: GameUnitOrigin
    redraws?: RedrawPair[]
    turnOrder?: string[] | boolean
  }) {
    let deckPart: (DeckUnit | FieldUnit | WeatherUnit)[]
    if (deckPartSelected === GameUnitOrigin.Hand) {
      deckPart = this.self.deck.hand
    } else if (deckPartSelected === GameUnitOrigin.Undrawn) {
      deckPart = this.self.deck.undrawn
    } else if (deckPartSelected === GameUnitOrigin.Discard) {
      deckPart = this.self.deck.discard.map((discard) => E2eHelper.unwindGameUnit(discard))
    } else {
      throw Error(
        `Invalid deckPartShown "${deckPartSelected}", must be one of "${JSON.stringify([GameUnitOrigin.Discard, GameUnitOrigin.Hand, GameUnitOrigin.Undrawn])}"`
      )
    }
    await GamePage.verify({
      opponent: this.opponent.gamePlayer,
      self: this.self.gamePlayer,
      hand: deckPart,
      moves: this.moves,
      round: this.round,
      victors: this.victors,
      rounds: this.getRoundScores(),
      highlightedHandCard,
      highlightedBattlefieldCard,
      highlightedHistory,
      deckPartSelected,
      redraws,
      turnOrder,
    })
  }

  getHandUnit({ name, opponent }: { name: string; opponent?: boolean }): DeckUnit {
    return E2eHelper.getHandUnit({
      deck: opponent ? this.opponent.deck : this.self.deck,
      name,
    })
  }

  switchPlayers() {
    const self = this.self
    const opponent = this.opponent
    this.self = opponent
    this.opponent = self
  }

  private getRoundScores(): RoundScores[] {
    const roundScores: RoundScores[] = []
    if (this.victors && this.self.roundScores && this.opponent.roundScores) {
      for (let i = 0; i < this.round; i++) {
        roundScores.push({
          self: this.self.roundScores[i] || 0,
          opponent: this.opponent.roundScores[i] || 0,
        })
      }
    }
    return roundScores
  }
}

export default async function createGameManager({
  label,
  self,
  opponent,
  opponentFirst,
  ready = true,
}: {
  label: string
  self?: GameManagerSetupPlayer
  opponent?: GameManagerSetupPlayer
  opponentFirst?: boolean
  ready?: boolean
}): Promise<GameManager> {
  const selfUser = await new ApiClient({}).addUser({
    name: `self-${label}`,
  })
  const opponentUser = await new ApiClient({}).addUser({
    name: `opponent-${label}`,
  })
  const selfClient = new ApiClient({
    username: selfUser.name,
  })
  const opponentClient = new ApiClient({
    username: opponentUser.name,
  })

  const game = await selfClient.addGame([opponentUser.name])

  const selfFaction = self?.faction
    ? self.faction
    : opponent?.faction === FactionKey.ScoiaTael
      ? FactionKey.NorthernRealms
      : FactionKey.ScoiaTael
  const opponentFaction = opponent?.faction
    ? opponent.faction
    : selfFaction === FactionKey.ScoiaTael
      ? FactionKey.NorthernRealms
      : FactionKey.ScoiaTael
  const selfDeck = await selfClient.addDeck({
    faction: selfFaction,
    leaderName: self?.leader || getDefaultLeaderName(selfFaction),
    name: `self-deck-${label}`,
    unitNames:
      self?.deckUnitNames ||
      (await E2eHelper.getUnitsForDeck({
        client: selfClient,
        faction: selfFaction,
        specials: [...(self?.specialUnitNames || []), ...(self?.handUnitNames || [])],
        ignores: self?.ignoreUnitNames,
      })),
  })
  const opponentDeck = await opponentClient.addDeck({
    faction: opponentFaction,
    leaderName: opponent?.leader || getDefaultLeaderName(opponentFaction),
    name: `opponent-deck-${label}`,
    unitNames:
      opponent?.deckUnitNames ||
      (await E2eHelper.getUnitsForDeck({
        client: opponentClient,
        faction: opponentFaction,
        specials: [...(opponent?.specialUnitNames || []), ...(opponent?.handUnitNames || [])],
        ignores: opponent?.ignoreUnitNames,
      })),
  })

  await selfClient.setDeck({
    deckId: selfDeck.id,
    gameId: game.id,
  })
  await opponentClient.setDeck({
    deckId: opponentDeck.id,
    gameId: game.id,
  })

  const firstPlayerId = opponentFirst ? opponentUser.id : selfUser.id
  const secondPlayerId = opponentFirst ? selfUser.id : opponentUser.id
  const moves: (HistoryMove | HistoryPass)[][] = [[]]
  const singleScoiatael =
    (selfFaction === FactionKey.ScoiaTael && opponentFaction !== FactionKey.ScoiaTael) ||
    (opponentFaction === FactionKey.ScoiaTael && selfFaction !== FactionKey.ScoiaTael)
  const bothScoiatael = selfFaction === FactionKey.ScoiaTael && opponentFaction === FactionKey.ScoiaTael
  if (singleScoiatael) {
    if (ready !== false) {
      const scoiataelClient = selfFaction === FactionKey.ScoiaTael ? selfClient : opponentClient
      await scoiataelClient.setOrder({
        gameId: game.id,
        userIds: [firstPlayerId, secondPlayerId],
      })
      moves[0].push({
        round: 1,
        unitName: "Scoia'tael",
        userName: selfFaction === FactionKey.ScoiaTael ? selfUser.name : opponentUser.name,
        impacts: {
          factionKey: FactionKey.ScoiaTael,
          number: 2,
        },
      })
    }
  } else {
    await setTurnOrder({
      gameId: game.id,
      mongoConnectionString: env.MONGO_URL,
      mongoDatabaseName: env.MONGO_DB,
      userIds: [firstPlayerId, secondPlayerId],
    })
    if (bothScoiatael) {
      moves[0].push({
        round: 1,
        unitName: "Scoia'tael",
        userName: selfUser.name,
        impacts: {
          factionKey: FactionKey.ScoiaTael,
          number: 0,
        },
      })
      moves[0].push({
        round: 1,
        unitName: "Scoia'tael",
        userName: opponentUser.name,
        impacts: {
          factionKey: FactionKey.ScoiaTael,
          number: 0,
        },
      })
    }
  }

  let updatedGame: Game
  if (ready) {
    await selfClient.ready(game.id)
    updatedGame = await opponentClient.ready(game.id)
  } else {
    updatedGame = await selfClient.getGame(game.id)
  }

  if (self?.handUnitNames) {
    await ensureUnitsInHand({
      gameId: game.id,
      mongoConnectionString: env.MONGO_URL,
      mongoDatabaseName: env.MONGO_DB,
      unitNames: self.handUnitNames,
      userId: selfUser.id,
      excludeNames: self.excludeHandUnitNames,
    })
  }
  if (opponent?.handUnitNames) {
    await ensureUnitsInHand({
      gameId: game.id,
      mongoConnectionString: env.MONGO_URL,
      mongoDatabaseName: env.MONGO_DB,
      unitNames: opponent.handUnitNames,
      userId: opponentUser.id,
      excludeNames: opponent.excludeHandUnitNames,
    })
  }

  const selfGameDeck = await selfClient.getGameDeck(game.id)
  const opponentGameDeck = await opponentClient.getGameDeck(game.id)
  const playerTurn = ready === false ? PlayerTurn.Future : PlayerTurn.Current
  return new GameManager({
    gameId: game.id,
    self: {
      client: selfClient,
      deck: selfGameDeck,
      gamePlayer: E2eHelper.getGamePlayer({
        player: {
          user: selfUser,
          client: selfClient,
          deck: selfDeck,
          gameDeck: selfGameDeck,
        },
        turn: updatedGame.turn?.user.id === selfUser.id ? playerTurn : undefined,
        ready: ready === undefined ? true : ready,
        passed: ready === false ? undefined : false,
        score: 0,
      }),
    },
    opponent: {
      client: opponentClient,
      deck: opponentGameDeck,
      gamePlayer: E2eHelper.getGamePlayer({
        player: {
          user: opponentUser,
          client: opponentClient,
          deck: opponentDeck,
          gameDeck: opponentGameDeck,
        },
        turn: updatedGame.turn?.user.id === opponentUser.id ? playerTurn : undefined,
        ready: ready === undefined ? true : ready,
        score: 0,
      }),
    },
    moves,
  })
}

function getDefaultLeaderName(faction: FactionKey): string {
  if (faction === FactionKey.Monsters) {
    return 'Eredin King of the Wild Hunt'
  }
  if (faction === FactionKey.NilfgaardianEmpire) {
    return 'Emhyr var Emreis His Imperial Majesty'
  }
  if (faction === FactionKey.NorthernRealms) {
    return 'Foltest Lord Commander of the North'
  }
  if (faction === FactionKey.ScoiaTael) {
    return 'Francesca Findabair Pureblood Elf'
  }
  if (faction === FactionKey.Skellige) {
    return 'Crach an Craite'
  }
  throw Error(`Cannot determine leader for invalid faction key "${faction}"`)
}

interface GameManagerSetupPlayer {
  faction: FactionKey
  leader?: string
  deckUnitNames?: string[]
  specialUnitNames?: string[]
  handUnitNames?: string[]
  ignoreUnitNames?: string[]
  excludeHandUnitNames?: string[]
}

interface GameManagerPlayer {
  gamePlayer: GamePlayerExpected
  deck: GameDeck
  client: ApiClient
  roundScores?: number[]
}

interface FactionAbility {
  gamePlayer: GamePlayerExpected
  key: FactionKey
  impacts: number
}
