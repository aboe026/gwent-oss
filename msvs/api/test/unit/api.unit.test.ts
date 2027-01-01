import type { ApolloServer } from '@apollo/server'
import { Disposable } from 'graphql-ws'
import { GraphQLFormattedError } from 'graphql'
import { jest } from '@jest/globals'

import allUpgrades from '../../src/database/upgrades/all-upgrades.js'
import { AppInfo } from '@gwent-oss/node-utils'
import BasicAuth from '../../src/auth/basic-auth.js'
import CorsUtil from '../../src/util/cors-util.js'
import DbConnector from '../../src/database/db-connector.js'
import DbUpgrader from '../../src/database/db-upgrader.js'
import { NODE_ENV } from '@gwent-oss/env'
import pkgJson from '../../package.json' with { type: 'json' }
import PresentableError from '../../src/util/presentable-error.js'
import SessionUtil from '../../src/util/session-util.js'
import { startupText } from '@gwent-oss/utils'
import TestUtil from '../util/test-util.js'
import { UserDbObject } from '@gwent-oss/graphql-schema/database-typings'
import WebSocketAuth from '../../src/auth/websocket-auth.js'

const expressSpy = jest.fn()
jest.unstable_mockModule('express', () => ({
  default: expressSpy,
}))
jest.unstable_mockModule('cors', () => ({
  default: jest.fn(),
}))
const sessionSpy = jest.fn()
jest.unstable_mockModule('express-session', () => ({
  default: sessionSpy,
}))
const mongoStoreCreateSpy = jest.fn()
jest.unstable_mockModule('connect-mongo', () => ({
  default: {
    create: mongoStoreCreateSpy,
  },
}))
jest.unstable_mockModule('graphql/utilities/index.js', () => ({
  printSchema: jest.fn(),
}))
const mockSchema = 'mock-schema'
jest.unstable_mockModule('../../src/graphql/executable-schema.js', () => ({
  default: mockSchema,
}))
const apolloServerStartSpy = jest.fn<ApolloServer<object>['start']>().mockResolvedValue(undefined)
const ApolloServerMock = jest.fn()
ApolloServerMock.prototype.start = apolloServerStartSpy
jest.unstable_mockModule('@apollo/server', () => ({
  ApolloServer: ApolloServerMock,
}))
jest.unstable_mockModule('@as-integrations/express5', () => ({
  expressMiddleware: jest.fn(),
}))
const webSocketServerSpy = jest.fn()
jest.unstable_mockModule('ws', () => ({
  WebSocketServer: webSocketServerSpy,
}))
const wsUseServerSpy = jest.fn()
jest.unstable_mockModule('graphql-ws/use/ws', () => ({
  useServer: wsUseServerSpy,
}))
const createServerSpy = jest.fn()
jest.unstable_mockModule('http', () => ({
  createServer: createServerSpy,
}))
const getBuildNumberSpy = jest.fn<(typeof AppInfo)['getBuildNumber']>()
jest.unstable_mockModule('@gwent-oss/node-utils', () => ({
  AppInfo: {
    getBuildNumber: getBuildNumberSpy,
  },
}))
const envSpy = jest.fn()
jest.unstable_mockModule('../../src/env.js', () => ({
  default: envSpy,
}))
const unwrapResolverErrorSpy = jest.fn()
jest.unstable_mockModule('@apollo/server/errors', () => ({
  unwrapResolverError: unwrapResolverErrorSpy,
}))
const corsSpy = jest.fn()
jest.unstable_mockModule('cors', () => ({
  default: corsSpy,
}))
const jsonSpy = jest.fn()
jest.unstable_mockModule('body-parser', () => ({
  json: jsonSpy,
}))

const { default: Api } = await import('../../src/api.js')
import { CookieOptions } from 'express-session'

describe('Api', () => {
  describe('run', () => {
    it('calls to appropriate methods', async () => {
      const printStartupInfoSpy = jest.spyOn(Api as any, 'printStartupInfo').mockImplementation(() => {})
      const dbUpgraderRunSpy = jest.spyOn(DbUpgrader.prototype, 'run').mockResolvedValue()
      const configureSessionSpy = jest.spyOn(Api as any, 'configureSession').mockImplementation(() => {})
      const exposePlainSchemaSpy = jest.spyOn(Api as any, 'exposePlainSchema').mockImplementation(() => {})
      const subscriptionCleanup = {} as any
      const configureWebsocketServerSpy = jest
        .spyOn(Api as any, 'configureWebsocketServer')
        .mockReturnValue(subscriptionCleanup)
      const configureApolloServerSpy = jest.spyOn(Api as any, 'configureApolloServer').mockImplementation(() => {})
      const serveSpy = jest.spyOn(Api as any, 'serve').mockImplementation(() => {})

      await expect(Api.run()).resolves.toEqual(undefined)

      expect(printStartupInfoSpy.mock.calls).toEqual([[]])
      expect(dbUpgraderRunSpy.mock.calls).toEqual([
        [
          {
            upgrades: allUpgrades,
          },
        ],
      ])
      expect(expressSpy.mock.calls).toEqual([[]])
      expect(createServerSpy.mock.calls).toEqual([[undefined]])
      expect(configureSessionSpy.mock.calls).toEqual([[]])
      expect(exposePlainSchemaSpy.mock.calls).toEqual([[]])
      expect(configureWebsocketServerSpy.mock.calls).toEqual([[]])
      expect(configureApolloServerSpy.mock.calls).toEqual([[subscriptionCleanup]])
      expect(serveSpy.mock.calls).toEqual([[]])
    })
  })
  describe('printStartupInfo', () => {
    it('logs out correct information', async () => {
      const buildNumber = 0
      const appInfoFilePath = 'app-info-file-path'
      const nodeEnv = 'development'
      const logLevel = 'INFO'
      getBuildNumberSpy.mockResolvedValue(0)
      envSpy.mockReturnValue({
        APP_INFO_FILE_PATH: appInfoFilePath,
        NODE_ENV: nodeEnv,
        LOG_LEVEL: logLevel,
      })
      const infoSpy = jest.spyOn(Api['logger'], 'info').mockImplementation(() => {})
      const debugSpy = jest.spyOn(Api['logger'], 'debug').mockImplementation(() => {})
      const traceSpy = jest.spyOn(Api['logger'], 'trace').mockImplementation(() => {})

      await expect(Api['printStartupInfo']()).resolves.toEqual(undefined)

      expect(getBuildNumberSpy.mock.calls).toEqual([[appInfoFilePath]])
      expect(envSpy.mock.calls).toEqual([[], [], []])
      expect(infoSpy.mock.calls).toEqual([
        [startupText],
        [`Version: "${pkgJson.version}"`],
        [`LOG_LEVEL: "${logLevel}"`],
      ])
      expect(debugSpy.mock.calls).toEqual([[`Build: "${buildNumber}"`]])
      expect(traceSpy.mock.calls).toEqual([[`NODE_ENV: "${nodeEnv}"`]])
    })
  })
  describe('configureSession', () => {
    it('calls to create session on app for development node env', async () => {
      const sessionCookieName = 'gwent-oss.sid'
      await testConfigureSession({
        nodeEnv: NODE_ENV.Dev,
        expectedCookie: {
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          maxAge: 1000,
        },
        expectedProxy: false,
        traceCalls: [
          ['Session timeout: "1" second(s)'],
          ['session cookie proxy: "false"'],
          [`session cookie name: "${sessionCookieName}"`],
        ],
      })
    })
    it('calls to create session on app for production node env', async () => {
      const sessionCookieName = 'gwent-oss.sid'
      await testConfigureSession({
        nodeEnv: NODE_ENV.Prod,
        expectedCookie: {
          httpOnly: true,
          secure: true,
          sameSite: 'strict',
          maxAge: 1000,
        },
        expectedProxy: true,
        sessionCookieName,
        setCalls: [['trust proxy', 1]],
        traceCalls: [
          ['Session timeout: "1" second(s)'],
          ['session cookie proxy: "true"'],
          ['enabling "trust proxy"'],
          [`session cookie name: "${sessionCookieName}"`],
        ],
      })
    })
    it('calls out to trace if enabled', async () => {
      const cookie: CookieOptions = {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 1000,
      }
      const sessionCookieName = 'gwent-oss.sid'
      await testConfigureSession({
        nodeEnv: NODE_ENV.Dev,
        expectedCookie: cookie,
        expectedProxy: false,
        traceEnabled: true,
        traceCalls: [
          ['Session timeout: "1" second(s)'],
          ['session cookie proxy: "false"'],
          [`cookie: "${JSON.stringify(cookie)}"`],
          [`session cookie name: "${sessionCookieName}"`],
        ],
      })
    })
  })
  describe('exposePlainSchema', () => {
    it('calls out to use endpoint and debugs location', () => {
      const setSpy = jest.fn()
      const sendSpy = jest.fn()
      const useSpy = jest.fn().mockImplementation((path, callback: any) => {
        callback(undefined, {
          set: setSpy,
          send: sendSpy,
        })
      })
      Api['app'] = {
        use: useSpy,
      } as any
      const debugSpy = jest.spyOn(Api['logger'], 'debug').mockImplementation(() => {})
      const port = 4000
      envSpy.mockReturnValue({
        PORT: port,
      })

      expect(Api['exposePlainSchema']()).toEqual(undefined)

      expect(useSpy).toHaveBeenCalledTimes(1)
      expect(envSpy.mock.calls).toEqual([[]])
      expect(debugSpy.mock.calls).toEqual([[`GraphQL Schema is available at http://localhost:${port}/schema`]])
      expect(setSpy.mock.calls).toEqual([['Content-Type', 'text/plain']])
      expect(sendSpy.mock.calls).toEqual([[undefined]])
    })
  })
  describe('configureWebsocketServer', () => {
    it('creates instance of WebSocketServer and uses it', async () => {
      await testConfigureWebsocketServer({})
    })
    it('onConnect rejects user if authentication fails', async () => {
      await testConfigureWebsocketServer({
        testOnConnect: true,
      })
    })
    it('onConnect authenticates user and adds them to context if valid', async () => {
      await testConfigureWebsocketServer({
        authenticateResponse: TestUtil.getDbUser({}),
      })
    })
    it('calls out to trace on failed authentication if enabled without forwarded ip', async () => {
      await testConfigureWebsocketServer({
        testOnConnect: true,
        traceEnabled: true,
      })
    })
    it('calls out to trace on failed authentication if enabled with forwarded ip', async () => {
      await testConfigureWebsocketServer({
        testOnConnect: true,
        traceEnabled: true,
        requestForwarded: true,
      })
    })
    it('calls out to trace on successful authentication if enabled', async () => {
      await testConfigureWebsocketServer({
        authenticateResponse: TestUtil.getDbUser({}),
        testOnConnect: true,
        traceEnabled: true,
      })
    })
  })
  describe('configureApolloServer', () => {
    it('creates instance of ApolloServer and starts it', async () => {
      const debugSpy = jest.spyOn(Api['logger'], 'debug').mockImplementation(() => {})
      Api['httpServer'] = {
        on: jest.fn(),
      } as any
      Api['apolloServer'] = undefined as any
      const subscriptionCleanup = {} as any
      const ensureWebsocketDisposedSpy = jest.spyOn(Api as any, 'ensureWebsocketDisposed').mockImplementation(() => {})

      await expect(Api['configureApolloServer'](subscriptionCleanup)).resolves.toEqual(undefined)

      expect(Api['apolloServer']).not.toEqual(undefined)
      expect(ensureWebsocketDisposedSpy.mock.calls).toEqual([[subscriptionCleanup]])
      expect(apolloServerStartSpy.mock.calls).toEqual([[]])
      expect(debugSpy.mock.calls).toEqual([['starting ApolloServer'], ['ApolloServer started']])
    })
  })
  describe('maskError', () => {
    it('passes through error if PresentableError', () => {
      testMaskError({
        error: new PresentableError('presentable'),
      })
    })
    it('obscures error if not PresentableError', () => {
      testMaskError({
        error: new Error('not-presentable'),
      })
    })
  })
  describe('ensureWebsocketDisposed', () => {
    it('calls to dispose on subscription when server drained', async () => {
      const disposeSpy = jest.fn()
      const subscriptionCleanup = {
        dispose: disposeSpy,
      } as unknown as Disposable

      const response = Api['ensureWebsocketDisposed'](subscriptionCleanup)

      expect(response).toEqual({
        serverWillStart: expect.any(Function),
      })

      const startResponse = await response.serverWillStart()

      expect(startResponse).toEqual({
        drainServer: expect.any(Function),
      })

      await expect(startResponse.drainServer()).resolves.toEqual(undefined)

      expect(disposeSpy.mock.calls).toEqual([[]])
    })
  })
  describe('setContext', () => {
    it('calls to BasicAuth and returns session', async () => {
      const authenticateSpy = jest.spyOn(BasicAuth, 'authenticate').mockResolvedValue()
      const req = {
        session: 'test',
      } as any
      const res = {} as any

      await expect(
        Api['setContext']({
          req,
          res,
        })
      ).resolves.toEqual({
        session: req.session,
      })

      expect(authenticateSpy.mock.calls).toEqual([[req, res]])
    })
  })
  describe('serve', () => {
    it('calls to listen on the http server', async () => {
      const graphqlPath = 'graphql'
      const subscriptionPath = 'subscribe'
      const corsOrigin = 'https://localhost:443/'
      const resolvedCorsOrigin = 'https://localhost'
      const port = 4000
      const jsonUploadLimit = '1mb'
      envSpy.mockReturnValue({
        GRAPHQL_PATH: graphqlPath,
        CORS_ORIGIN: corsOrigin,
        PORT: port,
        SUBSCRIPTION_PATH: subscriptionPath,
        JSON_UPLOAD_LIMIT: jsonUploadLimit,
      })
      const resolveCorsOriginSpy = jest.spyOn(CorsUtil, 'resolveCorsOrigin').mockReturnValue(resolvedCorsOrigin)
      const useSpy = jest.fn()
      Api['app'] = {
        use: useSpy,
      } as any
      const listenSpy = jest.fn().mockImplementation((config, callback: any) => {
        callback()
      })
      Api['httpServer'] = {
        listen: listenSpy,
      } as any
      Api['apolloServer'] = {
        foo: 'bar',
      } as any
      const infoSpy = jest.spyOn(Api['logger'], 'info').mockImplementation(() => {})
      const debugSpy = jest.spyOn(Api['logger'], 'debug').mockImplementation(() => {})
      const traceSpy = jest.spyOn(Api['logger'], 'trace').mockImplementation(() => {})

      await expect(Api['serve']()).resolves.toEqual(undefined)

      expect(envSpy.mock.calls).toEqual([[], [], [], [], [], [], [], [], [], [], []])
      expect(resolveCorsOriginSpy.mock.calls).toEqual([[corsOrigin]])
      expect(useSpy).toHaveBeenCalledTimes(1)
      expect(jsonSpy.mock.calls).toEqual([
        [
          {
            limit: jsonUploadLimit,
          },
        ],
      ])
      expect(listenSpy.mock.calls).toEqual([
        [
          {
            port,
          },
          expect.any(Function),
        ],
      ])
      expect(corsSpy.mock.calls).toEqual([
        [
          {
            origin: [resolvedCorsOrigin],
            credentials: true,
          },
        ],
      ])
      expect(infoSpy.mock.calls).toEqual([
        [`GraphQL Queries and Mutations listening at: "http://localhost:${port}/${graphqlPath}"`],
        [`GraphQL Subscription Websocket available at: "ws://localhost:${port}/${subscriptionPath}"`],
      ])
      expect(debugSpy.mock.calls).toEqual([[`CORS accepting requests from "${resolvedCorsOrigin}"`]])
      expect(traceSpy.mock.calls).toEqual([
        [`GRAPHQL_PATH: "${graphqlPath}"`],
        [`CORS_ORIGIN: "${corsOrigin}"`],
        [`PORT: "${port}"`],
      ])
    })
  })
})

async function testConfigureSession({
  nodeEnv,
  expectedCookie,
  expectedProxy,
  sessionCookieName = 'gwent-oss.sid',
  sessionSecretFile,
  setCalls = [],
  traceEnabled,
  traceCalls = [],
}: {
  nodeEnv: NODE_ENV
  expectedCookie: CookieOptions
  expectedProxy: boolean
  sessionCookieName?: string
  sessionSecretFile?: string
  setCalls?: any[][]
  traceEnabled?: boolean
  traceCalls: string[][]
}) {
  const dbName = 'db-name'
  const sessionSecret = 'secret'
  const resolvedSessionSecret = 'resolvedSessionSecret'
  const sessionTimeoutSeconds = 1
  envSpy.mockReturnValue({
    MONGO_DB: dbName,
    NODE_ENV: nodeEnv,
    SESSION_COOKIE_NAME: sessionCookieName,
    SESSION_SECRET: sessionSecret,
    SESSION_TIMEOUT_SECONDS: sessionTimeoutSeconds,
    SESSION_SECRET_FILE: sessionSecretFile,
  })
  const useSpy = jest.fn()
  const setSpy = jest.fn()
  Api['app'] = {
    use: useSpy,
    set: setSpy,
  } as any
  const dbConnector = { hello: 'world' }
  const dbConnectorGetClientSpy = jest.spyOn(DbConnector, 'getClient').mockReturnValue(dbConnector as any)
  const getSessionSecretSpy = jest.spyOn(SessionUtil, 'getSessionSecret').mockResolvedValue(resolvedSessionSecret)
  const traceSpy = jest.spyOn(Api['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(Api['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(Api['configureSession']()).resolves.toEqual(undefined)

  const envSpyCalls = [[], [], [], [], []]
  expect(envSpy.mock.calls).toEqual(envSpyCalls)
  expect(useSpy).toHaveBeenCalledTimes(1)
  expect(setSpy.mock.calls).toEqual(setCalls)
  expect(sessionSpy.mock.calls).toEqual([
    [
      {
        cookie: expectedCookie,
        proxy: expectedProxy,
        name: sessionCookieName,
        resave: false,
        rolling: true,
        saveUninitialized: false,
        secret: resolvedSessionSecret,
        store: undefined,
      },
    ],
  ])
  expect(dbConnectorGetClientSpy.mock.calls).toEqual([[]])
  expect(mongoStoreCreateSpy.mock.calls).toEqual([
    [
      {
        clientPromise: new Promise(() => {}),
        dbName: dbName,
      },
    ],
  ])
  expect(getSessionSecretSpy.mock.calls).toEqual([[]])
  expect(traceSpy.mock.calls).toEqual(traceCalls)
}

async function testConfigureWebsocketServer({
  authenticateResponse,
  testOnConnect,
  traceEnabled,
  requestForwarded,
}: {
  authenticateResponse?: UserDbObject
  testOnConnect?: boolean
  traceEnabled?: boolean
  requestForwarded?: boolean
}) {
  const subscriptionPath = 'subscribe'
  envSpy.mockReturnValue({
    SUBSCRIPTION_PATH: subscriptionPath,
  })
  const wsUseServerResponse = 'use-server-response'
  wsUseServerSpy.mockReturnValue(wsUseServerResponse)

  expect(Api['configureWebsocketServer']()).toEqual(wsUseServerResponse)

  expect(envSpy.mock.calls).toEqual([[]])
  expect(webSocketServerSpy.mock.calls).toEqual([
    [
      {
        server: Api['httpServer'],
        path: `/${subscriptionPath}`,
      },
    ],
  ])
  expect(wsUseServerSpy.mock.calls).toEqual([
    [
      {
        context: expect.any(Function),
        onConnect: expect.any(Function),
        schema: mockSchema,
      },
      expect.any(Object), // TODO: how to verify webSocketServerSpy (what jest calls "mockConstructor {}"))?
    ],
  ])

  const debugSpy = jest.spyOn(Api['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(Api['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(Api['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))
  const debugCalls: string[][] = []
  const traceCalls: string[][] = []

  const firstCall = (wsUseServerSpy.mock.calls[0] as any)[0]
  const context = firstCall.context
  const ctx = {
    extra: {
      user: authenticateResponse,
    },
  }
  expect(context(ctx, undefined, undefined)).toEqual({
    session: {
      user: authenticateResponse,
    },
  })
  traceCalls.push([`WebSocket context user: "${JSON.stringify(authenticateResponse)}"`])

  if (testOnConnect) {
    const clientIp = '1.2.3.4'
    const forwardedIp = '5.6.7.8'
    const onConnect = firstCall.onConnect
    const ctx = {
      extra: {
        request: {
          socket: {
            remoteAddress: clientIp,
          },
          headers: {},
        },
      },
    }
    if (requestForwarded) {
      ctx.extra.request.headers = {
        'x-forwarded-for': forwardedIp,
      }
    }
    const sessionMongoStore = {
      hello: 'world',
    } as any
    Api['sessionMongoStore'] = sessionMongoStore
    const authenticateSpy = jest.spyOn(WebSocketAuth, 'authenticate').mockResolvedValue(authenticateResponse)
    traceCalls.push([`WebSocket onConnect clientIp: "${requestForwarded ? forwardedIp : clientIp}"`])
    traceCalls.push([`WebSocket onConnect user: "${JSON.stringify(authenticateResponse)}"`])
    if (authenticateResponse) {
      debugCalls.push([`Allowing WebSocket connection for user "${authenticateResponse._id}"`])
    } else {
      debugCalls.push([
        `Rejecting WebSocket connection from "${
          requestForwarded ? forwardedIp : clientIp
        }" due to authentication failure.`,
      ])
      traceCalls.push([`WebSocket onConnect headers: "${JSON.stringify(ctx.extra.request.headers)}"`])
    }

    await expect(onConnect(ctx, undefined, undefined)).resolves.toEqual(authenticateResponse ? undefined : false)

    expect((ctx.extra as any).user).toEqual(authenticateResponse)
    expect(authenticateSpy.mock.calls).toEqual([
      [
        {
          req: ctx.extra.request,
          mongoStore: sessionMongoStore,
        },
      ],
    ])
  }
  expect(debugSpy.mock.calls).toEqual(debugCalls)
  expect(traceSpy.mock.calls).toEqual(traceEnabled ? traceCalls : [])
}

function testMaskError({ error }: { error: Error | PresentableError }) {
  unwrapResolverErrorSpy.mockReturnValue(error)
  const errorSpy = jest.spyOn(Api['logger'], 'error').mockImplementation(() => {})

  const formattedError: GraphQLFormattedError = {
    message: 'formatted-error-message',
  }

  expect(Api['maskError'](formattedError, error)).toEqual(
    error instanceof PresentableError
      ? formattedError
      : {
          message: 'Internal Server Error.',
        }
  )

  expect(unwrapResolverErrorSpy.mock.calls).toEqual([[error]])
  expect(errorSpy.mock.calls).toEqual(error instanceof PresentableError ? [] : [[formattedError]])
}
