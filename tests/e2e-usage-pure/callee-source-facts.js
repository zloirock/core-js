QUnit.test('local methods keep their static results inside instance call arguments', assert => {
  const events = [];
  const out = [];
  const factory = { make() {
    events.push('callee');
    return Array;
  } };
  out.push(factory.make().from((events.push('argument'), [3])));
  assert.deepEqual(out, [[3]]);
  assert.deepEqual(events, ['callee', 'argument']);
  assert.deepEqual([4, 5].map(value => factory.make().from([value])), [[4], [5]]);
  out.push((C => C.from([6]))(Array));
  assert.deepEqual(out, [[3], [6]]);
  out.push((P => P.allSettled)(Promise));
  assert.same(typeof out[2], 'function');
});

QUnit.test('private static callees retain their result and parameter sources', assert => {
  const events = [];
  class Factory {
    static #make() { events.push('callee'); return Promise; }
    static '#make'() { return { withResolvers: 17 }; }
    static #read(P) { return typeof P.allSettled; }
    static #from(C) { return C.from([7]); }
    static run() {
      return [typeof Factory.#make().withResolvers, Factory['#make']().withResolvers, Factory.#read(Promise), Factory.#from(Array)];
    }
  }
  assert.deepEqual(Factory.run(), ['function', 17, 'function', [7]]);
  assert.deepEqual(events, ['callee']);
});

QUnit.test('a parameter default supplies a static unless the caller overrides it', assert => {
  function read(C = Array) { return C.from([8])[0]; }
  const custom = { from() { return [this.value]; }, value: 29 };
  assert.same(read(), 8);
  assert.same(read(undefined), 8);
  assert.same(read(custom), 29);
  const events = [];
  function keyed(C = Array) {
    // eslint-disable-next-line @stylistic/no-extra-parens -- The key changes the binding after the receiver is read.
    return C[(C = custom, events.push('key'), 'from')]((events.push(C.value), [8]))[0];
  }
  assert.same(keyed(), 8);
  assert.same(keyed(custom), 29);
  assert.deepEqual(events, ['key', 29, 'key', 29]);
});

QUnit.test('a nullable realm parameter keeps the order of its static call', assert => {
  const events = [];
  function read(g) {
    // eslint-disable-next-line @stylistic/no-extra-parens -- Each computed key has an observable prefix.
    return g?.[(events.push('owner'), 'RangeError')][(events.push(Array.from(['key'])[0]), 'isError')]((events.push('arg'), 0));
  }
  const owner = { get isError() {
    events.push('method');
    return function () { return this === owner && 29; };
  } };
  const foreign = { get RangeError() {
    events.push('get');
    return owner;
  } };
  assert.same(read(null), undefined);
  assert.deepEqual(events, []);
  assert.same(read(globalThis), false);
  assert.deepEqual(events, ['owner', 'key', 'arg']);
  events.length = 0;
  assert.same(read(foreign), 29);
  assert.deepEqual(events, ['owner', 'get', 'key', 'method', 'arg']);
});
