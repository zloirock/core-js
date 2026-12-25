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
    return C[(C = custom, events.push('key'), 'from')]((events.push(C.value), [8]))[0];
  }
  assert.same(keyed(), 8);
  assert.same(keyed(custom), 29);
  assert.deepEqual(events, ['key', 29, 'key', 29]);
});

QUnit.test('a nullable realm parameter keeps the order of its static call', assert => {
  const events = [];
  function read(g) {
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

QUnit.test('an arrow returning a function hands on its name', assert => {
  const handler = prefix => function onClick() { return prefix; };
  const model = title => class Model { static label = title; };
  const { name } = handler('menu');
  assert.same(name.at(0), 'o');
  assert.same(handler(['menu'])().at(-1), 'menu');
  assert.same(model('menu').label.at(0), 'm');
});

QUnit.test('a call can read the variable it initializes', assert => {
  function read({ value }) { return value; }
  function init(ready) {
    if (ready) return 'ok'.at(0);
    var state = read(state);
    return state.at(0);
  }
  function open(ready) {
    if (ready) return ['ok'].at(-1);
    var { view } = { view: read(view) };
    return view.at(0);
  }
  assert.same(init(true), 'o');
  assert.same(open(true), 'ok');
  assert.throws(() => init(false), TypeError);
  assert.throws(() => open(false), TypeError);
});

QUnit.test('a factory called through a local of the same name hands on its method', assert => {
  function make() { return { get: () => Math }; }
  function build() { return { tools: make() }; }
  function run() {
    const make = build;
    const { tools: { get } } = make();
    return get().fround(1.1);
  }
  assert.same(run(), 1.100000023841858);
});

QUnit.test('an argument with the name of the local its call goes through is the outer value', assert => {
  const tools = { math: Math };
  function pick({ math }) { return math; }
  function build() { return pick(tools); }
  const services = { tools: build };
  function run() {
    const { tools } = services;
    const math = tools();
    return math.fround(1.1);
  }
  assert.same(run(), 1.100000023841858);
});
