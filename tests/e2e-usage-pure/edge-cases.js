import PureMap from '@core-js/pure/actual/map/constructor';
import PureSet from '@core-js/pure/actual/set/constructor';

// delete expression - must NOT be transformed
QUnit.test('delete: should not transform delete expression', assert => {
  const obj = { includes: true, at: 1 };
  delete obj.includes;
  assert.false('includes' in obj);
});

// assignment target - must NOT be transformed
QUnit.test('assignment: should not transform assignment target', assert => {
  const obj = { includes: false };
  obj.includes = true;
  assert.true(obj.includes);
});

// update expression - must NOT be transformed
QUnit.test('update: should not transform update expression', assert => {
  const obj = { at: 0 };
  obj.at++;
  assert.same(obj.at, 1);
});

// logical AND short-circuit
QUnit.test('logical AND: polyfilled method in &&', assert => {
  const arr = [1, 2, 3];
  const result = arr && arr.includes(2);
  assert.true(result);
});

// polyfill in template literal
QUnit.test('template literal: interpolated polyfill call', assert => {
  const result = `has 2: ${ [1, 2, 3].includes(2) }`;
  assert.same(result, 'has 2: true');
});

// nested call: polyfill result as argument
QUnit.test('nested: polyfill result as argument to another polyfill', assert => {
  const keys = Object.keys({ a: 1, b: 2 });
  assert.true(keys.includes('a'));
  assert.same(keys.at(0), 'a');
});

// method on literal
QUnit.test('literal: method on string literal', assert => {
  assert.true('hello world'.includes('world'));
  assert.same('hello'.at(-1), 'o');
});

QUnit.test('literal: method on array literal', assert => {
  assert.true([1, 2, 3].includes(2));
  assert.same([10, 20, 30].at(-1), 30);
});

// IIFE pattern
QUnit.test('IIFE: polyfill in immediately invoked function', assert => {
  const result = (() => [1, 2, 3].includes(2))();
  assert.true(result);
});

// computed property access - plugin should NOT transform dynamic names
QUnit.test('computed: dynamic method name not transformed', assert => {
  function readDynamic(target, method) {
    return target[method];
  }
  const nativeIncludes = Object.getOwnPropertyDescriptor(Array.prototype, 'includes')?.value;
  assert.same(readDynamic([], 'includes'), nativeIncludes);
});

// ternary / conditional - unknown type at compile time
QUnit.test('ternary: array or string .includes', assert => {
  for (const isArray of [true, false]) {
    const target = isArray ? [1, 2, 3] : '1020';
    assert.true(target.includes(isArray ? 1 : '02'));
  }
});

QUnit.test('function return type unknown', assert => {
  function getData() {
    return [1, 2, 3];
  }
  assert.true(getData().includes(2));
  assert.same(getData().at(-1), 3);
});

QUnit.test('?? nullish coalescing pattern', assert => {
  function getItems(input) {
    return input ?? [4, 5, 6];
  }
  assert.true(getItems(null).includes(5));
  assert.true(getItems([1, 2]).includes(1));
});

// variable reassignment
QUnit.test('variable reassignment then use', assert => {
  let arr = [0];
  assert.false(arr.includes(2));
  arr = [1, 2, 3];
  assert.true(arr.includes(2));
});

// method on parameter
QUnit.test('method on parameter', assert => {
  function process(items) {
    return items.filter(x => x > 0).map(x => x * 2);
  }
  assert.deepEqual(process([1, -2, 3, -4, 5]), [2, 6, 10]);
});

// method on loop variable
QUnit.test('method on loop variable', assert => {
  const arrays = [[1, 2], [3, 4], [5, 6]];
  const result = [];
  for (const arr of arrays) {
    result.push(arr.at(0));
  }
  assert.deepEqual(result, [1, 3, 5]);
});

// method in nested callback
QUnit.test('method in nested callback', assert => {
  const result = [[3, 1, 2], [6, 4, 5]].map(arr => arr.toSorted());
  assert.deepEqual(result, [[1, 2, 3], [4, 5, 6]]);
});

// nested: polyfill inside polyfill callback
QUnit.test('nested: polyfill inside filter callback', assert => {
  const data = [['a', 'b'], ['c', 'd'], ['e', 'f']];
  assert.deepEqual(data.filter(arr => arr.includes('c')), [['c', 'd']]);
});

QUnit.test('nested: chained polyfills in callback', assert => {
  const result = [[3, 1], [6, 4]].map(arr => arr.toSorted().at(0));
  assert.deepEqual(result, [1, 4]);
});

// try/catch
QUnit.test('try/catch: polyfill in try block', assert => {
  let result;
  try {
    result = [1, 2, 3].find(x => x > 2);
  } catch {
    result = -1;
  }
  assert.same(result, 3);
});

QUnit.test('try/catch: polyfill in catch block', assert => {
  let keys;
  try {
    throw new Error('fail');
  } catch (error) {
    keys = Object.keys({ message: error.message });
  }
  assert.deepEqual(keys, ['message']);
});

// promise handlers
QUnit.test('promise: polyfill in catch handler', assert => {
  return Promise.reject(new Error('fail')).catch(error => {
    assert.true(error.message.includes('fail'));
  });
});

// nested for-of
QUnit.test('nested: for-of inside for-of', assert => {
  const matrix = [[1, 2], [3, 4]];
  const flat = [];
  for (const row of matrix) {
    for (const val of row) flat.push(val);
  }
  assert.deepEqual(flat, [1, 2, 3, 4]);
});

// default parameter
QUnit.test('default param: polyfill in default value', assert => {
  function getFirst(arr, fallback = [0].at(0)) {
    return arr.at(0) ?? fallback;
  }
  assert.same(getFirst([5, 6]), 5);
  assert.same(getFirst([]), 0);
});

// var self-reference binds afresh: the local is hoisted to `undefined` and the initializer reads it,
// so a member off it throws exactly as it does natively. no host a bundle produces says otherwise -
// its top level is a wrapper's function body, not the realm's own scope
QUnit.test('var self-ref: var Map = Map binds afresh in a function', assert => {
  // eslint-disable-next-line no-var -- testing var hoisting
  var Map = Map;
  assert.same(typeof Map, 'undefined');
});

// computed template literal key
QUnit.test('computed template key: arr.includes(x) via computed', assert => {
  // eslint-disable-next-line dot-notation, @stylistic/quotes -- testing computed template literal key
  assert.true([1, 2, 3][`includes`](2));
});

// three chained polyfills
QUnit.test('three chained: Array.from(...).filter(...).findLast(...)', assert => {
  assert.same(Array.from([1, 2, 3, 4]).filter(x => x > 2).findLast(x => x < 4), 3);
});

// catch clause
QUnit.test('catch: instance method on caught error', assert => {
  try {
    throw new Error('test failure');
  } catch (err) {
    assert.true(err.message.includes('failure'));
    assert.same(err.message.at(0), 't');
  }
});

QUnit.test('catch: Object.keys on caught error', assert => {
  try {
    const err = new Error('fail');
    err.code = 42;
    throw err;
  } catch (err) {
    assert.true(Object.keys(err).includes('code'));
  }
});

// scope shadows
QUnit.test('scope: block-scoped shadow does not leak', assert => {
  {
    // eslint-disable-next-line no-unused-vars -- testing scope
    const Array = [1, 2, 3];
  }
  assert.deepEqual(Array.from([4, 5]), [4, 5]);
});

QUnit.test('scope: arrow param shadow', assert => {
  function fn(Array) {
    return Array.length;
  }
  assert.same(fn([1, 2, 3]), 3);
  assert.deepEqual(Array.from('ab'), ['a', 'b']);
});

QUnit.test('scope: for-of variable shadow', assert => {
  for (const Map of [1, 2, 3]) {
    assert.same(typeof Map, 'number');
  }
  assert.same(typeof Map.groupBy, 'function');
});

// an alias written under a block that rebinds the name its value reads holds what the write saw,
// wherever the alias is read - here `Object`, whose `groupBy` answers a plain object where
// `Map.groupBy` would answer a `Map`
QUnit.test('scope: alias written under a block shadow', assert => {
  let viaClosure;
  {
    const Map = Object;
    viaClosure = Map;
  }
  function inFunction() {
    let held;
    {
      const Map = Object;
      held = Map;
    }
    return held.groupBy([1, 2], it => it % 2);
  }
  let box;
  {
    const Map = Object;
    box = { M: Map };
  }
  function read() {
    return viaClosure.groupBy([1, 2], it => it % 2);
  }
  assert.false(read() instanceof Map);
  assert.false(inFunction() instanceof Map);
  assert.false(box.M.groupBy([1, 2], it => it % 2) instanceof Map);
});

// typeof guard - polyfill still injected
QUnit.test('typeof guard: typeof Map !== undefined', assert => {
  const grouped = typeof Map !== 'undefined' ? Map.groupBy([1, 2], x => x % 2) : null;
  assert.deepEqual(grouped.get(1), [1]);
});

// spread into polyfilled constructor
QUnit.test('spread: new Map from entries', assert => {
  const entries = [['a', 1], ['b', 2]];
  // eslint-disable-next-line unicorn/no-useless-spread -- exercise spread into polyfilled constructor
  const map = new Map(...[entries]);
  assert.same(map.get('a'), 1);
  assert.same(map.size, 2);
});

// AggregateError
QUnit.test('AggregateError: constructor and errors', assert => {
  const err = new AggregateError([new Error('a'), new Error('b')], 'multi');
  assert.same(err.message, 'multi');
  assert.same(err.errors.length, 2);
});

// disable directive - `String.dedent` is native nowhere, so without the polyfill it stays undefined
QUnit.test('disable: core-js-disable-next-line prevents polyfill', assert => {
  // core-js-disable-next-line
  assert.same(typeof String.dedent, 'undefined');
});

// a reprint between two passes - the plugin's own, or babel's between unplugin's pre and post -
// lays two statements sharing a covered line one per line; the first pass leads each of them by
// its own directive in its output, so the later pass keeps both opted out. `String.cooked` is
// native nowhere either. the post-only leg detects on text babel reprinted before any pass of
// ours ran, so the association is gone before there is an output to carry it - it skips
const testUnlessDetectLowered = typeof E2E_DETECT_LOWERED === 'undefined' ? QUnit.test : QUnit.skip;

testUnlessDetectLowered('disable: a directive covers every statement sharing its line through a reprint', assert => {
  // core-js-disable-next-line
  assert.same(typeof String.dedent, 'undefined'); assert.same(typeof String.cooked, 'undefined');
});

testUnlessDetectLowered('disable: a trailing -line covers the statements ahead of it through a reprint', assert => {
  assert.same(typeof String.cooked, 'undefined'); assert.same(typeof String.dedent, 'undefined'); // core-js-disable-line
});

// new on polyfilled constructor result
QUnit.test('new: Map from polyfilled entries', assert => {
  const entries = Array.from(Object.entries({ a: 1, b: 2 }));
  const map = new Map(entries);
  assert.same(map.get('a'), 1);
});

// multiple polyfills in one line
QUnit.test('multi-polyfill: several in one expression', assert => {
  assert.true(Object.keys({ a: 1 }).includes('a'));
  assert.same([1, 2].at(-1), 2);
});

// polyfill in ternary branches
QUnit.test('ternary: polyfill in both branches', assert => {
  for (const useSet of [true, false]) {
    const collection = useSet ? new Set([1, 2]) : new Map([['a', 1]]);
    assert.true(collection instanceof (useSet ? PureSet : PureMap));
    assert.same(collection.size, useSet ? 2 : 1);
  }
});

// chained assignment with polyfill
QUnit.test('assignment: polyfill result stored and used', assert => {
  const keys = Object.keys({ x: 1, y: 2 });
  const first = keys.at(0);
  const has = keys.includes('y');
  assert.same(first, 'x');
  assert.true(has);
});

// polyfill in object method shorthand
QUnit.test('object method: polyfill in method body', assert => {
  const obj = {
    getKeys(data) {
      return Object.keys(data).toSorted();
    },
  };
  assert.deepEqual(obj.getKeys({ b: 2, a: 1 }), ['a', 'b']);
});

// polyfill with comma operator
QUnit.test('comma operator: polyfill in sequence', assert => {
  const result = (0, Array.from)([1, 2, 3]);
  assert.deepEqual(result, [1, 2, 3]);
});

// --- object-literal property type tracking through arg-pass channels ---
// the plugin's defaultAliasRefClassifier decides whether passing `o` to a static call
// constitutes an escape that invalidates property-type narrows. these tests verify that
// runtime behaviour holds across the various classifier branches: known-non-mutating call
// (Object.keys/JSON.stringify), known-mutating slot (Object.assign target), spread sites
// (read-only by construction), and through MemberExpression chains

QUnit.test('flow: o passed to non-mutating static, this.X read still works', assert => {
  const o = {
    arr: [10, 20, 30],
    test() {
      Object.keys(o);
      JSON.stringify(o);
      return this.arr.at(-1);
    },
  };
  assert.same(o.test(), 30);
});

QUnit.test('flow: o passed as Object.assign target, mutation visible at next read', assert => {
  const o = {
    arr: [1, 2, 3],
    extend(src) {
      Object.assign(o, src);
      return { added: this.added, first: this.arr.at(0) };
    },
  };
  const r = o.extend({ added: 'yes', arr: 'str' });
  assert.same(r.added, 'yes');
  assert.same(r.first, 's');
});

QUnit.test('flow: o spread into mutating call mutates first source slot', assert => {
  // Object.assign(...sources): sources[0] receives the merge; this is the ONLY way
  // a spread can land at a mutating slot (target=index 0) at runtime
  const sources = [{ tag: 'first', arr: [1, 2] }, { extra: true, arr: 'str' }];
  Object.assign(...sources);
  assert.true(sources[0].extra);
  assert.same(sources[0].tag, 'first');
  assert.same(sources[0].arr.at(0), 's');
  assert.deepEqual(sources[1], { extra: true, arr: 'str' }, 'subsequent sources unchanged');
});

QUnit.test('flow: o passed to user fn (escape), polyfill still runs at runtime', assert => {
  // user fn can mutate o.arr to a different type; classifier must conservatively leak the
  // closure so a generic polyfill is selected. runtime test verifies the generic dispatch
  // still works on whatever type o.arr ends up as
  function leak(p) { p.arr = 'stringified'; }
  const o = {
    arr: [1, 2, 3],
    test() {
      leak(o);
      return this.arr.at(0);
    },
  };
  assert.same(o.test(), 's');
});

QUnit.test('flow: anonymous object literal in array, this.X access', assert => {
  const items = [
    { arr: [1, 2], first() { return this.arr.at(0); } },
    { arr: [3, 4], first() { return this.arr.at(0); } },
  ];
  assert.deepEqual(items.map(item => item.first()), [1, 3]);
});

QUnit.test('flow: this.X through getter resolves at runtime', assert => {
  /* eslint-disable no-underscore-dangle -- getter access pattern */
  const o = {
    _arr: [10, 20, 30],
    get arr() { return this._arr; },
    first() { return this.arr.at(0); },
  };
  /* eslint-enable no-underscore-dangle -- end */
  assert.same(o.first(), 10);
});

// --- computed key access: string-literal vs dynamic ---

QUnit.test('computed: string-literal key resolves to polyfill', assert => {
  // arr['at'](0) is syntactically computed but the key is a static string literal -
  // the plugin treats it the same as arr.at(0) and emits a polyfill call
  const arr = [10, 20, 30];
  // eslint-disable-next-line dot-notation -- testing computed string-literal key
  assert.same(arr['at'](-1), 30);
  // eslint-disable-next-line dot-notation -- testing computed string-literal key
  assert.true(arr['includes'](20));
});

QUnit.test('computed: dynamic key (variable) does NOT trigger polyfill emit', assert => {
  // unknown parameter key - plugin can't statically resolve which method, leaves raw access.
  // resolution falls back to runtime: native Array.prototype.at on the receiver (undefined when stripped)
  function readDynamic(target, method) {
    return target[method];
  }
  const arr = [10, 20, 30];
  const nativeAt = Object.getOwnPropertyDescriptor(Array.prototype, 'at')?.value;
  const method = readDynamic(arr, 'at');
  assert.same(method, nativeAt);
  if (nativeAt) assert.same(method.call(arr, -1), 30);
});

// --- side-effect preservation: SE-prefix in computed key ---

QUnit.test('SE-prefix: computed key with side-effect tail', assert => {
  // (sideEffect(), 'at') - SequenceExpression computed key. the SE-bearing prefix must run
  // exactly once and the tail ('at') is the real key; the rewrite preserves the prefix rather
  // than dropping it
  let counter = 0;
  const arr = [10, 20, 30];
  // eslint-disable-next-line @stylistic/no-extra-parens -- testing SE-prefix in computed
  const value = arr[(counter++, 'at')](-1);
  assert.same(value, 30);
  assert.same(counter, 1, 'SE prefix executed exactly once');
});

QUnit.test('SE-prefix: SequenceExpression in callee position', assert => {
  // (sideEffect(), Array).from(x) - SE-bearing prefix before the polyfill receiver.
  // emission wraps the polyfill id in a source-level sequence to preserve the SE
  let counter = 0;
  const result = (counter++, Array).from('abc');
  assert.deepEqual(result, ['a', 'b', 'c']);
  assert.same(counter, 1);
});

QUnit.test('SE-prefix: Symbol.iterator computed key keeps receiver before key side effect', assert => {
  // getObj()[(key(), Symbol.iterator)]() must evaluate the receiver BEFORE the key side effect,
  // matching native order. the rewrite hoists the receiver memo ahead of the key SE
  // (`(_ref = getObj(), key(), getIterator(_ref))`) so the two effects do not swap
  const order = [];
  function getObj() {
    order.push('receiver');
    return [1, 2, 3];
  }
  function key() {
    order.push('key');
  }
  // eslint-disable-next-line @stylistic/no-extra-parens -- SE-prefix in computed key under test
  const iter = getObj()[(key(), Symbol.iterator)]();
  assert.deepEqual(order, ['receiver', 'key']);
  assert.same(typeof iter.next, 'function');
});

QUnit.test('SE-prefix: computed instance-method key keeps receiver before key side effect', assert => {
  // getObj()[(key(), 'at')](-1) must evaluate the receiver before the key side effect (native
  // order) and only once; the receiver memo is hoisted ahead of the key SE so the polyfill applies
  const order = [];
  let recvCalls = 0;
  function getObj() {
    order.push('receiver');
    recvCalls += 1;
    return [10, 20, 30];
  }
  function key() {
    order.push('key');
    return 'at';
  }
  // eslint-disable-next-line @stylistic/no-extra-parens -- SE-prefix in computed key under test
  const last = getObj()[(key(), 'at')](-1);
  assert.deepEqual(order, ['receiver', 'key']);
  assert.same(recvCalls, 1);
  assert.same(last, 30);
});

QUnit.test('SE-prefix: computed-key side effect on an optional inner call runs exactly once', assert => {
  // arr[(eff(), 'flat')]?.().map(...) folds the key side effect into a single memo slot - the chain
  // combine must NOT duplicate it across the guard test and the call body (the previous double-eval)
  let effCalls = 0;
  function eff() {
    effCalls += 1;
    return 'flat';
  }
  const arr = [[1], [2, 3]];
  // eslint-disable-next-line @stylistic/no-extra-parens -- SE-prefix in computed key under test
  const flattened = arr[(eff(), 'flat')]?.().map(x => x * 10);
  assert.same(effCalls, 1);
  assert.deepEqual(flattened, [10, 20, 30]);
});

QUnit.test('optional proxy-global static call deoptimizes to the polyfill', assert => {
  // globalThis.Array.from?.() is the always-defined Array.from polyfill, so the `?.` deopts; the
  // result must be the real value, never the void 0 a stray guard would yield
  const first = globalThis.Array.from?.([1, 2, 3]).at(0);
  assert.same(first, 1);
});

QUnit.test('optional static call via a const-aliased global deoptimizes to the polyfill', assert => {
  // a const alias of the global resolves to the same Array.from polyfill - the proxy-global chain
  // must deopt through the canonical resolver. before delegating to it, this emitted a broken
  // `_Array$fromcall` (a ReferenceError at runtime), so the value check fails before / passes after
  const g = globalThis;
  const first = g.Array.from?.([1, 2, 3]).at(0);
  assert.same(first, 1);
});

QUnit.test('optional super static call deoptimizes and keeps the subclass as this', assert => {
  // super.of?.() in a static method is the inherited Array.of polyfill (deopts); the call-split must
  // bind `this` to the subclass so Array.of constructs the subclass, not a plain Array
  class Sub extends Array {
    static last() {
      return super.of?.(10, 20, 30).at(-1);
    }

    static build() {
      return super.of?.(10, 20, 30);
    }
  }
  assert.same(Sub.last(), 30);
  assert.true(Sub.build() instanceof Sub);
});

// --- recursive call with polyfill ---

QUnit.test('recursive: polyfill in recursive function body', assert => {
  // exercises plugin's traversal when the same function references polyfilled methods
  // multiple times across recursive call boundaries
  function flatten(items) {
    if (items.length === 0) return [];
    const head = items.at(0);
    const tail = items.slice(1);
    return Array.isArray(head) ? flatten(head).concat(flatten(tail)) : [head].concat(flatten(tail));
  }
  assert.deepEqual(flatten([[1, [2, 3]], 4, [5, [6, [7]]]]), [1, 2, 3, 4, 5, 6, 7]);
});

// --- polyfill in switch case ---

QUnit.test('switch: polyfill in switch discriminant + case', assert => {
  function classify(arr) {
    switch (arr.at(0)) {
      case 'admin': return 'priviliged';
      case 'guest': return 'limited';
      default: return arr.includes('admin') ? 'mixed' : 'standard';
    }
  }
  assert.same(classify(['admin', 'user']), 'priviliged');
  assert.same(classify(['guest']), 'limited');
  assert.same(classify(['user', 'admin']), 'mixed');
  assert.same(classify(['user']), 'standard');
});

// --- destructured catch parameter + polyfilled access ---

QUnit.test('catch destructure: { message } binding then polyfill on it', assert => {
  // catch param ObjectPattern + .message property access + .includes polyfill
  try {
    throw new Error('connection refused');
  } catch ({ message }) {
    assert.true(message.includes('refused'));
    assert.same(message.at(0), 'c');
  }
});

QUnit.test('catch destructure: { message: msg, name } renamed', assert => {
  try {
    throw new TypeError('bad arg');
  } catch ({ message: msg, name }) {
    assert.same(name, 'TypeError');
    assert.true(msg.startsWith('bad'));
  }
});

// --- nested destructure flatten ---

QUnit.test('nested destructure: through proxy global', assert => {
  // const { Array: { from } } = globalThis - proxy-global step + nested destructure
  const { Array: { from } } = globalThis;
  assert.deepEqual(from('abc'), ['a', 'b', 'c']);
});

// --- side-effect prefix in non-callee positions ---

QUnit.test('SE-prefix: in array element position', assert => {
  // SE-bearing SequenceExpression as array element - polyfill emit must keep the prefix
  // alive (no silent SE drop). element evaluation order: SE prefix runs, then polyfill
  const events = [];
  const result = [(events.push('prefix'), [events.push('elem'), 2, 3].at((events.push('arg'), -1)))];
  assert.deepEqual(events, ['prefix', 'elem', 'arg']);
  assert.same(result[0], 3);
});

QUnit.test('SE-prefix: in function call argument', assert => {
  // SE prefix in arg position - same constraint, prefix must run before polyfill emit
  const events = [];
  function id(x) { return x; }
  const result = id((events.push('prefix'), [events.push('elem'), 20, 30].at((events.push('arg'), 0))));
  assert.deepEqual(events, ['prefix', 'elem', 'arg']);
  assert.same(result, 2);
});

QUnit.test('SE-prefix: in object property value', assert => {
  const events = [];
  const obj = { first: (events.push('prefix'), [events.push('elem'), 2, 3].at((events.push('arg'), 0))) };
  assert.deepEqual(events, ['prefix', 'elem', 'arg']);
  assert.same(obj.first, 2);
});

// --- export with polyfill ---

// these patterns appear in user libraries that re-export polyfilled built-ins. plugin
// must inject polyfills into the producing module regardless of the value flowing
// through export bindings

QUnit.test('export: arrow re-exporting polyfilled value', assert => {
  // simulated re-export pattern: function returning polyfilled call
  function exportedFn() {
    // eslint-disable-next-line unicorn/no-duplicate-set-values -- testing
    return Array.from(new Set([1, 1, 2, 3]));
  }
  assert.deepEqual(exportedFn(), [1, 2, 3]);
});

QUnit.test('export: object literal field is polyfilled call', assert => {
  // simulated module shape: object containing polyfilled-built data
  const moduleShape = {
    items: Array.from([10, 20, 30]),
    first() { return this.items.at(0); },
    last() { return this.items.at(-1); },
  };
  assert.same(moduleShape.first(), 10);
  assert.same(moduleShape.last(), 30);
});

// per-branch synth-swap: a user-const computed key in a conditional receiver keeps its polyfill on the
// viable branch. this is an IE11-CI guard: on a modern engine the pure
// polyfill aliases conformant native `Array.from`, so the check passes either way; on IE11 native
// `Array.from` is absent, so a dropped polyfill leaves `g` undefined (the assertion's own `Array.from`
// is rewritten to the pure polyfill, which `g` must equal) and `g([1, 2])` throws. the `env.pick`
// member read keeps the conditional from being constant-folded to the non-conditional receiver
QUnit.test('destructure: per-branch computed-key synth-swap polyfills the binding', assert => {
  const k = 'from';
  const env = { pick: true };
  const { [k]: g } = env.pick ? Array : Map;
  assert.same(g, Array.from);
  assert.same(g([1, 2]).length, 2);
});

// per-branch synth-swap: a computed key whose value aliases a sibling shorthand must not overwrite the
// polyfilled shorthand - BOTH bindings stay the pure polyfill (same IE11-CI rationale as above - on
// IE11 a dropped polyfill makes the aliased binding undefined)
QUnit.test('destructure: per-branch computed-key aliasing a sibling keeps both polyfilled', assert => {
  const k = 'from';
  const env = { pick: true };
  const { from, [k]: x } = env.pick ? Array : Set;
  assert.same(from, Array.from);
  assert.same(x, Array.from);
  assert.same(x([1, 2]).length, 2);
});

// static-FALLBACK receiver-only swap (`.noSuchStatic` is not a known static): the receiver swaps to the
// pure ctor and its side effect must be preserved. an IIFE / member-chain receiver's SE was undercounted
// to 0 and dropped in both plugins; the build-time receiver-effect count fixes the split
QUnit.test('SE-prefix: static-fallback IIFE receiver side effect preserved', assert => {
  let called = 0;
  const m = (() => {
    called++;
    return Promise;
  })().noSuchStatic;
  assert.same(called, 1);
  assert.same(m, undefined);
});

// nested IIFE shells unroll to the same kept-receiver contract: the setup runs once and the
// member reads off the substituted return without a swap wrapper
QUnit.test('SE-prefix: nested IIFE static-fallback receiver, setup runs once', assert => {
  let called = 0;
  const m = (() => (() => {
    called++;
    return Promise;
  })())().noSuchStatic;
  assert.same(called, 1);
  assert.same(m, undefined);
});

/* eslint-disable no-var, no-redeclare, no-lone-blocks, no-shadow, block-scoped-var, prefer-destructuring,
   es/no-nonstandard-array-prototype-properties -- the var-hoist / redeclaration / nested-block
   shadow shapes (and the dynamic native member read they gate) ARE the semantics under test */
// a bare `var X;` redeclaration twin must not defeat the branch guard on the real aliasing
// write: the read stays native, so the untaken branch observes undefined (a fold would hand
// back the always-defined iterator-method helper instead)
QUnit.test('shadow: valueless var redecl keeps the guarded alias read native', assert => {
  var assigned;
  var assigned;
  if (Math.random() > 2) {
    ({ iterator: assigned } = Symbol);
  }
  assert.same([][assigned], undefined);
});

// a nested-block `var` hoists to the function scope and shadows an outer same-name alias for
// the whole function - the untaken-branch read observes the shadow value, never the outer fold
QUnit.test('shadow: nested-block var shadows an outer symbol alias', assert => {
  var iterator = Symbol.iterator;
  assert.same(typeof [][iterator], 'function');
  function viaShadow() {
    { var iterator = {}; }
    return [1][iterator];
  }
  assert.same(viaShadow(), undefined);
});
/* eslint-enable no-var, no-redeclare, no-lone-blocks, no-shadow, block-scoped-var, prefer-destructuring,
   es/no-nonstandard-array-prototype-properties -- end of the var-hoist shadow shapes */

// a receiver read captured in a closure re-runs on every call, so a write that lands AFTER the
// closure is defined reaches it. typing the receiver from the (dead) declarator init left the read
// on the native method, which a realm without it cannot serve - the polyfilled dispatch must run
QUnit.test('inference: closure-captured receiver reassigned after definition still dispatches', assert => {
  let target = null;
  function read() {
    return target.at(-1);
  }
  target = [1, 2, 3];
  assert.same(read(), 3, 'the closure observes the reassigned array');
  target = [7];
  assert.same(read(), 7, 'and each later invocation re-reads the current value');
});

// the deferred read's receiver is the UNION of every reachable value, not the declarator init and
// not the last write: with an array and a string both reachable the two share no dispatching type,
// so the generic dispatch has to run. typing the read from either arm alone would forward the OTHER
// one to a method its own prototype may not carry in the target realm
QUnit.test('inference: deferred read with mixed reachable types keeps the generic dispatch', assert => {
  let target = [1, 2, 3];
  function read() {
    return target.at(-1);
  }
  assert.same(read(), 3, 'the array arm dispatches');
  target = 'xyz';
  assert.same(read(), 'z', 'the string arm dispatches through the same read');
});

// `Object.setPrototypeOf` installs a prototype the target engines DO support, so the object really
// dispatches that prototype's methods there and the read must reach the polyfilled dispatch rather
// than the (possibly absent) native method. the installed prototype also NAMES the family, so the
// family-specific helper is the one that runs: it keys on the prototype CHAIN, not on the receiver
// being an instance of that family, so an object that merely inherits the prototype is served. the
// object-literal `__proto__:` channel is NOT asserted at runtime: old engines treat that key as an
// ordinary property, so only the transform matters there and the fixtures plus the differential cover it
QUnit.test('inference: prototype installed via setPrototypeOf dispatches inherited methods', assert => {
  const arrayLike = { length: 3, 0: 'a', 1: 'b', 2: 'c' };
  Object.setPrototypeOf(arrayLike, Array.prototype);
  assert.same(arrayLike.at(-1), 'c', 'the inherited instance method runs on the array-like');
});

// a selection of installers the build leaves open installs through whichever arm runs, so the object
// dispatches the installed family on either path
QUnit.test('inference: prototype installed through an open selection of installers', assert => {
  for (const flag of [true, false]) {
    const setters = { length: 2, 0: 'c', 1: 'd' };
    (flag ? Object.setPrototypeOf : Reflect.setPrototypeOf)(setters, Array.prototype);
    assert.same(setters.at(-1), 'd', `arm ${ flag }`);
  }
});

// one arm of such a selection that is no setter installs nothing, so the install runs only where a setter
// arm does: the object dispatches the installed family on that path and its own family on the other. a
// selection of setters, since on targets lacking the setter pure guards a selection of owners, and that
// guard absorbs the call before a later read is typed
QUnit.test('inference: prototype installed through an open selection with an arm that is no setter', assert => {
  const keeper = { setPrototypeOf() { /* installs nothing */ } };
  for (const flag of [true, false]) {
    const literal = { length: 2, 0: 'c', 1: 'd' };
    (flag ? Object.setPrototypeOf : keeper.setPrototypeOf)(literal, Array.prototype);
    if (flag) assert.same(literal.at(-1), 'd', 'the setter arm installs');
    else assert.same(literal.at, undefined, 'the other arm leaves a plain object');
    const wrapped = new String('ef');
    (flag ? Reflect.setPrototypeOf : keeper.setPrototypeOf)(wrapped, Array.prototype);
    assert.same(wrapped.at(-1), 'f', `either family of the wrapper, arm ${ flag }`);
  }
});

// an object its initializer types, handed another prototype through its binding later, dispatches the
// installed family rather than the one it was built as
QUnit.test('inference: prototype installed on a constructed instance', assert => {
  const constructed = new Map();
  Object.setPrototypeOf(constructed, Array.prototype);
  Array.prototype.push.call(constructed, 'e', 'f');
  // eslint-disable-next-line es/no-nonstandard-map-prototype-properties -- the installed prototype is the shape under test
  assert.same(constructed.at(-1), 'f');
});

// an install that may not run before the read - under a condition the build cannot decide, or later in a
// loop the read re-runs in - leaves the object the family its initializer built as well
QUnit.test('inference: a prototype install that may not run leaves the initializer family', assert => {
  const unlikely = Math.random() > 2;
  const maybe = [1, 2];
  if (unlikely) Object.setPrototypeOf(maybe, String.prototype);
  assert.same(maybe.at(-1), 2, 'the install that did not run');
  const looped = [3, 4];
  const seen = [];
  for (const index of [-1]) {
    seen.push(looped.at(index));
    Object.setPrototypeOf(looped, String.prototype);
  }
  assert.deepEqual(seen, [4], 'the read ahead of the install on the first pass');
});

// --- argument lists that hold nothing but trivia ---

// a comment or a line break between the parens leaves the argument list textually non-empty while
// the call is still zero-arity. the pure dispatch joins the receiver and the arguments into one
// `.call(recv, args)`, so deciding "are there arguments" from that text emitted `.call(recv, )` -
// a trailing comma, legal on a modern engine and a parse error for the whole bundle on the ES5
// baseline this method targets. the comment spelling is the one that survives a lowering pass, so
// it is what reaches the emitter on the legs that transform after babel
QUnit.test('trivia args: a comment-only argument list is a zero-arity call', assert => {
  assert.deepEqual([1, [2]].flat(/* depth */), [1, 2]);
  assert.same([1, 2, 3].at(/* index */), 1);
  assert.same('abc'.at(/* index */), 'a');
});

QUnit.test('trivia args: whitespace-only and line-comment argument lists too', assert => {
  assert.deepEqual([1, [2]].flat(
  ), [1, 2]);
  // eslint-disable-next-line @stylistic/list-style, @stylistic/space-in-parens -- the whitespace IS the shape under test
  assert.same([1, 2, 3].at( ), 1);
  // eslint-disable-next-line @stylistic/list-style -- the line comment right after the paren IS the shape under test
  assert.deepEqual([1, [2]].flat(// depth
  ), [1, 2]);
});

// the renderers that only a chained or guarded shape reaches; the standalone dispatch is exercised
// by the rows above and the split emit by the one below, so the block as a whole covers every
// renderer that joins arguments after a receiver - a regression in any single one surfaces here
QUnit.test('trivia args: the chained and guarded renderers', assert => {
  const arr = [1, [2]];
  const holder = { make: () => [3, [4]] };
  assert.deepEqual(arr.flat?.(/* c */), [1, 2], 'optional call');
  // the paren-wrapped optional read keeps the Reference Type, so a nullish receiver throws exactly
  // like native - that throw is the shape under test, not an accident
  // eslint-disable-next-line no-unsafe-optional-chaining -- see above
  assert.deepEqual((arr?.flat)(/* c */), [1, 2], 'paren-lookup callee');
  assert.deepEqual(holder.make?.(/* c */).flat(/* c */), [3, 4], 'guard body over a memoized callee');
  assert.same([[1], [2]].flat(/* c */).at(/* c */), 1, 'threaded hops and the outer slot');
  assert.same(arr.flat?.(/* c */).at(0), 1, 'combined chain, inner slot');
});

QUnit.test('trivia args: the split emit of an inherited static', assert => {
  class Sub extends Array {
    static empty() {
      return super.of(/* none */);
    }
  }
  assert.same(Sub.empty().length, 0);
});

// NEGATIVE: an argument list that is not empty keeps every argument, whatever trivia sits beside it
QUnit.test('trivia args: a real argument beside a comment still rides', assert => {
  assert.deepEqual([1, [[2]]].flat(/* depth */ 2), [1, 2]);
  assert.same([1, 2, 3].at(-1 /* last */), 3);
});

// a function declaration is created when its scope is entered, so a call ahead of a write reads what the
// binding held before it - a constructor and a key written between that call and the declaration
QUnit.test('scope: a function declaration called before a write reads the old value', assert => {
  let Ctor = Iterator;
  const early = readCtor();
  Ctor = Array;
  function readCtor() {
    return Ctor.from([1, 2]);
  }
  assert.false(Array.isArray(early));
  assert.true(Array.isArray(readCtor()));
  let key = 'slice';
  const earlyKey = readKey([[1], [2]]);
  if (assert) key = 'at';
  // eslint-disable-next-line unicorn/no-duplicate-if-branches -- the agreeing arms ARE the case under test
  else key = 'at';
  function readKey(list) {
    return list[key](0);
  }
  assert.deepEqual(earlyKey, [[1], [2]]);
});

// a `||` over an alias of a global core-js does not know may run its right: such a global may hold a
// falsy value, so a receiver written there keeps both values. the alias stands at module level, and the
// global is defined and removed through a computed key, which no transform reads as a write of it
const falsyConfigKey = ['falsyConfig', 'Probe'].join('');
globalThis[falsyConfigKey] = null;
// eslint-disable-next-line no-undef, sonarjs/no-reference-error -- the global defined above IS the case under test
const falsyConfig = falsyConfigProbe;
delete globalThis[falsyConfigKey];

QUnit.test('alias: a write right of an alias of an unknown global runs', assert => {
  let value = [1];
  falsyConfig || (value = 'abc');
  assert.same(value.padStart(4, '-'), '-abc');
});

// a polyfill install guarded by a presence test of the slot it patches never runs in this build: the test
// reads what the build serves, so the slot is never written and the reads after the install take the
// build's value too - an engine lacking the global gets it
if (typeof Promise === 'undefined') globalThis.Promise = function PromiseShim() { return this; };
const installGuardedRead = Promise.resolve(1);

QUnit.test('install: a guarded install never runs and the reads after it take the pure import', assert => {
  assert.same(typeof installGuardedRead.then, 'function');
  assert.same(typeof Promise.all, 'function');
});

// ... and so does one whose test reads a realm alias its function's own body binds: the test is asked in
// that function's scope, like a top-level one
function groupAfterLocalInstall(items) {
  const realm = globalThis;
  if (!realm.Map) realm.Map = function MapShim() { return this; };
  return Map.groupBy(items, item => item % 2);
}

QUnit.test('install: a guard reading a function-body alias of the realm never runs either', assert => {
  assert.deepEqual(groupAfterLocalInstall([1, 2, 3]).get(1), [1, 3]);
});

// ... and so does one whose alias a block around it binds - a loader probing the realm first: the test is
// asked in that block's scope
if (typeof globalThis != 'undefined') {
  const realm = globalThis;
  if (!realm.Iterator) realm.Iterator = function IteratorShim() { return this; };
}

QUnit.test('install: a guard reading a block-bound alias of the realm never runs either', assert => {
  assert.deepEqual(Iterator.from([1, 2]).toArray(), [1, 2]);
});

// a detect computes from its slot even after an explicit write of that slot: core-js wins every detect, so
// the slot ends holding this build's implementation over the user's own. the slot is read and put back
// through a computed key, which no transform reads as a write of it
const detectSlotKey = ['Weak', 'Set'].join('');
const savedDetectSlot = globalThis[detectSlotKey];
function UserWeakSet() { /* empty */ }
globalThis.WeakSet = UserWeakSet;
// eslint-disable-next-line no-global-assign -- the detect under test
WeakSet = WeakSet || function ShimWeakSet() { /* empty */ };
const DetectedWeakSet = globalThis[detectSlotKey];
if (savedDetectSlot === undefined) delete globalThis[detectSlotKey];
else globalThis[detectSlotKey] = savedDetectSlot;

QUnit.test('install: a detect after an explicit write of its slot takes the pure import', assert => {
  assert.notSame(DetectedWeakSet, UserWeakSet);
  assert.same(typeof new DetectedWeakSet().has, 'function');
});

// a write of a binding in another function - here a mode switch - may run at any time, so a read of the
// binding keeps every value it may hold rather than the one its own frames settle
let switchedImpl;
function useLegacyGroup() {
  switchedImpl = { groupBy: () => 'legacy' };
}
if (typeof Map != 'undefined') switchedImpl = Map;
function groupSwitched(items) {
  return switchedImpl.groupBy(items, item => item % 2);
}

QUnit.test('scope: a write in another function leaves the read open', assert => {
  assert.true(groupSwitched([1, 2]) instanceof Map);
  useLegacyGroup();
  assert.same(groupSwitched([1, 2]), 'legacy');
});

// a function declaration called through another one before a write reads the value ahead of the write
let chainMode;
chainMode = 'keys';
const chainInitial = chainBuild([1]);
chainMode = 'getOwnPropertyNames';
function chainBuild(value) {
  return chainCreate(value);
}
function chainCreate(value) {
  return Object[chainMode](value).length;
}

QUnit.test('scope: a function called through another before a write reads the old value', assert => {
  assert.same(chainInitial, 1);
  assert.same(chainBuild([1]), 2);
});
