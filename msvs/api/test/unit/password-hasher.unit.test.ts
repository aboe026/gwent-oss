import { BinaryLike } from 'node:crypto'
import { jest } from '@jest/globals'
import { scrypt } from 'node:crypto'

const randomBytesSpy = jest.fn()
const scryptSpy = jest.fn<typeof scrypt>()
const timingSafeEqualSpy = jest.fn()
jest.unstable_mockModule('crypto', () => ({
  randomBytes: randomBytesSpy,
  scrypt: scryptSpy,
  timingSafeEqual: timingSafeEqualSpy,
}))

const { default: PasswordHasher } = await import('../../src/util/password-hasher.js')

describe('password-hasher', () => {
  describe('scryptAsync', () => {
    it('returns derivedKey if no errors', async () => {
      const password = 'password'
      const salt = 'salt'
      const keyLength = 64
      const derivedKey = Buffer.from('key', 'utf-8')
      scryptSpy.mockImplementation((password: BinaryLike, salt: BinaryLike, keyLength: number, callback: any) => {
        callback(null, derivedKey)
      })

      await expect(PasswordHasher['scryptAsync'](password, salt, keyLength)).resolves.toEqual(derivedKey)

      expect(scryptSpy.mock.calls).toEqual([[password, salt, keyLength, expect.any(Function)]])
    })
    it('rejects with error if thrown', async () => {
      const password = 'password'
      const salt = 'salt'
      const keyLength = 64
      const error = Error('bad')
      scryptSpy.mockImplementation((password: BinaryLike, salt: BinaryLike, keyLength: number, callback: any) => {
        callback(error, '')
      })

      await expect(PasswordHasher['scryptAsync'](password, salt, keyLength)).rejects.toThrow(error)

      expect(scryptSpy.mock.calls).toEqual([[password, salt, keyLength, expect.any(Function)]])
    })
  })
  describe('hash', () => {
    it('calls to create hashed password', async () => {
      const password = 'password'
      const salt = '123'
      const derivedKey = Buffer.from('key', 'utf-8')
      randomBytesSpy.mockImplementation(() => salt)
      const scryptAsyncSpy = jest.spyOn(PasswordHasher as any, 'scryptAsync').mockResolvedValue(derivedKey)

      await expect(PasswordHasher.hash(password)).resolves.toEqual('6b6579:123')

      expect(randomBytesSpy.mock.calls).toEqual([[16]])
      expect(scryptAsyncSpy.mock.calls).toEqual([[password, salt, 64]])
    })
  })
  describe('match', () => {
    it('returns true if timingsSafeEqual returns true', async () => {
      await testMatch({
        timingSafeEqualResponse: true,
      })
    })
    it('returns false if timingsSafeEqual returns false', async () => {
      await testMatch({
        timingSafeEqualResponse: false,
      })
    })
  })
})

async function testMatch({ timingSafeEqualResponse }: { timingSafeEqualResponse: boolean }) {
  const password = 'password'
  const storedPassword = 'hash:salt'
  const hashedPasswordBuf = Buffer.from('hash', 'hex')
  const suppliedPasswordBuf = Buffer.from('buffer', 'hex')
  const scryptAsyncSpy = jest.spyOn(PasswordHasher as any, 'scryptAsync').mockResolvedValue(suppliedPasswordBuf)
  timingSafeEqualSpy.mockReturnValue(timingSafeEqualResponse)

  await expect(PasswordHasher.match(password, storedPassword)).resolves.toEqual(timingSafeEqualResponse)

  expect(scryptAsyncSpy.mock.calls).toEqual([[password, 'salt', 64]])
  expect(timingSafeEqualSpy.mock.calls).toEqual([
    [
      new Uint8Array(hashedPasswordBuf.buffer, hashedPasswordBuf.byteOffset, hashedPasswordBuf.byteLength),
      new Uint8Array(suppliedPasswordBuf.buffer, suppliedPasswordBuf.byteOffset, suppliedPasswordBuf.byteLength),
    ],
  ])
}
