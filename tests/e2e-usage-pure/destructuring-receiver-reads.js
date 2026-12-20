import { testUnlessDetectLowered } from './helpers/test-unless-detect-lowered.js';
import { withWindowPresence } from './unbacked-window-host.cjs';

QUnit.test('destructuring: only the taken branch installs the constructor aliases', assert => {
  function read(flag) {
    let M, S;
    flag ? { Map: M, Set: S } = globalThis : 0;
    return [M.groupBy([7], value => value).get(7)[0], typeof S];
  }
  assert.throws(() => read(false), TypeError);
  assert.deepEqual(read(true), [7, 'function']);
});

QUnit.test('destructuring: a realm assigned in try supplies its static to a computed target', assert => {
  function read(useRealm) {
    let source = { Object: { values: () => [42] } };
    try {
      if (useRealm) source = globalThis;
    } catch { /* keep the original receiver */ }
    const out = {};
    let index = 0;
    ({ Object: { values: out[index++] } } = source);
    assert.same(index, 1);
    return out[0]({ x: 7 })[0];
  }
  assert.same(read(true), 7);
  assert.same(read(false), 42);
});

QUnit.test('destructuring: siblings share the selected realm', assert => {
  function read(useRealm) {
    let source = { Object: { values: () => [42] }, Map: { groupBy: () => ({ get: () => [19] }) } };
    try {
      if (useRealm) source = globalThis;
    } catch { /* keep the original receiver */ }
    let values, group;
    ({ Object: { values }, Map: { groupBy: group } } = source);
    return [values({ x: 7 })[0], group([3], String).get('3')[0]];
  }
  assert.deepEqual(read(false), [42, 19]);
  assert.deepEqual(read(true), [7, 3]);
});

QUnit.test('destructuring: the property of a selected static can also come from an array', assert => {
  function read(useRealm) {
    let source = { Object: { values: [10, 20] } };
    try {
      if (useRealm) source = globalThis;
    } catch { /* keep the original receiver */ }
    const { Object: { values: { at } } } = source;
    return useRealm ? typeof at : at.call([10, 20], -1);
  }
  assert.same(read(false), 20);
  assert.same(read(true), 'undefined');
});

QUnit.test('destructuring: a write through a row reaches the next iteration', assert => {
  const rows = [['abc'], ['def']];
  const result = [];
  for (const [value] of rows) {
    result.push(value.at(0));
    for (const row of rows) row[0] = [7];
  }
  assert.deepEqual(result, ['a', 7]);
});

QUnit.test('destructuring: a completed try assigns the selected constructor', assert => {
  let M;
  try {
    ({ Map: M } = globalThis);
  } finally {
    assert.same(typeof M, 'function');
  }
  assert.same(M.groupBy([7], value => value).get(7)[0], 7);
});

QUnit.test('destructuring: a completed try reads the selected static on a native constructor', assert => {
  let O;
  try {
    ({ Object: O } = globalThis);
  } finally {
    assert.same(O, Object);
  }
  assert.deepEqual(O.values({ x: 7 }), [7]);
});

QUnit.test('destructuring: a nested instance read survives a possible static with the same name', assert => {
  function read(flag) {
    let g = { Object: { values: [10, 20] } };
    try {
      if (flag) g = globalThis;
    } catch { /* keep the original receiver */ }
    const { Object: { values: { at } } } = g;
    return at.call([10, 20], -1);
  }
  assert.same(read(false), 20);
});

QUnit.test('destructuring: a key returned in try observes the write before the call', assert => {
  let name = 'from';
  function keys() {
    return { method: name };
  }
  name = 'isArray';
  let key;
  try {
    ({ method: key } = keys());
  } finally {
    assert.same(key, 'isArray');
  }
  assert.same(Array[key]([1]), true);
});

QUnit.test('destructuring: an adjacent realm constructor keeps its static method', assert => {
  let g, values, groupBy;
  try {
    g = globalThis;
  } catch { /* leave the source unassigned */ }
  ({ Object: { values }, Map: { groupBy } } = g);
  assert.notSame(values, groupBy);
  assert.same(groupBy([7], value => value).get(7)[0], 7);
});

QUnit.test('destructuring: a sibling default keeps the selected instance method', assert => {
  function read(flag) {
    let g = { Object: [10, 20] };
    try {
      if (flag) g = globalThis;
    } catch { /* keep the original receiver */ }
    const { Object: { values, extra = 1 } } = g;
    return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
  }
  assert.deepEqual(read(false), [10, 1]);
  assert.deepEqual(read(true), ['function', 1]);
});

QUnit.test('destructuring: an assignment in finally replaces the earlier value', assert => {
  const slot = { type: Array };
  const source = { slot };
  slot.type = { from() { return 42; } };
  let C;
  try {
    C = source;
  } finally {
    ({ slot: { type: C } } = source);
  }
  const read = () => C.from([7]);
  assert.same(read(), 42);
});

QUnit.test('destructuring: an earlier write through an alias reaches a nested slot in try', assert => {
  const slot = { type: Array };
  const source = { slot };
  slot.type = { from() { return 42; } };
  let C;
  try {
    ({ slot: { type: C } } = source);
  } finally {
    assert.same(C, slot.type);
  }
  const read = () => C.from([7]);
  assert.same(C.from([7]), 42);
  assert.same(read(), 42);
});
QUnit.test('destructuring: an inner array default preserves the selected element', assert => {
  let at;
  ([[{ at } = {}]] = [[[7]]]);
  assert.same(at.call([7], 0), 7);
});

QUnit.test('destructuring: the selected array is evaluated once', assert => {
  let calls = 0;
  function getUser() {
    calls++;
    return { name: 'Ada' };
  }
  const [{ name }, count] = typeof Array !== 'undefined' ? [getUser(), 2] : [];
  assert.deepEqual([name, count, calls], ['Ada', 2, 1]);
});

QUnit.test('destructuring: an earlier array element write leaves the next read intact', assert => {
  const box = { q: [null, [7]] };
  box.q[0] = 0;
  const { q: [, { at }] } = box;
  assert.same(at.call([7], 0), 7);
});

QUnit.test('destructuring: a computed method read retains its own fallback', assert => {
  let a, b;
  const key = 'at';
  ({ of: { [key]: a = 17 } } = Array);
  ({ of: { [key]: b = 23 } = {} } = Array);
  assert.deepEqual([a, b], [17, 23]);
});

QUnit.test('destructuring: an assignment can overwrite its source binding', assert => {
  function read(xs) {
    let flat;
    ({ at: xs, flat } = xs);
    return [xs.flat, flat];
  }
  assert.deepEqual(read({ at: { flat: 22 }, flat: 11 }), [22, 11]);
});

QUnit.test('destructuring: a guard on the original parameter does not narrow its replacement', assert => {
  function read(xs) {
    if (typeof xs === 'function') {
      let flat;
      ({ at: xs, flat } = xs);
      return [xs.at(0), flat];
    }
  }
  function source() { /* empty */ }
  source.at = [42];
  source.flat = 17;
  assert.deepEqual(read(source), [42, 17]);
});

QUnit.test('destructuring: overwriting a function keeps the old receiver for its sibling', assert => {
  function source() { /* empty */ }
  source.at = 11;
  let at;
  // eslint-disable-next-line no-func-assign -- the first property deliberately replaces the function
  ({ name: source, at } = source);
  assert.same(typeof source, 'string');
  assert.same(at, 11);
});

QUnit.test('destructuring: the getter spreads its input once before the element read', assert => {
  let hits = 0;
  const { slot: [{ at }, next] } = {
    items: [[7], 11],
    get slot() { hits++; return [...this.items]; },
  };
  assert.same(at.call([7], 0), 7);
  assert.same(next, 11);
  assert.same(hits, 1);
});

QUnit.test('destructuring: an array returned by a getter keeps its element and receiver', assert => {
  let hits = 0;
  const { slot: [{ at }] } = {
    items: [7],
    get slot() { hits++; return [this.items]; },
  };
  assert.same(at.call([7], 0), 7);
  assert.same(hits, 1);
});

QUnit.test('destructuring: two nested arrays from the same getter', assert => {
  let a, b;
  let hits = 0;
  ({ slot: [[{ at: a }], [{ at: b }]] } = {
    items: [7],
    get slot() { hits++; return [[this.items], [this.items]]; },
  });
  assert.same(a.call([7], 0), 7);
  assert.same(b.call([8], 0), 8);
  assert.same(hits, 1);
});

QUnit.test('destructuring: an earlier read in a getter keeps its effects and errors', assert => {
  function read(box) {
    const { slot: { at } } = {
      get slot() {
        box.hit;
        return 'abc';
      },
    };
    return at.call('abc', 0);
  }
  let hits = 0;
  assert.same(read({ get hit() { hits++; return 1; } }), 'a');
  assert.same(hits, 1);
  assert.throws(() => read(null), TypeError);
});

QUnit.test('destructuring: a sibling iterator runs after the method read', assert => {
  const calls = [];
  function read(item) {
    const { slot: [{ at }, [next]] } = {
      item,
      get slot() { return [this.item, this.rows]; },
      rows: (function * () {
        calls.push('next');
        yield 9;
      })(),
    };
    return [at, next];
  }
  assert.deepEqual(read({ get at() { calls.push('at'); return 42; } }), [42, 9]);
  assert.deepEqual(calls, ['at', 'next']);
});

QUnit.test('destructuring: a quoted key is an object read', assert => {
  function header(headers) {
    let readHeader;
    ({ 'content-type': { includes: readHeader } } = headers);
    return readHeader.call('text/html', 'html');
  }
  assert.true(header({ 'content-type': 'text/html' }));
});

QUnit.test('destructuring: an unused neighbour still runs a getter on the taken path', assert => {
  let hits = 0;
  const arr = [3];
  const box = { get side() { hits++; return 0; } };
  function read(flag) {
    let at;
    flag && (({ a: { at } } = { b: box.side, a: arr }), 0);
    return at;
  }
  assert.same(read(false), undefined);
  assert.same(hits, 0);
  assert.same(read(true).call(arr, 0), 3);
  assert.same(hits, 1);
});

QUnit.test('destructuring: inner defaults supply only missing receivers', assert => {
  let defaults = 0;
  function load() {
    defaults++;
    return [8];
  }
  function assign(obj) {
    let at;
    ({ data: { at } = load() } = obj);
    return at.call([7], 0);
  }
  function read({ items: { find } = load() }) {
    return find.call([1], Boolean);
  }
  assert.same(assign({ data: [7] }), 7);
  assert.same(read({ items: [1] }), 1);
  assert.same(defaults, 0);
  assert.same(assign({}), 7);
  assert.same(read({}), 1);
  assert.same(defaults, 2);
});

QUnit.test('destructuring: data read through a getter keeps its receiver and effects', assert => {
  function read() {
    const { slot: { at } } = { at: 42, get slot() { return this; } };
    return at;
  }
  assert.same(read.call({ at: 7 }), 42);
  let hits = 0;
  const box = { get hit() { hits++; return 1; } };
  const { slot: { at } } = { get slot() { box.hit; return 'abc'; } };
  assert.same(hits, 1);
  assert.same(at.call('abc', 0), 'a');
});

QUnit.test('destructuring: a later computed key supplies the selected value', assert => {
  const key = 'profile';
  function read(load) {
    const { profile: { name } } = { profile: { name: 'guest' }, [key]: load() };
    return name;
  }
  assert.same(read(() => ({ name: 'Alice' })), 'Alice');
});

QUnit.test('destructuring: a computed replacement supplies the instance method', assert => {
  const key = 'profile';
  let hits = 0;
  function read(user) {
    const { profile: { at } } = { profile: [1], [key]: user.items };
    return at;
  }
  const at = read({ get items() { hits++; return [7]; } });
  assert.same(hits, 1);
  assert.same(at.call([7], 0), 7);
});

QUnit.test('destructuring: a plain computed replacement beside another binding', assert => {
  const key = 'profile';
  let other, at;
  ({ other, profile: { at } } = { other: 1, profile: [1], [key]: [7] });
  assert.same(other, 1);
  assert.same(at.call([7], 0), 7);
});

QUnit.test('destructuring: a computed getter supplies the iterator', assert => {
  const key = 'profile';
  let hits = 0;
  let it;
  ({ profile: { [Symbol.iterator]: it } } = {
    profile: [1],
    items: 'abc',
    get [key]() { hits++; return this.items; },
  });
  assert.same(hits, 1);
  assert.same(it.call('abc').next().value, 'a');
});

QUnit.test('destructuring: an empty pattern keeps the property read', assert => {
  let hits = 0;
  function read(getObj) {
    // eslint-disable-next-line no-empty-pattern -- the empty pattern still reads and coerces the slot
    const { at, missing: {} } = getObj();
    return at;
  }
  assert.same(read(() => ({ at: 1, get missing() { hits++; return {}; } })), 1);
  assert.same(hits, 1);
});

QUnit.test('destructuring: an empty key stays a real property on a selected constructor', assert => {
  function take(flag) {
    const { from, '': extra } = flag ? Array : Object;
    return [typeof from, extra];
  }
  assert.deepEqual(take(true), ['function', undefined]);
});

QUnit.test('destructuring: a realm exclusion survives a missing constructor', assert => {
  const { Promise: { all }, ...rest } = globalThis;
  assert.same(typeof all, 'function');
  assert.false(Object.hasOwn(rest, 'Promise'));
});

QUnit.test('destructuring: a computed static key runs before the realm rest is copied', assert => {
  let calls = 0;
  Object.defineProperty(globalThis, 'keyCallsAtCopy', {
    configurable: true,
    enumerable: true,
    get() { return calls; },
  });
  try {
    const { Promise: { [(calls++, 'all')]: all }, ...rest } = globalThis;
    assert.same(typeof all, 'function');
    assert.same(rest.keyCallsAtCopy, 1);
    assert.same(calls, 1);
    assert.false(Object.hasOwn(rest, 'Promise'));
  } finally {
    delete globalThis.keyCallsAtCopy;
  }
});

QUnit.test('destructuring: a nested static key reads its getter once before rest', assert => {
  let calls = 0;
  const probe = {};
  Object.defineProperty(probe, 'keyTouch', { get() { return ++calls; } });
  const { Array: { [(probe.keyTouch, 'from')]: from }, ...rest } = globalThis;
  assert.same(calls, 1);
  assert.deepEqual(from('a'), ['a']);
  assert.false(Object.hasOwn(rest, 'Array'));
});

QUnit.test('destructuring: an absent realm throws before a nested static key beside rest', assert => {
  withWindowPresence(false, present => {
    let calls = 0;
    function read() {
      const { Promise: { [(calls++, 'all')]: all }, ...rest } = globalThis.window?.self;
      return [typeof all, Object.hasOwn(rest, 'Promise')];
    }
    if (present) assert.deepEqual(read(), ['function', false]);
    else assert.throws(read, TypeError);
    assert.same(calls, present ? 1 : 0);
  });
});

QUnit.test('destructuring: a realm static stays in scope inside a loop', assert => {
  let visits = 0;
  for (const { Array: { from }, ...rest } = globalThis; visits < 1; visits++) {
    assert.same(from([7])[0], 7);
    assert.false(Object.hasOwn(rest, 'Array'));
  }
  assert.same(visits, 1);
});

// A lowering pass before detection has already turned the pattern into Config[key(), 'at'].
testUnlessDetectLowered('destructuring: a null receiver precedes an effectful key', assert => {
  let calls = 0;
  function key() { calls++; }
  function read(Config) {
    const { [(key(), 'at')]: method } = Config;
    return method;
  }
  assert.throws(() => read(null), TypeError);
  assert.same(calls, 0);
});

QUnit.test('destructuring: a custom iterator supplies the method receiver', assert => {
  const source = ['abc'];
  // Babel lowering can index an array directly. Both paths give 'a', but only
  // the iterator path needs the array implementation in a stripped realm.
  source[Symbol.iterator] = function * () { yield ['a']; };
  const [value] = source;
  assert.same(value.at(0), 'a');
});

QUnit.test('destructuring: a primitive prototype initializer leaves the default prototype', assert => {
  // eslint-disable-next-line no-proto -- read the default prototype after a primitive initializer
  const { __proto__: { at } } = { __proto__: 'abc' };
  assert.same(at, undefined);
});

QUnit.test('destructuring: a default prototype and a supplied own property have different receivers', assert => {
  // eslint-disable-next-line no-proto -- distinguish the inherited accessor from an own data property
  function read({ __proto__: { at } } = { __proto__: [7] }) {
    return at;
  }
  assert.same(read().call([7], 0), 7);
  assert.same(read({ ['__proto__']: 'hello' }).call('hello', 0), 'h');
});

QUnit.test('destructuring: a repeated default key respects the disabled occurrence', assert => {
  function read({
    from: first,
    // core-js-disable-next-line -- keep the second occurrence native
    from: second,
    of,
  } = Array) {
    return [first, second, of];
  }
  const supplied = read({ from: 1, of: 2 });
  assert.deepEqual(supplied, [1, 1, 2]);
  let count = 0;
  const observed = read({ get from() { return ++count; }, of: 3 });
  assert.deepEqual(observed, [1, 2, 3]);
  // core-js-disable-next-line -- compare the second binding with the native Array.from
  const nativeFrom = Array.from;
  const result = read();
  assert.deepEqual(result[0]('ab'), ['a', 'b']);
  assert.same(result[1], nativeFrom);
  assert.same(result[2](7)[0], 7);
});

QUnit.test('destructuring: a constant key can opt out independently of its other spelling', assert => {
  const key = 'from';
  function read({
    from: first,
    // core-js-disable-next-line -- keep only the computed occurrence native
    [key]: second,
  } = Array) {
    return [first, second];
  }
  // core-js-disable-next-line -- compare the computed binding with the native Array.from
  const nativeFrom = Array.from;
  const result = read();
  assert.deepEqual(result[0]('ab'), ['a', 'b']);
  assert.same(result[1], nativeFrom);
  let count = 0;
  assert.deepEqual(read({ get from() { return ++count; } }), [1, 2]);
});

QUnit.test('destructuring: a repeated key can feed a local result', assert => {
  function read({
    from: first,
    // core-js-disable-next-line -- keep the second binding native in the local result
    from: second,
    of,
  } = Array) {
    const result = [first, second, of];
    return result;
  }
  // core-js-disable-next-line -- read the native Array.from for comparison
  const nativeFrom = Array.from;
  const result = read();
  assert.deepEqual(result[0]('ab'), ['a', 'b']);
  assert.same(result[1], nativeFrom);
  assert.deepEqual(result[2](7), [7]);
});

QUnit.test('destructuring: an opted-out method belongs to the native constructor', assert => {
  function read({
    withResolvers: first,
    // core-js-disable-next-line -- keep the second withResolvers binding native
    withResolvers: second,
  } = Promise) {
    return [first, second];
  }
  // core-js-disable-next-line -- read the native method even when the constructor is absent
  const nativeWithResolvers = typeof Promise === 'undefined' ? undefined : Promise.withResolvers;
  const result = read();
  assert.same(typeof result[0], 'function');
  assert.same(result[1], nativeWithResolvers);
  assert.deepEqual(read({ withResolvers: 7 }), [7, 7]);
});

QUnit.test('destructuring: a user field can have the name of a method', assert => {
  const box = { values: [3] };
  let at;
  ({ values: { at = 1 } = [] } = box);
  assert.same(at.call([3], 0), 3);
});

QUnit.test('destructuring: a nested default runs before the next sibling', assert => {
  const log = [];
  function load(n) {
    log.push(n);
    return [n];
  }
  function read({ items: { find } = load(1), id }, other) {
    return [find.call([7], Boolean), id, other];
  }
  assert.deepEqual(read({ items: [7], id: 2 }, 3), [7, 2, 3]);
  assert.same(log.length, 0);
  assert.deepEqual(read({ get id() { log.push(2); return 2; } }, 3), [7, 2, 3]);
  assert.deepEqual(log, [1, 2]);
});

QUnit.test('destructuring: an inner getter keeps its receiver and runs once', assert => {
  let hits = 0;
  const box = { get hit() { hits++; return 1; } };
  const { outer: { slot: { at } } } = { outer: { get slot() { box.hit; return 'abc'; } } };
  assert.same(hits, 1);
  assert.same(at.call('abc', -1), 'c');
  const { other: { slot: { at: own } } } = { other: { at: 42, get slot() { return this; } } };
  assert.same(own, 42);
});

QUnit.test('destructuring: a loop assignment selects the receiver before the method fallback', assert => {
  const values = [];
  let at;
  for ({ data: { at = 1 } = [] } of [{ data: 'xy' }, {}]) {
    values.push(at.call([1, 2], -1));
  }
  assert.same(values[0], '2');
  assert.same(values[1], 2);
});

QUnit.test('destructuring: a consumed static leaves its sequence assignment in place', assert => {
  function read(flag) {
    let method;
    const key = 'at';
    flag && (({ of: { [key]: method = 17 } } = Array), 0);
    return method;
  }
  assert.same(read(true), 17);
  assert.same(read(false), undefined);
});

QUnit.test('destructuring: a selected nested getter sees its object', assert => {
  function read() {
    const { data: { 0: { slot: { at } } } } = {
      data: typeof Array !== 'undefined' ? [{ at: 42, get slot() { return this; } }] : [],
    };
    return at;
  }
  assert.same(read.call({ at: 7 }), 42);
});

QUnit.test('destructuring: a method fallback leaves the supplied receiver usable', assert => {
  function read({ data: { find = 1 } = load() }) {
    return find;
  }
  function load() {
    return [8];
  }
  const supplied = { data: [9] };
  assert.same(read(supplied).call([9], Boolean), 9);
  assert.same(read({}).call([8], Boolean), 8);
});

QUnit.test('destructuring: an array element owns its values property', assert => {
  const list = [{ values: [1, 2] }];
  let at;
  ([{ values: { at } = [] }] = list);
  assert.same(at.call([1, 2], -1), 2);
});

QUnit.test('destructuring: two receiver defaults select the supplied method', assert => {
  function read(box) {
    let at;
    ({ values: { data: { at } = [] } = {} } = box);
    return at;
  }
  assert.same(read({ values: { data: 'xy' } }).call([1, 2], -1), '2');
  assert.same(read({ values: {} }).call([1, 2], -1), 2);
  assert.same(read({}).call([1, 2], -1), 2);
});

QUnit.test('destructuring: an assigned parent is read once before its sibling', assert => {
  const reads = [];
  function read(box) {
    let at, a, x;
    ({ values: { a, data: { at } = [] } = {}, x } = box);
    return [at.call([1, 2], -1), a, x];
  }
  const result = read({
    get values() { reads.push('values'); return { a: 4, data: [1, 2] }; },
    get x() { reads.push('x'); return 3; },
  });
  assert.same(result[0], 2);
  assert.same(result[1], 4);
  assert.same(result[2], 3);
  assert.same(reads.join(','), 'values,x');
});

QUnit.test('destructuring: an assigned array element keeps its sibling', assert => {
  const list = [{ values: [1, 2], x: 1 }];
  let at, x;
  ([{ values: { at } = [], x }] = list);
  assert.same(at.call([1, 2], -1), 2);
  assert.same(x, 1);
});

QUnit.test('destructuring: super reads the prototype of the getter home object', assert => {
  function read(proto) {
    const { slot: { at } } = { __proto__: proto, get slot() { return super.x; } };
    return at;
  }
  assert.same(read({ x: [1, 2] }).call([1, 2], -1), 2);
});

QUnit.test('destructuring: the getter has its own arguments and new.target', assert => {
  function read(value) {
    // eslint-disable-next-line prefer-rest-params -- The getter has its own arguments object.
    const { slot: { at } } = { get slot() { return arguments[0] || { at: value.at + 1 }; } };
    return at;
  }
  function Holder() {
    const { slot: { at } } = { get slot() { return new.target || { at: 3 }; } };
    this.method = at;
  }
  Holder.at = 4;
  assert.same(read({ at: 1 }), 2);
  assert.same(new Holder().method, 3);
});

QUnit.test('destructuring: a discarded assignment reads its receiver inside the guard', assert => {
  let log = '';
  function supply(items) {
    log += 'r';
    return { values: { data: items }, x: 3 };
  }
  function read(flag, getBox) {
    let at, x;
    flag && (log += 'p', ({ values: { data: { at } = [] } = {}, x } = getBox(Array.from([1, 2]))), log += 's', 0);
    return flag && at.call([1, 2], -1) + x;
  }
  assert.same(read(false, supply), false);
  assert.same(log, '');
  assert.same(read(true, supply), 5);
  assert.same(log, 'prs');
});

QUnit.test('destructuring: a loop update reads its receiver on each iteration', assert => {
  function run(getBox) {
    let at, x;
    let log = '';
    for (let i = 0; i < 2; ({ values: { data: { at } = [] } = {}, x } = getBox(i)), i++) {
      log += x === undefined ? '-' : x;
    }
    assert.same(log, '-0');
    assert.same(x, 1);
    assert.same(at.call([1, 2], -1), 2);
  }
  run(i => ({ values: { data: [1, 2] }, x: i }));
});

QUnit.test('destructuring: a field reads its receiver when the instance is created', assert => {
  function run(getBox) {
    let at, x;
    class Holder {
      value = (({ values: { data: { at } = [] } = {}, x } = getBox()), x);
    }
    assert.same(x, undefined);
    assert.same(new Holder().value, 3);
    assert.same(at.call([1, 2], -1), 2);
  }
  run(() => ({ values: { data: [1, 2] }, x: 3 }));
});

QUnit.test('destructuring: an iterator read keeps the getter receiver', assert => {
  function read() {
    const { slot: { [Symbol.iterator]: it } } = { [Symbol.iterator]: 42, get slot() { return this; } };
    return it;
  }
  assert.same(read.call({ [Symbol.iterator]: 7 }), 42);
});

QUnit.test('destructuring: an iterator read runs the getter prefix once', assert => {
  let hits = 0;
  let it;
  const box = { get hit() { hits++; return 1; } };
  ({ slot: { [Symbol.iterator]: it } } = { get slot() { box.hit; return 'abc'; } });
  assert.same(hits, 1);
  assert.same(it.call('abc').next().value, 'a');
});

QUnit.test('destructuring: a getter can return its receiver in an array', assert => {
  function read() {
    const { slot: [{ at }] } = { at: 42, get slot() { return [this]; } };
    return at;
  }
  assert.same(read.call({ at: 7 }), 42);
});

QUnit.test('destructuring: a computed static beside a default reads its key once', assert => {
  let calls = 0;
  let at, all;
  ([{ coreJsItems: { at } = [], [(calls++, 'Promise')]: { all } }] = [globalThis]);
  assert.same(calls, 1);
  assert.same(typeof all, 'function');
  assert.same(at.call([10, 20], -1), 20);
});

QUnit.test('destructuring: a nested realm static beside a default uses the imported method', assert => {
  let at, all;
  ({ box: { coreJsItems: { at } = [], Promise: { all } } } = { box: globalThis });
  assert.same(typeof all, 'function');
  assert.same(at.call([10, 20], -1), 20);
});

QUnit.test('destructuring: an inner getter without a return still runs', assert => {
  let hits = 0;
  const box = { get hit() { hits++; } };
  const { slot: { [Symbol.iterator]: it = 1 } } = { get slot() { box.hit; return 'abc'; } };
  assert.same(hits, 1);
  assert.same(it.call('abc').next().value, 'a');
});

QUnit.test('an earlier getter supplies the constructor before its default is considered', assert => {
  const custom = { from: () => 42 };
  const { title, List = Array } = {
    get title() {
      this.List = custom;
      return 'tags';
    },
  };
  assert.same(List.from('ab'), 42);
  assert.same(title, 'tags');
});
