import { RHINO } from '../helpers/constants.js';

QUnit.test('String#link', assert => {
  const { link } = String.prototype;
  assert.isFunction(link);
  // Rhino through 1.9.3 reports 0 for this native method.
  if (!RHINO) assert.arity(link, 1);
  assert.name(link, 'link');
  assert.looksNative(link);
  assert.nonEnumerable(String.prototype, 'link');
  assert.same('a'.link('b'), '<a href="b">a</a>', 'lower case');
  assert.same('a'.link('""'), '<a href="&quot;&quot;">a</a>', 'escape quotes');

  if (typeof Symbol == 'function' && !Symbol.sham) {
    const symbol = Symbol('link test');
    assert.throws(() => link.call(symbol, 'b'), 'throws on symbol context');
    assert.throws(() => link.call('a', symbol), 'throws on symbol argument');
  }
});
