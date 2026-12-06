import { FREEZING } from '../helpers/constants.js';
import { includes } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import defineProperty from 'core-js-pure/es/object/define-property';
import freeze from 'core-js-pure/es/object/freeze';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import getOwnPropertyNames from 'core-js-pure/es/object/get-own-property-names';
import isFrozen from 'core-js-pure/es/object/is-frozen';
import preventExtensions from 'core-js-pure/es/object/prevent-extensions';
import seal from 'core-js-pure/es/object/seal';

QUnit.test('Object.isFrozen', assert => {
  assert.isFunction(isFrozen);
  assert.arity(isFrozen, 1);
  assert.name(isFrozen, 'isFrozen');
  const primitives = [42, 'string', false, null, undefined];
  for (const value of primitives) {
    assert.returns(() => isFrozen(value), true, `returns true on ${ value }`);
  }
  assert.false(isFrozen({}));
  if (FREEZING) {
    // V8 6.1 - 15.3 skips `writable` of internal properties
    assert.false(isFrozen(seal([])), 'sealed array');
    assert.false(isFrozen(preventExtensions([])), 'non-extensible array');
    assert.true(isFrozen(freeze([])), 'frozen array');
    // an arrow function has no `prototype`
    const fn = function () { /* empty */ };
    assert.false(isFrozen(seal(fn)), 'sealed function');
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
    if (includes(getOwnPropertyNames(error), 'stack') && getOwnPropertyDescriptor(error, 'stack').writable) {
      assert.false(errorFrozen, 'sealed error');
    }
  }
});
