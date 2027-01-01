import { defineConfig, globalIgnores } from 'eslint/config'
import eslint from '@eslint/js'
import jsdoc from 'eslint-plugin-jsdoc'
import node from 'eslint-plugin-n'
import tseslint from 'typescript-eslint'

export default defineConfig(
  // Ignore generated files and directories.
  globalIgnores([
    '**/*@tmp*', // Jenkins temp files
    '**/build/',
    '**/coverage/',
    '**/generated/',
    '**/results/',
    '**/screenshots/',
    '**/perf/',
    '**/.vscode/',
    '**/.yarn/',
    '**/.pnp.*',
    '**/tsconfig.tsbuildinfo',
    '**/.env',
    '**/logback.log',
  ]),

  // Recommended JavaScript and TypeScript rules.
  {
    files: ['**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
  },

  // TypeScript-specific JSDoc rules.
  {
    files: ['**/*.{ts,cts,mts,tsx}'],
    extends: [jsdoc.configs['flat/recommended-typescript']],
    rules: {
      'jsdoc/tag-lines': ['warn', 'any', { startLines: 1 }],
      'jsdoc/require-jsdoc': [
        'warn',
        {
          require: {
            FunctionDeclaration: true,
            MethodDefinition: true,
            ClassDeclaration: true,
          },
        },
      ],
    },
  },

  // Enforce node: prefixes for Node.js built-in imports.
  {
    files: ['**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}'],
    plugins: {
      n: node,
    },
    rules: {
      'n/prefer-node-protocol': 'error',
    },
  },

  // Relax documentation requirements for TSX.
  {
    files: ['**/*.tsx'],
    rules: {
      'jsdoc/require-param': 'off',
      'jsdoc/require-returns': 'off',
    },
  },

  // Relax rules for tests and scripts.
  {
    files: ['**/test/**/*', '**/scripts/**/*'],
    rules: {
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-explicit-any': 'off',

      // Disable JSDoc rules for test and utility scripts.
      ...Object.fromEntries(Object.keys(jsdoc.rules ?? {}).map((rule) => [`jsdoc/${rule}`, 'off'])),
    },
  }
)
