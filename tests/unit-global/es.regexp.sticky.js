import { DESCRIPTORS } from '../helpers/constants.js';

if (DESCRIPTORS) {
  QUnit.test('RegExp#sticky', assert => {
    const re = new RegExp('a', 'y');
    assert.true(re.sticky, '.sticky is true');
    assert.same(re.flags, 'y', '.flags contains y');
    assert.false(/a/.sticky);
    // eslint-disable-next-line regexp/no-empty-group -- required for testing
    const empty = new RegExp('(?:)', 'y');
    empty.lastIndex = 5;
    assert.same(empty.exec('a'), null, 'lastIndex past the end');
    assert.same(empty.lastIndex, 0, 'lastIndex past the end is reset');

    const stickyGetter = Object.getOwnPropertyDescriptor(RegExp.prototype, 'sticky').get;
    if (typeof stickyGetter == 'function') {
      // Old firefox versions set a non-configurable non-writable .sticky property
      // It works correctly, but it isn't a getter and it can't be polyfilled.
      // We need to skip these tests.

      assert.throws(() => {
        stickyGetter.call({});
      }, undefined, '.sticky getter can only be called on RegExp instances');
      try {
        stickyGetter.call(/a/);
        assert.required('.sticky getter works on literals');
      } catch {
        assert.avoid('.sticky getter works on literals');
      }
      try {
        stickyGetter.call(new RegExp('a'));
        assert.required('.sticky getter works on instances');
      } catch {
        assert.avoid('.sticky getter works on instances');
      }

      assert.true(Object.hasOwn(RegExp.prototype, 'sticky'), 'prototype has .sticky property');
      // relaxed for early implementations
      // assert.same(RegExp.prototype.sticky, undefined, '.sticky is undefined on prototype');
    }
  });
}
