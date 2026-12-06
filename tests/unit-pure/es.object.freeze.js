import { DENO_SEALED_ERROR_STACK_BUG, FREEZES_ARRAY_LENGTH, FREEZES_FUNCTION_PROTOTYPE, FREEZING } from '../helpers/constants.js';
import { includes } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import defineProperty from 'core-js-pure/es/object/define-property';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import preventExtensions from 'core-js-pure/es/object/prevent-extensions';
import seal from 'core-js-pure/es/object/seal';
import ownKeys from 'core-js-pure/es/reflect/own-keys';
import keys from 'core-js-pure/es/object/keys';
import getOwnPropertyNames from 'core-js-pure/es/object/get-own-property-names';
import getOwnPropertySymbols from 'core-js-pure/es/object/get-own-property-symbols';
import freeze from 'core-js-pure/es/object/freeze';

QUnit.test('Object.freeze', assert => {
  assert.isFunction(freeze);
  assert.arity(freeze, 1);
  assert.name(freeze, 'freeze');
  const data = [42, 'foo', false, null, undefined, {}];
  for (const value of data) {
    assert.returns(() => freeze(value), value, `returns target on ${ {}.toString.call(value).slice(8, -1) }`);
  }
  const results = [];
  for (const key in freeze({})) results.push(key);
  assert.arrayEqual(results, []);
  assert.arrayEqual(keys(freeze({})), []);
  assert.arrayEqual(getOwnPropertyNames(freeze({})), []);
  assert.arrayEqual(getOwnPropertySymbols(freeze({})), []);
  assert.arrayEqual(ownKeys(freeze({})), []);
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
