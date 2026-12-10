// An aliased `Symbol` (`const Sym = Symbol`) key in an anchored residual folds to the dedicated
// well-known symbol entry alongside the sibling static extraction.
const Sym = Symbol;
const { Map: { [Sym.iterator]: aliased }, Object: { fromEntries: fe6 } } = globalThis;
aliased;
fe6(u1);
