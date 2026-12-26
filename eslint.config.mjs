// ESLint (LEITFADEN.md, Abschn. 9): npm run lint  (Regeln aus pakete/gemeinsam/tools/eslint-basis.mjs)
import basis from './pakete/gemeinsam/tools/eslint-basis.mjs';

export default [
  ...basis({ ignores: ['dist/**', '.wrangler/**'] }),
];
