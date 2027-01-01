import fs from 'node:fs/promises'
import { jest } from '@jest/globals'

import type fileExists from '../src/file-exists.js'
import type isDirectory from '../src/is-directory.js'

const fileExistsSpy = jest.fn<typeof fileExists>()
jest.unstable_mockModule('../src/file-exists.js', () => ({
  default: fileExistsSpy,
}))
const isDirectorySpy = jest.fn<typeof isDirectory>()
jest.unstable_mockModule('../src/is-directory.js', () => ({
  default: isDirectorySpy,
}))

const { default: getFileContents } = await import('../src/get-file-contents.js')

describe('get-file-contents', () => {
  it('returns undefined if filePath is undefined', async () => {
    await testGetFileContents({
      filePath: undefined,
      fileExistsResponse: false,
      expected: undefined,
    })
  })
  it('returns undefined if file does not exist', async () => {
    await testGetFileContents({
      filePath: 'file-path',
      fileExistsResponse: false,
      expected: undefined,
    })
  })
  it('returns undefined if file exists but is directory', async () => {
    await testGetFileContents({
      filePath: 'file-path',
      fileExistsResponse: true,
      isDirectoryResponse: true,
      expected: undefined,
    })
  })
  it('returns file contents if it exists', async () => {
    const contents = 'file-contents'
    await testGetFileContents({
      filePath: 'file-path',
      fileExistsResponse: true,
      isDirectoryResponse: false,
      readResponse: contents,
      expected: contents,
    })
  })
})

async function testGetFileContents({
  filePath,
  fileExistsResponse,
  isDirectoryResponse,
  readResponse,
  expected,
}: {
  filePath: string | undefined
  fileExistsResponse: boolean
  isDirectoryResponse?: boolean
  readResponse?: string
  expected: string | undefined
}) {
  fileExistsSpy.mockResolvedValue(fileExistsResponse)
  if (isDirectoryResponse !== undefined) {
    isDirectorySpy.mockResolvedValue(isDirectoryResponse)
  }
  const readSpy = jest.spyOn(fs, 'readFile')
  if (readResponse) {
    readSpy.mockResolvedValue(readResponse)
  }

  await expect(getFileContents(filePath)).resolves.toEqual(expected)

  expect(fileExistsSpy.mock.calls).toEqual(filePath ? [[filePath]] : [])
  expect(isDirectorySpy.mock.calls).toEqual(isDirectoryResponse === undefined ? [] : [[filePath]])
  expect(readSpy.mock.calls).toEqual(
    readResponse
      ? [
          [
            filePath,
            {
              encoding: 'utf-8',
            },
          ],
        ]
      : []
  )
}
