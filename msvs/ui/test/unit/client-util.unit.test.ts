import { jest } from '@jest/globals'
import path from 'node:path'
import replaceInFile, { ReplaceInFileConfig, ReplaceResult } from 'replace-in-file'

import type { fileExists } from '@gwent-oss/node-utils'

const envSpy = jest.fn()
jest.unstable_mockModule('../../src/env.js', () => ({
  default: envSpy,
}))
const fileExistsSpy = jest.fn<typeof fileExists>()
jest.unstable_mockModule('@gwent-oss/node-utils', () => ({
  fileExists: fileExistsSpy,
}))
type ReplaceInFileAsync = (config: ReplaceInFileConfig) => Promise<ReplaceResult[]>

const { default: ClientUtil } = await import('../../src/client-util.js')

describe('client-util', () => {
  describe('getDirectory', () => {
    it('throws error if client directory does not exist', async () => {
      const clientDir = '/client-dir'
      await testGetDirectory({
        clientDir,
        fileExistsResponse: false,
        expected: Error(
          `Invalid client directory "${clientDir}", path either does not exist (potentially needs to be built) or is not accessible due to permissions.`
        ),
      })
    })
    it('returns client directory if absolute path', async () => {
      const clientDir = '/client-dir'
      await testGetDirectory({
        clientDir,
        fileExistsResponse: true,
        expected: clientDir,
      })
    })
    it('returns client directory if relative path', async () => {
      const clientDir = 'client-dir'
      const resolvedDir = path.join(import.meta.dirname, '..', '..', 'src', clientDir)
      await testGetDirectory({
        clientDir,
        fileExistsResponse: true,
        expected: resolvedDir,
        resolvedDir,
      })
    })
  })
  describe('setEnvVars', () => {
    it('throws error if the env file does not exist', async () => {
      const clientDir = '/client/dir'
      await testSetEnvVars({
        clientDir,
        fileExistsResponse: false,
        error: Error(
          `Client env file "${path.join(clientDir, 'dynamic-env.js')}" does not exist, ensure it has been built properly.`
        ),
      })
    })
    it('calls to replaceInFile if file exists', async () => {
      await testSetEnvVars({
        clientDir: '/client/dir',
        fileExistsResponse: true,
      })
    })
  })
})

async function testGetDirectory({
  clientDir,
  fileExistsResponse,
  expected,
  resolvedDir,
}: {
  clientDir: string
  fileExistsResponse: boolean
  expected: string | Error
  resolvedDir?: string
}) {
  envSpy.mockReturnValue({
    CLIENT_DIR: clientDir,
  })
  fileExistsSpy.mockResolvedValue(fileExistsResponse)
  const debugSpy = jest.spyOn(ClientUtil['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(ClientUtil['logger'], 'trace').mockImplementation(() => {})

  const promise = ClientUtil.getDirectory()
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(fileExistsSpy.mock.calls).toEqual([[resolvedDir || clientDir]])
  expect(debugSpy.mock.calls).toEqual([[`Client directory resolved to "${resolvedDir || clientDir}"`]])
  expect(traceSpy.mock.calls).toEqual([[`clientDir: "${clientDir}"`]])
}

async function testSetEnvVars({
  clientDir,
  fileExistsResponse,
  error,
}: {
  clientDir: string
  fileExistsResponse: boolean
  error?: Error
}) {
  const envFile = path.join(clientDir, 'dynamic-env.js')
  const apiUrl = 'http://localhost:4000'
  const emailAddress = 'james.bond@mi6.com'
  const githubLink = 'https://github.com/aboe026/gwent-oss'
  const webSocketPingIntervalSeconds = 5
  fileExistsSpy.mockResolvedValue(fileExistsResponse)
  envSpy.mockReturnValue({
    API_BASE_URL: apiUrl,
    EMAIL_ADDRESS: emailAddress,
    GITHUB_LINK: githubLink,
    WEB_SOCKET_PING_INTERVAL_SECONDS: webSocketPingIntervalSeconds,
  })
  const traceSpy = jest.spyOn(ClientUtil['logger'], 'trace').mockImplementation(() => {})
  const replaceInFileSpy = jest
    .spyOn(
      replaceInFile as {
        replaceInFile: ReplaceInFileAsync
      },
      'replaceInFile'
    )
    .mockResolvedValue([])

  const promise = ClientUtil.setEnvVars(clientDir)
  if (error) {
    await expect(promise).rejects.toThrow(error)
  } else {
    await expect(promise).resolves.toEqual(undefined)
  }

  expect(fileExistsSpy.mock.calls).toEqual([[envFile]])
  expect(traceSpy.mock.calls).toEqual([
    [`envFile: "${envFile}"`],
    [`env.API_BASE_URL: "${apiUrl}"`],
    [`env.EMAIL_ADDRESS: "${emailAddress}"`],
    [`env.GITHUB_LINK: "${githubLink}"`],
    [`env.WEB_SOCKET_PING_INTERVAL_SECONDS: "${webSocketPingIntervalSeconds}"`],
  ])
  expect(replaceInFileSpy.mock.calls).toEqual(
    error
      ? []
      : [
          [
            {
              files: [envFile],
              disableGlobs: true,
              from: /API_BASE_URL:(\s*)(['"]).*?(['"])/,
              to: `API_BASE_URL:$1$2${apiUrl}$3`,
            },
          ],
          [
            {
              files: [envFile],
              disableGlobs: true,
              from: /EMAIL_ADDRESS:(\s*)(['"]).*?(['"])/,
              to: `EMAIL_ADDRESS:$1$2${emailAddress}$3`,
            },
          ],
          [
            {
              files: [envFile],
              disableGlobs: true,
              from: /GITHUB_LINK:(\s*)(['"]).*?(['"])/,
              to: `GITHUB_LINK:$1$2${githubLink}$3`,
            },
          ],
          [
            {
              files: [envFile],
              disableGlobs: true,
              from: /WEB_SOCKET_PING_INTERVAL_SECONDS:(\s*)(['"]).*?(['"])/,
              to: `WEB_SOCKET_PING_INTERVAL_SECONDS:$1$2${webSocketPingIntervalSeconds}$3`,
            },
          ],
        ]
  )
}
