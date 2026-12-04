// Nested rest patterns share declarations with Set and Symbol reads. Usage-global keeps both declarations and
// loads the globals they reference.
const { Foo: { bar, ...rest }, Set: S } = globalThis;
const { Deno: { env, ...others } = {}, Symbol: Sym } = globalThis;
use(bar, rest, S, env, others, Sym);
