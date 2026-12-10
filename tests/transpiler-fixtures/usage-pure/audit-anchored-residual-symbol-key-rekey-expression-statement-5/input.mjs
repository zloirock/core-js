// An unknown `Symbol.foo` key in an anchored residual polyfills the `Symbol` constructor read
// alongside the sibling static extraction.
const { WeakMap: { [Symbol.foo]: c }, Object: { fromEntries: fe3 } } = globalThis;
c;
fe3(z);
