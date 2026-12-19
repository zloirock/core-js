import { DENO_SEALED_ERROR_STACK_BUG, FREEZES_FUNCTION_PROTOTYPE, NATIVE } from '../helpers/constants.js';
import { includes } from '../helpers/helpers.js';

QUnit.test('Object.isFrozen', assert => {
  const { defineProperty, freeze, getOwnPropertyDescriptor, getOwnPropertyNames, isFrozen, preventExtensions, seal } = Object;
  assert.isFunction(isFrozen);
  assert.arity(isFrozen, 1);
  assert.name(isFrozen, 'isFrozen');
  assert.looksNative(isFrozen);
  assert.nonEnumerable(Object, 'isFrozen');
  const primitives = [42, 'string', false, null, undefined];
  for (const value of primitives) {
    assert.returns(() => isFrozen(value), true, `returns true on ${ value }`);
  }
  assert.false(isFrozen({}));
  const object = defineProperty({}, 'length', { value: 1, configurable: true });
  assert.false(isFrozen(preventExtensions(object)), 'object with configurable length');
  if (NATIVE) assert.true(isFrozen(freeze({})));
  // V8 6.1 - 15.3 skips `writable` of internal properties
  // Safari 5.1 `Object.freeze([])` leaves `length` writable
  assert.false(isFrozen(seal([])), 'sealed array');
  assert.false(isFrozen(preventExtensions([])), 'non-extensible array');
  assert.true(isFrozen(freeze([])), 'frozen array');
  // an arrow function has no `prototype`
  function fn() { /* empty */ }
  if (FREEZES_FUNCTION_PROTOTYPE) assert.false(isFrozen(seal(fn)), 'sealed function');
  assert.true(isFrozen(freeze(fn)), 'frozen function');
  const args = function () {
    // eslint-disable-next-line prefer-rest-params -- required for testing
    return arguments;
  }();
  defineProperty(args, 'length', { writable: false });
  // before reading descriptors: in V8 6.x, the read turns an internal property into an ordinary one
  const argsFrozen = isFrozen(seal(args));
  if (getOwnPropertyDescriptor(args, Symbol.iterator)?.writable) assert.false(argsFrozen, 'sealed arguments');
  const error = seal(new Error());
  const errorFrozen = isFrozen(error);
  // old Firefox can't read a lazy `stack` of a sealed error
  if (!DENO_SEALED_ERROR_STACK_BUG
    && includes(getOwnPropertyNames(error), 'stack')
    && getOwnPropertyDescriptor(error, 'stack').writable) {
    assert.false(errorFrozen, 'sealed error');
  }
  const materializedError = new Error();
  if (includes(getOwnPropertyNames(materializedError), 'stack')) {
    const readStack = materializedError.stack;
    seal(materializedError);
    if (readStack !== undefined && getOwnPropertyDescriptor(materializedError, 'stack').writable) {
      assert.false(isFrozen(materializedError), 'sealed error with materialized stack');
    }
  }
  // IE11 reports a non-extensible object that was a key of a `WeakMap` as not frozen
  const fixedKey = defineProperty({}, 'a', { value: 1 });
  const configurableKey = { a: 1 };
  const weakMap = new WeakMap();
  weakMap.set(fixedKey, 1);
  weakMap.set(configurableKey, 1);
  assert.true(isFrozen(preventExtensions(fixedKey)), 'non-extensible key of a WeakMap');
  assert.false(isFrozen(preventExtensions(configurableKey)), 'non-extensible key of a WeakMap with configurable property');
  assert.true(weakMap.has(fixedKey), 'the key stays in the WeakMap');
  // V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
  const sym = Symbol('isFrozen');
  const sealedSymbol = {};
  sealedSymbol[sym] = 1;
  assert.false(isFrozen(seal(sealedSymbol)), 'sealed object with writable symbol property');
  const nonExtensibleSymbol = {};
  nonExtensibleSymbol[sym] = 1;
  assert.false(isFrozen(preventExtensions(nonExtensibleSymbol)), 'non-extensible object with configurable symbol property');
  const configurableAccessor = defineProperty({}, sym, {
    get() {
      return 1;
    },
    configurable: true,
  });
  assert.false(isFrozen(preventExtensions(configurableAccessor)), 'non-extensible object with configurable symbol accessor');
  if (typeof sym == 'symbol') {
    const fixedAccessor = defineProperty({}, sym, {
      get() {
        return 1;
      },
      configurable: false,
    });
    assert.true(isFrozen(preventExtensions(fixedAccessor)), 'non-extensible object with non-configurable symbol accessor');
  }
  const frozenSymbol = {};
  frozenSymbol[sym] = 1;
  assert.true(isFrozen(freeze(frozenSymbol)), 'frozen object with symbol property');
  const hiddenFrozenSymbol = defineProperty({}, sym, { value: 1 });
  assert.true(isFrozen(preventExtensions(hiddenFrozenSymbol)), 'non-extensible object with non-enumerable frozen symbol');
  const mixed = defineProperty({}, 'a', { value: 1, writable: false, configurable: false });
  mixed[sym] = 1;
  assert.false(isFrozen(seal(mixed)), 'frozen string property with writable symbol property');
});
