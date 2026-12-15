import { DESCRIPTORS } from '../helpers/constants.js';

QUnit.test('RegExp#test', assert => {
  const { test } = RegExp.prototype;
  assert.isFunction(test);
  assert.arity(test, 1);
  assert.name(test, 'test');
  assert.looksNative(test);
  assert.nonEnumerable(RegExp.prototype, 'test');
  assert.throws(() => test.call({ exec: null }, 'abc'), TypeError);
});

QUnit.test('RegExp#test delegates to exec', assert => {
  const exec = function (...args) {
    execCalled = true;
    return /./.exec.apply(this, args);
  };

  let execCalled = false;
  let re = /[ac]/;
  re.exec = exec;
  assert.true(re.test('abc'), '#1');
  assert.true(execCalled, '#2');

  re = /a/;
  // Not a function, should be ignored
  re.exec = 3;
  assert.true(re.test('abc'), '#3');

  re = /a/;
  // Does not return an object, should throw
  re.exec = () => 3;
  assert.throws(() => re.test('abc'), '#4');

  if (DESCRIPTORS) {
    const sticky = RegExp('a$', 'y');
    sticky.exec = null;
    assert.false(sticky.test('ba'), 'sticky match must start at lastIndex');
    sticky.lastIndex = 1;
    assert.true(sticky.test('ba'), 'sticky match at lastIndex');

    const dotAll = RegExp('.', 's');
    dotAll.exec = null;
    assert.true(dotAll.test('\n'), 'dotAll with a non-callable exec');
  }
});
