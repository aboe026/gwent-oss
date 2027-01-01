import { FindOptions, ObjectId } from 'mongodb'
import { jest } from '@jest/globals'

import { LeaderDbObject } from '@gwent-oss/graphql-schema/database-typings'
import LeaderStore, { GetLeadersInput } from '../../src/database/stores/leader-store.js'
import TestUtil from '../util/test-util.js'

describe('leader-store', () => {
  describe('add', () => {
    it('calls to create without dlc', async () => {
      await testAdd({})
    })
    it('calls to create with string dlc', async () => {
      await testAdd({
        dlc: new ObjectId().toString(),
      })
    })
    it('calls to create with ObjectId dlc', async () => {
      await testAdd({
        dlc: new ObjectId(),
      })
    })
    it('calls to create with trace enabled', async () => {
      await testAdd({
        traceEnabled: true,
      })
    })
  })
  describe('get', () => {
    it('calls to read with empty filter if no ids or keys', async () => {
      await testGet({
        input: {},
        expectedFilter: {},
      })
    })
    it('calls to read with ids filter if only string ids supplied', async () => {
      const id = new ObjectId()
      await testGet({
        input: {
          ids: [id.toString()],
        },
        expectedFilter: {
          _id: {
            $in: [id],
          },
        },
      })
    })
    it('calls to read with ids filter if only ObjectId ids supplied', async () => {
      const id = new ObjectId()
      await testGet({
        input: {
          ids: [id],
        },
        expectedFilter: {
          _id: {
            $in: [id],
          },
        },
      })
    })
    it('calls to read with keys filter if only keys supplied', async () => {
      const faction = new ObjectId()
      await testGet({
        input: {
          factionIds: [faction],
        },
        expectedFilter: {
          faction: {
            $in: [faction],
          },
        },
      })
    })
    it('calls to read with ids and keys filter if both supplied', async () => {
      const id = new ObjectId()
      const faction = new ObjectId()
      await testGet({
        input: {
          ids: [id],
          factionIds: [faction],
        },
        expectedFilter: {
          faction: {
            $in: [faction],
          },
          _id: {
            $in: [id],
          },
        },
      })
    })
    it('logs to debug if enabled', async () => {
      const id = new ObjectId()
      const faction = new ObjectId()
      await testGet({
        input: {
          ids: [id],
          factionIds: [faction],
        },
        expectedFilter: {
          faction: {
            $in: [faction],
          },
          _id: {
            $in: [id],
          },
        },
        debugEnabled: true,
      })
    })
    it('logs to trace if enabled', async () => {
      const id = new ObjectId()
      const faction = new ObjectId()
      await testGet({
        input: {
          ids: [id],
          factionIds: [faction],
        },
        expectedFilter: {
          faction: {
            $in: [faction],
          },
          _id: {
            $in: [id],
          },
        },
        traceEnabled: true,
      })
    })
  })
  describe('getByKey', () => {
    const id = new ObjectId()
    const logPrefix = 'test'
    it('throws error if no leader returned', async () => {
      const message = `Could not find leader with ID "${id}".`
      await testGetById({
        id: id,
        logPrefix,
        leaderGetResponse: [],
        expected: Error(message),
        errorCalls: [[`${logPrefix} failed: ${message}`]],
      })
    })
    it('throws error if more than 1 leader returned', async () => {
      const message = `Found more than 1 leader with ID "${id}"`
      const leaders = [
        TestUtil.getDbLeader({
          id,
        }),
        TestUtil.getDbLeader({
          id,
        }),
      ]
      await testGetById({
        id: id,
        logPrefix,
        leaderGetResponse: leaders,
        expected: Error(message),
        errorCalls: [[`${logPrefix} failed: ${message}: "${JSON.stringify(leaders)}"`]],
      })
    })
    it('throws error if returned leader id does not match', async () => {
      const leader = TestUtil.getDbLeader({})
      const message = `Leader ID of "${leader._id}" does not match requested ID of "${id}".`
      await testGetById({
        id: id,
        logPrefix,
        leaderGetResponse: [leader],
        expected: Error(message),
        errorCalls: [[`${logPrefix} failed: ${message}`]],
      })
    })
    it('returns leader if only one found with correct key', async () => {
      const leader = TestUtil.getDbLeader({
        id,
      })
      await testGetById({
        id: id,
        logPrefix,
        leaderGetResponse: [leader],
        expected: leader,
      })
    })
    it('logs to trace if enabled', async () => {
      const leader = TestUtil.getDbLeader({
        id,
      })
      await testGetById({
        id: id,
        logPrefix,
        leaderGetResponse: [leader],
        expected: leader,
        traceEnabled: true,
      })
    })
  })
})

async function testAdd({ dlc = null, traceEnabled }: { dlc?: ObjectId | string | null; traceEnabled?: boolean }) {
  const ability = 'ability'
  const created = new Date()
  const faction = new ObjectId()
  const image = 'image'
  const name = 'name'
  const quote = 'quote'
  const expected: LeaderDbObject = {
    ability,
    created,
    dlc: dlc ? new ObjectId(dlc) : undefined,
    faction,
    _id: new ObjectId(),
    image,
    name,
    quote,
  }
  const createSpy = jest.spyOn(LeaderStore as any, 'create').mockResolvedValue(expected)
  const dateSpy = jest.spyOn(global, 'Date').mockImplementation(() => created)
  const debugSpy = jest.spyOn(LeaderStore['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(LeaderStore['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(LeaderStore['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  await expect(
    LeaderStore.add({
      ability,
      dlc,
      faction: faction,
      image,
      name,
      quote,
    })
  ).resolves.toEqual(expected)

  expect(createSpy.mock.calls).toEqual([
    [
      {
        ability,
        created,
        dlc: dlc ? new ObjectId(dlc) : undefined,
        faction,
        image,
        name,
        quote,
      },
    ],
  ])
  expect(dateSpy.mock.calls).toEqual([[]])
  expect(debugSpy.mock.calls).toEqual([[`Adding leader with name "${name}"`]])
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [
          [
            `Adding leader: "${JSON.stringify({ ability, created, dlc: dlc ? new ObjectId(dlc) : undefined, faction, image, name, quote })}"`,
          ],
        ]
      : []
  )
}

async function testGet({
  expectedFilter,
  input,
  debugEnabled,
  traceEnabled,
}: {
  expectedFilter: any
  input: GetLeadersInput
  debugEnabled?: boolean
  traceEnabled?: boolean
}) {
  const readSpy = jest.spyOn(LeaderStore as any, 'readMany').mockResolvedValue([])
  const debugSpy = jest.spyOn(LeaderStore['logger'], 'debug').mockImplementation(() => {})
  const traceSpy = jest.spyOn(LeaderStore['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(LeaderStore['logger'], 'isDebugEnabled').mockReturnValue(Boolean(debugEnabled))
  jest.spyOn(LeaderStore['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))
  const options: FindOptions = {
    collation: {
      locale: 'en',
    },
    sort: {
      name: 1,
      _id: 1,
    },
  }

  await expect(LeaderStore.get(input)).resolves.toEqual([])

  expect(readSpy.mock.calls).toEqual([
    [
      {
        filter: expectedFilter,
        options,
      },
    ],
  ])
  expect(debugSpy.mock.calls).toEqual(
    debugEnabled
      ? [[`Getting leaders by factions "${JSON.stringify(input.factionIds)}" and ids "${JSON.stringify(input.ids)}"`]]
      : []
  )
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled
      ? [[`get filter: "${JSON.stringify(expectedFilter)}"`], [`get options: "${JSON.stringify(options)}"`]]
      : []
  )
}

async function testGetById({
  id,
  logPrefix,
  leaderGetResponse,
  expected,
  errorCalls = [],
  traceEnabled,
}: {
  id: string | ObjectId
  logPrefix: string
  leaderGetResponse: LeaderDbObject[]
  expected: LeaderDbObject | Error
  errorCalls?: string[][]
  traceEnabled?: boolean
}) {
  const getSpy = jest.spyOn(LeaderStore, 'get').mockResolvedValue(leaderGetResponse)

  const errorSpy = jest.spyOn(LeaderStore['logger'], 'error').mockImplementation(() => {})
  const traceSpy = jest.spyOn(LeaderStore['logger'], 'trace').mockImplementation(() => {})
  jest.spyOn(LeaderStore['logger'], 'isTraceEnabled').mockReturnValue(Boolean(traceEnabled))

  const promise = LeaderStore.getById({
    id,
    logPrefix,
  })
  if (expected instanceof Error) {
    await expect(promise).rejects.toThrow(expected)
  } else {
    await expect(promise).resolves.toEqual(expected)
  }

  expect(getSpy.mock.calls).toEqual([
    [
      {
        ids: [id],
      },
    ],
  ])
  expect(errorSpy.mock.calls).toEqual(errorCalls)
  expect(traceSpy.mock.calls).toEqual(
    traceEnabled ? [[`${logPrefix} leaders: "${JSON.stringify(leaderGetResponse)}"`]] : []
  )
}
