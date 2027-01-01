import { FindOptions, ObjectId } from 'mongodb'
import { jest } from '@jest/globals'

import { DeckDbObject } from '@gwent-oss/graphql-schema/database-typings'
import DeckStore, { AddDeckUnitInput } from '../../src/database/stores/deck-store.js'
import Store from '../../src/database/stores/store.js'
import TestUtil from '../util/test-util.js'

describe('deck-store', () => {
  describe('add', () => {
    it('throws special error if duplicate deck', async () => {
      const name = 'duplicate-error'
      const userId = new ObjectId()
      const error = `Deck with name "${name}" already exists for user "${userId}"`
      await testAdd({
        name,
        userId,
        error: Error(error),
        isMongoError: true,
        warnCalls: [[error]],
      })
    })
    it('throws error if not duplicate', async () => {
      const name = 'non-duplicate-error'
      const userId = new ObjectId()
      const error = 'Network timeout'
      await testAdd({
        name,
        userId,
        error: Error(error),
        isMongoError: false,
        errorCalls: [[`Error adding deck for user "${userId}": ${Error(error)}`]],
      })
    })
    it('calls out to create method with deck information if no error', async () => {
      await testAdd({})
    })
    it('logs to trace if enabled', async () => {
      await testAdd({
        traceEnabled: true,
      })
    })
  })
  describe('get', () => {
    it('calls to read with user id string', async () => {
      const userId = new ObjectId().toString()
      await testGet({
        userId,
        deckReadResponse: [
          TestUtil.getDbDeck({
            user: userId,
          }),
        ],
      })
    })
    it('calls to read with user id ObjectId', async () => {
      const userId = new ObjectId()
      await testGet({
        userId,
        deckReadResponse: [
          TestUtil.getDbDeck({
            user: userId,
          }),
        ],
      })
    })
    it('logs to trace if enabled', async () => {
      const userId = new ObjectId()
      await testGet({
        userId,
        deckReadResponse: [
          TestUtil.getDbDeck({
            user: userId,
          }),
        ],
        traceEnabled: true,
      })
    })
  })
  describe('getById', () => {
    it('returns undefined if deck not found', async () => {
      await testGetById({
        readOneResponse: null,
        expected: null,
      })
    })
    it('returns deck if found with ObjectId', async () => {
      const deck = TestUtil.getDbDeck({})
      await testGetById({
        id: deck._id,
        readOneResponse: deck,
        expected: deck,
      })
    })
    it('returns deck if found with string', async () => {
      const deck = TestUtil.getDbDeck({})
      await testGetById({
        id: deck._id.toString(),
        readOneResponse: deck,
        expected: deck,
      })
    })
    it('logs to trace if enabled', async () => {
      const deck = TestUtil.getDbDeck({})
      await testGetById({
        id: deck._id.toString(),
        readOneResponse: deck,
        expected: deck,
        traceEnabled: true,
      })
    })
  })
})

async function testAdd({
  name = 'deck-name',
  userId = new ObjectId(),
  error,
  traceEnabled,
  isMongoError = false,
  warnCalls = [],
  errorCalls = [],
}: {
  name?: string
  userId?: ObjectId
  error?: Error
  traceEnabled?: boolean
  isMongoError?: boolean
  warnCalls?: (string | Error)[][]
  errorCalls?: (string | Error)[][]
}) {
  const deck = TestUtil.getDbDeck({
    user: userId,
  })
  const stats = TestUtil.getStats()
  const deckUnit: AddDeckUnitInput = {
    artStyle: 1,
    unit: new ObjectId(),
  }
  const created = new Date()
  const dateSpy = jest.spyOn(global, 'Date').mockImplementation(() => created)
  const createSpy = jest.spyOn(Store as any, 'create')
  if (error) {
    createSpy.mockRejectedValue(error)
  } else {
    createSpy.mockResolvedValue(deck)
  }
  const isMongoErrorSpy = jest.spyOn(DeckStore, 'isMongoError').mockReturnValue(isMongoError)
  const errorSpy = jest.spyOn(DeckStore['logger'], 'error').mockImplementation(() => {})
  const warnSpy = jest.spyOn(DeckStore['logger'], 'warn').mockImplementation(() => {})
  const debugSpy = jest.spyOn(DeckStore['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(DeckStore['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(DeckStore['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = DeckStore.add({
    factionId: deck.faction.toString(),
    leaderId: deck.leader.toString(),
    name,
    stats,
    units: [
      {
        artStyle: deckUnit.artStyle,
        unit: deckUnit.unit.toString(),
      },
    ],
    userId: userId.toString(),
  })
  if (error) {
    await expect(promise).rejects.toThrow(
      new Error(
        error.message,
        isMongoError
          ? {
              cause: error,
            }
          : undefined
      )
    )
  } else {
    await expect(promise).resolves.toEqual(deck)
  }

  expect(dateSpy.mock.calls).toEqual([[]])
  expect(createSpy.mock.calls).toEqual([
    [
      {
        created,
        faction: deck.faction,
        leader: deck.leader,
        name,
        stats,
        units: [deckUnit as any],
        user: userId,
      },
    ],
  ])
  expect(isMongoErrorSpy.mock.calls).toEqual(
    error
      ? [
          [
            {
              error,
              code: 11000,
            },
          ],
        ]
      : []
  )
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(warnSpy.mock.calls).toEqual(warnCalls)
  expect(debugSpy.mock.calls).toEqual([[`Adding deck named "${name}" for user "${userId}"`]])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [
            `Adding deck: "${JSON.stringify({
              created,
              faction: deck.faction,
              leader: deck.leader,
              name,
              stats,
              units: [deckUnit as any],
              user: userId,
            })}"`,
          ],
        ]
      : []
  )
}

async function testGet({
  userId,
  deckReadResponse = [],
  traceEnabled,
}: {
  userId: string | ObjectId
  deckReadResponse?: DeckDbObject[]
  traceEnabled?: boolean
}) {
  const readSpy = jest.spyOn(DeckStore as any, 'readMany').mockResolvedValue(deckReadResponse)
  const debugSpy = jest.spyOn(DeckStore['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(DeckStore['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(DeckStore['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(DeckStore.get(userId)).resolves.toEqual(deckReadResponse)

  expect(readSpy.mock.calls).toEqual([
    [
      {
        filter: {
          user: new ObjectId(userId),
        },
      },
    ],
  ])
  expect(debugSpy.mock.calls).toEqual([[`Getting decks for user "${userId}"`]])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [
            `get filter: "${JSON.stringify({
              user: new ObjectId(userId),
            })}"`,
          ],
        ]
      : []
  )
}

async function testGetById({
  id = new ObjectId(),
  options,
  readOneResponse,
  expected,
  errorCalls = [],
  traceEnabled,
}: {
  id?: ObjectId | string
  options?: FindOptions
  readOneResponse?: DeckDbObject | null
  expected: Error | DeckDbObject | null
  errorCalls?: any[][]
  traceEnabled?: boolean
}) {
  const deckReadSpy = jest.spyOn(DeckStore as any, 'readOne').mockResolvedValue(readOneResponse)
  const errorSpy = jest.spyOn(DeckStore['logger'], 'error').mockImplementation(() => {})
  const debugSpy = jest.spyOn(DeckStore['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(DeckStore['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(DeckStore['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = DeckStore.getById({
    id,
    options,
  })
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(deckReadSpy.mock.calls).toEqual([
    [
      {
        filter: {
          _id: new ObjectId(id),
        },
        options,
      },
    ],
  ])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(debugSpy.mock.calls).toEqual([[`Getting deck with ID "${id}"`]])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [
            `getById filter for ID "${id}": "${JSON.stringify({
              _id: new ObjectId(id),
            })}"`,
          ],
          [`getById options for ID "${id}": "${JSON.stringify(undefined)}"`],
        ]
      : []
  )
}
