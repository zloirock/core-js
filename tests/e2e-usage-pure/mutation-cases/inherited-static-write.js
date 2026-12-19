import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('an inherited predicate observes a write to its defining constructor', assert => {
  const original = Object.getOwnPropertyDescriptor(Error, 'isError');
  const inherits = Object.prototype.isPrototypeOf.call(Error, RangeError);
  try {
    assert.same(RangeError.isError(0), false);
    Error.isError = function () { return this; };
    assert.same(Error.isError(), Error);
    if (inherits) assert.same(RangeError.isError(1), RangeError);
  } finally {
    restoreProperty(Error, 'isError', original);
  }
});
