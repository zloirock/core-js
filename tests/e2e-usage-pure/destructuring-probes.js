// Side-effect order and runtime behavior for destructuring over spread and literal wrappers.

QUnit.test('destructuring wrapper: nested spread tuple preserves element at()', assert => {
  const [x] = [...[[1, 2]], ...[[3]]];
  assert.same(x.at(-1), 2);
});

QUnit.test('destructuring wrapper: spread box preserves shared inner array reference', assert => {
  const box = [[1]];
  // eslint-disable-next-line sonarjs/no-unused-collection -- `a` aliases `box`; pushed element is read via `box`
  const [a] = [...[box]];
  a.push('s');
  assert.same(box[0].at(0), 1);
  assert.same(box.at(-1), 's');
});

QUnit.test('destructuring wrapper: parenthesized spread literal keeps native static', assert => {
  // Literal-wrapper statics stay native; an unrelated served read must not splice this host.
  const nativeFrom = Object.getOwnPropertyDescriptor(Array, 'from')?.value;
  const [{ from: f }] = [...([Array])];
  assert.same(f, nativeFrom);
  assert.deepEqual(Array.from([7]), [7]);
});

QUnit.test('destructuring wrapper: trailing tuple element effect runs alongside nested extraction', assert => {
  const log = [];
  const known = { w: Object, y: [1] };
  // eslint-disable-next-line no-unused-vars -- keep companion static extraction in the pattern
  const [{ w: { is }, y: { at } }] = [known, log.push('s')];
  assert.same(typeof at, 'function');
  assert.deepEqual(log, ['s']);
});

QUnit.test('destructuring wrapper: skipped leading tuple element still runs its effect', assert => {
  const log = [];
  const r = { w: Object, y: [1] };
  const eff = () => {
    log.push('e');
    return 0;
  };
  // eslint-disable-next-line no-unused-vars -- keep companion static extraction in the pattern
  const [, { w: { values }, y: { at } }] = [eff(), r];
  assert.same(typeof at, 'function');
  assert.deepEqual(log, ['e']);
});

QUnit.test('destructuring wrapper: trailing zero-arg effect runs alongside nested extraction', assert => {
  const log = [];
  const r = { w: Object, y: [1] };
  const eff = () => {
    log.push('e');
    return 0;
  };
  // eslint-disable-next-line no-unused-vars -- keep companion static extraction in the pattern
  const [{ w: { values }, y: { at } }] = [r, eff()];
  assert.same(typeof at, 'function');
  assert.deepEqual(log, ['e']);
});

QUnit.test('destructuring wrapper: trailing parameterized effect runs alongside nested extraction', assert => {
  const log = [];
  const r = { w: Object, y: [1] };
  const eff = t => {
    log.push(t);
    return 0;
  };
  // eslint-disable-next-line no-unused-vars -- keep companion static extraction in the pattern
  const [{ w: { values }, y: { at } }] = [r, eff('n')];
  assert.same(typeof at, 'function');
  assert.deepEqual(log, ['n']);
});

QUnit.test('destructuring wrapper: arrow parameter extracts Symbol.iterator from nested tuple', assert => {
  const r = (([{ [Symbol.iterator]: it }]) => typeof it)([[1]]);
  assert.same(r, 'function');
});

QUnit.test('destructuring wrapper: let destructuring extracts instance method beside static', assert => {
  const r = { w: Object, y: [1] };
  // eslint-disable-next-line no-unused-vars -- keep companion static extraction in the pattern
  let { w: { values }, y: { at } } = r;
  assert.same(typeof at, 'function');
});

QUnit.test('destructuring wrapper: spread argument into Object.seal preserves element at()', assert => {
  const v = Object.seal(...[[7]]);
  assert.same(v.at(0), 7);
});

QUnit.test('destructuring wrapper: for-of nested Object.keys extraction preserves container identity', assert => {
  const results = [];
  for (const record of [{ w: Object }]) {
    let { w: { keys } } = record;
    results.push([typeof keys, record.w === Object]);
  }
  assert.deepEqual(results, [['function', true]]);
});

QUnit.test('destructuring wrapper: for-of extracts Object.is across tuple elements', assert => {
  const types = [];
  for (const { is } of [Object, Object]) types.push(typeof is);
  assert.deepEqual(types, ['function', 'function']);
});

QUnit.test('destructuring wrapper: for-of extracts Object.keys from nested array wrapper', assert => {
  const types = [];
  for (const { w: [{ keys }] } of [{ w: [Object] }]) types.push(typeof keys);
  assert.deepEqual(types, ['function']);
});

QUnit.test('destructuring wrapper: for-of extracts Object.keys across wrapped object elements', assert => {
  const types = [];
  for (const { w: { keys } } of [{ w: Object }, { w: Object }]) types.push(typeof keys);
  assert.deepEqual(types, ['function', 'function']);
});

QUnit.test('destructuring wrapper: spread call argument overrides array parameter default', assert => {
  function f(a = [9]) {
    return a.at(0);
  }
  assert.same(f(...[[1]]), 1);
  assert.same(f(), 9);
});

QUnit.test('destructuring wrapper: for-of preserves property effect order beside nested static extraction', assert => {
  const log = [];
  const e = t => {
    log.push(t);
    return Object;
  };
  // eslint-disable-next-line no-unused-vars -- keep companion static extraction in the pattern
  for (const { w: { entries }, at } of [{ w: e('a'), at: e('b') }]) {
    log.push(typeof at);
  }
  assert.deepEqual(log, ['a', 'b', 'function']);
});

QUnit.test('destructuring wrapper: null source throws TypeError on nested destructuring', assert => {
  assert.throws(() => {
    const r = null;
    // eslint-disable-next-line no-unused-vars -- throw occurs during destructuring before reads
    let { w: { values }, y: { at } } = r;
  }, TypeError);
});

QUnit.test('destructuring wrapper: missing nested sibling throws TypeError on destructuring', assert => {
  assert.throws(() => {
    const r = { w: Object };
    // eslint-disable-next-line no-unused-vars -- throw occurs during destructuring before reads
    let { w: { values }, y: { at } } = r;
  }, TypeError);
});
