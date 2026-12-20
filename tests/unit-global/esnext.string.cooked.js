QUnit.test('String.cooked', assert => {
  const { cooked } = String;
  assert.isFunction(cooked);
  assert.arity(cooked, 1);
  assert.name(cooked, 'cooked');
  assert.looksNative(cooked);
  assert.nonEnumerable(String, 'cooked');
  assert.same(cooked(['Hi\\n', '!'], 'Bob'), 'Hi\\nBob!', 'template is an array');
  assert.same(cooked('test', 0, 1, 2), 't0e1s2t', 'template is a string');
  assert.same(cooked('test', 0), 't0est', 'lacks substituting');
  assert.same(cooked([]), '', 'empty template');
  assert.same(cooked([null, 'b'], 'a'), 'nullab', 'null segment');

  if (typeof Symbol == 'function' && !Symbol.sham) {
    const symbol = Symbol('cooked test');
    assert.throws(() => cooked([symbol]), TypeError, 'throws on symbol #1');
    assert.throws(() => cooked('test', symbol), TypeError, 'throws on symbol #2');

    const tag = Symbol.toStringTag;
    if (typeof tag == 'symbol' && !(tag in String.prototype)) {
      let reads = 0;
      let result;
      // eslint-disable-next-line no-extend-native -- required for testing
      Object.defineProperty(String.prototype, tag, { configurable: true, get() { reads++; } });
      try {
        result = cooked(['a', 'c'], 'b');
      } finally {
        delete String.prototype[tag];
      }
      assert.same(result, 'abc');
      assert.same(reads, 0, 'does not read @@toStringTag on primitive strings');
    }
  } else if (typeof Symbol == 'function') {
    const key = String(Symbol.iterator);
    assert.same(cooked([key]), key, 'a string matching a well-known symbol key is still a string');
  }

  assert.throws(() => cooked([undefined]), TypeError);
  assert.throws(() => cooked(null), TypeError);
});
