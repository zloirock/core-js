// The functions here stand below their callers, and nothing above the callers asks for a type: the
// parameters are still unvisited when the callers are read, which is the state this test needs.
/* eslint-disable es/no-async-functions -- transpiled by babel */
interface Lazy { then(resolve: (value: string) => void): void }
interface Shapes { lazy: Lazy }
interface Tagged extends Lazy { tag: 1 }

QUnit.test('a thenable awaited behind a typed parameter of a function declared below its caller', async assert => {
  const lazy = <T extends object>(target: T) => Object.assign(target, { then(resolve: (value: string) => void) { resolve('ab'); } });
  // a literal with `then` beside a collection, a list, a promise-like and inside a nested intersection, a thenable looked up by
  // key, a choice of thenables, and a named one under `Awaited`
  assert.same((await keyed(lazy(new Map<string, number>()))).at(-1), 'b');
  assert.same((await listed(lazy(['c']))).at(0), 'a');
  assert.same((await pending(lazy({ then: Promise.resolve(['c']).then }))).at(-1), 'b');
  assert.same((await nested(lazy(Object.assign(['c'], { id: 1 })))).at(0), 'a');
  assert.same((await looked(lazy(['c']))).at(-1), 'b');
  assert.same((await either(lazy(['c']))).at(0), 'a');
  assert.same(settled('ab').at(0), 'a');
  async function keyed(source: Map<string, number> & { then(resolve: (value: string) => void): void }) { return await source; }
  async function listed(source: string[] & { then(resolve: (value: string) => void): void }) { return await source; }
  async function pending(source: PromiseLike<string[]> & { then(resolve: (value: string) => void): void }) { return await source; }
  async function nested(source: string[] & ({ id: number } & { then(resolve: (value: string) => void): void })) { return await source; }
  async function looked(source: string[] & Shapes['lazy']) { return await source; }
  async function either(source: string[] & (Lazy | Tagged)) { return await source; }
  function settled(source: Awaited<string[] & Lazy>) { return source; }
});
