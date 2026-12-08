import { restoreProperty } from '../helpers/restore-property.cjs';

QUnit.test('destructuring: array consume plans remove only extracted reads', assert => {
  const log = [];
  function method() { return 7; }
  const source = {
    get at() { log.push('at'); return method; },
    get includes() { log.push('includes'); return method; },
    keep: 3,
  };
  const [{ at, includes, keep }] = [source];
  assert.deepEqual([at(), includes(), keep], [7, 7, 3]);
  assert.deepEqual(log, ['at', 'includes']);
});

QUnit.test('destructuring: array static sentinels retain rest exclusions', assert => {
  const prevFrom = Object.getOwnPropertyDescriptor(Array, 'from');
  const prevOf = Object.getOwnPropertyDescriptor(Array, 'of');
  const prevKeep = Object.getOwnPropertyDescriptor(Array, 'restKeep');
  restoreProperty(Array, 'from', { value: prevFrom ? prevFrom.value : () => ['trap'], writable: true, enumerable: true, configurable: true });
  restoreProperty(Array, 'of', { value: prevOf ? prevOf.value : () => ['trap'], writable: true, enumerable: true, configurable: true });
  restoreProperty(Array, 'restKeep', { value: 1, writable: true, enumerable: true, configurable: true });
  try {
    // eslint-disable-next-line no-useless-rename, @stylistic/quote-props -- retains the literal-key spelling under test
    const [{ 'from': from, ...rest }, tail] = [Array, 1];
    const [{ [Symbol.iterator]: iterator, of, ...remaining }] = [Array];
    assert.deepEqual(from([tail]), [1]);
    assert.deepEqual(of(2), [2]);
    assert.strictEqual(typeof iterator, 'undefined');
    assert.false(Object.hasOwn(rest, 'from'));
    assert.same(rest.restKeep, 1);
    assert.false(Object.hasOwn(remaining, 'of'));
    assert.same(remaining.restKeep, 1);
  } finally {
    restoreProperty(Array, 'from', prevFrom);
    restoreProperty(Array, 'of', prevOf);
    restoreProperty(Array, 'restKeep', prevKeep);
  }
});

QUnit.test('destructuring: independent nested reads preserve repeated getters', assert => {
  const log = [];
  let count = 0;
  const source = {
    get w() {
      const value = ++count;
      log.push(value);
      return {
        get at() { log.push(`at${ value }`); return value; },
      };
    },
  };
  const [{ w: { at: first }, w: { at: second } }] = [source, log.push('tail')];
  assert.deepEqual([first, second], [1, 2]);
  assert.deepEqual(log, ['tail', 1, 'at1', 2, 'at2']);
});

QUnit.test('destructuring: array assignments retain static rest sources and stores', assert => {
  const prevObject = Object.getOwnPropertyDescriptor(globalThis, 'Object');
  const prevGlobalKeep = Object.getOwnPropertyDescriptor(globalThis, 'restKeep');
  const prevOf = Object.getOwnPropertyDescriptor(Array, 'of');
  const prevArrayKeep = Object.getOwnPropertyDescriptor(Array, 'restKeep');
  restoreProperty(globalThis, 'Object', { value: prevObject.value, writable: prevObject.writable, enumerable: true, configurable: true });
  restoreProperty(globalThis, 'restKeep', { value: 1, writable: true, enumerable: true, configurable: true });
  restoreProperty(Array, 'of', { value: prevOf ? prevOf.value : () => ['trap'], writable: true, enumerable: true, configurable: true });
  restoreProperty(Array, 'restKeep', { value: 2, writable: true, enumerable: true, configurable: true });
  try {
    const log = [];
    let keys;
    let rest;
    let saved;
    // eslint-disable-next-line prefer-const -- the assignment pattern and initializer store are the tested hosts
    [{ Object: { keys }, ...rest }] = [saved = (log.push('source'), globalThis)];
    assert.deepEqual(keys({ a: 1 }), ['a']);
    assert.false(Object.hasOwn(rest, 'Object'));
    assert.same(rest.restKeep, 1);
    assert.same(saved, globalThis);
    assert.deepEqual(log, ['source']);
    let of;
    let remaining;
    let tail;
    // eslint-disable-next-line prefer-const -- the assignment pattern is the tested host
    [{ of, ...remaining }, tail] = [Array, 7];
    assert.deepEqual(of(tail), [7]);
    assert.false(Object.hasOwn(remaining, 'of'));
    assert.same(remaining.restKeep, 2);
  } finally {
    restoreProperty(globalThis, 'Object', prevObject);
    restoreProperty(globalThis, 'restKeep', prevGlobalKeep);
    restoreProperty(Array, 'of', prevOf);
    restoreProperty(Array, 'restKeep', prevArrayKeep);
  }
});

QUnit.test('live spread expansion keeps neighbouring values and the rest position', assert => {
  // eslint-disable-next-line unicorn/no-useless-spread -- the growing literal spread must shift the constructor's cached path
  const [first, second, { groupBy }] = [...[1, 2], Map];
  assert.deepEqual([first, second, typeof groupBy], [1, 2, 'function']);
  // eslint-disable-next-line unicorn/no-useless-spread -- the empty spread must shift the constructor and rest back
  const [{ groupBy: grouped }, ...rest] = [...[], Map, Set];
  assert.deepEqual([typeof grouped, rest.length, rest[0] === Set], ['function', 1, true]);
});

QUnit.test('destructuring: canonical array receiver keeps an empty residual', assert => {
  const rows = [4, 9];
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- an own slot for the retained pattern
  rows.kept = {};
  function read(list) {
    // eslint-disable-next-line no-empty-pattern -- the non-binding residual still reads its receiver
    const [{ 'a-b': { at, kept: {} } }] = list;
    return at.call(rows, -1);
  }
  assert.same(read([{ 'a-b': rows }]), 9);
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- the retained empty pattern must reject null
  rows.kept = null;
  assert.throws(() => read([{ 'a-b': rows }]), TypeError);
});
