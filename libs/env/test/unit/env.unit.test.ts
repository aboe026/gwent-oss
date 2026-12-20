import { jest } from '@jest/globals'

const dotEnvConfigSpy = jest.fn()
jest.unstable_mockModule('dotenv', () => ({
  config: dotEnvConfigSpy,
}))
const envalidCleanEnvSpy = jest.fn()
jest.unstable_mockModule('envalid', () => ({
  bool: jest.fn(),
  cleanEnv: envalidCleanEnvSpy,
  email: jest.fn(),
  host: jest.fn(),
  json: jest.fn(),
  num: jest.fn(),
  port: jest.fn(),
  str: jest.fn(),
  url: jest.fn(),
}))
const { default: getEnv } = await import('../../src/env.js')

describe('env', () => {
  describe('getEnv', () => {
    describe('config path', () => {
      it('uses dotEnvFilePath if specified', () => {
        testGetEnv({
          dotEnvFilePath: 'custom/file/path',
          expectedPath: 'custom/file/path',
        })
      })
      it('uses DOT_ENV_FILE_PATH if no dotEnvFilePath specified', () => {
        const processEnv = {
          DOT_ENV_FILE_PATH: 'custom/file/path',
        }
        testGetEnv({
          processEnv,
          expectedPath: 'custom/file/path',
          expectedEnv: processEnv,
        })
      })
      it('uses DOT_ENV_FILE_PATH even if dotEnvFilePath specified', () => {
        const processEnv = {
          DOT_ENV_FILE_PATH: 'envvar/file/path',
        }
        testGetEnv({
          processEnv,
          dotEnvFilePath: 'dotenv/file/path',
          expectedPath: 'envvar/file/path',
          expectedEnv: processEnv,
        })
      })
      it('uses default file if nothing else specified', () => {
        testGetEnv({})
      })
      it('ignores dotEnvFilePath if undefined', () => {
        testGetEnv({
          dotEnvFilePath: undefined,
        })
      })
      it('ignores dotEnvFilePath if empty string', () => {
        testGetEnv({
          dotEnvFilePath: '',
        })
      })
      it('ignores DOT_ENV_FILE_PATH if empty string', () => {
        const procEnv = {
          DOT_ENV_FILE_PATH: '',
        }
        testGetEnv({
          processEnv: procEnv,
          expectedEnv: procEnv,
        })
      })
    })
    describe('environment', () => {
      it('ignores environment variables if environment option passed', () => {
        testGetEnv({
          processEnv: {
            HELLO: 'world',
          },
          environment: {
            HELLO: 'earth',
          },
          expectedEnv: {
            HELLO: 'earth',
          },
        })
      })
      it('uses environment variables if no environment option passed', () => {
        testGetEnv({
          processEnv: {
            HELLO: 'world',
          },
          expectedEnv: {
            HELLO: 'world',
          },
        })
      })
    })
  })
})

function testGetEnv({
  dotEnvFilePath,
  environment,
  specs,
  options,
  processEnv,
  expectedPath = '.env',
  expectedEnv = process.env,
}: {
  dotEnvFilePath?: string
  environment?: unknown
  specs?: any
  options?: any
  processEnv?: any
  expectedPath?: string
  expectedEnv?: any
}) {
  const ogProcEnv = process.env
  if (processEnv) {
    process.env = processEnv
  }
  try {
    getEnv({
      dotEnvFilePath,
      environment,
      specs,
      options,
    })
    expect(dotEnvConfigSpy.mock.calls).toEqual([
      [
        {
          path: expectedPath,
          quiet: true,
        },
      ],
    ])
    expect(envalidCleanEnvSpy.mock.calls).toEqual([[expectedEnv, specs, options]])
  } finally {
    process.env = ogProcEnv
  }
}
