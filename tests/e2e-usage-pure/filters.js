// Tests for polyfills with filters: arg-is-object, min-args
import { withTemporaryProperty } from '../helpers/restore-property.cjs';

// filter: arg-is-object - polyfill needed for non-object args (ES2015 coercion)
QUnit.test('filter/arg-is-object: Object.keys with string arg', assert => {
  // string argument - polyfill coerces to object
  assert.deepEqual(Object.keys('abc'), ['0', '1', '2']);
});

QUnit.test('filter/arg-is-object: Object.freeze', assert => {
  // primitive argument triggers the polyfill (IE11 native Object.freeze(1) throws TypeError)
  assert.same(Object.freeze(1), 1);
  const obj = Object.freeze({ a: 1 });
  assert.throws(() => { obj.a = 2; }, TypeError);
});

QUnit.test('filter/arg-is-object: Object.getPrototypeOf', assert => {
  assert.same(Object.getPrototypeOf(1), Number.prototype);
});

// filter: min-args - polyfill only when called with enough arguments
QUnit.test('filter/min-args: JSON.parse with reviver', assert => {
  const rawParse = Object.getOwnPropertyDescriptor(JSON, 'parse').value;
  const sources = {};
  let rootHasSource;
  const result = withTemporaryProperty(JSON, 'parse', (text, reviver) => rawParse(text, reviver && function (key, value) {
    return reviver.call(this, key, value);
  }), () => JSON.parse('{"a":1.0,"b":2}', (key, value, context) => {
    if (key) sources[key] = context?.source;
    else rootHasSource = Boolean(context) && 'source' in context;
    return typeof value === 'number' ? value * 2 : value;
  }));
  assert.same(result.a, 2);
  assert.same(result.b, 4);
  assert.deepEqual(sources, { a: '1.0', b: '2' });
  assert.false(rootHasSource);
});

// filter: min-args on instance - Number#toFixed with arg
QUnit.test('filter/min-args: Number#toFixed(n)', assert => {
  assert.same(1.005.toFixed(2), '1.00');
});

// filter not triggered - skips polyfill when args don't match
QUnit.test('filter: Object.keys with object arg (no polyfill needed)', assert => {
  assert.deepEqual(Object.keys({ x: 1, y: 2 }), ['x', 'y']);
});
