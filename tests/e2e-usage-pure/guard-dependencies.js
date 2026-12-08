// Guard dependencies - Object.create/defineProperty have `guard: 'symbol/constructor'`
// This means they're injected even when not directly needed, if Symbol polyfill is required

QUnit.test('guard: Object.create', assert => {
  const sym = Symbol('create');
  const obj = Object.create(null, {
    [sym]: { value: 7, enumerable: true },
  });
  assert.same(Object.getPrototypeOf(obj), null);
  assert.same(obj[sym], 7);
  obj.x = 1;
  assert.same(obj.x, 1);
  assert.deepEqual(Object.keys(obj), ['x']);
});

QUnit.test('guard: Object.defineProperty', assert => {
  const sym = Symbol('define');
  const obj = {};
  Object.defineProperty(obj, 'x', { value: 42, enumerable: true });
  const symObj = {};
  Object.defineProperty(symObj, sym, { value: 9, enumerable: true });
  assert.same(obj.x, 42);
  assert.same(symObj[sym], 9);
  assert.deepEqual(Object.keys(obj), ['x']);
  assert.deepEqual(Object.keys(symObj), []);
});

QUnit.test('guard: Object.defineProperties', assert => {
  const sym = Symbol('defines');
  const obj = Object.defineProperties({}, {
    a: { value: 1, enumerable: true },
    b: { value: 2, enumerable: true },
    [sym]: { value: 3, enumerable: true },
  });
  assert.same(obj.a, 1);
  assert.same(obj.b, 2);
  assert.same(obj[sym], 3);
  assert.deepEqual(Object.keys(obj), ['a', 'b']);
});

QUnit.test('guard: Object.getOwnPropertyDescriptor', assert => {
  const sym = Symbol('desc');
  const obj = { x: 1, [sym]: 2 };
  const desc = Object.getOwnPropertyDescriptor(obj, 'x');
  assert.same(desc.value, 1);
  assert.true(desc.enumerable);
  const symDesc = Object.getOwnPropertyDescriptor(obj, sym);
  assert.same(symDesc.value, 2);
  assert.true(symDesc.enumerable);
});

QUnit.test('guard: Object.getOwnPropertyNames', assert => {
  const sym = Symbol('names');
  const names = Object.getOwnPropertyNames({ a: 1, b: 2, [sym]: 3 });
  assert.true(names.includes('a'));
  assert.true(names.includes('b'));
  assert.same(names.length, 2);
});
