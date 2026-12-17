QUnit.test('Function#demethodize', assert => {
  const { demethodize } = Function.prototype;
  assert.isFunction(demethodize);
  assert.arity(demethodize, 0);
  assert.name(demethodize, 'demethodize');
  assert.looksNative(demethodize);
  assert.nonEnumerable(Function.prototype, 'demethodize');
  assert.same(function () { return 42; }.demethodize()(), 42);
  assert.deepEqual(Array.prototype.slice.demethodize()([1, 2, 3], 1), [2, 3]);
  // Rhino 1.8 interpreter bug: `bind.bind(call, call)` lost locals after an uncurried native call followed by a JS call
  const stringSlice = String.prototype.slice.demethodize();
  function identity(it) { return it; }
  function preserveLocals() {
    const sliced = stringSlice('abc', 1);
    const marker = 42;
    identity(0);
    return [sliced, marker];
  }
  assert.deepEqual(preserveLocals(), ['bc', 42], 'preserves caller locals across subsequent calls');
});
