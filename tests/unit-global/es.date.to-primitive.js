import {
  GLOBAL,
  RHINO,
  RHINO_BOXES_PRIMITIVE_RECEIVER,
  RHINO_UNDEFINED_RECEIVER_BUG,
  STRICT_CALL,
} from '../helpers/constants.js';

QUnit.test('Date#@@toPrimitive', assert => {
  const toPrimitive = Date.prototype[Symbol.toPrimitive];
  assert.isFunction(toPrimitive);
  assert.arity(toPrimitive, 1);
  assert.nonEnumerable(Date.prototype, Symbol.toPrimitive);
  assert.nonWritable(Date.prototype, Symbol.toPrimitive);
  const date = new Date();
  assert.same(date[Symbol.toPrimitive]('string'), date.toString(), 'generic, hint "string"');
  assert.same(date[Symbol.toPrimitive]('number'), +date, 'generic, hint "number"');
  assert.same(date[Symbol.toPrimitive]('default'), date.toString(), 'generic, hint "default"');
  assert.same(toPrimitive.call(Object(2), 'string'), '2', 'generic, hint "string"');
  assert.same(toPrimitive.call(Object(2), 'number'), 2, 'generic, hint "number"');
  assert.same(toPrimitive.call(Object(2), 'default'), '2', 'generic, hint "default"');
  const data = [undefined, '', 'foo', { toString() { return 'string'; } }];
  for (const value of data) {
    assert.throws(() => new Date()[Symbol.toPrimitive](value), TypeError, `throws on ${ value } as a hint`);
  }

  // Rhino's native method (1.8+) rejects null and undefined even when JS functions receive objects.
  const nativeRhino = RHINO && typeof GLOBAL.Proxy == 'function';
  const receivers = RHINO_BOXES_PRIMITIVE_RECEIVER ? [] : [1, false, 'string'];
  if (nativeRhino || STRICT_CALL) receivers.push(null);
  if (nativeRhino || !RHINO_UNDEFINED_RECEIVER_BUG) receivers.push(undefined);
  for (const value of receivers) {
    assert.throws(() => toPrimitive.call(value, 'string'), TypeError, `throws on ${ value } as \`this\``);
  }
});
