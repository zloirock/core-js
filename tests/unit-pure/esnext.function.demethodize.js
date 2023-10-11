import demethodize from '@core-js/pure/full/function/demethodize';

QUnit.test('Function#demethodize', assert => {
  assert.isFunction(demethodize);
  // eslint-disable-next-line prefer-arrow-callback -- required for testing
  assert.same(demethodize(function () { return 42; })(), 42);
  assert.deepEqual(demethodize(Array.prototype.slice)([1, 2, 3], 1), [2, 3]);
  // Rhino 1.8 interpreter bug: `bind.bind(call, call)` lost locals after an uncurried native call followed by a JS call
  const stringSlice = demethodize(String.prototype.slice);
  function identity(it) { return it; }
  function preserveLocals() {
    const sliced = stringSlice('abc', 1);
    const marker = 42;
    identity(0);
    return [sliced, marker];
  }
  assert.deepEqual(preserveLocals(), ['bc', 42], 'preserves caller locals across subsequent calls');
});
