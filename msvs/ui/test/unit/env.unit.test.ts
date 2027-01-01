import { jest } from '@jest/globals'
import path from 'node:path'

const getEnvSpy = jest.fn()
jest.unstable_mockModule('@gwent-oss/env', () => ({
  default: getEnvSpy,
  NODE_ENV: {
    Prod: 'production',
    Dev: 'development',
  },
  email: jest.fn(),
  num: jest.fn(),
  port: jest.fn(),
  str: jest.fn(),
  url: jest.fn(),
}))

const { default: env } = await import('../../src/env.js')

describe('env', () => {
  it('sets dotEnvFilePath to empty string if NODE_ENV is production', () => {
    process.env.NODE_ENV = 'production'

    env()

    expect(getEnvSpy.mock.calls).toEqual([
      [
        {
          dotEnvFilePath: '',
          specs: expect.any(Object),
        },
      ],
    ])
  })
  it('sets dotEnvFilePath to env file if NODE_ENV is development', () => {
    process.env.NODE_ENV = 'development'

    env()

    expect(getEnvSpy.mock.calls).toEqual([
      [
        {
          dotEnvFilePath: path.join(import.meta.dirname, '..', '..', '.env'),
          specs: expect.any(Object),
        },
      ],
    ])
  })
})
