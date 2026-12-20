import { jest } from '@jest/globals'

const getRandomNumberSpy = jest.fn()
jest.unstable_mockModule('../../src/get-random-number.js', () => ({
  default: getRandomNumberSpy,
}))

const { default: getRandomItem } = await import('../../src/get-random-item.js')

describe('getRandomItem', () => {
  it('returns item with getRandomNumber index if empty', () => {
    testGetRandomItem({
      items: [],
    })
  })
  it('returns item with getRandomNumber index if single item', () => {
    testGetRandomItem({
      items: ['apple'],
    })
  })
  it('returns item with getRandomNumber index if single multiple', () => {
    testGetRandomItem({
      items: ['apple', 'banana'],
    })
  })
})

function testGetRandomItem({ items }: { items: any[] }) {
  getRandomNumberSpy.mockReturnValue(0)

  expect(
    getRandomItem({
      items,
    })
  ).toEqual(items[0])

  expect(getRandomNumberSpy.mock.calls).toEqual([
    [
      {
        min: 0,
        max: items.length - 1,
      },
    ],
  ])
}
