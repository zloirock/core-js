// Ambiguous file with both top-level ESM `import` and CJS `module.exports`:
// ESM wins, and optional-chain memoization places `var _ref;` after the import block.
import { thing } from './m.js';
const x = getArr()?.flat();
const y = str?.padStart(8);
module.exports = { x, y, thing };
