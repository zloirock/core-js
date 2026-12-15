// Unknown parameter keys decline the mirror instead of overwriting an earlier read.
const expectedAt = typeof E2E_POST_LOWERED === 'undefined'
  ? Object.getOwnPropertyDescriptor(Array.prototype, 'at')?.value : Array.prototype.at;

QUnit.test('destructuring: a dynamic parameter key keeps the receiver native', assert => {
  function read(key, supplied) {
    return (function ({ at, [key]: alias } = [7]) {
      return [at, alias];
    })(supplied);
  }
  assert.same(read('at')[0], expectedAt);
  if (expectedAt) assert.same(read('at')[0].call([7], 0), 7);
  assert.same(read('length')[0], expectedAt);
  assert.same(read('length')[1], 1);
  assert.deepEqual(read('at', { at: 42 }), [42, 42]);
});

QUnit.test('destructuring: collision-safe mirrors preserve getter order', assert => {
  function read(key) {
    const log = [];
    const source = [];
    function method() { return 3; }
    Object.defineProperties(source, {
      at: {
        get() {
          log.push('at');
          return method;
        },
      },
      x: {
        get() {
          log.push('x');
          return 7;
        },
      },
    });
    const result = (function ({ at, [key]: alias } = source) {
      return [at, alias];
    })();
    return [result[0](), typeof result[1], log];
  }
  assert.deepEqual(read('x'), [3, 'number', ['at', 'x']]);
  assert.deepEqual(read('at'), [3, 'function', ['at', 'at']]);
});

QUnit.test('destructuring: mirror passthrough preserves an own proto key', assert => {
  // Primitive value detects a broken `{ __proto__: 17 }` literal (spec ignores non-object __proto__ setters).
  const withOwnProto = Object.defineProperty([7], '__proto__', { value: 17, enumerable: true, configurable: true });
  // eslint-disable-next-line no-proto -- test an own __proto__ data property
  const [{ at: mirroredAt, __proto__: mirroredOwn } = withOwnProto] = [];
  assert.same(mirroredAt.call([7], 0), 7);
  assert.same(mirroredOwn, 17);
  // eslint-disable-next-line no-proto -- test the inherited __proto__ accessor
  const [{ at: inheritedAt, __proto__: mirroredInherited } = [7]] = [];
  assert.same(inheritedAt.call([7], 0), 7);
  assert.same(mirroredInherited, Array.prototype);
  function readOwn(key) {
    return (function ({ at, [key]: proto } = withOwnProto) {
      return [typeof at, proto];
    })();
  }
  function readInherited(key) {
    return (function ({ at, [key]: proto } = [7]) {
      return [typeof at, proto];
    })();
  }
  const ownResult = readOwn('__proto__');
  assert.same(ownResult[0], typeof expectedAt);
  assert.same(ownResult[1], 17);
  const inheritedResult = readInherited('__proto__');
  assert.same(inheritedResult[0], typeof expectedAt);
  assert.same(inheritedResult[1], Array.prototype);
});
