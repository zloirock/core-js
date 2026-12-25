function read(flag, fallback) {
  let C;
  flag ? { Promise: C } = globalThis : C = fallback;
  return C.withResolvers`x`;
}

function detached(flag, fallback) {
  let C;
  flag ? { Promise: C } = globalThis : C = fallback;
  return (0, C.withResolvers)`x`;
}

QUnit.test('guarded tags: user methods keep their receiver only when attached', assert => {
  const user = { marker: 7, withResolvers() { return this.marker; } };
  assert.same(read(false, user), 7);
  assert.throws(() => detached(false, user), TypeError);
});

QUnit.test('guarded tag evaluates substitutions after its getter and before a call failure', assert => {
  const events = [];
  let C = Array;
  const user = { get of() {
    events.push('get');
    C = Array;
    return method;
  } };
  let method = null;
  function call(builtin) {
    C = builtin ? Array : user;
    return C.of`part${ events.push('sub') }`;
  }
  assert.throws(() => call(false), TypeError);
  assert.deepEqual(events, ['get', 'sub']);
  let first;
  method = function (strings) {
    assert.same(this, user);
    if (first) assert.same(strings, first);
    first = strings;
    return 7;
  };
  assert.same(call(false), 7);
  assert.same(call(false), 7);
  assert.deepEqual(events, ['get', 'sub', 'get', 'sub', 'get', 'sub']);
});

QUnit.test('an optional member used as a tag retains its receiver', assert => {
  const list = [];
  list.at = function () { return this === list; };
  assert.true((list?.at)`hello`);
});

QUnit.test('guarded static calls capture receiver before getter rebinds the variable', assert => {
  const replacement = { mark: 'rep', score: 40 };

  function callValues(useBuiltin) {
    let api = {
      mark: 'orig',
      get values() {
        api = replacement;
        return function () { return this.mark; };
      },
    };
    if (useBuiltin) api = Object;
    return api.values({ a: 1 });
  }
  assert.same(callValues(false), 'orig');
  assert.deepEqual(callValues(true), [1]);

  function callFrom(useBuiltin) {
    let C = {
      mark: 'orig',
      get from() {
        C = replacement;
        return function () { return this.mark; };
      },
    };
    if (useBuiltin) C = Array;
    return C.from([1]);
  }
  assert.same(callFrom(false), 'orig');
  assert.deepEqual(callFrom(true), [1]);

  let P;
  const assign = () => { ({ Promise: P } = globalThis); };
  const original = {
    get try() {
      assign();
      return function (callback) {
        callback();
        return this;
      };
    },
  };
  P = original;
  assert.same(P.try(() => Math.abs(-1)), original);

  function callGroupBy(useBuiltin) {
    let C = {
      score: 80,
      get groupBy() {
        C = replacement;
        return function (x) { return this.score + x; };
      },
    };
    if (useBuiltin) C = Map;
    return useBuiltin ? C.groupBy([1], x => x).get(1) : C.groupBy(1);
  }
  assert.same(callGroupBy(false), 81);
  assert.deepEqual(callGroupBy(true), [1]);
});

QUnit.test('a tag with a receiver bound on the spot calls the bound function', assert => {
  function css(parts, size) {
    this.style = parts[0];
    return parts.at(-1) + size;
  }
  const box = {};
  const list = Array;
  assert.same(css.bind(box)`red${ 1 }px`, 'px1');
  assert.same(box.style.at(0), 'r');
  assert.deepEqual(Array.from.bind(list)`ab`, ['ab']);
});
