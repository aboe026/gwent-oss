import { jest } from '@jest/globals'

import { getFileContents } from '@gwent-oss/node-utils'

const envSpy = jest.fn()
jest.unstable_mockModule('../../src/env.js', () => ({
  default: envSpy,
}))
const getFileContentsSpy = jest.fn<typeof getFileContents>()
jest.unstable_mockModule('@gwent-oss/node-utils', () => ({
  getFileContents: getFileContentsSpy,
}))

const { default: SessionUtil } = await import('../../src/util/session-util.js')

describe('session-util', () => {
  describe('getSessionSecret', () => {
    it('returns environment variable if no file contents', async () => {
      await testGetSessionSecret({
        envResponse: 'sessionSecretFromEnv',
        getFileContentsResponse: undefined,
        expected: 'sessionSecretFromEnv',
        envCalls: [[], []],
      })
    })
    it('returns file contents over environment variable', async () => {
      await testGetSessionSecret({
        envResponse: 'sessionSecretFromEnv',
        getFileContentsResponse: 'sessionSecretFromFile',
        expected: 'sessionSecretFromFile',
        envCalls: [[]],
      })
    })
  })
})

async function testGetSessionSecret({
  envResponse,
  getFileContentsResponse,
  expected,
  envCalls,
}: {
  envResponse: string
  getFileContentsResponse: string | undefined
  expected: string
  envCalls: any[][]
}) {
  const sessionSecretFile = 'session-secret-file.txt'
  envSpy.mockReturnValue({
    SESSION_SECRET: envResponse,
    SESSION_SECRET_FILE: sessionSecretFile,
  })
  getFileContentsSpy.mockResolvedValue(getFileContentsResponse)
  const debugSpy = jest.spyOn(SessionUtil['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(SessionUtil['logger'], 'trace').mockImplementation(() => {})

  await expect(SessionUtil.getSessionSecret()).resolves.toEqual(expected)

  expect(envSpy.mock.calls).toEqual(envCalls)
  expect(getFileContentsSpy.mock.calls).toEqual([[sessionSecretFile]])
  expect(debugSpy.mock.calls).toEqual([
    [`Using session secret from ${getFileContentsResponse ? 'file' : 'environment variable'}`],
  ])
  expect(traceSpy.mock.calls).toEqual([[`SESSION_SECRET_FILE: "${sessionSecretFile}"`]])
}
