import { jest } from '@jest/globals'

import AddDeckMutation from '../../src/graphql/resolvers/mutations/add-deck/add-deck-mutation.js'
import AddGameMutation from '../../src/graphql/resolvers/mutations/add-game/add-game-mutation.js'
import AddUserMutation from '../../src/graphql/resolvers/mutations/add-user/add-user-mutation.js'
import LoginMutation from '../../src/graphql/resolvers/mutations/login/login-mutation.js'
import LogoutMutation from '../../src/graphql/resolvers/mutations/logout/logout-mutation.js'
import PlayPassMutation from '../../src/graphql/resolvers/mutations/play-pass/play-pass-mutation.js'
import PlayUnitMutation from '../../src/graphql/resolvers/mutations/play-unit/play-unit-mutation.js'
import ReadyMutation from '../../src/graphql/resolvers/mutations/ready/ready-mutation.js'
import RedrawMutation from '../../src/graphql/resolvers/mutations/redraw/redraw-mutation.js'
import resolvers from '../../src/graphql/resolvers/resolvers.js'
import SetDeckMutation from '../../src/graphql/resolvers/mutations/set-deck/set-deck-mutation.js'
import SetOrderMutation from '../../src/graphql/resolvers/mutations/set-order/set-order-mutation.js'
import TestUtil from '../util/test-util.js'

describe('mutations', () => {
  describe('getMutations', () => {
    it('calls mutation functions', async () => {
      const deck = TestUtil.getDeck({})
      const addedGame = TestUtil.getGame({})
      const addedUser = TestUtil.getUser({})
      const loggedInUser = TestUtil.getUser({})
      const loggedOut = true
      const passedGame = TestUtil.getGame({})
      const playedGame = TestUtil.getGame({})
      const readyGame = TestUtil.getGame({})
      const redraw = TestUtil.getDeckUnit({})
      const gameDeck = TestUtil.getGameDeck({})
      const orderedGame = TestUtil.getGame({})

      const addDeckSpy = jest.spyOn(AddDeckMutation, 'addDeckMutation').mockResolvedValue(deck)
      const addGameSpy = jest.spyOn(AddGameMutation, 'addGameMutation').mockResolvedValue(addedGame)
      const addUserSpy = jest.spyOn(AddUserMutation, 'addUserMutation').mockResolvedValue(addedUser)
      const loginSpy = jest.spyOn(LoginMutation, 'loginMutation').mockResolvedValue(loggedInUser)
      const logoutSpy = jest.spyOn(LogoutMutation, 'logoutMutation').mockReturnValue(loggedOut)
      const playPassSpy = jest.spyOn(PlayPassMutation, 'playPassMutation').mockResolvedValue(passedGame)
      const playUnitSpy = jest.spyOn(PlayUnitMutation, 'playUnitMutation').mockResolvedValue(playedGame)
      const readySpy = jest.spyOn(ReadyMutation, 'readyMutation').mockResolvedValue(readyGame)
      const redrawSpy = jest.spyOn(RedrawMutation, 'redrawMutation').mockResolvedValue(redraw)
      const setDeckSpy = jest.spyOn(SetDeckMutation, 'setDeckMutation').mockResolvedValue(gameDeck)
      const setOrderSpy = jest.spyOn(SetOrderMutation, 'setOrderMutation').mockResolvedValue(orderedGame)

      await verifyOperation(resolvers.Mutation?.addDeck, addDeckSpy, deck)
      await verifyOperation(resolvers.Mutation?.addGame, addGameSpy, addedGame)
      await verifyOperation(resolvers.Mutation?.addUser, addUserSpy, addedUser)
      await verifyOperation(resolvers.Mutation?.login, loginSpy, loggedInUser)
      await verifyOperation(resolvers.Mutation?.logout, logoutSpy, loggedOut)
      await verifyOperation(resolvers.Mutation?.playPass, playPassSpy, passedGame)
      await verifyOperation(resolvers.Mutation?.playUnit, playUnitSpy, playedGame)
      await verifyOperation(resolvers.Mutation?.ready, readySpy, readyGame)
      await verifyOperation(resolvers.Mutation?.redraw, redrawSpy, redraw)
      await verifyOperation(resolvers.Mutation?.setDeck, setDeckSpy, gameDeck)
      await verifyOperation(resolvers.Mutation?.setOrder, setOrderSpy, orderedGame)
    })
  })
})

async function verifyOperation(queryOrMutation: any, spy: any, expected: any) {
  if (queryOrMutation) {
    await expect(queryOrMutation()).resolves.toEqual(expected)
  } else {
    expect(queryOrMutation).not.toEqual(undefined)
  }
  expect(spy.mock.calls).toEqual([[]])
}
