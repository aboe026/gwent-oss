import { IncomingMessage } from 'node:http'
import { jest } from '@jest/globals'
import MongoStore from 'connect-mongo'

import CorsUtil from '../../src/util/cors-util.js'
import { SessionDataWithUser } from '../../src/auth/websocket-auth.js'
import SessionUtil from '../../src/util/session-util.js'
import TestUtil from '../util/test-util.js'

const envSpy = jest.fn()
jest.unstable_mockModule('../../src/env.js', () => ({
  default: envSpy,
}))
const signedCookieSpy = jest.fn()
jest.unstable_mockModule('cookie-parser', () => ({
  signedCookie: signedCookieSpy,
}))

const { default: WebSocketAuth } = await import('../../src/auth/websocket-auth.js')

describe('websocket-auth', () => {
  describe('authenticate', () => {
    it('returns undefined if origin does not match CORS_ORIGIN', async () => {
      const corsOrigin = 'hostname'
      const headerOrigin = 'localhost'
      await testAuthenticate({
        corsOrigin,
        req: {
          headers: {
            origin: headerOrigin,
          },
        } as unknown as IncomingMessage,
        errorCalls: [
          [`Rejecting connection due to origin "${headerOrigin}" not matching CORS origin "${corsOrigin}".`],
        ],
      })
    })
    it('returns undefined if no cookies on request', async () => {
      const corsOrigin = 'hostname'
      await testAuthenticate({
        corsOrigin,
        req: {
          headers: {
            origin: corsOrigin,
          },
        } as unknown as IncomingMessage,
        errorCalls: [['Rejecting connection due to header "cookie" not existing on request.']],
      })
    })
    it('returns undefined if session cookie not provided', async () => {
      const corsOrigin = 'hostname'
      await testAuthenticate({
        corsOrigin,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: 'foo=bar;',
          },
        } as unknown as IncomingMessage,
        errorCalls: [['Rejecting connection due to no session ID cookie set.']],
      })
    })
    it('returns undefined if encoded session cookie decodes to be false', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=123;`,
          },
        } as unknown as IncomingMessage,
        signedCookieResponse: false,
        errorCalls: [['Rejecting connection due to session id not decoding correctly.']],
      })
    })
    it('returns undefined if encoded session cookie decodes to be the encoded value', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=123;`,
          },
        } as unknown as IncomingMessage,
        signedCookieResponse: '123',
        errorCalls: [['Rejecting connection due to session id not decoding correctly.']],
      })
    })
    it('returns undefined if mongo store throws error', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      const sessionId = '123'
      const error = 'Session not found'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=456;`,
          },
        } as unknown as IncomingMessage,
        signedCookieResponse: sessionId,
        session: Error(error),
        errorCalls: [[`Could not get user with session ID "${sessionId}": "${Error(error)}"`]],
      })
    })
    it('returns undefined if session undefined', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      const sessionId = '123'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=456;`,
          },
        } as unknown as IncomingMessage,
        signedCookieResponse: sessionId,
        session: undefined as unknown as SessionDataWithUser,
        errorCalls: [[`Rejecting connection because no user on session "${sessionId}"`]],
      })
    })
    it('returns undefined if no user on session', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      const sessionId = '123'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=456;`,
          },
        } as unknown as IncomingMessage,
        signedCookieResponse: sessionId,
        session: {} as unknown as SessionDataWithUser,
        errorCalls: [[`Rejecting connection because no user on session "${sessionId}"`]],
      })
    })
    it('returns user if returned on session', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      const sessionId = '123'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=456;`,
          },
        } as unknown as IncomingMessage,
        signedCookieResponse: sessionId,
        session: {
          user: TestUtil.getDbUser({}),
        } as unknown as SessionDataWithUser,
      })
    })
    it('logs to trace if enabled', async () => {
      const corsOrigin = 'hostname'
      const sessionCookieName = 'gwent-oss.sid'
      const encodedSessionId = '456'
      const sessionId = '123'
      await testAuthenticate({
        corsOrigin,
        sessionCookieName,
        req: {
          headers: {
            origin: corsOrigin,
            cookie: `${sessionCookieName}=${encodedSessionId};`,
          },
        } as unknown as IncomingMessage,
        encodedSessionId,
        signedCookieResponse: sessionId,
        session: {
          user: TestUtil.getDbUser({}),
        } as unknown as SessionDataWithUser,
        traceEnabled: true,
      })
    })
  })
})

async function testAuthenticate({
  req,
  corsOrigin,
  sessionCookieName,
  signedCookieResponse,
  session,
  encodedSessionId,
  errorCalls = [],
  traceEnabled,
}: {
  req: IncomingMessage
  corsOrigin: string
  sessionCookieName?: string
  signedCookieResponse?: string | false
  encodedSessionId?: string
  session?: SessionDataWithUser | Error
  errorCalls?: string[][]
  traceEnabled?: boolean
}) {
  const corsOriginEnvVar = 'corsOriginEnvVar'
  envSpy.mockReturnValue({
    CORS_ORIGIN: corsOriginEnvVar,
    SESSION_COOKIE_NAME: sessionCookieName,
  })
  const resolveCorsOriginSpy = jest.spyOn(CorsUtil, 'resolveCorsOrigin').mockReturnValue(corsOrigin)
  const getSessionSecretSpy = jest.spyOn(SessionUtil, 'getSessionSecret').mockResolvedValue('resolvedSessionSecret')
  if (signedCookieResponse !== undefined) {
    signedCookieSpy.mockReturnValue(signedCookieResponse)
  }
  const mongoStoreGetSpy = jest.fn<MongoStore['get']>().mockImplementation((sessionId, callback) => {
    if (session instanceof Error) {
      callback(session, undefined)
    } else {
      callback(undefined, session)
    }
  })
  const mongoStore = {
    get: mongoStoreGetSpy,
  } as unknown as MongoStore
  const errorSpy = jest.spyOn(WebSocketAuth['logger'], 'error').mockImplementation(() => {})
  const traceSpy = jest.spyOn(WebSocketAuth['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(WebSocketAuth['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(
    WebSocketAuth.authenticate({
      req,
      mongoStore,
    })
  ).resolves.toEqual(session instanceof Error ? undefined : session?.user)

  expect(resolveCorsOriginSpy.mock.calls).toEqual([[corsOriginEnvVar]])
  expect(envSpy.mock.calls).toEqual([[], []])
  expect(getSessionSecretSpy.mock.calls).toEqual([[]])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [`origin: "${req.headers.origin}"`],
          [`cookies: "${req.headers.cookie}"`],
          [`cookieMap: "${JSON.stringify({ [sessionCookieName || '']: encodedSessionId })}"`],
          [`encodedSessionId: "${encodedSessionId}"`],
          [`sessionId: "${signedCookieResponse}"`],
          [`session: "${JSON.stringify(session)}"`],
        ]
      : []
  )
}
