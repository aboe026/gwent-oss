import type { Config } from 'jest'
import path from 'path'

enum TEST_TYPE {
  Unit = 'unit',
  Func = 'func',
}

let testType: TEST_TYPE | undefined
if (process.argv.includes('--test-type=unit')) {
  testType = TEST_TYPE.Unit
} else if (process.argv.includes('--test-type=func')) {
  testType = TEST_TYPE.Func
}
if (testType === undefined) {
  throw Error(`Must supply --test-type argument with value of either "${TEST_TYPE.Unit}" or "${TEST_TYPE.Func}".`)
}

if (testType === TEST_TYPE.Func) {
  process.env.MONGO_DB = 'gwent-oss-func'
}

const sharedConfig: Config = {
  clearMocks: true,
  coveragePathIgnorePatterns: ['.*build.*', '.*generated.*', '.*test.*'],
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  moduleFileExtensions: ['js', 'json', 'node', 'ts', 'tsx'],
  moduleNameMapper: {
    // allow jest to handle ESM relative imports
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  modulePathIgnorePatterns: ['build'],
  preset: 'ts-jest',
  resetMocks: true,
  resetModules: true,
  restoreMocks: true,
  testPathIgnorePatterns: ['e2e'],
  transform: {
    '.*\\.test\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: path.join(process.env.PROJECT_CWD || '.', 'tsconfig.test.json'),
      },
    ],
  },
}

const config: Config = {
  collectCoverage: true,
  coverageDirectory: `<rootDir>/coverage/${testType}`,
  coverageReporters: ['cobertura', 'lcov'],
  projects: [
    {
      ...sharedConfig,
      collectCoverageFrom: ['**/src/**/*.ts'],
      testEnvironment: 'node',
      testMatch: [`**/*.${testType}.test.ts`],
    },
    {
      ...sharedConfig,
      collectCoverageFrom: ['**/src/**/*.tsx'],
      testEnvironment: 'jsdom',
      testMatch: [`**/*.${testType}.test.tsx`],
    },
  ],
  reporters: [
    'default',
    [
      'jest-junit',
      {
        ancestorSeparator: ' - ',
        classNameTemplate: `${testType}.{classname}`,
        outputDirectory: '<rootDir>/results',
        outputName: `${testType}.xml`,
        titleTemplate: '{title}',
      },
    ],
    path.join(process.env.PROJECT_CWD || '.', 'libs', 'lcov-dark-mode', 'build', 'src', 'index.js'),
  ],
}

if (testType === TEST_TYPE.Func) {
  config.testTimeout = 30000
}

export default config
