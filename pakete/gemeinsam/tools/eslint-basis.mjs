// Gemeinsame Regeln für ESLint (LEITFADEN.md, Abschn. 9), CI-Job `lint`. Jedes Repository hat eine eigene
// `eslint.config.mjs`, die diese Basis lädt (in den Apps aus `pakete/gemeinsam/tools/`) und nur Ausnahmen ergänzt.
// ESLint, @eslint/js, globals und typescript-eslint sind Entwicklungsabhängigkeiten der App: npm run lint

import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Konfiguration für ESLint: empfohlene Regeln, Module im Browser, Werkzeuge und Tests in Node.
 * @param {{ ignores?: string[] }} [optionen] zusätzlich nicht geprüfte Pfade (z. B. Fremdcode)
 * @returns {import('eslint').Linter.Config[]}
 */
export default function basis({ ignores = [] } = {}) {
  return [
    // Kopien der gemeinsamen Dateien und von symcrys werden in ihren Repositories geprüft, nicht in der App
    { ignores: ['**/node_modules/**', ...ignores] },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
      languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser } },
      linterOptions: { reportUnusedDisableDirectives: 'error' },
      rules: {
        // Ein Unterstrich am Anfang kennzeichnet einen bewusst nicht genutzten Parameter (z. B. in Vorlagen)
        'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      },
    },
    // Werkzeuge und Tests bilden Browser und Bibliotheken nach; dort ist any erlaubt
    { files: ['**/tools/**', '**/tests/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
    { files: ['**/sw.ts'], languageOptions: { globals: { ...globals.serviceworker } } },
    { files: ['**/*.mjs', 'tools/**', 'tests/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  ];
}
