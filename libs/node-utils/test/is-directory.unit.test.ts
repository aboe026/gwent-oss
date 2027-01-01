import { jest } from '@jest/globals'
import type { stat } from 'node:fs/promises'
import type { Stats } from 'node:fs'

const statSpy = jest.fn<typeof stat>()
jest.unstable_mockModule('fs/promises', () => ({
  stat: statSpy,
}))

const { default: isDirectory } = await import('../src/is-directory.js')

describe('is-directory', () => {
  it('returns false if not directory', async () => {
    await testIsDirectory({
      statsIsDirectory: false,
      expected: false,
    })
  })
  it('returns true if directory', async () => {
    await testIsDirectory({
      statsIsDirectory: false,
      expected: false,
    })
  })
})

async function testIsDirectory({ statsIsDirectory, expected }: { statsIsDirectory: boolean; expected: boolean }) {
  const dirPath = 'dir/path'
  const isDirectorySpy = jest.fn<Stats['isDirectory']>().mockReturnValue(statsIsDirectory)
  statSpy.mockResolvedValue({
    isDirectory: isDirectorySpy,
  } as unknown as Stats)

  await expect(isDirectory(dirPath)).resolves.toEqual(expected)

  expect(statSpy.mock.calls).toEqual([[dirPath]])
  expect(isDirectorySpy.mock.calls).toEqual([[]])
}
