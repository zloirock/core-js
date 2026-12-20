// A computed well-known `Symbol.iterator` key in an anchored residual re-keys to its ponyfill entry
// alongside the sibling static extraction.
const { Map: { [Symbol.iterator]: a }, Object: { fromEntries: fe } } = globalThis;
a;
fe(x);
