// Parameter destructuring default `globalThis.self.Array` with polyfilled `from` and unpolyfilled
// `other`: collapses the proxy hops to `_self.Array`, supplies `from: _Array$from`, and defers
// `other` via a getter `get other() { return _ref.other; }`.
function f({ from, other } = globalThis.self.Array) { return [from, other]; }
f();
