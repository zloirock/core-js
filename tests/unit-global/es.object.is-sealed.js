import { FREEZING, NATIVE } from '../helpers/constants.js';

QUnit.test('Object.isSealed', assert => {
  const { defineProperty, freeze, getOwnPropertyDescriptor, isSealed, preventExtensions, seal } = Object;
  assert.isFunction(isSealed);
  assert.arity(isSealed, 1);
  assert.name(isSealed, 'isSealed');
  assert.looksNative(isSealed);
  assert.nonEnumerable(Object, 'isSealed');
  const primitives = [42, 'string', false, null, undefined];
  for (const value of primitives) {
    assert.returns(() => isSealed(value), true, `returns true on ${ value }`);
  }
  assert.false(isSealed({}));
  if (NATIVE) assert.true(isSealed(seal({})));
  if (FREEZING) {
    // V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
    const sym = Symbol('isSealed');
    const nonExtensibleSymbol = {};
    nonExtensibleSymbol[sym] = 1;
    assert.false(isSealed(preventExtensions(nonExtensibleSymbol)), 'non-extensible object with configurable symbol property');
    const configurableAccessor = defineProperty({}, sym, {
      get() {
        return 1;
      },
      configurable: true,
    });
    assert.false(isSealed(preventExtensions(configurableAccessor)), 'non-extensible object with configurable symbol accessor');
    const fixedSymbol = defineProperty({}, sym, { value: 1, writable: true, enumerable: true, configurable: false });
    assert.true(isSealed(preventExtensions(fixedSymbol)), 'non-extensible object with non-configurable symbol property');
    const hiddenFixedSymbol = defineProperty({}, sym, { value: 1, writable: true, configurable: false });
    assert.true(isSealed(preventExtensions(hiddenFixedSymbol)), 'non-extensible object with non-enumerable non-configurable symbol');
    const sealedSymbol = {};
    sealedSymbol[sym] = 1;
    seal(sealedSymbol);
    if (!getOwnPropertyDescriptor(sealedSymbol, sym).configurable) {
      assert.true(isSealed(sealedSymbol), 'sealed object with symbol property');
    }
    const frozenSymbol = {};
    frozenSymbol[sym] = 1;
    assert.true(isSealed(freeze(frozenSymbol)), 'frozen object with symbol property');
    const mixed = defineProperty({}, 'a', { value: 1, writable: true, configurable: false });
    mixed[sym] = 1;
    assert.false(isSealed(preventExtensions(mixed)), 'sealed string property with configurable symbol property');
  }
});
