QUnit.test('optional chain: a method getter cannot replace the captured call receiver', assert => {
  let arr = [['outer']];
  const after = [['inner']];
  const events = [];
  Object.defineProperty(arr, 'at', {
    get() {
      events.push('get');
      arr = after;
      return function () {
        events.push(this[0][0]);
        return this[0];
      };
    },
  });
  let hits = 0;
  const result = arr?.at?.(0)?.[hits++, 'includes']('outer');
  assert.same(result, true);
  assert.same(hits, 1);
  assert.same(arr, after);
  assert.deepEqual(events, ['get', 'outer']);
});

QUnit.test('optional chain: readonly getter and quiet data receivers retain this', assert => {
  const arr = [['outer']];
  let reads = 0;
  Object.defineProperty(arr, 'at', {
    get() {
      reads++;
      return function () { return this[0]; };
    },
  });
  assert.same(arr?.at?.(0)?.includes('outer'), true);
  assert.same(reads, 1);

  const quiet = [['quiet']];
  assert.same(quiet?.at?.(0)?.includes('quiet'), true);
});

QUnit.test('optional call: a method getter keeps the original receiver without a receiver guard', assert => {
  let arr = [['outer']];
  const after = [['inner']];
  let reads = 0;
  Object.defineProperty(arr, 'at', {
    get() {
      reads++;
      arr = after;
      return function () { return this[0]; };
    },
  });
  let hits = 0;
  const result = arr.at?.(0)?.[hits++, 'includes']('outer');
  assert.same(result, true);
  assert.same(reads, 1);
  assert.same(hits, 1);
  assert.same(arr, after);
});

QUnit.test('optional call: quoted method getters retain the original receiver', assert => {
  let arr = [['outer']];
  const after = [['inner']];
  Object.defineProperty(arr, 'at', {
    get() {
      arr = after;
      return function () { return this[0]; };
    },
  });
  // eslint-disable-next-line dot-notation -- exercise a quiet computed method key
  assert.same(arr?.['at']?.(0)?.includes('outer'), true);
  assert.same(arr, after);

  let other = [['first']];
  const later = [['second']];
  Object.defineProperty(other, 'at', {
    get() {
      other = later;
      return function () { return this[0]; };
    },
  });
  // eslint-disable-next-line dot-notation -- exercise a quiet computed method key
  assert.same(other['at']?.(0)?.includes('first'), true);
  assert.same(other, later);
});

QUnit.test('optional chain: null receiver or getter result skips later keys and calls', assert => {
  const nil = null;
  let hits = 0;
  assert.same(nil?.at?.(0)?.[hits++, 'includes']('outer'), undefined);
  assert.same(hits, 0);

  const arr = [['outer']];
  let reads = 0;
  Object.defineProperty(arr, 'at', {
    get() { reads++; return null; },
  });
  assert.same(arr?.at?.(0)?.[hits++, 'includes']('outer'), undefined);
  assert.same(reads, 1);
  assert.same(hits, 0);
});

QUnit.test('optional call: an effectful computed key precedes the getter on the captured receiver', assert => {
  let arr = [['outer']];
  const after = [['inner']];
  const events = [];
  Object.defineProperty(arr, 'at', {
    get() {
      events.push('method');
      return function () { return this[0]; };
    },
  });
  const key = {
    get value() {
      events.push('key');
      arr = after;
      return 'at';
    },
  };
  assert.same(arr?.[key.value]?.(0)?.includes('outer'), true);
  assert.same(arr, after);
  assert.deepEqual(events, ['key', 'method']);
});

QUnit.test('optional iterator call: a getter cannot replace the captured call receiver', assert => {
  let arr = ['outer'];
  const after = ['inner'];
  const events = [];
  Object.defineProperty(arr, Symbol.iterator, {
    get() {
      events.push('get');
      arr = after;
      return function () {
        const value = this[0];
        events.push(value);
        return { next() { return { value, done: false }; } };
      };
    },
  });
  const result = arr?.[Symbol.iterator]?.().next().value;
  assert.same(result, 'outer');
  assert.same(arr, after);
  assert.deepEqual(events, ['get', 'outer']);
});

QUnit.test('optional iterator call: readonly and null receivers keep the guards', assert => {
  const arr = ['outer'];
  let reads = 0;
  Object.defineProperty(arr, Symbol.iterator, {
    get() {
      reads++;
      return function () {
        const value = this[0];
        return { next() { return { value, done: false }; } };
      };
    },
  });
  assert.same(arr?.[Symbol.iterator]?.().next().value, 'outer');
  assert.same(reads, 1);

  const quiet = ['quiet'];
  assert.same(quiet?.[Symbol.iterator]?.().next().value, 'quiet');
  // A plain object has no class iterator fallback, so its null method skips the call.
  const nonIterable = {};
  let nonIterableReads = 0;
  Object.defineProperty(nonIterable, Symbol.iterator, {
    get() { nonIterableReads++; return null; },
  });
  assert.same(nonIterable?.[Symbol.iterator]?.().next().value, undefined);
  assert.same(nonIterableReads, 1);
  const nil = null;
  let hits = 0;
  assert.same(nil?.[hits++, Symbol.iterator]?.().next().value, undefined);
  assert.same(hits, 0);
});

QUnit.test('optional chain: conditional wrapper, nested optional keys, and sealed callees', assert => {
  let argHits = 0;
  function callSelected(flag) {
    return (flag ? Array?.from : undefined)?.([++argHits]);
  }
  assert.same(callSelected(false), undefined);
  assert.same(argHits, 0);
  assert.deepEqual(callSelected(true), [1]);
  assert.same(argHits, 1);

  function readNested(source) {
    const log = [];
    const value = source.flat?.()?.[(log.push('key'), 'at')]?.(0).x;
    return [value, log];
  }
  assert.deepEqual(readNested({ flat: () => ({}) }), [undefined, ['key']]);
  assert.deepEqual(readNested({ flat: () => undefined }), [undefined, []]);
  assert.deepEqual(readNested({ flat: () => [{ x: 9 }] }), [9, ['key']]);

  function sealedCall(list) {
    return (list?.at(0).m)();
  }
  function sealedTag(list) {
    return (list?.at(0).m)`hi`;
  }
  function sealedAfterCall(list) {
    return (list?.at(0).get().m)(5);
  }
  function sealedReturnedCall(list) {
    return (list?.at(0).m())();
  }
  function sealedPolyfillCall(list) {
    return (list?.at(0).at)(0);
  }
  const item = {
    v: 7,
    m(delta = 0) {
      return this === item ? this.v + delta : -1;
    },
    get() {
      return this;
    },
  };
  assert.same(sealedCall([item]), 7);
  assert.same(sealedTag([item]), '7hi');
  assert.same(sealedAfterCall([item]), 12);
  assert.same(sealedReturnedCall([{ m() { return () => 13; } }]), 13);
  assert.same(sealedPolyfillCall([[21]]), 21);
  assert.throws(() => sealedCall(null), TypeError);
  assert.throws(() => sealedCall([]), TypeError);

  let noted = 0;
  function note() {
    return ++noted;
  }
  function sealedOptionalAfterInstance(list) {
    return (list?.at(0).m)?.(note());
  }
  assert.same(sealedOptionalAfterInstance(null), undefined);
  assert.same(noted, 0);
  assert.throws(() => sealedOptionalAfterInstance([]), TypeError);
  assert.same(noted, 0);
  assert.same(sealedOptionalAfterInstance([item]), 8);
  assert.same(noted, 1);

  const nested = { m: { x: 19, n() { return this.x; } } };
  assert.same((([nested])?.at(0).m).n(), 19);
  assert.same((([nested])?.at(0).m).n?.(), 19);
  const emptyList = null;
  assert.throws(() => (emptyList?.at(0).m).n(), TypeError);
  assert.throws(() => (emptyList?.at(0).m).n?.(), TypeError);

  let innerOptArgHits = 0;
  function noteInner() {
    return ++innerOptArgHits;
  }
  function sealedWithInnerOptionalCall(source) {
    return (source?.at?.(0).m)(noteInner());
  }
  assert.throws(() => sealedWithInnerOptionalCall({}), TypeError);
  assert.same(innerOptArgHits, 1, 'short-circuited inner optional call still evaluates outer call args before TypeError');
  assert.throws(() => sealedWithInnerOptionalCall({ at() { /* returns undefined */ } }), TypeError);
  assert.same(innerOptArgHits, 1, 'completed inner optional call returning undefined throws at .m before outer call args');
  assert.same(sealedWithInnerOptionalCall([item]), 9);
  assert.same(innerOptArgHits, 2);

  function sealedAfterOptionalCall(list) {
    return (list?.at(0).get?.().m)(noteInner());
  }
  function sealedAfterOptionalCallOpt(list) {
    return (list?.at(0).get?.().m)?.();
  }
  assert.same(sealedAfterOptionalCall([item]), 10);
  assert.same(innerOptArgHits, 3);
  assert.throws(() => sealedAfterOptionalCall([{ get: undefined }]), TypeError);
  assert.same(innerOptArgHits, 4, 'short-circuited .get?.() still evaluates outer call args before TypeError');
  assert.throws(() => sealedAfterOptionalCall([{ get() { /* returns undefined */ } }]), TypeError);
  assert.same(innerOptArgHits, 4, 'completed .get?.() returning undefined throws at .m before outer call args');
  assert.same(sealedAfterOptionalCallOpt([item]), 7);
  assert.same(sealedAfterOptionalCallOpt([{ get: undefined }]), undefined);
  assert.same(sealedAfterOptionalCallOpt(null), undefined);
});

QUnit.test('optional chain: proxy selection window guard and sealed static call tail', assert => {
  const hasWindow = globalThis.window !== undefined;
  let calls = 0;
  function selectRealm(flag) {
    const g = flag ? globalThis.window : globalThis;
    return g.window?.Iterator.from([++calls]).next().value;
  }
  assert.same(selectRealm(false), hasWindow ? 1 : undefined);
  assert.same(calls, hasWindow ? 1 : 0);
  if (hasWindow) {
    assert.same(selectRealm(true), 2);
    assert.same(calls, 2);
  } else {
    assert.throws(() => selectRealm(true), TypeError);
    assert.same(calls, 0);
  }

  function sealedStaticOpt(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x').m)?.();
  }
  function sealedStaticReq(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x').m)();
  }
  const box = { x: { v: 11, m() { return this.v; } } };
  assert.same(sealedStaticOpt(box), hasWindow ? 11 : undefined);
  if (hasWindow) assert.same(sealedStaticReq(box), 11);
  else assert.throws(() => sealedStaticReq(box), TypeError);

  const nestedBox = { x: { m: { v: 23, n() { return this.v; } } } };
  if (hasWindow) {
    assert.same((globalThis.window?.Reflect.get(nestedBox, 'x').m).n(), 23);
    assert.same((globalThis.window?.Reflect.get(nestedBox, 'x').m).n?.(), 23);
  } else {
    assert.throws(() => (globalThis.window?.Reflect.get(nestedBox, 'x').m).n(), TypeError);
    assert.throws(() => (globalThis.window?.Reflect.get(nestedBox, 'x').m).n?.(), TypeError);
  }

  let staticOptHits = 0;
  function noteStatic() {
    return ++staticOptHits;
  }
  const getterItem = { v: 31, get() { return this; }, m(d = 0) { return this === getterItem ? this.v + d : -1; } };
  function sealedStaticAfterOpt(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x').get?.().m)(noteStatic());
  }
  function sealedStaticAfterOptCall(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x').get?.().m)?.();
  }
  if (hasWindow) {
    assert.same(sealedStaticAfterOpt({ x: getterItem }), 32);
    assert.same(staticOptHits, 1);
    assert.throws(() => sealedStaticAfterOpt({ x: { get: undefined } }), TypeError);
    assert.same(staticOptHits, 2);
    assert.throws(() => sealedStaticAfterOpt({ x: { get() { /* returns undefined */ } } }), TypeError);
    assert.same(staticOptHits, 2);
    assert.same(sealedStaticAfterOptCall({ x: getterItem }), 31);
    assert.same(sealedStaticAfterOptCall({ x: { get: undefined } }), undefined);
  } else {
    assert.throws(() => sealedStaticAfterOpt({ x: getterItem }), TypeError);
    assert.same(staticOptHits, 1);
    assert.same(sealedStaticAfterOptCall({ x: getterItem }), undefined);
  }

  let optMemberHits = 0;
  function noteOptMember() {
    return ++optMemberHits;
  }
  function sealedOptMember(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x')?.m)(noteOptMember());
  }
  function sealedOptMemberOptCall(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x')?.m)?.(noteOptMember());
  }
  function sealedOptMidPlainMember(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x')?.a.m)(noteOptMember());
  }
  function sealedPlainMidOptMember(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x').a?.m)(noteOptMember());
  }
  function sealedPlainMidOptMemberOptCall(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x').a?.m)?.(noteOptMember());
  }
  function sealedTwoCallsOptMember(holder) {
    return (globalThis.window?.Reflect.get(holder, 'x')()?.m)(noteOptMember());
  }
  if (hasWindow) {
    assert.same(sealedOptMember({ x: getterItem }), 32);
    assert.same(optMemberHits, 1);
    assert.throws(() => sealedOptMember({ x: null }), TypeError);
    assert.same(optMemberHits, 2);
    assert.same(sealedOptMemberOptCall({ x: getterItem }), 34);
    assert.same(optMemberHits, 3);
    assert.same(sealedOptMemberOptCall({ x: null }), undefined);
    assert.same(optMemberHits, 3);
    assert.same(sealedOptMidPlainMember({ x: { a: getterItem } }), 35);
    assert.same(optMemberHits, 4);
    assert.throws(() => sealedOptMidPlainMember({ x: null }), TypeError);
    assert.same(optMemberHits, 5);
    assert.throws(() => sealedOptMidPlainMember({ x: { a: null } }), TypeError);
    assert.same(optMemberHits, 5);
    assert.same(sealedPlainMidOptMember({ x: { a: getterItem } }), 37);
    assert.same(optMemberHits, 6);
    assert.throws(() => sealedPlainMidOptMember({ x: { a: null } }), TypeError);
    assert.same(optMemberHits, 7);
    assert.throws(() => sealedPlainMidOptMember({ x: null }), TypeError);
    assert.same(optMemberHits, 7);
    assert.same(sealedPlainMidOptMemberOptCall({ x: { a: getterItem } }), 39);
    assert.same(optMemberHits, 8);
    assert.same(sealedPlainMidOptMemberOptCall({ x: { a: null } }), undefined);
    assert.same(optMemberHits, 8);
    assert.throws(() => sealedPlainMidOptMemberOptCall({ x: null }), TypeError);
    assert.same(optMemberHits, 8);
    assert.same(sealedTwoCallsOptMember({ x: () => getterItem }), 40);
    assert.same(optMemberHits, 9);
    assert.throws(() => sealedTwoCallsOptMember({ x: () => null }), TypeError);
    assert.same(optMemberHits, 10);
    const callGets = [];
    const trackedGet = () => ({ a: getterItem });
    Object.defineProperty(trackedGet, 'call', {
      configurable: true,
      get() {
        callGets.push('call');
        return Function.prototype.call;
      },
    });
    assert.same((globalThis.window?.Reflect.get({ x: { get: trackedGet } }, 'x').get?.().a?.m)(), 31);
    assert.deepEqual(callGets, []);
    // eslint-disable-next-line es/no-proxy -- Proxy is an optional host capability, absent on IE11
    if (typeof Proxy === 'function') {
      const proxyGets = [];
      // eslint-disable-next-line es/no-proxy -- guarded by typeof Proxy === 'function' above
      const callableProxy = new Proxy(() => ({ a: getterItem }), {
        get(target, prop, receiver) {
          proxyGets.push(String(prop));
          return Reflect.get(target, prop, receiver);
        },
      });
      assert.same((globalThis.window?.Reflect.get({ x: { get: callableProxy } }, 'x').get?.().a?.m)(), 31);
      assert.deepEqual(proxyGets, []);
    }
  } else {
    assert.throws(() => sealedOptMember({ x: getterItem }), TypeError);
    assert.same(optMemberHits, 1);
    assert.same(sealedOptMemberOptCall({ x: getterItem }), undefined);
    assert.same(optMemberHits, 1);
    assert.throws(() => sealedOptMidPlainMember({ x: { a: getterItem } }), TypeError);
    assert.same(optMemberHits, 2);
    assert.throws(() => sealedPlainMidOptMember({ x: { a: getterItem } }), TypeError);
    assert.same(optMemberHits, 3);
    assert.same(sealedPlainMidOptMemberOptCall({ x: { a: getterItem } }), undefined);
    assert.same(optMemberHits, 3);
    assert.throws(() => sealedTwoCallsOptMember({ x: () => getterItem }), TypeError);
    assert.same(optMemberHits, 4);
  }
});

QUnit.test('optional chain: receiver, key, getter, argument, callee, and this trace order', assert => {
  const suppressedLog = [];
  const nameValue = (suppressedLog.push('recv'), Map)?.[(suppressedLog.push('key'), 'name')];
  assert.same(typeof nameValue, 'string');
  assert.deepEqual(suppressedLog, ['recv', 'key']);

  const trace = [];
  const receiver = {
    tag: 'orig',
    get at() {
      trace.push('getter');
      return function (arg) {
        trace.push(`callee:${ arg }`, `this:${ this.tag }`);
        return arg;
      };
    },
  };
  function getReceiver(target) {
    trace.push('receiver');
    return target;
  }
  function getArg() {
    trace.push('arg');
    return 0;
  }
  function callDirect(target) {
    return getReceiver(target)[(trace.push('key'), 'at')](getArg());
  }
  function callOptional(target) {
    return getReceiver(target)?.[(trace.push('key'), 'at')]?.(getArg());
  }
  assert.same(callDirect(receiver), 0);
  assert.deepEqual(trace, ['receiver', 'key', 'getter', 'arg', 'callee:0', 'this:orig']);
  trace.length = 0;
  assert.same(callOptional(receiver), 0);
  assert.deepEqual(trace, ['receiver', 'key', 'getter', 'arg', 'callee:0', 'this:orig']);
  trace.length = 0;
  assert.same(callOptional({}), undefined);
  assert.deepEqual(trace, ['receiver', 'key']);
  trace.length = 0;
  assert.same(callOptional(null), undefined);
  assert.deepEqual(trace, ['receiver']);
});
