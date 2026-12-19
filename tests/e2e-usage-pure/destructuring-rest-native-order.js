import { restoreProperty } from '../helpers/restore-property.cjs';

QUnit.test('destructuring: computed exclusions retain native order around nested rest bindings', assert => {
  const key = Symbol.iterator;
  // Babel's _objectWithoutProperties compares stringified toPropertyKey exclusions against
  // sham Symbol objects from Object.getOwnPropertySymbols on engines without native Symbol.
  const hasNativeSymbol = typeof key === 'symbol' && Object(key) !== key;
  const previous = Object.getOwnPropertyDescriptor(globalThis, key);
  const previousMath = Object.getOwnPropertyDescriptor(globalThis, 'Math');
  const previousKeep = Object.getOwnPropertyDescriptor(globalThis, 'restKeep');
  const nativeSign = Object.getOwnPropertyDescriptor(Math, 'sign');
  const events = [];
  let sign = 'old';
  let iterator;
  let rest;
  restoreProperty(globalThis, key, {
    configurable: true,
    enumerable: hasNativeSymbol,
    get() {
      events.push(sign);
      return undefined;
    },
  });
  restoreProperty(globalThis, 'Math', { value: previousMath.value, writable: previousMath.writable, enumerable: true, configurable: true });
  restoreProperty(globalThis, 'restKeep', { value: 1, writable: true, enumerable: true, configurable: true });
  try {
    [{ [Symbol.iterator]: iterator, Math: { sign }, ...rest }] = [globalThis];
    assert.deepEqual(events, ['old']);
    assert.same(iterator, undefined);
    // A post pass can polyfill the member read exposed by lowering the native pattern.
    if (typeof E2E_POST_LOWERED === 'undefined') assert.same(sign, nativeSign && nativeSign.value);
    else assert.same(sign(-3), -1);
    assert.same(Object.hasOwn(rest, 'Math'), false);
    assert.same(Object.hasOwn(rest, key), false);
    assert.same(rest.restKeep, 1);
  } finally {
    restoreProperty(globalThis, key, previous);
    restoreProperty(globalThis, 'Math', previousMath);
    restoreProperty(globalThis, 'restKeep', previousKeep);
  }
});
