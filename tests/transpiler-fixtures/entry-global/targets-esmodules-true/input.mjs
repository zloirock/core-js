// `targets: { esmodules: true }` filter - three-level demo:
// - `tanh` (ES6, Chrome 48+): fully in ESM baseline -> module dropped
// - `hypot` (ES6): buggy in Chrome < 78, below ESM baseline -> emits
// - `sum-precise` (ES2026, Chrome 158+): missing in some ESM targets -> emits
import 'core-js/es/math/tanh';
import 'core-js/es/math/hypot';
import 'core-js/es/math/sum-precise';
