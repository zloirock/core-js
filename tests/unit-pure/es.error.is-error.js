import { PROTO } from '../helpers/constants.js';
import { nativeSubclass } from '../helpers/helpers.js';
import isError from 'core-js-pure/es/error/is-error';
import create from 'core-js-pure/es/object/create';
import AggregateError from 'core-js-pure/es/aggregate-error';
import SuppressedError from 'core-js-pure/actual/suppressed-error';
import DOMException from 'core-js-pure/stable/dom-exception';

QUnit.test('Error.isError', assert => {
  assert.isFunction(isError);
  assert.arity(isError, 1);
  assert.name(isError, 'isError');

  if (PROTO) {
    assert.same(AggregateError.isError, isError);
    assert.same(SuppressedError.isError, isError);
  }

  assert.true(isError(new Error('error')));
  assert.true(isError(new TypeError('error')));
  assert.true(isError(new AggregateError([1, 2, 3], 'error')));
  assert.true(isError(new SuppressedError(1, 2, 'error')));
  assert.true(isError(new DOMException('error')));
  if (nativeSubclass) {
    const SubAggregateError = nativeSubclass(AggregateError);
    const SubSuppressedError = nativeSubclass(SuppressedError);
    assert.true(new SubAggregateError([]) instanceof SubAggregateError);
    assert.true(new SubSuppressedError(1, 2) instanceof SubSuppressedError);
    const SubDOMException = nativeSubclass(DOMException);
    assert.true(isError(new SubDOMException('error')));
  }

  assert.false(isError(null));
  assert.false(isError({}));
  assert.false(isError(create(Error.prototype)));
});
