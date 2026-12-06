import {
  DENO_SEALED_ERROR_STACK_BUG,
  FREEZES_ARRAY_LENGTH,
  FREEZES_FUNCTION_PROTOTYPE,
  FREEZING,
  GLOBAL,
  NATIVE,
} from '../helpers/constants.js';
import { includes } from '../helpers/helpers.js';

QUnit.test('Object.freeze', assert => {
  const { defineProperty, freeze, getOwnPropertyDescriptor, isFrozen, keys, getOwnPropertyNames, getOwnPropertySymbols, preventExtensions, seal } = Object;
  const { ownKeys } = GLOBAL.Reflect || {};
  assert.isFunction(freeze);
  assert.arity(freeze, 1);
  assert.name(freeze, 'freeze');
  assert.looksNative(freeze);
  assert.nonEnumerable(Object, 'freeze');
  const data = [42, 'foo', false, null, undefined, {}];
  for (const value of data) {
    assert.returns(() => freeze(value), value, `returns target on ${ {}.toString.call(value).slice(8, -1) }`);
  }
  if (NATIVE) assert.true(isFrozen(freeze({})));
  const results = [];
  for (const key in freeze({})) results.push(key);
  assert.arrayEqual(results, []);
  assert.arrayEqual(keys(freeze({})), []);
  assert.arrayEqual(getOwnPropertyNames(freeze({})), []);
  if (getOwnPropertySymbols) assert.arrayEqual(getOwnPropertySymbols(freeze({})), []);
  if (ownKeys) assert.arrayEqual(ownKeys(freeze({})), []);
  if (FREEZING) {
    // V8 6.1 - 15.3 freezes nothing in a sealed object whose only writable properties are internal
    if (FREEZES_ARRAY_LENGTH) {
      assert.false(getOwnPropertyDescriptor(freeze(seal([])), 'length').writable, 'sealed array');
      assert.false(getOwnPropertyDescriptor(freeze(preventExtensions([])), 'length').writable, 'non-extensible array');
    }
    // an arrow function has no `prototype`
    const fn = function () { /* empty */ };
    if (FREEZES_FUNCTION_PROTOTYPE) assert.false(getOwnPropertyDescriptor(freeze(seal(fn)), 'prototype').writable, 'sealed function');
    const args = function () {
      // eslint-disable-next-line prefer-rest-params -- required for testing
      return arguments;
    }();
    defineProperty(args, 'length', { writable: false });
    freeze(seal(args));
    const iterator = getOwnPropertyDescriptor(args, Symbol.iterator);
    if (iterator) assert.false(iterator.writable, 'sealed arguments');
    const error = freeze(seal(new Error()));
    // old Firefox can't read a lazy `stack` of a sealed error
    if (!DENO_SEALED_ERROR_STACK_BUG && includes(getOwnPropertyNames(error), 'stack')) {
      const stack = getOwnPropertyDescriptor(error, 'stack');
      if ('value' in stack) assert.false(stack.writable, 'sealed error');
    }
    const materializedError = new Error();
    if (includes(getOwnPropertyNames(materializedError), 'stack')) {
      const readStack = materializedError.stack;
      freeze(seal(materializedError));
      if (readStack !== undefined) {
        const stack = getOwnPropertyDescriptor(materializedError, 'stack');
        if ('value' in stack) assert.false(stack.writable, 'sealed error with materialized stack');
      }
    }
  }
});
