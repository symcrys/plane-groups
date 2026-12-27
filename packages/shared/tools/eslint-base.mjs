// Shared rules for ESLint (shared guide §9), CI job `lint`. Every repository has its own `eslint.config.mjs` that loads
// this base (in the apps from `packages/shared/tools/`) and only adds exceptions. ESLint, @eslint/js, globals and
// typescript-eslint are development dependencies of the app: npm run lint

import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Configuration for ESLint: recommended rules, modules in the browser, tools and tests in Node.
 * @param {{ ignores?: string[] }} [options] additional paths that are not checked (e.g. third-party code)
 * @returns {import('eslint').Linter.Config[]}
 */
export default function basis({ ignores = [] } = {}) {
  return [
    // copies of the shared files and of symcrys are checked in their repositories, not in the app
    { ignores: ['**/node_modules/**', ...ignores] },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
      languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser } },
      linterOptions: { reportUnusedDisableDirectives: 'error' },
      rules: {
        // a leading underscore marks a deliberately unused parameter (e.g. in templates)
        'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      },
    },
    // tools and tests imitate browser and libraries; any is allowed there
    { files: ['**/tools/**', '**/tests/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
    { files: ['**/sw.ts'], languageOptions: { globals: { ...globals.serviceworker } } },
    { files: ['**/*.mjs', 'tools/**', 'tests/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  ];
}
