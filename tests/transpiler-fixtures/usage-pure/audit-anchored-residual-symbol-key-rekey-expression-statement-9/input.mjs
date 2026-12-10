// A proxy-qualified `globalThis.Symbol.iterator` key in an anchored residual folds to the dedicated
// well-known symbol entry alongside the sibling static extraction.
const { Map: { [globalThis.Symbol.iterator]: viaProxy }, Object: { fromEntries: fe7 } } = globalThis;
viaProxy;
fe7(u2);
