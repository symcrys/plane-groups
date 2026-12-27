// ESLint (LEITFADEN.md, Abschn. 9): npm run lint  (Regeln aus packages/shared/tools/eslint-base.mjs)
import basis from './packages/shared/tools/eslint-base.mjs';

export default [
  ...basis({ ignores: ['dist/**', '.wrangler/**'] }),
];
