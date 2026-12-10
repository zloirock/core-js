// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
function f({ from, ...rest } = globalThis['self'].Array) { return [from, rest]; }
f();
