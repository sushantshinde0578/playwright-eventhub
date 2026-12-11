// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    'node_modules/',
    'reports/',
    'test-results/',
    'blob-report/',
    'all-blob-reports/',
    '.auth/',
    'eslint.config.mjs',
  ]),

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Un-awaited Playwright calls are the #1 source of flaky tests.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-extraneous-class': 'off',
      // Playwright fixtures use `async ({}, use) =>` by design.
      'no-empty-pattern': 'off',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^(xpath=|\\/\\/)/]',
          message: 'XPath selectors are not allowed — use getByRole/getByLabel/getByTestId.',
        },
        {
          selector: 'Literal[value=/:nth-child\\(/]',
          message: 'nth-child selectors are brittle — scope with filter() or getByRole instead.',
        },
      ],
    },
  },

  // Page objects and components act; only tests assert.
  {
    files: ['src/pages/**/*.ts', 'src/components/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              importNames: ['expect'],
              message: 'Page objects must not assert. Return locators and assert in the test.',
            },
          ],
        },
      ],
    },
  },

  {
    files: ['tests/**/*.ts', 'src/auth/**/*.setup.ts'],
    ...playwright.configs['flat/recommended'],
    settings: { playwright: { globalAliases: { test: ['isolationTest'] } } },
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-raw-locators': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/prefer-to-have-count': 'error',
      'playwright/no-conditional-in-test': 'error',
      'playwright/require-top-level-describe': 'error',
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expectBookingCard'] }],
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
    },
  },

  // Setup projects prepare state; they are not specs.
  {
    files: ['src/auth/**/*.setup.ts'],
    rules: {
      'playwright/require-top-level-describe': 'off',
      'playwright/expect-expect': 'off',
    },
  },

  prettier,
);
