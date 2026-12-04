// Each arrow guards its own call result before looking up at. Their temporary bindings have separate scopes.
const f = x => fn()?.at(0);
const g = y => fn2()?.at(1);
