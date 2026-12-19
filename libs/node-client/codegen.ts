import { CodegenConfig } from '@graphql-codegen/cli'

const config: CodegenConfig = {
  schema: '../graphql-schema/src/schema.gql',
  generates: {
    './generated/node-sdk.ts': {
      documents: ['./generated/docs/*.gql'],
      plugins: ['typescript', 'typescript-operations', 'typescript-graphql-request'],
      config: {
        // Forces `import { gql } from 'graphql-tag';` instead of a default import
        gqlImport: 'graphql-tag#gql',
      },
    },
  },
}

export default config
