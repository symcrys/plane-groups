// ESLint (LEITFADEN.md, Abschn. 9): npm run lint  (Regeln aus tools/common/eslint-basis.mjs)
import basis from './pakete/gemeinsam/tools/eslint-basis.mjs';

export default [
  ...basis({ ignores: ['dist/**', '.wrangler/**'] }),
  // der Service Worker wird vom Build gebündelt und darf deshalb importieren
  { files: ['sw.js'], languageOptions: { sourceType: 'module' } },
];
