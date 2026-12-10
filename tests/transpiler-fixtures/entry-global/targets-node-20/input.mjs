// `targets: { node: '20' }` filter demo:
// - `tanh` (ES6, Node 6+): native -> module dropped
// - `hypot` (ES6, Node 12.11+ with fixed V8): native -> module dropped
// - `sum-precise` (ES2026): missing in Node 20 -> only this module emits
import 'core-js/es/math/tanh';
import 'core-js/es/math/hypot';
import 'core-js/es/math/sum-precise';
