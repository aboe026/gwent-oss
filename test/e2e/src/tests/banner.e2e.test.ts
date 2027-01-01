import AboutPage from '../page-objects/about-page.js'
import Banner from '../components/banner.js'
import DecksPage from '../page-objects/decks-page.js'
import { E2eCtx, getFixtureCtx, getTestCtx } from '../util/e2e-ctx.js'
import E2eUtil from '../util/e2e-util.js'
import env from '../util/e2e-env.js'
import HomePage from '../page-objects/home-page.js'
import ProfilePage from '../page-objects/profile-page.js'
import SignupPage from '../page-objects/signup-page.js'

const fixture = getFixtureCtx<E2eCtx, E2eCtx>()
const test = getTestCtx<E2eCtx, E2eCtx>()

fixture('Banner').page(env.BASE_URL)

test('Main title redirects to home page when logged in', async (t) => {
  const username = `banner-main-title-redirect-${t.ctx.start}`
  await SignupPage.signUp({
    username,
  })
  await E2eUtil.goTo(ProfilePage.getUrl())
  await ProfilePage.verify({
    username: username,
  })
  await Banner.clickMainTitle()
  await HomePage.verify(username)
})

test('About page does not show menu or username when not logged in', async () => {
  await SignupPage.verifyNotLoggedIn({})
  await E2eUtil.goTo(AboutPage.getUrl())
  await Banner.verify('')
})

test('Main page shows menu and username when logged in', async (t) => {
  const username = `banner-menu-username-${t.ctx.start}`
  await SignupPage.signUp({
    username,
  })
  await Banner.verify(username)
})

test('Username redirects to profile when logged in', async (t) => {
  const username = `banner-username-redirect-${t.ctx.start}`
  await SignupPage.signUp({
    username,
  })
  await HomePage.verify(username)
  await Banner.verify(username)
  await Banner.clickUsername()
  await ProfilePage.verify({
    username,
  })
})

test('Menu navigates to correct pages', async (t) => {
  const username = `banner-menu-naviagation-${t.ctx.start}`
  await SignupPage.signUp({
    username,
  })
  await HomePage.verify(username)

  await Banner.goTo(Banner.elements.MenuDecks)
  await DecksPage.verify({
    decks: [],
  })

  await Banner.goTo(Banner.elements.MenuProfile)
  await ProfilePage.verify({
    username,
  })

  await Banner.goTo(Banner.elements.MenuHome)
  await HomePage.verify(username)

  await Banner.goTo(Banner.elements.MenuAbout)
  await AboutPage.verify()

  await Banner.goTo(Banner.elements.MenuHome)
  await HomePage.verify(username)
})
