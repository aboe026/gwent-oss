import { Selector, t } from 'testcafe'
import path from 'node:path'

import E2eUtil from '../util/e2e-util.js'
import env from '../util/e2e-env.js'
import { getFileJson } from '@gwent-oss/node-utils'
import { HTML_IDS, ROUTES } from '@gwent-oss/constants'

const container = Selector(`#${HTML_IDS.AboutContainer}`)

export default class AboutPage {
  static elements = {
    Container: container,
    Version: container.find(`#${HTML_IDS.AboutVersion}`),
    Build: container.find(`#${HTML_IDS.AboutBuild}`),
  }

  static getUrl(): string {
    return E2eUtil.getUrl(ROUTES.About.path)
  }

  static async verifyBuild() {
    await t.expect(AboutPage.elements.Build.innerText).eql(env.BUILD.toString())
  }

  static async verifyVersion() {
    const pkgJsonLocation = path.join(process.cwd(), '../../package.json')
    const pkgJson = await getFileJson<{
      version: string
    }>(pkgJsonLocation)
    if (!pkgJson) {
      throw Error(`Could not get package manifest at "${pkgJsonLocation}"`)
    }
    await t.expect(AboutPage.elements.Version.innerText).eql(pkgJson.version)
  }

  static async verify() {
    await E2eUtil.verifyCurrentUrl(AboutPage.getUrl())
    await AboutPage.verifyBuild()
    await AboutPage.verifyVersion()
  }
}
