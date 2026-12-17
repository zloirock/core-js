import { GLOBAL } from '../helpers/constants.js';

import Symbol from '@core-js/pure/es/symbol';
import WeakMap from '@core-js/pure/es/weak-map';
import defineProperty from '@core-js/pure/es/object/define-property';
import freeze from '@core-js/pure/es/object/freeze';
import getOwnPropertyDescriptor from '@core-js/pure/es/object/get-own-property-descriptor';
import isSealed from '@core-js/pure/es/object/is-sealed';
import preventExtensions from '@core-js/pure/es/object/prevent-extensions';
import seal from '@core-js/pure/es/object/seal';

QUnit.test('Object.isSealed', assert => {
  assert.isFunction(isSealed);
  assert.arity(isSealed, 1);
  assert.name(isSealed, 'isSealed');
  const primitives = [42, 'string', false, null, undefined];
  for (const value of primitives) {
    assert.returns(() => isSealed(value), true, `returns true on ${ value }`);
  }
  assert.false(isSealed({}));
  const object = defineProperty({}, 'length', { value: 1, configurable: true });
  assert.false(isSealed(preventExtensions(object)), 'object with configurable length');
  function fn() { /* empty */ }
  assert.true(isSealed(seal(fn)), 'sealed function');
  assert.true(isSealed(freeze(fn)), 'frozen function');
  // IE11 and ChakraCore report a non-extensible WeakMap key as not sealed
  const fixedKey = defineProperty({}, 'a', { value: 1 });
  const configurableKey = { a: 1 };
  const weakMap = new WeakMap();
  weakMap.set(fixedKey, 1);
  weakMap.set(configurableKey, 1);
  assert.true(isSealed(preventExtensions(fixedKey)), 'non-extensible key of a WeakMap');
  assert.false(isSealed(preventExtensions(configurableKey)), 'non-extensible key of a WeakMap with configurable property');
  assert.true(weakMap.has(fixedKey), 'the key stays in the WeakMap');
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
  if (typeof GLOBAL.Symbol == 'function' && GLOBAL.Symbol !== Symbol) {
    const nativeSymbol = GLOBAL.Symbol('isSealed');
    const nativeNonExtensible = {};
    nativeNonExtensible[nativeSymbol] = 1;
    assert.false(isSealed(preventExtensions(nativeNonExtensible)), 'non-extensible object with configurable native symbol property');
    const nativeFrozen = {};
    nativeFrozen[nativeSymbol] = 1;
    assert.true(isSealed(freeze(nativeFrozen)), 'frozen object with native symbol property');
  }
});
