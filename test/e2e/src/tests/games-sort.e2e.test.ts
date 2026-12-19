import ApiClient from '../util/api-client.js'
import { E2eCtx, getFixtureCtx, getScenario, getTestCtx } from '../util/e2e-ctx.js'
import { E2eHelper } from '../util/e2e-helper.js'
import { FactionKey, Game, GamePlayer } from '@gwent-oss/node-client'
import GamesPage, { GameInList } from '../page-objects/games-page.js'
import LoginPage from '../page-objects/login-page.js'
import { SORT_FIELD } from '@gwent-oss/graphql-schema/games-filter'

interface GamesSortTestCtx extends E2eCtx {
  username: string
  opponent: string
  game1: Game
  game2: Game
}
const fixture = getFixtureCtx<E2eCtx, GamesSortTestCtx>()
const test = getTestCtx<E2eCtx, GamesSortTestCtx>()

fixture('Games Sort')
  .page(GamesPage.getUrl())
  .beforeEach(async (t) => {
    const scenario = getScenario(t)
    t.ctx.username = `${scenario}-user-${t.ctx.start}`
    t.ctx.opponent = `${scenario}-opponent-${t.ctx.start}`
    await new ApiClient({}).addUser({
      name: t.ctx.username,
    })
    await new ApiClient({}).addUser({
      name: t.ctx.opponent,
    })
    const client1 = new ApiClient({
      username: t.ctx.username,
    })
    const client2 = new ApiClient({
      username: t.ctx.opponent,
    })
    t.ctx.game1 = await client1.addGame([t.ctx.opponent])
    t.ctx.game2 = await client2.addGame([t.ctx.username])
    const deck1 = await client1.addDeck({
      faction: FactionKey.Monsters,
      leaderName: 'Eredin Bringer of Death',
      name: `${scenario}-deck-1-${t.ctx.start}`,
      unitNames: await E2eHelper.getUnitsForDeck({
        client: client1,
        faction: FactionKey.Monsters,
      }),
    })
    const deck2 = await client2.addDeck({
      faction: FactionKey.Skellige,
      leaderName: 'King Bran',
      name: `${scenario}-deck-2-${t.ctx.start}`,
      unitNames: await E2eHelper.getUnitsForDeck({
        client: client2,
        faction: FactionKey.Skellige,
      }),
    })
    await client1.setDeck({
      deckId: deck1.id,
      gameId: t.ctx.game2.id,
    })
    await client2.setDeck({
      deckId: deck2.id,
      gameId: t.ctx.game2.id,
    })
    await client1.ready(t.ctx.game2.id)
    await client2.ready(t.ctx.game2.id)
    t.ctx.game1 = await client1.getGame(t.ctx.game1.id)
    t.ctx.game2 = await client2.getGame(t.ctx.game2.id)
    await LoginPage.login({
      username: t.ctx.username,
    })
  })

test('Sorts by updated ascending by default', async (t) => {
  await verifySortOrder({
    ctx: t.ctx,
    first: false,
  })
})

test('Sorts by updated descending', async (t) => {
  await GamesPage.changeSortOrder()
  await verifySortOrder({
    ctx: t.ctx,
    first: true,
  })
})

test('Sorts by created ascending', async (t) => {
  await GamesPage.setSortField(SORT_FIELD.Created)
  await verifySortOrder({
    ctx: t.ctx,
    first: false,
  })
})

test('Sorts by created descending', async (t) => {
  await GamesPage.setSortField(SORT_FIELD.Created)
  await GamesPage.changeSortOrder()
  await verifySortOrder({
    ctx: t.ctx,
    first: true,
  })
})

test('Sorts by owner ascending', async (t) => {
  await GamesPage.setSortField(SORT_FIELD.Creator)
  await verifySortOrder({
    ctx: t.ctx,
    first: false,
  })
})

test('Sorts by owner descending', async (t) => {
  await GamesPage.setSortField(SORT_FIELD.Creator)
  await GamesPage.changeSortOrder()
  await verifySortOrder({
    ctx: t.ctx,
    first: true,
  })
})

test('Sorts by status ascending', async (t) => {
  await GamesPage.setSortField(SORT_FIELD.Status)
  await verifySortOrder({
    ctx: t.ctx,
    first: false,
  })
})

test('Sorts by status descending', async (t) => {
  await GamesPage.setSortField(SORT_FIELD.Status)
  await GamesPage.changeSortOrder()
  await verifySortOrder({
    ctx: t.ctx,
    first: true,
  })
})

async function verifySortOrder({ ctx, first }: { first: boolean; ctx: GamesSortTestCtx }) {
  const game1: GameInList = {
    created: ctx.game1.created,
    owner: ctx.game1.creator.name,
    players: ctx.game1.players.map((player: GamePlayer) => player.user.name),
    status: ctx.game1.status,
  }
  const game2: GameInList = {
    created: ctx.game2.created,
    owner: ctx.game2.creator.name,
    players: ctx.game2.players.map((player: GamePlayer) => player.user.name),
    status: ctx.game2.status,
    factions: ctx.game2.players.map((player: GamePlayer) => player.faction?.key as FactionKey),
  }
  await GamesPage.verify({
    games: [first ? game1 : game2, first ? game2 : game1],
  })
}
