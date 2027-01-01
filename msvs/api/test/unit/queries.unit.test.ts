import { jest } from '@jest/globals'

import { Application, Setting, SettingKey, SettingType } from '@gwent-oss/graphql-schema/resolver-typings'
import ApplicationQuery from '../../src/graphql/resolvers/queries/application-query.js'
import CurrentUserQuery from '../../src/graphql/resolvers/queries/current-user-query.js'
import DecksQuery from '../../src/graphql/resolvers/queries/decks-query.js'
import FactionsQuery from '../../src/graphql/resolvers/queries/factions-query.js'
import GameDeckQuery from '../../src/graphql/resolvers/queries/game-deck-query.js'
import GameQuery from '../../src/graphql/resolvers/queries/game-query.js'
import GamesQuery from '../../src/graphql/resolvers/queries/games-query.js'
import LeadersQuery from '../../src/graphql/resolvers/queries/leaders-query.js'
import resolvers from '../../src/graphql/resolvers/resolvers.js'
import SettingsQuery from '../../src/graphql/resolvers/queries/settings-query.js'
import TestUtil from '../util/test-util.js'
import UnitsQuery from '../../src/graphql/resolvers/queries/units-query.js'
import UsernameAvailableQuery from '../../src/graphql/resolvers/queries/username-available.js'

describe('queries', () => {
  describe('getQueries', () => {
    it('calls queries and mutations', async () => {
      const application: Application = {
        build: 1,
        version: '0.1.0',
      }
      const currentUser = TestUtil.getUser({})
      const decks = [TestUtil.getDeck({})]
      const factions = [TestUtil.getFaction({})]
      const game = TestUtil.getGame({})
      const gameDeck = TestUtil.getGameDeck({})
      const games = [TestUtil.getGame({}), TestUtil.getGame({})]
      const leaders = [TestUtil.getLeader({}), TestUtil.getLeader({})]
      const settings: Setting[] = [
        {
          key: SettingKey.SessionTimeoutSeconds,
          label: 'setting-label',
          type: SettingType.Number,
          value: '5',
        },
      ]
      const units = [TestUtil.getUnit({}), TestUtil.getUnit({})]
      const usernameAvailable = true

      const applicationSpy = jest.spyOn(ApplicationQuery, 'application').mockResolvedValue(application)
      const currentUserSpy = jest.spyOn(CurrentUserQuery, 'currentUser').mockReturnValue(currentUser)
      const decksSpy = jest.spyOn(DecksQuery, 'decks').mockResolvedValue(decks)
      const factionsSpy = jest.spyOn(FactionsQuery, 'factions').mockResolvedValue(factions)
      const gameSpy = jest.spyOn(GameQuery, 'game').mockResolvedValue(game)
      const gameDeckSpy = jest.spyOn(GameDeckQuery, 'gameDeck').mockResolvedValue(gameDeck)
      const gamesSpy = jest.spyOn(GamesQuery, 'games').mockResolvedValue(games)
      const leadersSpy = jest.spyOn(LeadersQuery, 'leaders').mockResolvedValue(leaders)
      const settingsSpy = jest.spyOn(SettingsQuery, 'settings').mockReturnValue(settings)
      const unitsSpy = jest.spyOn(UnitsQuery, 'units').mockResolvedValue(units)
      const usernameAvailableSpy = jest
        .spyOn(UsernameAvailableQuery, 'usernameAvailable')
        .mockResolvedValue(usernameAvailable)

      await verifyOperation(resolvers.Query?.application, applicationSpy, application)
      await verifyOperation(resolvers.Query?.currentUser, currentUserSpy, currentUser)
      await verifyOperation(resolvers.Query?.decks, decksSpy, decks)
      await verifyOperation(resolvers.Query?.factions, factionsSpy, factions)
      await verifyOperation(resolvers.Query?.game, gameSpy, game)
      await verifyOperation(resolvers.Query?.gameDeck, gameDeckSpy, gameDeck)
      await verifyOperation(resolvers.Query?.games, gamesSpy, games)
      await verifyOperation(resolvers.Query?.leaders, leadersSpy, leaders)
      await verifyOperation(resolvers.Query?.settings, settingsSpy, settings)
      await verifyOperation(resolvers.Query?.units, unitsSpy, units)
      await verifyOperation(resolvers.Query?.usernameAvailable, usernameAvailableSpy, usernameAvailable)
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
