import { RHINO } from '../helpers/constants.js';

QUnit.test('String#fontsize', assert => {
  const { fontsize } = String.prototype;
  assert.isFunction(fontsize);
  // Rhino through 1.9.3 reports 0 for this native method.
  if (!RHINO) assert.arity(fontsize, 1);
  assert.name(fontsize, 'fontsize');
  assert.looksNative(fontsize);
  assert.nonEnumerable(String.prototype, 'fontsize');
  assert.same('a'.fontsize('b'), '<font size="b">a</font>', 'lower case');
  assert.same('a'.fontsize('""'), '<font size="&quot;&quot;">a</font>', 'escape quotes');

  if (typeof Symbol == 'function' && !Symbol.sham) {
    const symbol = Symbol('fontsize test');
    assert.throws(() => fontsize.call(symbol, 'b'), 'throws on symbol context');
    assert.throws(() => fontsize.call('a', symbol), 'throws on symbol argument');
  }
});
