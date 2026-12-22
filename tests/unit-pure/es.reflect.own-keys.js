import { DESCRIPTORS, FIREFOX_UNORDERED_INDICES } from '../helpers/constants.js';
import { checkNoArraySpecies, includes, withNonSpreadableArrays } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import create from 'core-js-pure/es/object/create';
import defineProperty from 'core-js-pure/es/object/define-property';
import ownKeys from 'core-js-pure/es/reflect/own-keys';

QUnit.test('Reflect.ownKeys', assert => {
  const symbol = Symbol('c');
  assert.isFunction(ownKeys);
  assert.arity(ownKeys, 1);
  if ('name' in ownKeys) {
    assert.name(ownKeys, 'ownKeys');
  }
  const object = { a: 1 };
  defineProperty(object, 'b', {
    value: 2,
  });
  object[symbol] = 3;
  let keys = ownKeys(object);
  assert.same(keys.length, 3, 'ownKeys return all own keys');
  assert.true(includes(keys, 'a'), 'ownKeys return all own keys: simple');
  assert.true(includes(keys, 'b'), 'ownKeys return all own keys: hidden');
  assert.same(object[keys[2]], 3, 'ownKeys return all own keys: symbol');
  keys = ownKeys(create(object));
  assert.same(keys.length, 0, 'ownKeys return only own keys');
  assert.throws(() => ownKeys(42), TypeError, 'throws on primitive');

  const strings = { a: 1, b: 2 };
  strings[symbol] = 3;
  keys = withNonSpreadableArrays(() => ownKeys(strings));
  assert.arrayEqual(keys, ['a', 'b', symbol], 'does not depend on Array.prototype[@@isConcatSpreadable]');
  checkNoArraySpecies(assert, () => ownKeys(strings));

  const keyOrder = 'qwertyuiopasdfghjklz';
  const ordered = {};
  for (let i = 0; i < keyOrder.length; i++) ordered[keyOrder.charAt(i)] = i;
  assert.same(ownKeys(ordered).join(''), keyOrder, 'preserves key order');

  if (DESCRIPTORS) {
    const interleaved = { a: 1 };
    defineProperty(interleaved, 'hidden', { value: 2 });
    interleaved.b = 3;
    assert.deepEqual(ownKeys(interleaved), ['a', 'hidden', 'b'], 'preserves non-enumerable interleaving');

    const array = [0];
    defineProperty(array, 'extra', { value: 1, enumerable: true });
    const arrayKeys = ownKeys(array);
    assert.same(arrayKeys.length, 3, 'array ownKeys includes all keys');
    assert.true(includes(arrayKeys, '0'), 'array ownKeys includes index');
    assert.true(includes(arrayKeys, 'length'), 'array ownKeys includes length');
    assert.true(includes(arrayKeys, 'extra'), 'array ownKeys includes extra key');

    const mixed = {};
    defineProperty(mixed, '0', { value: 0 });
    defineProperty(mixed, '1', { value: 1 });
    mixed[2] = 2;
    for (let i = 0; i < keyOrder.length; i++) mixed[keyOrder.charAt(i)] = i;
    defineProperty(mixed, 'hidden', { value: 3 });
    mixed[symbol] = 4;
    const mixedKeys = ownKeys(mixed);
    assert.same(mixedKeys.slice(0, 23).join(''), `012${ keyOrder }`, 'preserves array index and enumerable key order');
    assert.same(mixedKeys[23], 'hidden', 'includes non-enumerable string key');
    assert.same(mixedKeys[24], symbol, 'includes symbol key');

    if (!FIREFOX_UNORDERED_INDICES) {
      defineProperty(ordered, '0', { value: 0 });
      ordered[2] = 2;
      defineProperty(ordered, '1', { value: 1 });
      assert.same(ownKeys(ordered).join(''), `012${ keyOrder }`, 'sorts array indices inserted after string keys');
    }

    const hiddenDict = { _: 0 };
    for (let i = 0; i < keyOrder.length; i++) defineProperty(hiddenDict, keyOrder.charAt(i), { value: i });
    delete hiddenDict._;
    assert.same(ownKeys(hiddenDict).join(''), keyOrder, 'preserves non-enumerable dictionary key order');

    const symbolDict = { _: 0 };
    const expectedSymbols = [];
    for (let i = 0; i < 20; i++) {
      const s = Symbol(`s${ i }`);
      expectedSymbols.push(s);
      symbolDict[s] = i;
    }
    delete symbolDict._;
    const actualSymbols = ownKeys(symbolDict);
    assert.same(actualSymbols.length, expectedSymbols.length, 'preserves dictionary symbol count');
    for (let i = 0; i < expectedSymbols.length; i++) {
      assert.same(actualSymbols[i], expectedSymbols[i], `preserves dictionary symbol order at ${ i }`);
    }

    const nullProto = create(null);
    nullProto.a = 1;
    defineProperty(nullProto, 'hidden', { value: 2 });
    nullProto[symbol] = 3;
    const nullProtoKeys = ownKeys(nullProto);
    assert.same(nullProtoKeys.length, 3, 'null-prototype object with symbol and non-enumerable key');
    assert.same(nullProtoKeys[0], 'a', 'enumerable key on null-prototype object');
    assert.same(nullProtoKeys[1], 'hidden', 'non-enumerable key on null-prototype object');
    assert.same(nullProtoKeys[2], symbol, 'symbol key on null-prototype object');

    const nullProtoHidden = create(null);
    defineProperty(nullProtoHidden, 'hidden', { value: 1 });
    nullProtoHidden[symbol] = 2;
    const nullProtoHiddenKeys = ownKeys(nullProtoHidden);
    assert.same(nullProtoHiddenKeys.length, 2, 'null-prototype object with only non-enumerable and symbol keys');
    assert.same(nullProtoHiddenKeys[0], 'hidden', 'preserves non-enumerable key on null-prototype object');
    assert.same(nullProtoHiddenKeys[1], symbol, 'preserves symbol key on null-prototype object');
  }
});
