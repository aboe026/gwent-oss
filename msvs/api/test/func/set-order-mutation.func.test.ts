import { GraphQLError, graphql } from 'graphql'
import { ObjectId } from 'mongodb'

import { addDeck, addGame, addUser, setDeck, setOrder } from './util/graphql-util.js'
import { expectizeGame, expectizeGamePlayer, expectizeMoveFaction, expectizePlayerRound } from './util/expect-util.js'
import { FactionKey, Game, GameStatus } from '@gwent-oss/graphql-schema/resolver-typings'
import { getGameFragment } from './util/fragment-util.js'
import { NOT_AUTHORIZED_MESSAGE } from '@gwent-oss/constants'
import schema from '../../src/graphql/executable-schema.js'
import TestUtil from '../util/test-util.js'

describe('set-order-mutation', () => {
  describe('setOrder', () => {
    describe('invalid', () => {
      it('throws error if invalid game ID', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const gameId = 'invalid'
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${gameId}"
                users: ["${user1.id}", "${user2.id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`Game ID "${gameId}" not a valid MongoDB ObjectId.`)],
        })
      })
      it('throws error if invalid user ID', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const userId = 'invalid'
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${userId}", "${user2.id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`User ID "${userId}" not a valid MongoDB ObjectId.`)],
        })
      })
      it('throws error if game does not exist', async () => {
        const name = `setOrder-${Date.now()}`
        const user = await addUser(name)
        const id = new ObjectId()
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${id.toString()}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(NOT_AUTHORIZED_MESSAGE)],
        })
      })
      it('throws error if player not part of game', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const name3 = `setOrder-3-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        await addUser(name3)
        const game = await addGame({
          opponentNames: [name3],
          creator: user2,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(NOT_AUTHORIZED_MESSAGE)],
        })
      })
      it('throws error if no decks set', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [
            new GraphQLError(
              `Invalid game status "${GameStatus.Decking}": Can only set order for game with status "${GameStatus.Ordering}".`
            ),
          ],
        })
      })
      it('throws error if only self deck set', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-deck-self-${Date.now()}`,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck.id,
          gameId: game.id,
          userId: user1.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [
            new GraphQLError(
              `Invalid game status "${GameStatus.Decking}": Can only set order for game with status "${GameStatus.Ordering}".`
            ),
          ],
        })
      })
      it('throws error if only opponent deck set', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-deck-opponent-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck.id,
          gameId: game.id,
          userId: user2.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [
            new GraphQLError(
              `Invalid game status "${GameStatus.Decking}": Can only set order for game with status "${GameStatus.Ordering}".`
            ),
          ],
        })
      })
      it('throws error if order already set', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.Monsters,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        await setOrder({
          gameId: game.id,
          users: [user1.id, user2.id],
          userId: user1.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [
            new GraphQLError(
              `Invalid game status "${GameStatus.Redrawing}": Can only set order for game with status "${GameStatus.Ordering}".`
            ),
          ],
        })
      })
      it('throws error if setting explicit order with deck that is not scoiatael', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${user1.id}", "${user2.id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [
            new GraphQLError(
              `Setting order not allowed when another player has deck faction of "${FactionKey.ScoiaTael}".`
            ),
          ],
        })
      })
      it('throws error if setting implicit order with deck that is not scoiatael', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [
            new GraphQLError(
              `Setting order not allowed when another player has deck faction of "${FactionKey.ScoiaTael}".`
            ),
          ],
        })
      })
      it('throws error if first user not a player on game', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const id = new ObjectId().toString()
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${id}", "${user2.id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`User(s) ["${id}"] are not players on game.`)],
        })
      })
      it('throws error if second user not a player on game', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const id = new ObjectId().toString()
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${user1.id}", "${id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`User(s) ["${id}"] are not players on game.`)],
        })
      })
      it('throws error if all users not a player on game', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const id1 = new ObjectId().toString()
        const id2 = new ObjectId().toString()
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${id1}", "${id2}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`User(s) ["${id1}","${id2}"] are not players on game.`)],
        })
      })
      it('throws error if not all players specified', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${user1.id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`Users count of "1" does not match required count of "2".`)],
        })
      })
      it('throws error if duplicate players specified', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        await expect(
          graphql({
            schema,
            source: `mutation {
              setOrder(
                game: "${game.id}"
                users: ["${user1.id}", "${user1.id}"]
              ) {
                ${getGameFragment()}
              }
            }`,
            contextValue: {
              session: {
                user: {
                  _id: user1.id,
                },
              },
            },
          })
        ).resolves.toEqual({
          data: null,
          errors: [new GraphQLError(`Duplicate user(s) ["${user1.id}"] not allowed.`)],
        })
      })
    })
    describe('valid', () => {
      it('explicit order self first', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        const gameDeck1 = await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        const gameDeck2 = await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const response = await graphql({
          schema,
          source: `mutation {
            setOrder(
              game: "${game.id}"
              users: ["${user1.id}", "${user2.id}"]
            ) {
              ${getGameFragment()}
            }
          }`,
          contextValue: {
            session: {
              user: {
                _id: user1.id,
              },
            },
          },
        })
        const gamePlayer1 = expectizeGamePlayer({
          gameDeck: gameDeck1,
          user: user1,
          order: 0,
          rounds: [
            expectizePlayerRound({
              moves: [
                expectizeMoveFaction({
                  faction: deck1.faction,
                  impacts: [
                    TestUtil.getImpact({
                      user: user1,
                    }),
                    TestUtil.getImpact({
                      user: user2,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
        expect(response).toEqual({
          data: {
            setOrder: expectizeGame({
              creator: user1,
              players: [
                gamePlayer1,
                expectizeGamePlayer({
                  gameDeck: gameDeck2,
                  user: user2,
                  order: 1,
                  rounds: [expectizePlayerRound({})],
                }),
              ],
              status: GameStatus.Redrawing,
              turn: gamePlayer1,
              round: 1,
            }),
          },
        })
      })
      it('explicit order self second', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        const gameDeck1 = await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        const gameDeck2 = await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const response = await graphql({
          schema,
          source: `mutation {
            setOrder(
              game: "${game.id}"
              users: ["${user2.id}", "${user1.id}"]
            ) {
              ${getGameFragment()}
            }
          }`,
          contextValue: {
            session: {
              user: {
                _id: user1.id,
              },
            },
          },
        })
        const gamePlayer2 = expectizeGamePlayer({
          gameDeck: gameDeck2,
          user: user2,
          order: 0,
          rounds: [expectizePlayerRound({})],
        })
        expect(response).toEqual({
          data: {
            setOrder: expectizeGame({
              creator: user1,
              players: [
                expectizeGamePlayer({
                  gameDeck: gameDeck1,
                  user: user1,
                  order: 1,
                  rounds: [
                    expectizePlayerRound({
                      moves: [
                        expectizeMoveFaction({
                          faction: deck1.faction,
                          impacts: [
                            TestUtil.getImpact({
                              user: user2,
                            }),
                            TestUtil.getImpact({
                              user: user1,
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                gamePlayer2,
              ],
              status: GameStatus.Redrawing,
              turn: gamePlayer2,
              round: 1,
            }),
          },
        })
      })
      it('random order with scoiatael', async () => {
        const name1 = `setOrder-1-${Date.now()}`
        const name2 = `setOrder-2-${Date.now()}`
        const user1 = await addUser(name1)
        const user2 = await addUser(name2)
        const game = await addGame({
          opponentNames: [name2],
          creator: user1,
        })
        const deck1 = await addDeck({
          faction: FactionKey.ScoiaTael,
          name: `setOrder-${Date.now()}`,
          userId: user1.id,
        })
        const deck2 = await addDeck({
          faction: FactionKey.NorthernRealms,
          name: `setOrder-${Date.now()}`,
          userId: user2.id,
        })
        const gameDeck1 = await setDeck({
          deckId: deck1.id,
          gameId: game.id,
          userId: user1.id,
        })
        const gameDeck2 = await setDeck({
          deckId: deck2.id,
          gameId: game.id,
          userId: user2.id,
        })
        const response = await graphql({
          schema,
          source: `mutation {
            setOrder(
              game: "${game.id}"
            ) {
              ${getGameFragment()}
            }
          }`,
          contextValue: {
            session: {
              user: {
                _id: user1.id,
              },
            },
          },
        })
        const selfFirst = (response.data?.setOrder as Game).turn?.user.id === user1.id
        const gamePlayer1 = expectizeGamePlayer({
          gameDeck: gameDeck1,
          user: user1,
          order: selfFirst ? 0 : 1,
          rounds: [
            expectizePlayerRound({
              moves: [
                expectizeMoveFaction({
                  faction: deck1.faction,
                  impacts: [
                    TestUtil.getImpact({
                      user: selfFirst ? user1 : user2,
                    }),
                    TestUtil.getImpact({
                      user: selfFirst ? user2 : user1,
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
        const gamePlayer2 = expectizeGamePlayer({
          gameDeck: gameDeck2,
          user: user2,
          order: selfFirst ? 1 : 0,
          rounds: [expectizePlayerRound({})],
        })
        expect(response).toEqual({
          data: {
            setOrder: expectizeGame({
              creator: user1,
              players: [gamePlayer1, gamePlayer2],
              status: GameStatus.Redrawing,
              turn: selfFirst ? gamePlayer1 : gamePlayer2,
              round: 1,
            }),
          },
        })
      })
    })
  })
})
