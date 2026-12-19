// A computed `Symbol.asyncIterator` key in an anchored residual re-keys to its ponyfill entry
// alongside the sibling static extraction.
const { Set: { [Symbol.asyncIterator]: b }, Object: { fromEntries: fe2 } } = globalThis;
b;
fe2(y);
