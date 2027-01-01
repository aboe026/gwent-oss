import type express from 'express'
import { jest } from '@jest/globals'
import path from 'node:path'

import { AppInfo, fileExists } from '@gwent-oss/node-utils'
import ClientUtil from '../../src/client-util.js'
import pkgJson from '../../package.json' with { type: 'json' }
import { startupText } from '@gwent-oss/utils'

const envSpy = jest.fn()
jest.unstable_mockModule('../../src/env.js', () => ({
  default: envSpy,
}))
const fileExistsSpy = jest.fn<typeof fileExists>()
const getBuildNumberSpy = jest.fn<typeof AppInfo.getBuildNumber>()
jest.unstable_mockModule('@gwent-oss/node-utils', () => ({
  fileExists: fileExistsSpy,
  AppInfo: {
    getBuildNumber: getBuildNumberSpy,
  },
}))
const staticSpy = jest.fn<typeof express.static>()
const expressSpy = Object.assign(jest.fn<typeof express>(), {
  static: staticSpy,
})
jest.unstable_mockModule('express', () => ({
  default: expressSpy,
}))

const { default: Ui } = await import('../../src/ui.js')

describe('ui', () => {
  describe('run', () => {
    it('calls to other class methods and initializes express app', async () => {
      const printStartupInfoSpy = jest.spyOn(Ui as any, 'printStartupInfo').mockResolvedValue(undefined)
      const configureClientDirSpy = jest.spyOn(Ui as any, 'configureClientDir').mockResolvedValue(undefined)
      const configureImagesSpy = jest.spyOn(Ui as any, 'configureImages').mockResolvedValue(undefined)
      const serveSpy = jest.spyOn(Ui as any, 'serve').mockResolvedValue(undefined)
      expect(Ui['app']).toEqual(undefined)

      await expect(Ui.run()).resolves.toEqual(undefined)

      expect(printStartupInfoSpy.mock.calls).toEqual([[]])
      expect(configureClientDirSpy.mock.calls).toEqual([[]])
      expect(configureImagesSpy.mock.calls).toEqual([[]])
      expect(serveSpy.mock.calls).toEqual([[]])
      expect(expressSpy.mock.calls).toEqual([[]])
    })
  })
  describe('printStartupInfo', () => {
    it('logs startup info', async () => {
      const buildNumber = 1
      const appInfoFilePath = 'app-info-file-path.json'
      const nodeEnv = 'DEBUG'
      const logLevel = 'INFO'
      getBuildNumberSpy.mockResolvedValue(buildNumber)
      envSpy.mockReturnValue({
        APP_INFO_FILE_PATH: appInfoFilePath,
        NODE_ENV: nodeEnv,
        LOG_LEVEL: logLevel,
      })
      const infoSpy = jest.spyOn(Ui['logger'], 'info').mockImplementation(() => {})
      const debugSpy = jest.spyOn(Ui['logger'], 'debug').mockImplementation(() => {})
      const traceSpy = jest.spyOn(Ui['logger'], 'trace').mockImplementation(() => {})

      await expect(Ui['printStartupInfo']()).resolves.toEqual(undefined)

      expect(getBuildNumberSpy.mock.calls).toEqual([[appInfoFilePath]])
      expect(infoSpy.mock.calls).toEqual([
        [startupText],
        [`Version: "${pkgJson.version}"`],
        [`LOG_LEVEL: "${logLevel}"`],
      ])
      expect(debugSpy.mock.calls).toEqual([[`Build: "${buildNumber}"`]])
      expect(traceSpy.mock.calls).toEqual([[`NODE_ENV: "${nodeEnv}"`]])
    })
  })
  describe('configureClientDir', () => {
    it('calls to get client dir and set env vars', async () => {
      const clientDir = 'dir'
      const getDirectorySpy = jest.spyOn(ClientUtil, 'getDirectory').mockResolvedValue(clientDir)
      const setEnvVarsSpy = jest.spyOn(ClientUtil, 'setEnvVars').mockResolvedValue(undefined)
      expect(Ui['clientDir']).toEqual(undefined)

      await expect(Ui['configureClientDir']()).resolves.toEqual(undefined)

      expect(getDirectorySpy.mock.calls).toEqual([[]])
      expect(setEnvVarsSpy.mock.calls).toEqual([[clientDir]])
      expect(Ui['clientDir']).toEqual(clientDir)
    })
  })
  describe('configureImages', () => {
    it('throws error if IMAGES_DIR does not exist', async () => {
      const imagesDir = '/images-dir'
      await testConfigureImages({
        imagesDir,
        fileExistsResponse: false,
        error: Error(`IMAGES_DIR "${imagesDir}" does not exist.`),
      })
    })
    it('calls server to use images dir when relative', async () => {
      const imagesDir = 'images-dir'
      await testConfigureImages({
        imagesDir,
        fileExistsResponse: true,
        resolvedImagesDir: path.join(import.meta.dirname, '..', '..', 'src', imagesDir),
      })
    })
    it('calls server to use images dir when absolute', async () => {
      await testConfigureImages({
        imagesDir: '/images-dir',
        fileExistsResponse: true,
      })
    })
  })
  describe('serve', () => {
    it('configures app and listens', async () => {
      const clientDir = 'dir'
      Ui['clientDir'] = clientDir
      const useSpy = jest.fn()
      const sendFileSpy = jest.fn()
      const getSpy = jest
        .fn<(path: string, callback: (req: unknown, res: { sendFile: typeof sendFileSpy }) => void) => void>()
        .mockImplementation((path, callback) => {
          callback(undefined, {
            sendFile: sendFileSpy,
          })
        })
      const listenSpy = jest
        .fn<(config: { port: number }, callback: () => void) => void>()
        .mockImplementation((config, callback) => {
          callback()
        })
      Ui['app'] = {
        use: useSpy,
        get: getSpy,
        listen: listenSpy,
      } as any
      const infoSpy = jest.spyOn(Ui['logger'], 'info').mockImplementation(() => {})
      const traceSpy = jest.spyOn(Ui['logger'], 'trace').mockImplementation(() => {})
      const port = 3000
      envSpy.mockReturnValue({
        PORT: port,
      })
      const resolvedPath = 'resolved/path'
      const resolveSpy = jest.spyOn(path, 'resolve').mockReturnValue(resolvedPath)

      await expect(Ui['serve']()).resolves.toEqual(undefined)

      expect(staticSpy.mock.calls).toEqual([[clientDir]])
      expect(useSpy.mock.calls).toEqual([[undefined]])
      expect(sendFileSpy.mock.calls).toEqual([[resolvedPath]])
      expect(resolveSpy.mock.calls).toEqual([[clientDir, 'index.html']])
      expect(getSpy.mock.calls).toEqual([['*name', expect.any(Function)]])
      expect(envSpy.mock.calls).toEqual([[], [], []])
      expect(listenSpy.mock.calls).toEqual([
        [
          {
            port,
          },
          expect.any(Function),
        ],
      ])
      expect(infoSpy.mock.calls).toEqual([[`Serving React app at "http://localhost:${port}"`]])
      expect(traceSpy.mock.calls).toEqual([[`env.PORT: "${port}"`]])
    })
  })
})

async function testConfigureImages({
  imagesDir,
  fileExistsResponse,
  error,
  resolvedImagesDir,
}: {
  imagesDir: string
  fileExistsResponse: boolean
  error?: Error
  resolvedImagesDir?: string
}) {
  const imagesPath = imagesDir
  envSpy.mockReturnValue({
    IMAGES_DIR: imagesDir,
  })
  fileExistsSpy.mockResolvedValue(fileExistsResponse)
  const staticResult = jest.fn() as jest.MockedFunction<ReturnType<typeof express.static>>
  staticSpy.mockReturnValue(staticResult)
  const useSpy = jest.fn()
  Ui['app'] = {
    use: useSpy,
  } as any
  const traceSpy = jest.spyOn(Ui['logger'], 'trace').mockImplementation(() => {})

  const promise = Ui['configureImages']()
  if (error) {
    await expect(promise).rejects.toThrow(error)
  } else {
    await expect(promise).resolves.toEqual(undefined)
  }

  expect(envSpy.mock.calls).toEqual([[]])
  expect(fileExistsSpy.mock.calls).toEqual([[resolvedImagesDir || imagesPath]])
  expect(staticSpy.mock.calls).toEqual(error ? [] : [[resolvedImagesDir || imagesPath]])
  expect(useSpy.mock.calls).toEqual(error ? [] : [['/images', staticResult]])
  expect(traceSpy.mock.calls).toEqual([
    [`imagesDir: "${imagesDir}"`],
    [`imagesPath: "${resolvedImagesDir || imagesDir}"`],
  ])
}
