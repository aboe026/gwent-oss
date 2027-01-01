import { jest } from '@jest/globals'

import { sleep } from '@gwent-oss/utils'
import type Ui from '../../src/ui.js'

const fatalSpy = jest.fn()
jest.unstable_mockModule('log4js', () => ({
  default: {
    configure: jest.fn(),
    getLogger: jest.fn().mockReturnValue({
      fatal: fatalSpy,
    }),
  },
}))
const runSpy = jest.fn<typeof Ui.run>()
jest.unstable_mockModule('../../src/ui.js', () => ({
  default: {
    run: runSpy,
  },
}))

describe('index', () => {
  it('exits with successful code if no error thrown', async () => {
    runSpy.mockResolvedValue()
    process.exitCode = 0

    await jest.isolateModules(async () => {
      await import('../../src/index.js')
    })

    await sleep(0.25) // need explicit sleep here because isolateModules does not await :/
    expect(process.exitCode).toEqual(0)
    expect(fatalSpy.mock.calls).toEqual([])
  }, 10000) // Needed to pass in CI
  it('exits with unsuccessful code if error thrown', async () => {
    const error = 'bad-thing'
    runSpy.mockRejectedValue(error)
    process.exitCode = 0

    await jest.isolateModules(async () => {
      await import('../../src/index.js')
    })

    await sleep(0.25) // need explicit sleep here because isolateModules does not await thrown error :/
    expect(process.exitCode).toEqual(1)
    expect(fatalSpy.mock.calls).toEqual([[error]])
  }, 10000) // Needed to pass in CI
})
