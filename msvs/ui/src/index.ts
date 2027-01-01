import env from './env.js' // import env first so any dependent packages/code get correct/resolved environment variables

import log4js from 'log4js'

import Ui from './ui.js'

log4js.configure({
  appenders: { out: { type: 'stdout' } },
  categories: { default: { appenders: ['out'], level: env().LOG_LEVEL } },
})
const logger = log4js.getLogger('index')

/**
 * The entrypoint of the UI Server.
 */
;(async () => {
  try {
    await Ui.run()
  } catch (err) {
    logger.fatal(err)
    process.exitCode = 1
  }
})()
