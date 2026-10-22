import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript'
import { createNodeResolver, importX } from 'eslint-plugin-import-x'
import globals from 'globals'
import { configs as tsConfigs } from 'typescript-eslint'

export default defineConfig(
  {
    ignores: [
      'node_modules/',
      'src/generated/',
      '.vercel/',
      '.vitest/',
      'coverage/',
      'graphify-out/',
    ],
  },
  js.configs.recommended,
  tsConfigs.recommendedTypeChecked,
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver(), createNodeResolver()],
    },
    rules: {
      'no-console': 'error',
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'Read configuration from src/config/env.ts.',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      'import-x/no-cycle': 'error',
      'import-x/no-default-export': 'off',
    },
  },
  {
    // Prisma only in repositories (CLAUDE.md); the seed and tests are tooling.
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.repository.ts', 'src/**/*.test.ts', 'src/core/db/**', 'src/generated/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/generated/prisma/**'],
              allowTypeImports: true,
              message: 'Only repositories (and src/core/db) may import the Prisma client.',
            },
          ],
        },
      ],
    },
  },
  {
    // Only the OpenAPI document builder (src/openapi/) may import a module's *.openapi.ts file; the
    // runtime must never depend on the documentation layer.
    files: ['src/**/*.ts'],
    ignores: ['src/openapi/**', 'src/**/*.test.ts'],
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src',
              from: './src/modules/**/*.openapi.ts',
              message: 'Only src/openapi/ may import a module OpenAPI file.',
            },
          ],
        },
      ],
    },
  },
  {
    // The only readers of process.env (CLAUDE.md, docs/PLAN.md D6).
    files: ['src/config/env.ts', 'prisma.config.ts'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [tsConfigs.disableTypeChecked],
  },
  prettier,
)
