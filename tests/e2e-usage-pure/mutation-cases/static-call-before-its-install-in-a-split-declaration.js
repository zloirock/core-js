import { restoreProperty } from '../../helpers/restore-property.cjs';

// a static is called and then installed in one function, and the call sits in a declaration a
// rewritten static pattern splits: the call still answers from before the install
QUnit.test('mutated-statics: a static call before its install, in a declaration a rewritten pattern splits', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Number, 'isSafeInteger');
  function install(shim, value) {
    const { parse } = JSON,
          before = Number.isSafeInteger(value);
    Number.isSafeInteger = shim;
    return [parse('[1]'), before, Number.isSafeInteger(value)];
  }
  try {
    assert.deepEqual(install(() => 'SHIM', 7), [[1], true, 'SHIM']);
  } finally {
    restoreProperty(Number, 'isSafeInteger', descriptor);
  }
});
