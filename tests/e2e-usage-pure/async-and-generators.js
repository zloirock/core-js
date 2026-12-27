// Polyfills in async functions and generators

/* eslint-disable es/no-async-functions -- safe */

QUnit.test('async: Promise.all in async function', assert => {
  return (async () => {
    const results = await Promise.all([
      Promise.resolve(1),
      Promise.resolve(2),
      Promise.resolve(3),
    ]);
    assert.deepEqual(results, [1, 2, 3]);
  })();
});

QUnit.test('async: Array.from in async function', assert => {
  return (async () => {
    const arr = Array.from([1, 2, 3]);
    assert.deepEqual(arr.filter(x => x > 1), [2, 3]);
  })();
});

QUnit.test('async: await + chained polyfills', assert => {
  return (async () => {
    const data = await Promise.resolve([3, 1, 2]);
    assert.deepEqual(data.toSorted(), [1, 2, 3]);
    assert.same(data.at(-1), 2);
  })();
});

QUnit.test('generator: yield polyfilled values', assert => {
  function * gen() {
    yield Array.from([1, 2]);
    yield Object.keys({ a: 1 });
  }
  const it = gen();
  assert.deepEqual(it.next().value, [1, 2]);
  assert.deepEqual(it.next().value, ['a']);
  assert.true(it.next().done);
});

QUnit.test('generator: polyfill on yielded result', assert => {
  function * range(n) {
    for (let i = 0; i < n; i++) yield i;
  }
  assert.deepEqual(Array.from(range(3)), [0, 1, 2]);
});

QUnit.test('generator: chained polyfills on yield', assert => {
  function * gen() {
    yield [3, 1, 2].toSorted();
    yield Object.keys({ a: 1, b: 2 }).at(-1);
  }
  const it = gen();
  assert.deepEqual(it.next().value, [1, 2, 3]);
  assert.same(it.next().value, 'b');
});

QUnit.test('async function: try / catch with polyfill in catch arm', assert => {
  return (async () => {
    try {
      await Promise.reject(new Error('oops'));
    } catch (err) {
      assert.true(err.message.includes('oops'));
      assert.same(err.message.at(0), 'o');
    }
  })();
});

QUnit.test('async: nested await with destructured polyfill alias', assert => {
  return (async () => {
    const { from } = Array;
    const inner = await Promise.resolve([3, 1, 2]);
    const sorted = from(inner).toSorted();
    assert.deepEqual(sorted, [1, 2, 3]);
  })();
});

QUnit.test('generator: optional constructor call keeps yield lowerable', assert => {
  function C(value) { this.value = value; }
  function * read(arr) { return new (arr.at?.(yield 0))(7); }
  const iterator = read([C]);
  assert.same(iterator.next().value, 0);
  const last = iterator.next(0);
  assert.same(last.value.value, 7);
  assert.true(last.done);
});

QUnit.test('async: optional constructor call keeps await lowerable', async assert => {
  function C(value) { this.value = value; }
  async function read(arr) { return new (arr.at?.(await Promise.resolve(0)))(7); }
  assert.same((await read([C])).value, 7);
});

QUnit.test('async: a call behind await can read the variable it initializes', async assert => {
  async function load({ value }) { return value; }
  async function open(ready) {
    if (ready) return ['ok'].at(-1);
    var data = await load(data);
    return data.at(0);
  }
  assert.same(await open(true), 'ok');
  await assert.rejects(open(false), TypeError);
});

// the binding is assigned while the function is suspended, between the guard and the loop
QUnit.test('await: a loop head pattern after an await that outlives the guard, beside a rewritten static pattern', assert => {
  let value = 'xy';
  async function read(ready) {
    if (typeof value !== 'string') return null;
    await ready;
    const { parse } = JSON,
          seen = (() => {
            const out = [];
            for (const { at } of [value]) out.push(at.call(value, parse('0')));
            return out;
          })();
    return seen[0];
  }
  const result = read(Promise.resolve());
  value = [[7, 8]];
  return result.then(first => assert.deepEqual(first, [7, 8]));
});
