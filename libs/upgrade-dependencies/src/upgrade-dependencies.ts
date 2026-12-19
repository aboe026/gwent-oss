import path from 'path'
import { replaceInFile } from 'replace-in-file'

import execa from './execute-async.js'
import { getFileJson } from '@gwent-oss/node-utils'

const DENY_LIST: string[] = [
  '@apollo/server', // 6.0 requires graphql 17 and switched to ESM, need to switch to ESM to be able to use
  '@as-integrations/express5', // 2.0 requires @apollo/server 6
  '@graphql-codegen/add', // 7.0 switched to ESM, need to switch to ESM to be able to use
  '@graphql-codegen/cli',
  '@graphql-codegen/client-preset',
  '@graphql-codegen/fragment-matcher',
  '@graphql-codegen/schema-ast',
  '@graphql-codegen/typescript',
  '@graphql-codegen/typescript-mongodb',
  '@graphql-codegen/typescript-operations',
  '@graphql-codegen/typescript-resolvers',
  '@graphql-codegen/typescript-graphql-request',
  '@types/express', // 5.0.0 breaks, waiting for it to become compatible with express 5
  '@types/node', // manually keep in sync with Node.js version
  '@types/url-join', // 5.0 breaks and is not needed for url-join 5.0
  'basic-auth', // 3.0 switched to ESM, need to switch to ESM to be able to use
  'cookie', // 2.0 switched to ESM, need to switch to ESM to be able to use
  'envalid', // 9.0 switched to ESM, need to switch to ESM to be able to use
  'graphql', // 17 breaks codegen (need to upgrade codegen first, but can't since it's own upgrades requires ESM)
  'graphql-request', // 7.0.0 switched to ESM, need to switch to ESM to be able to use
  'mongodb', // 7.6.0 broke func tests, caused MongoClient.connect to hang when in jest environment somehow
  'open', // 9.0 switched to ESM, need to switch to ESM to be able to use\
  'react-router', // 8.0 switched to ESM, need to switch to ESM to be able to use\
  'replace-in-file', // 8.0.0 switched to ESM, need to switch to ESM to be able to use
  'typescript', // 7 breaks support for Yarn PnP (https://github.com/microsoft/typescript-go/pull/1966)
  'url-join', // 5.0 switched to ESM, need to switch to ESM to be able to use
]

//
;(async () => {
  try {
    let rootDir = process.argv[2]
    if (rootDir) {
      console.log(`Using provided root directory of "${rootDir}"`)
    } else {
      rootDir = process.cwd()
      console.log(`Defaulting to process root directory of "${rootDir}"`)
    }
    const { stdout } = await execa({
      command: 'yarn workspaces list --recursive --json',
      options: {
        cwd: rootDir,
      },
    })
    for (const line of stdout.trim().split(/\r?\n/g)) {
      const workspace: YarnWorkspace = JSON.parse(line)
      await upgradeDependencies(path.join(rootDir, workspace.location, 'package.json'))
    }
    console.log('Dependencies updated! Run "yarn install" to install new dependencies.')
  } catch (err) {
    console.error(err)
    process.exitCode = 1
  }
})()

/**
 * Upgrade dependencies for a project in a workspace given a file path to its package.json.
 *
 * @param packageJsonFile The path on the filesystem to the projects package.json.
 */
async function upgradeDependencies(packageJsonFile: string): Promise<void> {
  const packageJson = await getFileJson<PackageJson>(packageJsonFile)
  if (!packageJson) {
    throw Error(`Could not get PackageJson from file "${packageJsonFile}"`)
  }
  await upgradePackages(packageJsonFile, packageJson, 'dependencies')
  await upgradePackages(packageJsonFile, packageJson, 'devDependencies')
}

/**
 * Upgrade the packages for a project.
 *
 * @param packageJsonFile The path on the filesystem to the package.json file.
 * @param packageJson The contents of the package.json file.
 * @param key Which dependencies to update. Must be either "dependencies" or "devDependencies"
 */
async function upgradePackages(
  packageJsonFile: string,
  packageJson: PackageJson,
  key: keyof PackageJson
): Promise<void> {
  console.log(`Checking ${packageJson.name} ${key}...`)
  if (packageJson[key]) {
    for (const [packageName, packageversion] of Object.entries(packageJson[key] as object)) {
      if (!DENY_LIST.includes(packageName)) {
        if (packageversion != 'workspace:*') {
          const { stdout } = await execa({
            command: `npm show ${packageName} version`,
          })
          const latestVersion = stdout.trim()
          const currentMajorVersion = packageversion.split('.')[0]
          const latestMajorVersion = latestVersion.split('.')[0]
          if (currentMajorVersion !== latestMajorVersion) {
            console.warn(`Major version bump for "${packageName}" - "${packageversion}" to "${latestVersion}"`)
          }
          if (packageversion !== latestVersion) {
            await replaceInFile({
              files: packageJsonFile,
              from: `"${packageName}": "${packageversion}"`,
              to: `"${packageName}": "${latestVersion}"`,
              disableGlobs: true,
            })
          }
        }
      } else {
        console.log(`Skipping "${packageName}" due to deny list`)
      }
    }
  } else {
    console.log(`Package JSON for "${packageJson.name}" does not have "${key}"`)
  }
}

interface YarnWorkspace {
  location: string
  name: string
}

interface PackageJson {
  name: string
  dependencies?: Packages
  devDependencies?: Packages
}

interface Packages {
  [key: string]: string
}
