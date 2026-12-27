// ESLint (shared guide §9): npm run lint  (rules from packages/shared/tools/eslint-base.mjs)
import basis from './packages/shared/tools/eslint-base.mjs';

export default [
  ...basis({ ignores: ['dist/**', '.wrangler/**'] }),
];
