import { jest } from '@jest/globals'

import getFileContents from '../src/get-file-contents.js'

const getFileContentsSpy = jest.fn<typeof getFileContents>()
jest.unstable_mockModule('../src/get-file-contents.js', () => ({
  default: getFileContentsSpy,
}))
const { default: getFileJson } = await import('../src/get-file-json.js')

describe('get-file-json', () => {
  const filePath = 'file-path'
  it('returns undefined if file does not exist', async () => {
    await testGetFileJson({
      filePath,
      contents: undefined,
      expected: undefined,
    })
  })
  it('throws error if file exists with invalid json', async () => {
    await testGetFileJson({
      filePath,
      contents: 'invalid',
      expected: Error(`Cannot read file "${filePath}" as JSON`, {
        cause: Error('Unexpected token \'i\', "invalid" is not valid JSON'),
      }),
    })
  })
  it('returns contents as json if valid', async () => {
    const json = { hello: 'world' }
    await testGetFileJson({
      filePath,
      contents: JSON.stringify(json),
      expected: json,
    })
  })
})

async function testGetFileJson({
  filePath,
  contents,
  expected,
}: {
  filePath: string
  contents: string | undefined
  expected: any | undefined | Error
}) {
  getFileContentsSpy.mockResolvedValue(contents)

  const promise = getFileJson(filePath)
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(getFileContentsSpy.mock.calls).toEqual([[filePath]])
}
