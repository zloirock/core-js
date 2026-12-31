import { GLOBAL, RHINO_BOXES_PRIMITIVE_RECEIVER } from '../helpers/constants.js';
import { createIterable, createIterator } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';
import Symbol from '@core-js/pure/es/symbol';
import assign from '@core-js/pure/es/object/assign';
import create from '@core-js/pure/es/object/create';
import defineProperty from '@core-js/pure/es/object/define-property';
import getOwnPropertyDescriptor from '@core-js/pure/es/object/get-own-property-descriptor';

const FIREFOX_VERSION = +(/Firefox\/(\d+)/.exec(GLOBAL.navigator?.userAgent)?.[1] || 0);
// Firefox 45- passes a wrapper as `this` to accessors of the prototypes of primitives; fixed in Firefox 46.
// https://bugzilla.mozilla.org/show_bug.cgi?id=603201
const BOXED_ACCESSOR_RECEIVER = FIREFOX_VERSION > 0 && FIREFOX_VERSION < 46;

QUnit.test('Iterator.from', assert => {
  const { from } = Iterator;

  assert.isFunction(from);
  assert.arity(from, 1);
  assert.name(from, 'from');

  assert.true(Iterator.from(createIterator([1, 2, 3])) instanceof Iterator, 'proxy, iterator');

  assert.true(Iterator.from(createIterable([1, 2, 3])) instanceof Iterator, 'proxy, iterable');

  assert.arrayEqual(Iterator.from(createIterable([1, 2, 3])).toArray(), [1, 2, 3], 'just a proxy');

  const heir = create(Iterator.prototype);
  assert.same(from(heir), heir, 'returns heirs of `Iterator.prototype` as is');

  if (!Symbol.sham) {
    assert.arrayEqual(from(createIterator([1], { '@@iterator': 42 })).toArray(), [1], 'ignores the string `@@iterator` key');
  } else {
    assert.arrayEqual(from({ '@@iterator': () => createIterator([1]) }).toArray(), [1], 'uses the string `@@iterator` key');
    assert.throws(() => from({ '@@iterator': 42 }), TypeError);
  }

  assert.throws(() => from(undefined), TypeError);
  assert.throws(() => from(null), TypeError);
  assert.throws(() => from(1), TypeError, 'non-string primitive');
  assert.throws(() => from({ [Symbol.iterator]: () => 1 }), TypeError, 'non-object iterator');
  assert.throws(() => from({}).next(), TypeError);
  assert.throws(() => from(assign(create(Iterator.prototype), { next: 42 })).next(), TypeError);

  // Should not throw when an underlying iterator's `return` method is null
  // https://bugs.webkit.org/show_bug.cgi?id=288714
  const iterator = createIterator([], { return: null });
  const result = from(iterator).return('ignored');
  assert.true(result.done, 'iterator with null return #1');
  assert.strictEqual(result.value, undefined, 'iterator with null return #2');

  // Should not create observable `String` wrapper objects
  // https://github.com/tc39/test262/blob/main/test/built-ins/Iterator/from/iterable-primitives.js
  const descriptor = getOwnPropertyDescriptor(String.prototype, Symbol.iterator);
  if (descriptor) {
    let observedType;
    defineProperty(String.prototype, Symbol.iterator, {
      configurable: true,
      get() {
        observedType = typeof this;
        return descriptor.value;
      },
    });
    from('');
    if (!BOXED_ACCESSOR_RECEIVER) assert.same(observedType, RHINO_BOXES_PRIMITIVE_RECEIVER ? 'object' : 'string', 'string primitive receiver');
    from(Object(''));
    assert.same(observedType, 'object', 'String object receiver');
    defineProperty(String.prototype, Symbol.iterator, descriptor);
  }
});
