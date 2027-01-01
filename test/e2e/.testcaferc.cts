import path from 'node:path'

import DbProfiler from '@gwent-oss/db-profiler'
import type { E2eCtx, E2ETestController } from './src/util/e2e-ctx.js'
import env from './src/util/e2e-env.js'

const profiler = new DbProfiler({
  mongoUrl: env.MONGO_URL,
  mongoDb: env.MONGO_DB,
})

if (env.IGNORE_CERTIFICATE_ERRORS) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

let browser = env.BROWSER
if (env.IGNORE_CERTIFICATE_ERRORS) {
  if (browser === 'chrome') {
    browser += ' --ignore-certificate-errors --allow-insecure-localhost'
  } else if (browser === 'edge') {
    browser += ' --ignore-certificate-errors'
  }
}

const config: any = {
  browsers: [browser],
  concurrency: env.CONCURRENCY,
  esm: true,
  hooks: {
    testRun: {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      before: async (ctx: any) => {
        await profiler.start()
      },
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      after: async (ctx: any) => {
        const profilerFile = path.join(__dirname, '..', 'perf', 'profiling.json')
        await profiler.stop()
        await profiler.recordToFile(profilerFile)
        const violations = await profiler.getViolations(profilerFile)
        if (violations.length > 0) {
          throw Error(`Violations when analyzing DB: "${JSON.stringify(violations)}"`)
        }
      },
    },
    fixture: {
      before: async (ctx: E2eCtx) => {
        ctx.start = new Date().getTime()
      },
    },
    test: {
      before: async (t: E2ETestController<E2eCtx, E2eCtx>) => {
        t.ctx.start = new Date().getTime()
        await t.resizeWindow(env.WINDOW_WIDTH, env.WINDOW_HEIGHT)
      },
      after: () => {}, // Workaround to prevent memory leak and OOM (see https://github.com/DevExpress/testcafe/issues/8595)
    },
  },
  reporter: [
    {
      name: 'spec',
    },
    {
      name: 'xunit',
      output: 'results/e2e.xml',
    },
  ],
  screenshots: {
    path: 'screenshots',
    takeOnFails: true,
  },
  skipJsErrors: true,
  src: 'build/src/tests/*.e2e.test.js',
}

if (process.env.START_APP === 'true') {
  config.appCommand = 'yarn start-app'
  config.appInitDelay = 10000
}

function logMemoryUsage(label: string) {
  const usage = process.memoryUsage()
  const toGB = (value: any) => (value / 1024 ** 3).toFixed(2)

  console.log(
    `[Memory Usage] RSS: ${toGB(usage.rss)} GB | Heap: ${toGB(usage.heapUsed)}/${toGB(usage.heapTotal)} GB | External: ${toGB(usage.external)} GB | ArrayBuffers: ${toGB(usage.arrayBuffers)} GB | ${label}`
  )
}

if (env.MEMORY_LOG_INTERVAL_MS > 0) {
  setInterval(() => {
    logMemoryUsage(`Periodic (${env.MEMORY_LOG_INTERVAL_MS} ms)`)
  }, env.MEMORY_LOG_INTERVAL_MS)
}

// export default config
export = config
