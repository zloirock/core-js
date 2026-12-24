QUnit.test('a parenthesized realm selection serves both captured pattern hops', assert => {
  const G = globalThis;
  for (const flag of [true, false]) {
    let a, g;
    const held = ({ Promise: { allSettled: a }, Map: { groupBy: g } } = (flag ? globalThis : G));
    assert.same(typeof a, 'function');
    assert.same(typeof g, 'function');
    assert.same(held, G);
  }
});

QUnit.test('a constructor pattern keeps its default and computed key in invocation order', assert => {
  const events = [];
  class Box {
    // eslint-disable-next-line es/no-nonstandard-array-properties -- The residual read is deliberate.
    constructor([{ from, [(events.push('key'), 'extra')]: extra } = Array]) {
      this.value = from([7])[0];
      this.extra = extra;
      events.push('body');
    }
  }
  assert.same(new Box([void 0]).value, 7);
  assert.same(new Box([{ from: () => [9], extra: 11 }]).extra, 11);
  assert.same(new Box([{ from: () => [9] }]).value, 9);
  assert.deepEqual(events, ['key', 'body', 'key', 'body', 'key', 'body']);
});

QUnit.test('an opted-out parameter leaf can share a name with a body var', assert => {
  function read({
    at,
    // core-js-disable-next-line -- keep this slot native
    x,
  }) {
    if (at) {
      // eslint-disable-next-line no-redeclare -- A var can redeclare a parameter, but not a body let.
      var x = 1;
    }
    return [at.call([7], 0), x];
  }
  assert.deepEqual(read([3]), [7, 1]);
});

QUnit.test('loop assignments resolve the receiver and key before entering the body', assert => {
  const box = {};
  const key = 'read';
  for ({ at: box[key] } of [[3]]) {
    const box = {};
    const key = 'other';
    assert.same(box[key], undefined);
  }
  assert.same(box.read.call([7], 0), 7);
});

QUnit.test('computed pattern keys keep their outer binding across a body declaration', assert => {
  const key = 'at';
  try {
    throw [3];
  } catch ({ [key]: read }) {
    // Babel alone misbinds the computed key with a body const before the post pass.
    function key() {
      return 'caught';
    }
    assert.same(key(), 'caught');
    assert.same(read.call([7], 0), 7);
  }
  for (const { row: { [key]: read } } of [{ row: [3] }]) {
    const key = 'loop';
    assert.same(key, 'loop');
    assert.same(read.call([9], 0), 9);
  }
});
