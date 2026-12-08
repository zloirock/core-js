import PureSet from '@core-js/pure/actual/set/constructor';
import { withChangingWindow, withNestedWindow, withWindowPresence } from './unbacked-window-host.cjs';

// Global proxies: globalThis - accessing globals and statics through it
import { withRealmSlot, withWindowWithoutSelf } from './helpers/window-without-self-host.js';

// standalone-post transform leg: detection ran on the fully-lowered text, where babel already
// rewrote optional chains / chain-assign inits into temp-var ternaries - the proxy-hop fold
// these tests assert never fires there and the code keeps its native-faithful behavior
// (a raw `.self` hop read throws in Node). the fold itself stays locked by the other legs
const testUnlessDetectLowered = typeof E2E_DETECT_LOWERED === 'undefined' ? QUnit.test : QUnit.skip;

QUnit.test('disabled realm selections retain their environment fallbacks', assert => {
  const realm = globalThis;
  // core-js-disable-next-line
  const { Math: first } = realm.self || realm;
  /* eslint-disable prefer-const -- the assignment host is the regression shape */
  let second;
  ({ Math: second } = realm.self ?? realm); // core-js-disable-line
  /* eslint-enable prefer-const -- end of assignment host */
  /* eslint-disable no-restricted-globals, unicorn/prefer-global-this -- test the author's environment fallback */
  // core-js-disable-next-line
  const { Math: third } = typeof self !== 'undefined' ? self : realm;
  /* eslint-enable no-restricted-globals, unicorn/prefer-global-this -- end of environment fallback */
  assert.same(first.max(1, 3), 3);
  assert.same(second.max(1, 3), 3);
  assert.same(third.max(1, 3), 3);
});

QUnit.test('optional static calls keep an earlier environment guard over instance tails', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    let held;
    let calls = 0;
    const value = (held = globalThis.window)?.self.Array.from?.([++calls]).at?.(0);
    assert.same(value, live ? 1 : undefined);
    assert.same(calls, live ? 1 : 0, 'arguments stay inside the guard');
    assert.same(held, globalThis.window, 'the root write runs on either branch');
    assert.same(globalThis.window?.Array.of?.(2).at(0), live ? 2 : undefined);
    assert.same(globalThis.window?.Array?.from?.([3]).at?.(0), live ? 3 : undefined);
    let realm;
    // eslint-disable-next-line prefer-const -- a declaration without an initializer is the regression shape
    realm = globalThis.window;
    const aliasEvents = [];
    withRealmSlot('aliasNavBox', {
      get list() { aliasEvents.push('receiver'); return [4, 5]; },
    }, () => {
      assert.same(
        realm?.window?.self.aliasNavBox.list.at((aliasEvents.push('argument'), -1)),
        live ? 5 : undefined,
        'an alias assigned after its declaration keeps the instance receiver guard',
      );
      assert.arrayEqual(aliasEvents, live ? ['receiver', 'argument'] : [], 'capture and arguments run once behind the guard');
    });
    function undefinedValue() {
      return globalThis.window?.Array.of?.().at(0).at?.(0);
    }
    if (live) assert.throws(undefinedValue, TypeError, 'a returned undefined is not a short-circuit');
    else assert.same(undefinedValue(), undefined);
  });
});

QUnit.test('effectful proxy keys preserve the guard of a sealed mutation', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    const effects = [];
    const descriptor = Object.getOwnPropertyDescriptor(Object, 'e2eGuardedWrite');
    try {
      function write() {
        // eslint-disable-next-line no-unsafe-optional-chaining, no-sequences -- the sealed write must throw when the hop is absent
        (globalThis[effects.push('self'), 'self'][effects.push('window'), 'window']?.Object).e2eGuardedWrite = 7;
      }
      if (live) {
        write();
        // eslint-disable-next-line es/no-nonstandard-object-properties -- the test's temporary slot
        assert.same(Object.e2eGuardedWrite, 7);
      } else assert.throws(write, TypeError);
      assert.deepEqual(effects, ['self', 'window'], 'keys run once, including before a throw');
    } finally {
      if (descriptor) Object.defineProperty(Object, 'e2eGuardedWrite', descriptor);
      // eslint-disable-next-line es/no-nonstandard-object-properties -- restore absence as well as value
      else delete Object.e2eGuardedWrite;
    }
  });
});

// === globalThis ===
QUnit.test('globalThis.Promise', assert => {
  return new globalThis.Promise(resolve => resolve(1)).then(v => {
    assert.same(v, 1);
  });
});

QUnit.test('globalThis.Map', assert => {
  const map = new globalThis.Map([['a', 1]]);
  assert.same(map.get('a'), 1);
});

QUnit.test('globalThis.Set', assert => {
  const set = new globalThis.Set([1, 2, 3]);
  assert.same(set.size, 3);
});

QUnit.test('globalThis.Symbol.iterator', assert => {
  assert.notSame(globalThis.Symbol.iterator, undefined);
});

QUnit.test('globalThis.Array.from', assert => {
  assert.deepEqual(globalThis.Array.from([1, 2, 3]), [1, 2, 3]);
});

QUnit.test('globalThis.Object.assign', assert => {
  assert.deepEqual(globalThis.Object.assign({}, { a: 1 }), { a: 1 });
});

QUnit.test('globalThis.Object.keys', assert => {
  assert.deepEqual(globalThis.Object.keys({ a: 1, b: 2 }), ['a', 'b']);
});

QUnit.test('globalThis.parseInt', assert => {
  assert.same(globalThis.parseInt('42', 10), 42);
});

QUnit.test('globalThis.parseFloat', assert => {
  assert.same(globalThis.parseFloat('3.14'), 3.14);
});

QUnit.test('globalThis.URL', assert => {
  const url = new globalThis.URL('https://example.com');
  assert.same(url.hostname, 'example.com');
});

QUnit.test('globalThis.structuredClone', assert => {
  const obj = { a: [1, 2] };
  const clone = globalThis.structuredClone(obj);
  assert.deepEqual(clone, obj);
  assert.notSame(clone.a, obj.a);
});

QUnit.test('globalThis.WeakMap', assert => {
  const wm = new globalThis.WeakMap();
  const key = {};
  wm.set(key, 'val');
  assert.same(wm.get(key), 'val');
});

// === IIFE-rooted proxy chains: side-effect preservation ===
// the receiver chain folds to the polyfilled global, but an IIFE chain root carries observable
// setup that must survive the fold (and the inner globalThis must keep its own polyfill)
QUnit.test('IIFE-proxy Symbol.iterator value-ref: side effect runs once', assert => {
  let calls = 0;
  const it = (() => {
    calls++;
    return globalThis;
  })().Symbol.iterator;
  assert.same(calls, 1);
  assert.same(it, Symbol.iterator);
});

QUnit.test('IIFE-proxy Promise.resolve: side effect runs once', assert => {
  let calls = 0;
  return (() => {
    calls++;
    return globalThis;
  })().Promise.resolve(7).then(v => {
    assert.same(calls, 1);
    assert.same(v, 7);
  });
});

QUnit.test('IIFE-proxy Array.from: side effect runs once', assert => {
  let calls = 0;
  const out = (() => {
    calls++;
    return globalThis;
  })().Array.from([1, 2, 3]);
  assert.same(calls, 1);
  assert.deepEqual(out, [1, 2, 3]);
});

QUnit.test('IIFE-proxy Symbol.iterator as computed key: side effect runs once', assert => {
  let calls = 0;
  const arr = [10, 20];
  const method = arr[(() => {
    calls++;
    return globalThis;
  })().Symbol.iterator];
  assert.same(calls, 1);
  assert.same(typeof method, 'function');
  assert.deepEqual(Array.from(method.call(arr)), [10, 20]);
});

QUnit.test('IIFE-proxy Symbol.iterator in operator: side effect runs once', assert => {
  let calls = 0;
  const arr = [1];
  const has = (() => {
    calls++;
    return globalThis;
  })().Symbol.iterator in arr;
  assert.same(calls, 1);
  assert.true(has);
});

// intermediate hops use `.globalThis.` - `self` / `window` don't exist in Node, those hop
// spellings are covered by transpiler fixtures instead
QUnit.test('IIFE-proxy with intermediate hop: side effect runs once', assert => {
  let calls = 0;
  const it = (() => {
    calls++;
    return globalThis;
  })().globalThis.Symbol.iterator;
  assert.same(calls, 1);
  assert.same(it, Symbol.iterator);
});

// a call-rooted alias captured BEFORE its callee is reassigned still holds the proxy global's
// static: the callee follow anchors at the alias declarator, not at the later use, so the write
// after the capture does not stand the polyfill down (the identifier-rooted alias already held)
QUnit.test('global-proxy: call-rooted alias captured before the callee is reassigned polyfills', assert => {
  let mk = () => globalThis;
  const G = mk().Array;
  // eslint-disable-next-line no-useless-assignment -- the write after the capture is the shape under test
  mk = () => ({});
  assert.deepEqual(G.from('ab'), ['a', 'b']);
  // NEGATIVE: reassigned BEFORE the capture - the alias holds the replacement's slot, so nothing folds
  // eslint-disable-next-line no-useless-assignment -- the dead init is the shape under test: the write before the capture wins
  let mk2 = () => globalThis;
  mk2 = () => ({ Array: { from: () => 'user' } });
  const G2 = mk2().Array;
  assert.same(G2.from('ab'), 'user');
});

// a callee alias written ONCE, unconditionally, before the call holds the written function: that
// write is the only value the call can observe, so the static it yields polyfills - in an earlier
// statement or earlier in the same sequence alike
QUnit.test('global-proxy: call-rooted alias follows its dominating write', assert => {
  // eslint-disable-next-line no-useless-assignment -- the dead init is the shape under test: the write before the call wins
  let mk = () => ({});
  mk = () => globalThis;
  assert.deepEqual(mk().Array.from('ab'), ['a', 'b']);
  // eslint-disable-next-line no-useless-assignment -- the dead init is the shape under test: the write before the call wins
  let mk2 = () => ({});
  assert.deepEqual((mk2 = () => globalThis, mk2().Array).of(3), [3]);
  // a chain assignment installs its TAIL into every name - the callee's init and its later write alike
  let q1;
  const mk3 = q1 = () => globalThis;
  assert.deepEqual(mk3().Array.from('cd'), ['c', 'd']);
  assert.same(q1, mk3);
  // eslint-disable-next-line no-useless-assignment -- the dead init is the shape under test: the chained write wins
  let mk4 = () => ({});
  let q2;
  mk4 = q2 = () => globalThis;
  assert.deepEqual(mk4().Array.of(4), [4]);
  assert.same(q2, mk4);
});

// the same IIFE root under an UNPOLYFILLED hop (`window`): nothing collapses, so the guard test
// KEEPS the call and the buried global has to carry its polyfill inside it - a raw one is a
// reference to a binding the stripped realm does not have. the hop decides the value, so assert
// against the environment's own `window` (absent in Node, present in a browser)
QUnit.test('global-proxy: buried IIFE root polyfills inside the kept guard test', assert => {
  const windowValue = globalThis.window;
  assert.same((() => globalThis)()?.window?.Array.of(5).at(0), windowValue === undefined ? undefined : 5);
  assert.same((x => x)(globalThis)?.window?.Array.of(6).at(0), windowValue === undefined ? undefined : 6);
  assert.same((function () {
    return globalThis;
  })()?.window?.Array.of(7).at(0), windowValue === undefined ? undefined : 7);
});

// a ternary selecting the realm is decided by its TEST, not by its arms, so an arm the environment
// may not have cannot stand for the selection: collapsed away, the read binds through a probe the
// run never takes and throws off-window where the source hands back the realm. the arms have to
// agree on DEFINABILITY, not merely name the same proxy
QUnit.test('global-proxy: a realm ternary keeps the arm its test decides', assert => {
  const onWindow = globalThis.window !== undefined;
  const { Array: { of: viaForeignTest } } = onWindow ? globalThis.window : globalThis;
  assert.same(viaForeignTest(8).at(0), 8);
  const { Array: { of: viaProbeTest } } = globalThis.window ? globalThis.window : globalThis;
  assert.same(viaProbeTest(9).at(0), 9);
  // ... and the arm the test picks keeps its OWN value: the probe arm is not swapped for an
  // always-defined literal, so a run that takes it off a host without the probe throws where the
  // source throws, and a host that has it reads its own realm through it
  let pickProbe = true;
  function takeProbeArm() {
    const { Array: { of } } = pickProbe ? globalThis.window : globalThis;
    return of;
  }
  if (onWindow) assert.same(takeProbeArm()(10).at(0), 10);
  else assert.throws(takeProbeArm, TypeError);
  pickProbe = false;
  assert.same(takeProbeArm()(11).at(0), 11);
});

// an arm of a selection keeps the OTHER arm live unless it is provably truthy, and only a known
// global constructor is that: an alias holding an unbacked key off the realm is undefined wherever
// the host lacks it, so the realm arm still runs and still owes its polyfill. in a stripped realm
// the read answers only because that arm was mirrored
QUnit.test('global-proxy: an unbacked realm key keeps the other arm of a selection live', assert => {
  const unbacked = globalThis.coreJSUnbackedProbeKey;
  const { Array: { of: viaUnbacked } } = unbacked || globalThis;
  assert.same(viaUnbacked(3).at(0), 3);
  // the control: an alias of the REALM itself is provably truthy, so the right arm is dead text and
  // the read still answers - through the left
  const realm = globalThis;
  const { Array: { of: viaRealm } } = realm || globalThis;
  assert.same(viaRealm(4).at(0), 4);
});

// the buried root under an effect-bearing body: the guard test runs the call exactly once, so the
// substituted global rides the same single evaluation
QUnit.test('global-proxy: buried root under an effectful body runs its call once', assert => {
  const windowValue = globalThis.window;
  let calls = 0;
  const out = (() => {
    calls++;
    return globalThis;
  })()?.window?.Array.of(8).at(0);
  assert.same(calls, 1);
  assert.same(out, windowValue === undefined ? undefined : 8);
});

// a computed key with its own effect past the guarded root: the key effect belongs to the branch,
// the buried global to the test, and both survive
QUnit.test('global-proxy: buried root keeps a trailing computed-key effect', assert => {
  const windowValue = globalThis.window;
  let keys = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: its effect rides the guarded branch
  const out = (() => globalThis)()?.window?.Array[(keys++, 'of')](9).at(0);
  assert.same(out, windowValue === undefined ? undefined : 9);
  assert.same(keys, windowValue === undefined ? 0 : 1);
});

// a chain-assign root navigating a redundant hop into a KEYLESS computed leaf: the hop-root
// collapse owns the whole span - before the fix a swallowed hop fired its own value-canon
// claim and the build CRASHED on the compose (this file would not even bundle). `.globalThis.`
// hop spelling keeps it runnable in Node (self / window do not exist here)
QUnit.test('global-proxy: chain-assign hop with keyless computed leaf collapses', assert => {
  let x;
  const method = (x = globalThis).globalThis[Symbol.iterator];
  assert.same(x, globalThis);
  assert.same(method, undefined);
  let y;
  // eslint-disable-next-line prefer-destructuring -- the numeric-literal computed KEYLESS leaf is the subject
  const numeric = (y = globalThis).globalThis[0];
  assert.same(y, globalThis);
  assert.same(numeric, undefined);
  let z;
  const keyLog = [];
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: its SE must survive the collapse
  const seKey = (z = globalThis).globalThis[(keyLog.push('k'), 0)];
  assert.same(z, globalThis);
  assert.same(seKey, undefined);
  assert.deepEqual(keyLog, ['k']);
});

// a KEPT chain-assign root (value navigates the absent-in-Node `window`) under a live `?.`
// with a sequence-prefix SE: the SE must run exactly once and the guard must short-circuit
// (the helper THROWS on undefined where native yields it) - one emitter used to drop both
QUnit.test('global-proxy: kept-root symbol access keeps its SE and guard', assert => {
  function marker() { /* iterator identity */ }
  for (const present of [false, true]) withWindowPresence(present, live => {
    withRealmSlot(Symbol.iterator, marker, () => {
      let a;
      let sc = 0;
      const method = (sc++, a = globalThis.window)?.self[Symbol.iterator];
      assert.same(sc, 1);
      assert.same(a, globalThis.window);
      assert.same(method, live ? marker : undefined);
    });
  });
});

// well-known-symbol receiver folding by CONTEXT: the GET folds the `window.self` nav to the
// pure self entry (`window` is absent here, so the raw nav was a ReferenceError) and yields
// undefined without throwing; a write host (`++` / `delete`) folds its receiver like the
// plain-key member channel (the raw `globalThis.self` receiver was a TypeError)
QUnit.test('global-proxy: symbol-iterator receiver folds by context', assert => {
  // eslint-disable-next-line unicorn/prefer-global-this -- the unresolvable `window` root is the form under test
  assert.same(typeof window.self[Symbol.iterator], 'undefined');
  try {
    globalThis.self[Symbol.iterator]++;
    assert.same(typeof Object.getOwnPropertyDescriptor(globalThis, Symbol.iterator).value, 'number');
  } finally {
    delete globalThis.self[Symbol.iterator];
  }
  assert.same(Object.getOwnPropertyDescriptor(globalThis, Symbol.iterator), undefined);
  // the `in` probe folds the same unresolvable-root nav (raw `window` was a ReferenceError)
  // eslint-disable-next-line unicorn/prefer-global-this -- the unresolvable `window` root is the form under test
  assert.false(Symbol.iterator in window.self);
});

// a for-x aliased body read serves the per-iteration slot value instead of re-collapsing into
// the get-iterator helper (which throws on the non-callable slot value the head just wrote).
// the lowered leg desugars for-of into an ES5 loop - no for-x head survives, so the alias
// deopt legitimately does not apply there
testUnlessDetectLowered('global-proxy: for-x aliased symbol slot read stays raw', assert => {
  try {
    let last;
    for (globalThis.self[Symbol.iterator] of [[1], [2]]) {
      last = globalThis.self[Symbol.iterator];
    }
    assert.deepEqual(last, [2]);
  } finally {
    delete globalThis.self[Symbol.iterator];
  }
  assert.same(Object.getOwnPropertyDescriptor(globalThis, Symbol.iterator), undefined);
});

QUnit.test('IIFE-proxy behind chain assignment: assignment and side effect preserved', assert => {
  let calls = 0;
  let captured;
  const it = (captured = (() => {
    calls++;
    return globalThis;
  })()).Symbol.iterator;
  assert.same(calls, 1);
  assert.same(captured, globalThis);
  assert.same(it, Symbol.iterator);
});

QUnit.test('nested IIFE-proxy: side effect runs once', assert => {
  let calls = 0;
  const it = (() => (() => {
    calls++;
    return globalThis;
  })())().Symbol.iterator;
  assert.same(calls, 1);
  assert.same(it, Symbol.iterator);
});

QUnit.test('IIFE-proxy with optional hop: side effect runs once', assert => {
  let calls = 0;
  return (() => {
    calls++;
    return globalThis;
  })()?.Promise.resolve(11).then(v => {
    assert.same(calls, 1);
    assert.same(v, 11);
  });
});

// a proxy-global constructor-static consumed by an outer hop before an instance method
// (`(eff(), globalThis).Set.length.toFixed(2)`): the receiver collapses `globalThis.Set -> _Set` and the
// instance dispatch nests AROUND it. the SE prefix runs once and the chain yields a value - a flat .length
// hop keeps this engine-independent (ctor arity is ES1). guards the unplugin compose crash on the buried
// `globalThis.Set` needle when the mid-chain ctor-static was wrongly collapsed into the instance receiver
QUnit.test('global-proxy: mid-chain ctor-static under SE prefix composes with instance method', assert => {
  const log = [];
  function eff() {
    return log.push('e');
  }
  const r = (eff(), globalThis).Set.length.toFixed(2);
  assert.same(typeof r, 'string');
  assert.true(/\.00$/.test(r));
  assert.deepEqual(log, ['e']);
});

// an effectful IIFE buried in a sequence below a forwarder member and a static
// (`(0, (() => { c++; return globalThis; })().self).Array.from(...)`): the subsumption walk must peel the
// buried sequence to reach + mark the IIFE root, else unplugin queues a parallel rewrite the static
// collapse cannot compose. the IIFE carries an effect so it is PRESERVED and runs; the dead `0` prefix
// drops and the receiver collapses to the pure static
QUnit.test('global-proxy: effectful IIFE buried below a forwarder runs, receiver collapses', assert => {
  let c = 0;
  const r = (0, (() => {
    c++;
    return globalThis;
  })().self).Array.from([1, 2, 3]);
  assert.deepEqual(r, [1, 2, 3]);
  assert.same(c, 1);
});

// proxy-hop collapse for a NON-pure leaf (the `Array` constructor / `Array.isArray`, neither pure-
// substituted): the redundant `.self` / `.window` hop must be DROPPED at compile time
// (`globalThis.self.Array` -> `_globalThis.Array`). `self` / `window` do not exist in Node, so this
// runs ONLY because the hop was collapsed - a surviving `_globalThis.self` would read undefined and
// throw here. the runtime oracle for the direct-root collapse across dotted / multi-hop / static shapes
QUnit.test('global-proxy: non-pure leaf collapses its .self / .window hop (runs without it in Node)', assert => {
  assert.same(new globalThis.self.Array(3).length, 3);
  assert.same(new globalThis.self.window.Array(2).length, 2);
  assert.true(globalThis.self.Array.isArray([1]));
  // oxc preserves a paren that babel folds; the hop must still collapse (a residual `.self` throws here).
  // the parens are the point of the test - the proxy navigation is parenthesized on purpose
  /* eslint-disable @stylistic/no-extra-parens -- the parens are the test subject (paren-wrapped proxy navigation) */
  assert.same(new (globalThis.self).Array(4).length, 4);
  assert.same(new (globalThis).self.Array(5).length, 5);
  /* eslint-enable @stylistic/no-extra-parens -- restore after the deliberately parenthesized cases */
});

// the NEGATIVE twin of the collapse above: a realm hop pure cannot back, standing TERMINAL in a
// value the source itself reads, is the environment probe - it keeps its slot over the deepest
// ponyfill the run hands it (`globalThis.self.window` -> `_self.window`), so the read answers what
// the environment holds instead of the always-defined realm object a fold would return. it runs at
// all only because the `self` below it collapsed: a raw `.self` read throws in Node
QUnit.test('global-proxy: a terminal probe hop keeps its read over the collapsed run', assert => {
  const hasWindow = globalThis.window !== undefined;
  assert.same(globalThis.self.window === globalThis, hasWindow);
  assert.same(typeof globalThis.self.window, hasWindow ? 'object' : 'undefined');
  assert.same(globalThis.window.self.window === globalThis, hasWindow);
  // ... and off a CALL root, whose swapped span re-emits the sequence prefix exactly once
  let counter = 0;
  function dh() {
    return globalThis;
  }
  assert.same((counter++, dh()).self.window === globalThis, hasWindow);
  assert.same(counter, 1);
  // NEGATIVE: something reading THROUGH the run folds it whole onto the root ponyfill, so the
  // claim answers on every realm
  assert.same(new globalThis.self.window.Array(2).length, 2);
});

// A stored terminal probe keeps the environment's value until a plain read consumes it.
// Prefix effects do not change that boundary and still run exactly once.
QUnit.test('global-proxy: a stored terminal probe survives until a plain read consumes it', assert => {
  const hasWindow = globalThis.window !== undefined;
  let held;
  held = globalThis.self.window;
  assert.same(held, hasWindow ? globalThis : undefined);
  // eslint-disable-next-line @stylistic/no-extra-parens -- the seal is the spelling under test
  held = (globalThis.self).window;
  assert.same(held, hasWindow ? globalThis : undefined);
  let counter = 0;
  held = (counter++, globalThis.self).window;
  assert.same(held === globalThis, hasWindow);
  assert.same(counter, 1);
  // ... and a claim reading THROUGH the store consumes the run, so the probe folds there whatever
  // the run carries: the stored value is the realm object again
  let q;
  const size = (q = (counter++, globalThis).self.window).Map.length;
  assert.same(size, globalThis.Map.length);
  assert.same(q, globalThis);
  assert.same(counter, 2);
});

// Plain reads consume the stored run; an optional read observes its absence first.
QUnit.test('global-proxy: plain and optional reads retain their distinct store boundaries', assert => {
  const hasWindow = globalThis.window !== undefined;
  let counter = 0;
  let held;
  function dh() {
    return globalThis;
  }
  const size = (held = (counter++, globalThis.self).window).Map.length;
  assert.same(size, globalThis.Map.length);
  assert.same(held, globalThis, 'a claim reads through the store');
  const ctor = (held = (counter++, globalThis.self).window)?.Map;
  assert.same(ctor, hasWindow ? globalThis.Map : undefined);
  assert.same(held, hasWindow ? globalThis : undefined, 'the optional read preserves the terminal probe');
  const last = (held = (counter++, dh()).self.window).Array.prototype.at.call([1, 2], -1);
  assert.same(last, 2);
  assert.same(held, globalThis, 'an instance dispatch off a proven call root reads through it too');
  assert.true(delete (held = (counter++, globalThis.self).window).customDeleteSlot);
  assert.same(held, globalThis, 'a delete reads nothing over its own navigation, but through this store it does');
  // ... and a destructure reads through the run the same way - its STORE readback is left to the
  // fixtures: a leg reading the ALREADY-LOWERED spelling takes the value through a temp binding,
  // where the read is no longer part of the store's own syntax
  const { Map: Destructured } = (counter++, globalThis.self).window;
  assert.same(Destructured, globalThis.Map);
  // ... and the assignment-PATTERN twin over the store itself: its slots must come from the
  // polyfill, whatever the run carries - read raw off the realm object they are the native ones,
  // absent in a stripped realm
  let patterned;
  // eslint-disable-next-line prefer-const -- the assignment pattern IS the write under test
  ({ Map: patterned } = held = (counter++, globalThis.self).window);
  assert.same(patterned, globalThis.Map);
  // ... and the store beside it holds the realm object - or, on a leg reading the LOWERED spelling,
  // what the environment holds: there the value reaches the pattern through a temp binding
  const heldIsRealmOrEnvironment = held === globalThis || held === globalThis.window;
  assert.true(heldIsRealmOrEnvironment);
  // NEGATIVE: a `typeof` observes the value without dereferencing it, so the store keeps what the
  // collapse spells and holds what the environment holds
  assert.same(typeof (held = (counter++, globalThis.self).window), hasWindow ? 'object' : 'undefined');
  assert.same(held === globalThis, hasWindow);
  assert.same(counter, 7, 'and each run ran its effect exactly once');
});

// what a guard TEST holds when the source wrote a `?.` INSIDE the stored value: that branch is the
// source's own, so the probe hop keeps its slot over the deepest span pure can back and the store
// observes what the environment holds - on a window-less host the whole run short-circuits and the
// store keeps nothing. folded away, the test read the always-defined realm object and the claim ran
// on every host
testUnlessDetectLowered('global-proxy: a `?.` inside a stored value keeps the probe it tests', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w, n, s;
  assert.deepEqual((w = globalThis.self.window?.Array)?.from([1]), hasWindow ? [1] : undefined);
  assert.same(w === undefined, !hasWindow);
  // ... and a `?.` the landing makes vestigial erases with it - what stays is the same probe read
  assert.deepEqual((n = globalThis.self?.window?.Array)?.from([1]), hasWindow ? [1] : undefined);
  assert.same(n === undefined, !hasWindow);
  // The outer optional also observes a terminal probe when the stored value has no inner optional.
  assert.deepEqual((s = globalThis.self.window)?.Array.from([1]), hasWindow ? [1] : undefined);
  assert.same(s, hasWindow ? globalThis : undefined);
});

// a guard TEST over a run with NOTHING backed under it spells every hop the source wrote: the value
// the `?.` OBSERVES is the environment probe, exactly as a terminal realm hop is, so the read-through
// fold that owns a hop under a plain member has no run here to own. folded up to the `?.`, the test
// read one hop short of the source and answered `undefined` on exactly the hosts where that read
// throws
QUnit.test('global-proxy: a guard test over an unbacked run keeps every hop', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w, d;
  function twoHops() {
    return (w = globalThis.window.window?.Array)?.from([1]);
  }
  function threeHops() {
    return (d = globalThis.window.window.window?.Array)?.from([2]);
  }
  if (hasWindow) {
    assert.deepEqual(twoHops(), [1]);
    assert.deepEqual(threeHops(), [2]);
    assert.same(w, d, 'both runs read the same slot off the same realm object');
  } else {
    assert.throws(twoHops, TypeError, 'the second hop dereferences what the first one did not find');
    assert.throws(threeHops, TypeError);
    assert.same(w, undefined, 'the run throws before the store lands');
    assert.same(d, undefined);
  }
  // NEGATIVE: a PLAIN member above the run READS THROUGH the hops, and that fold owns them - the
  // claim answers on every host
  assert.deepEqual(globalThis.window.window.Array.from([3]), [3]);
});

// A dead optional over the defined root does not prevent landing on the backed self hop.
// The hop before that landing is not a terminal environment probe.
testUnlessDetectLowered('global-proxy: a dead root optional preserves the backed-hop landing', assert => {
  let w, t, i, n;
  assert.deepEqual((w = globalThis?.window.self.Array)?.from([1]), [1]);
  assert.notSame(w, undefined);
  // the `?.`-less TWIN this row is measured against - a dead `?.` may not change the answer
  assert.deepEqual((t = globalThis.window.self.Array)?.from([2]), [2]);
  assert.notSame(t, undefined);
  // ... and a call root the value canon proves carries the same dead `?.`
  function dh() {
    return globalThis;
  }
  assert.deepEqual((i = dh()?.window.self.Array)?.from([3]), [3]);
  assert.notSame(i, undefined);
  // NEGATIVE: a store the `?.` actually TESTS is the plain swap's own shape - the guard erases and
  // the write rides ahead of the binding
  assert.same((n = globalThis)?.window.self.Array, globalThis.Array);
  assert.same(n, globalThis);
});

// what a RAW `self` hop costs: it reads the engine's own `self`, which the host built here does not
// have, so the run throws where the ponyfill answers. Both spellings of the run whose backed span
// carries the source's own `?.` - the bare one and the one behind a sequence prefix, which runs
// exactly once inside the guard's test
testUnlessDetectLowered('global-proxy: a `?.` inside a stored value keeps the self ponyfill', assert => {
  withWindowWithoutSelf(() => {
    let s;
    assert.true((s = globalThis.window?.self.Number)?.isInteger(1));
    assert.notSame(s, undefined);
    let c = 0;
    let p;
    assert.true((p = (c++, globalThis).window?.self.Number)?.isInteger(2));
    assert.notSame(p, undefined);
    assert.same(c, 1, 'and the prefix under the run ran exactly once');
  });
});

// ... and the same probe standing TERMINAL under a `?.` of its own: the run rides above and keeps
// its slot over the ponyfill, so the read answers what the environment holds instead of the
// always-defined realm object a fold would return
testUnlessDetectLowered('global-proxy: a probe read under its own `?.` keeps its slot', assert => {
  const hasWindow = globalThis.window !== undefined;
  assert.same(globalThis.self?.window === globalThis, hasWindow);
  assert.same(typeof globalThis.self?.window, hasWindow ? 'object' : 'undefined');
  assert.same([globalThis.self?.window][0], hasWindow ? globalThis : undefined);
  // ... and off a CALL root, whose value the read above consumes
  function dh() {
    return globalThis;
  }
  assert.same(dh().self.window?.name, hasWindow ? globalThis.name : undefined);
  // NEGATIVE: a claim reading THROUGH the run consumes it, so the probe folds onto the ponyfill
  assert.deepEqual(globalThis.self?.window.Array.from([1]), [1]);
});

// the same collapse for an ALIAS root (`const g = globalThis; g.self.Array` -> `g.Array`): the chain has
// no `kind:'global'` trigger on the local `g`, so the hop must be dropped through the alias root, keeping
// `g`. `self` / `window` do not exist in Node, so a surviving `g.self.Array` would read an undefined hop
// and throw - this runs ONLY because the alias hop collapsed. covers ctor / static / multi-hop / `self` alias
QUnit.test('global-proxy: alias-rooted .self / .window hop collapses (runs without it in Node)', assert => {
  const g = globalThis;
  assert.same(new g.self.Array(3).length, 3);
  assert.same(new g.self.window.Array(2).length, 2);
  assert.true(g.self.Array.isArray([1]));
  // a COMPUTED const-binding hop (`g[k]`, k = 'self') resolves binding-aware and collapses too
  const k = 'self';
  assert.same(new g[k].Array(6).length, 6);
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- a `self` alias is the test subject
  const s = self;
  assert.same(new s.window.Array(4).length, 4);
});

// a CHAIN-ASSIGNMENT-rooted proxy navigation (`(a = globalThis).self.X`): the emit-side root walk
// must step through the assignment exactly like the canonical descent, dropping the redundant hop
// and keeping the assignment as a harvested prefix. `self` does not exist in Node, so every read
// here runs ONLY because the hop was dropped - a surviving `.self` would read undefined and throw.
// the assignment target must still observe the global object (the pure root it was rewritten to)
QUnit.test('global-proxy: chain-assign-rooted .self hop collapses (runs without it in Node)', assert => {
  let a, b, m, n, d;
  assert.same(typeof (a = globalThis).self.Math.floor, 'function');
  assert.same(a, globalThis);
  assert.same(new (b = globalThis).self.Array(3).length, 3);
  assert.same(b, globalThis);
  assert.same(typeof (m = n = globalThis).self.JSON.stringify, 'function');
  assert.same(m, globalThis);
  assert.same(n, globalThis);
  const g = globalThis;
  assert.true((d = g).self.Array.isArray([1]));
  assert.same(d, g);
  // an instance-method destructure off the assign-rooted chain: the receiver renderer (not the
  // hop drive, which defers to the claimed pattern) must drop the hop; the collapsed receiver
  // stays the method's this-arg
  let w;
  const { flat } = (w = globalThis).self.Array.prototype;
  assert.deepEqual(flat.call([1, [2]]), [1, 2]);
  assert.same(w, globalThis);
});

// a SEQUENCE-wrapped root (`(e++, globalThis).self.X`): the climb from the root identifier must
// mirror the canonical descent through the sequence tail (and a mixed sequence-then-assignment),
// dropping the hop while the prefix effects run in source order. `self` does not exist in Node,
// so these run ONLY because the hop was dropped
QUnit.test('global-proxy: sequence-wrapped root .self hop collapses (runs without it in Node)', assert => {
  let e = 0;
  let q;
  assert.same(typeof (e++, globalThis).self.Math.max, 'function');
  assert.same(e, 1);
  assert.true((e++, q = globalThis).self.Array.isArray([]));
  assert.same(e, 2);
  assert.same(q, globalThis);
  // the inverse nesting order - a SE-bearing sequence INSIDE the assignment RHS - must peel to the
  // same root (the chain-root peel alternates the two peels to fixpoint, not a single pass)
  let r;
  assert.same(typeof (r = (e++, globalThis)).self.JSON.parse, 'function');
  assert.same(e, 3);
  assert.same(r, globalThis);
});

// a `?.` whose subject is entirely proxy navigation over a chain-assign root is dead: the subject
// collapses to the always-defined pure root and the guard drops. `self` does not exist in Node, so
// a kept guard would memoize the raw `.self` hop (undefined) and silently swallow the value
testUnlessDetectLowered('global-proxy: dead optional over chain-assign proxy subject (runs without self in Node)', assert => {
  let q1, q2, q3;
  let c = 0;
  assert.same((q1 = globalThis).self?.Array.prototype.findLast.call([1, 2], it => it < 2), 1);
  assert.same(q1, globalThis);
  assert.same((q2 = globalThis).self?.Array.prototype.at.call([5], 0), 5);
  assert.same(q2, globalThis);
  assert.deepEqual((c++, (q3 = globalThis).self)?.Array.prototype.flat.call([[1], 2]), [1, 2]);
  assert.same(c, 1);
  assert.same(q3, globalThis);
  // bare chain-assign subject with the hop after the `?.`: same collapse, assignment preserved
  let q4;
  assert.true((q4 = globalThis)?.self.Array.prototype.includes.call([7], 7));
  assert.same(q4, globalThis);
  // alias subject: keeps its identifier, drops the hop
  const g = globalThis;
  const flat = g?.self.Array.prototype.flat;
  assert.deepEqual(flat.call([[3], 4]), [3, 4]);
});

// an alias-rooted chain as a method-EXTRACT receiver (no call, no unresolved sibling usage to
// trigger the fallback): the redundant hop must still collapse - `self` does not exist in Node
QUnit.test('global-proxy: alias-rooted method-extract receiver .self hop collapses (runs without it in Node)', assert => {
  const g = globalThis;
  const extractedFindLast = g.self.Array.prototype.findLast;
  assert.same(extractedFindLast.call([1, 2, 3], it => it < 3), 2);
});

// a for-init destructure over a provably-PURE call-rooted proxy chain leaves no effects to sink:
// the discarded sink must not clone the raw `.self` hop (undefined in Node - reading `.Array` off
// it would throw at loop init)
QUnit.test('global-proxy: for-init destructure over pure-call-rooted proxy chain (runs without self in Node)', assert => {
  let out;
  // eslint-disable-next-line no-unreachable-loop -- execute once without spinning if the extracted static is undefined
  for (const { from } = (() => globalThis)().self.Array; !out;) {
    out = from;
    break;
  }
  assert.same(typeof out, 'function');
  assert.deepEqual(out('ab'), ['a', 'b']);
  let out2;
  // eslint-disable-next-line no-unreachable-loop -- execute once without spinning if the extracted static is undefined
  for (const { groupBy } = (() => globalThis)().self.Map; !out2;) {
    out2 = groupBy;
    break;
  }
  assert.same(typeof out2, 'function');
});

// a SEQUENCE-wrapped write host over a raw `.window` hop: the write-target collapse peels the
// sequence tail and drops the hop, exactly as the comma-less spelling does - `window` does not exist
// in Node, so an uncollapsed host is an undefined write target (TypeError at the assignment) where
// the plain spelling silently wrote to the global. one source, one answer, whatever the comma says.
// the sequence SE runs first either way, and exactly once
QUnit.test('global-proxy: SE-tail write host collapses like its comma-less twin', assert => {
  let c = 0;
  (c++, globalThis.window).seTailWriteProbeKey = 42;
  assert.same(globalThis.seTailWriteProbeKey, 42, 'the write lands on the realm global');
  assert.same(c, 1, 'the sequence effect ran once');
  globalThis.window.seTailWritePlainKey = 43;
  assert.same(globalThis.seTailWritePlainKey, 43, 'and the comma-less spelling lands in the same slot');
  delete (0, globalThis.window).seTailWriteProbeKey;
  delete globalThis.seTailWritePlainKey;
  assert.false('seTailWriteProbeKey' in globalThis, 'the delete host collapses too');
  assert.false('seTailWritePlainKey' in globalThis);
});

// a destructure pattern hop that is itself a proxy-global alias peels onto the always-defined
// pure root - `self` does not exist in Node, so an unpeeled residual is a destructure TypeError
QUnit.test('global-proxy: destructure pattern proxy hop peels (runs without self in Node)', assert => {
  const { self: { x } } = globalThis;
  assert.same(x, undefined);
  const { self: { window: { y } } } = globalThis;
  assert.same(y, undefined);
  const { self: { Math: { PI: pi } } } = globalThis;
  assert.same(pi, Math.PI);
});

// a chain-assign optional subject whose VALUE is a proxy-hop navigation: the guard's memoized
// root replaces the raw hop, and the tail's redundant trailing hop must be dropped - `self` /
// `window` do not exist in Node, so an unpeeled re-read off the memo is a TypeError
testUnlessDetectLowered('global-proxy: chain-assign optional value hop tail drops (runs without self in Node)', assert => {
  let q;
  const flat = (q = globalThis.self)?.self.Array.prototype.flat;
  assert.same(typeof flat, 'function');
  assert.deepEqual(flat.call([1, [2]]), [1, 2]);
  assert.same(q, globalThis);
  let w;
  const included = (w = globalThis.self)?.self.Array.prototype.includes.call([1, 2], 2);
  assert.true(included);
  assert.same(w, globalThis);
});

// the same shape whose assigned VALUE ends at a hop core-js does NOT ponyfill (`window`, unlike `self`).
// rooting the collapse THROUGH the assignment reaches the always-defined `globalThis` and says nothing
// about what the assignment stored, so the span must not collapse: the `?.` stays live and the target
// keeps the raw value. erasing the guard ran the tail on the pure root and returned a VALUE where the
// source yields undefined.
// unlike the collapse tests above, the ANSWER here is environment-dependent - `window` is absent in Node
// and present in a browser, and the whole point is that the guard DECIDES rather than being pre-decided.
// so assert against the environment's own `window`, which is what the untouched source would have read
QUnit.test('global-proxy: chain-assign optional value over an unpolyfilled hop keeps its guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w;
  const included = (w = globalThis.window)?.self.Array.prototype.includes.call([1, 2], 2);
  assert.same(included, hasWindow ? true : undefined);
  assert.same(w, globalThis.window);
  let f;
  const flat = (f = globalThis.window)?.self.Array.prototype.flat;
  assert.same(typeof flat, hasWindow ? 'function' : 'undefined');
  assert.same(f, globalThis.window);
});

// A static tail and an instance read observe the same stored terminal probe as a constructor.
// Reversing the hops lands on backed self instead, so the value is defined on every realm.
// the fold is what is under test, so the standalone-post leg (detection on already-lowered text,
// where the chain-assign + `?.` shape no longer exists) stays out, like its siblings above
testUnlessDetectLowered('global-proxy: static and instance tails preserve the stored terminal probe', assert => {
  const hasWindow = globalThis.window !== undefined;
  let k;
  const size = (k = globalThis.self.window)?.Map.length;
  assert.same(size, hasWindow ? globalThis.Map.length : undefined);
  assert.same(k, hasWindow ? globalThis : undefined);
  // the sibling with no tail above the static, and the instance-claim sibling: same receiver,
  // and the three must agree on what the guard stored
  let m;
  const ctor = (m = globalThis.self.window)?.Map;
  assert.same(ctor, hasWindow ? globalThis.Map : undefined);
  assert.same(m, hasWindow ? globalThis : undefined);
  let n;
  const fixed = (n = globalThis.self.window)?.Number.MAX_SAFE_INTEGER.toFixed(1);
  assert.same(fixed, hasWindow ? Number.MAX_SAFE_INTEGER.toFixed(1) : undefined);
  assert.same(n, hasWindow ? globalThis : undefined);
  // The reversed run ends on backed self, not the environment probe.
  let r;
  const reversed = (r = globalThis.window.self)?.Map.length;
  assert.same(reversed, globalThis.Map.length);
  assert.same(r, globalThis);
});

// An optional over a nested sequence keeps its environment guard. A stored backed value
// follows the store's own landing rule. Every prefix effect still runs exactly once.
testUnlessDetectLowered('global-proxy: kept-sequence tail follows the kept-value canon', assert => {
  const hasWindow = globalThis.window !== undefined;
  let c = 0;
  let d = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the nested sequence shape is under test
  const at = (d++, (c++, globalThis.window.self))?.Array.prototype.at;
  assert.same(typeof at, hasWindow ? 'function' : 'undefined');
  assert.same(c, 1);
  assert.same(d, 1);
  // eslint-disable-next-line @stylistic/no-extra-parens -- the nested sequence shape is under test
  const backed = (d++, (c++, globalThis.self))?.Array.prototype.at;
  assert.same(typeof backed, 'function');
  assert.same(c, 2);
  assert.same(d, 2);
  // a static-FALLBACK tail over the sequence-carried probe: the guard decides on the probe, so
  // the tail read runs exactly where the environment has `window` - erasing it ran the read on
  // the branch native skips
  // eslint-disable-next-line @stylistic/no-extra-parens -- the nested sequence shape is under test
  const arity = (d++, (c++, globalThis.window))?.Map.length;
  assert.same(typeof arity, hasWindow ? 'number' : 'undefined');
  assert.same(c, 3);
  assert.same(d, 3);
  // Storing the backed self tail does not create a terminal environment probe.
  let k;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the nested sequence shape is under test
  const stored = (d++, (c++, k = globalThis.window.self))?.Map.name;
  assert.same(k, globalThis);
  assert.notSame(stored, undefined);
  assert.same(c, 4);
  assert.same(d, 4);
});

// the assigned VALUE of a chain-assign receiver follows the flat value rule: a fully ponyfilled
// navigation stores the leaf's own ponyfill (the global object either way - what the assertion
// checks is that the claim above it still resolves and the assignment still runs), a sequence
// value runs its prefix exactly once, and a value stepping onto a NON-global keeps the raw read
QUnit.test('global-proxy: static claim over a chain-assign value keeps the assignment and its effects', assert => {
  let q;
  const Ctor = (q = globalThis.self).Map;
  assert.same(typeof Ctor, 'function');
  const stored = new Ctor();
  stored.set(1, 2);
  assert.same(stored.get(1), 2);
  assert.same(q, globalThis);
  // the claimed static under a tail: the claim rides the collapsed value, the assignment stays
  let t;
  assert.same((t = globalThis.self).Number.MAX_SAFE_INTEGER.toFixed(1), globalThis.Number.MAX_SAFE_INTEGER.toFixed(1));
  assert.same(t, globalThis);
  // a sequence value: the prefix effect runs exactly once, ahead of the leaf
  const log = [];
  let s;
  const seqCtor = (s = (log.push('e'), globalThis.self)).Map;
  assert.same(typeof seqCtor, 'function');
  assert.deepEqual(log, ['e']);
  assert.same(s, globalThis);
  // a value navigating onto a NON-global (`Math`) is not the global object: the member read
  // stays raw and answers what the source answers
  let v;
  const notGlobal = (v = globalThis.Math).Map;
  assert.same(notGlobal, undefined);
  assert.same(v, globalThis.Math);
});

// the same value ending at a hop core-js does NOT ponyfill: that hop is READ THROUGH the `self`
// ponyfill, so it folds onto it and the assignment stores the ponyfill - not the environment's own
// `window` slot, which a window-less realm answers `undefined` for. an inner write BELOW the hop is
// the exception: what the outer stores is the read off THAT write, and the environment answers it
QUnit.test('global-proxy: chain-assign value collapses the erasable hop and keeps the tail read', assert => {
  const hasWindow = globalThis.window !== undefined;
  let u;
  const viaWindow = (u = globalThis.self.window).Map;
  assert.same(typeof viaWindow, 'function');
  assert.same(u, globalThis);
  // the mid-chain write survives the collapse beside the outer one
  let a, b;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the paren-wrapped inner write IS the form under test
  const nested = (a = (b = globalThis.self.window)).Map;
  assert.same(typeof nested, 'function');
  assert.same(a, globalThis);
  assert.same(b, a);
  // an inner write BELOW a hop of the outer value: the innermost collapses to the ponyfill,
  // the outer stores the raw read off it
  let m, n;
  const belowHop = (m = (n = globalThis.self).window)?.Map;
  assert.same(typeof belowHop, hasWindow ? 'function' : 'undefined');
  assert.same(n, globalThis);
  assert.same(m, hasWindow ? globalThis.window : undefined);
  // a static VALUE claim leaves the `=` buried under the claim's receiver hops: the collapse
  // digs the assignment out - the claim resolves through the ponyfill, the assignment stores
  // the tail read, and a sequence prefix still runs exactly once
  let c;
  assert.same((c = globalThis.self.window).Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
  assert.same(c, globalThis);
  const log = [];
  let d;
  assert.deepEqual((d = (log.push('p'), globalThis).self.window).Array.of(7), [7]);
  assert.deepEqual(log, ['p']);
  assert.same(d, globalThis);
  // the fallback rewrite (a member outside the known statics) re-emits the same buried
  // assignment beside the receiver swap, collapsed by the same rule
  let e;
  assert.same((e = globalThis.self.window).Promise.noSuchStatic, undefined);
  assert.same(e, globalThis);
  // a sequence AROUND the assignment (not inside its value): the claim still fires through
  // the kept assignment, and the prefix effect runs exactly once
  log.length = 0;
  let f;
  // eslint-disable-next-line sonarjs/no-redundant-parentheses -- the paren-sealed sequence IS the form under test
  const aroundCtor = ((log.push('s'), f = globalThis.self.window)).Map;
  assert.same(typeof aroundCtor, 'function');
  assert.deepEqual(log, ['s']);
  assert.same(f, globalThis);
});

// A sequence prefix does not erase the terminal probe observed by an optional read.
// the lowering rewrites the `?.` into a temp-var ternary whose memoized test is a claimless
// value position - the open claimless-value canon - so the lowered leg sits this one out
testUnlessDetectLowered('global-proxy: guarded seq-around chain-assign value collapses in the test (runs without self in Node)', assert => {
  const hasWindow = globalThis.window !== undefined;
  const log = [];
  let g;
  const aroundGuardCtor = (log.push('g'), g = globalThis.self.window)?.Map;
  assert.same(typeof aroundGuardCtor, hasWindow ? 'function' : 'undefined');
  assert.deepEqual(log, ['g']);
  assert.same(g, hasWindow ? globalThis : undefined);
});

// a stored target the module also READS takes the same value canon as the unread twin: the
// reads classify through the stored guard conditional, so their own claims and guards survive
// the collapse. a claim ABSENT from the definitions (`BigInt` has no pure entry) leaves the
// ride guarded off the stored value instead of folding it onto a defined read; the plain-nav
// ride without an assignment guards identically. an ALIAS root stores the same canon, and a
// destructure host replays the kept assignment through it
testUnlessDetectLowered('global-proxy: read-target stored values, absent-claim rides, alias and destructure hosts', assert => {
  const hasWindow = globalThis.window !== undefined;
  // a PLAIN stored nav is the proxy global it navigates, so the store holds that global on either
  // host and the `?.` above it never fires - the same answer the bare read of the same nav gives, and
  // the same one on every pipeline (pre / post / pre+post). only a nav carrying a live `?.` keeps a
  // conditional store (the rows below)
  let k1;
  const proto = (k1 = globalThis.window.self)?.Object.getPrototypeOf({});
  assert.same(proto, Object.getPrototypeOf({}), 'the claim runs off the collapsed store');
  assert.same(k1, globalThis, 'and the store holds the realm global');
  // the read-then-claim twin: the alias read resolves its statics through the stored value
  let nav;
  // eslint-disable-next-line prefer-const -- the assignment-form write IS the shape under test
  nav = globalThis.window?.self.window;
  assert.same(nav?.Array.of(31).at(0), hasWindow ? 31 : undefined);
  // the definitions-absent leaf claim, assigned and plain
  /* eslint-disable es/no-bigint -- the definitions-ABSENT claim is the shape under test; the
     value is only read and compared, never invoked, so absent engines compare undefined */
  let kv;
  // The stored run ends in a terminal probe, and the optional observes that stored value
  // even when the following name has no pure entry.
  const big = (kv = globalThis.window.self.window)?.BigInt;
  assert.same(big, hasWindow ? globalThis.BigInt : undefined);
  assert.same(kv, hasWindow ? globalThis : undefined);
  // the BARE twin of the same nav answers the realm on every host: with no write observing the
  // read, the plain hops collapse whole and the `?.` over the folded value guards nothing - the
  // proxy-collapse assumption, which the STORE above is the one exception to
  assert.same(globalThis.window.self.window?.BigInt, globalThis.BigInt);
  /* eslint-enable es/no-bigint -- end of the absent-claim forms */
  // the alias-rooted stored value
  const galias = globalThis;
  let ka;
  const aliased = (ka = galias.window.self)?.Object.isExtensible({});
  assert.same(aliased, true, 'an alias-rooted store collapses the same way');
  assert.same(ka, globalThis, 'and holds the same global');
  // the destructure host over a stored value: the lift replays the kept assignment through
  // the same canon instead of freezing raw hops into what the binding stores
  let kd;
  const Extracted = (() => {
    const { Map: M } = kd = globalThis.self;
    return M;
  })();
  assert.same(typeof Extracted, 'function');
  assert.same(kd, globalThis);
  // reads in a braced-if body and a later function body claim through the rendered value
  // exactly like the raw source classifies them - the render IS the navigation it replaced
  let kf;
  // eslint-disable-next-line prefer-const -- the assignment-form write IS the shape under test
  kf = globalThis.window?.self.window;
  let branched;
  if (kf) {
    branched = kf.Array.from('cd');
  }
  assert.deepEqual(branched, hasWindow ? ['c', 'd'] : undefined);
  function readsLater() {
    return kf.Object.entries({ q: 1 });
  }
  if (hasWindow) assert.deepEqual(readsLater(), [['q', 1]]);
});

// the effect pipeline decides WHO re-emits an effect the fold discards, and only running the output
// says whether the order survived. these are the four consumer shapes the decision has: an effect in
// a computed key under a guard, effects on both sides of a claimed call, a receiver effect paired
// with a key effect, and two keyed hops in one chain
QUnit.test('global-proxy: discarded effects keep their source order', assert => {
  const log = [];
  const o = { list: [1, [2]] };
  // eslint-disable-next-line @stylistic/no-extra-parens -- the sequence receiver IS the form under test
  const folded = (log.push('r'), o).list[(log.push('k'), 'flat')]();
  assert.deepEqual(folded, [1, 2]);
  assert.deepEqual(log, ['r', 'k']);

  log.length = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the sequence keys ARE the form under test
  const two = globalThis[(log.push('g'), 'Array')][(log.push('o'), 'of')](7).at(0);
  assert.same(two, 7);
  assert.deepEqual(log, ['g', 'o']);

  log.length = 0;
  const both = globalThis.self.Array.of(log.push('a')).at(log.push('b') - 2);
  assert.same(both, 1);
  assert.deepEqual(log, ['a', 'b']);

  log.length = 0;
  let held;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the chain-assign receiver IS the form under test
  const keyed = (held = globalThis.self)[(log.push('key'), 'Array')].from([1, 2]).at(-1);
  assert.same(keyed, 2);
  assert.deepEqual(log, ['key']);
  assert.same(held, globalThis);
});

// nested instance dispatch on a polyfillable-global chain: the inner `.name` GET sits inside the
// receiver of an outer instance dispatch, and the outer's receiver collapse must recompose the
// inner rewrite - this class used to crash the build or silently drop the inner polyfill
QUnit.test('global-proxy: nested instance dispatch composes', assert => {
  assert.same(globalThis.self.Array.prototype.at.name.at(0), 'a');
  assert.true(globalThis?.Array.prototype.includes.name.includes('incl'));
  // optional on a mid hop: an absent namespace short-circuits, and the chain root's rename
  // must survive into the guard rather than leak a raw global
  assert.same(globalThis.absentNs?.name.at(0), undefined);
});

// kept-assign roots with nested dispatch: the memo re-reads a blind tail verbatim (short-
// circuiting where the environment lacks the hop), and a claimable static under a NON-optional
// kept assignment reads through the ponyfill - the claim shape has no `?.`, so it survives
// transpile-lowering intact and runs in every leg. each line used to crash the build, strand a
// dead import, or read a raw global off-engine
QUnit.test('global-proxy: kept-assign root nested dispatch and claims', assert => {
  const hasWindow = globalThis.window !== undefined;
  let t;
  const triple = (t = globalThis.window)?.self.Array.prototype.at.name.at(0);
  assert.same(triple, hasWindow ? 'a' : undefined);
  assert.same(t, globalThis.window);
  let c;
  const fromTail = (c = globalThis.window)?.self.Array.from([2]).at(0);
  assert.same(fromTail, hasWindow ? 2 : undefined);
  assert.same(c, globalThis.window);
  const setName = Set.name;
  const mapName = Map.name;
  let s;
  const ctorLeaf = (s = globalThis.window)?.self.Set.name.includes(setName.at(0));
  assert.same(ctorLeaf, hasWindow ? true : undefined);
  assert.same(s, globalThis.window);
  // non-optional kept assignment: the claim reads the ponyfill under the shared collapse
  // assumption even where the environment has no `window` value to navigate
  let m;
  const claimed = (m = globalThis.window).self.Map.name;
  assert.same(claimed, mapName);
  assert.same(m, globalThis.window);
  // DOUBLE proxy hop with an instance-GET tail: the claim's guard must climb above the outer
  // instance wrappers - a guard left inside the wrapper argument hands `void 0` to the helper
  // and throws exactly where the native chain short-circuits
  let d;
  const doubleHop = (d = globalThis.window)?.self?.self.Set.name;
  assert.same(doubleHop, hasWindow ? setName : undefined);
  assert.same(d, globalThis.window);
  let e;
  const doubleHopTail = (e = globalThis.window)?.self?.self.Map.name.at(0);
  assert.same(doubleHopTail, hasWindow ? mapName.at(0) : undefined);
  assert.same(e, globalThis.window);
  // computed key-SE must NOT run when the chain short-circuits (native skips the key eval)
  let f;
  let keyRuns = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: its SE must ride the guard
  const doubleHopKeySe = (f = globalThis.window)?.self?.self.Set[(keyRuns++, 'name')];
  assert.same(doubleHopKeySe, hasWindow ? setName : undefined);
  assert.same(keyRuns, hasWindow ? 1 : 0);
  assert.same(f, globalThis.window);
  // STACKED keys: the outer key SE observes the fully-evaluated inner receiver (k1 before k2);
  // on short-circuit neither runs
  let g;
  const keyLog = [];
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEYS are the subject: their order is asserted
  const doubleHopKeyStack = (g = globalThis.window)?.self?.self.Map[(keyLog.push('k1'), 'name')][(keyLog.push('k2'), 'at')](0);
  assert.same(doubleHopKeyStack, hasWindow ? mapName.at(0) : undefined);
  assert.deepEqual(keyLog, hasWindow ? ['k1', 'k2'] : []);
  assert.same(g, globalThis.window);
  // combined optional-call chain over the claim: the root guard hoists into the outer test -
  // fed to the helper it would throw exactly on this short-circuit path
  let h;
  const combinedTail = (h = globalThis.window)?.self?.self.Array.of(1).flat?.().at?.(0);
  assert.same(combinedTail, hasWindow ? 1 : undefined);
  assert.same(h, globalThis.window);
  let i;
  const optionalAccessTail = (i = globalThis.window)?.self?.self.Array.of(2)?.flat?.();
  assert.deepEqual(optionalAccessTail, hasWindow ? [2] : undefined);
  assert.same(i, globalThis.window);
  // nested combined chains: every inner guard hoists transitively - each level would throw
  // on this short-circuit path if left inside a helper argument
  let j;
  const nestedCombined = (j = globalThis.window)?.self?.self.Array.of(5).flat?.().map?.(x => x + 1).at?.(0);
  assert.same(nestedCombined, hasWindow ? 6 : undefined);
  assert.same(j, globalThis.window);
});

// a probe below a hop the build serves still short-circuits the whole chain: the doubled `self` hop's
// `?.` is dead once substituted, so the kept write's own probe takes the guard - where `window` is
// absent a user read past it answers undefined instead of reading off the void store
QUnit.test('global-proxy: a probe below a served hop keeps the guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  withRealmSlot('e2eHopBox', { list: [[5]], pick: () => [[6]] }, () => {
    let k;
    const instanceClaim = (k = globalThis.window)?.self?.self.e2eHopBox.pick().at(0);
    assert.deepEqual(instanceClaim, hasWindow ? [6] : undefined);
    assert.same(k, globalThis.window);
    let m;
    const combinedClaim = (m = globalThis.window)?.self?.self.e2eHopBox.list.flat?.().findLast(Boolean);
    assert.same(combinedClaim, hasWindow ? 5 : undefined);
    assert.same(m, globalThis.window);
  });
});

// value-RESOLVABLE captured roots (a kept assignment storing the global itself, an IIFE returning
// it): the guard passes and the tail claims through the ponyfill. transpile-lowering desugars the
// `?.` into a ternary alias, and the trusted-write follow resolves the alias through the ternary
// test (structural read-after-write proof), so the LOWERED legs run this too - each line used to
// throw on the raw `.self` tail there
QUnit.test('global-proxy: resolvable captured roots claim through the ponyfill', assert => {
  let g;
  assert.same((g = globalThis)?.self.Set.name, Set.name);
  assert.same(g, globalThis);
  let f;
  assert.same((f = globalThis)?.self.Array.from([3]).at(-1), 3);
  assert.same(f, globalThis);
  assert.same((() => globalThis)()?.self.Array.from([1]).at(0), 1);
  assert.same((() => globalThis)()?.self.Array.prototype.includes.name.at(0), 'i');
  // return-hosted spelling: lowering leaves the guard inside a ReturnStatement, which the
  // placement walk accepts as an unconditional host
  let q;
  function viaReturn() {
    return (q = globalThis)?.self.WeakMap.name;
  }
  assert.same(viaReturn(), WeakMap.name);
  assert.same(q, globalThis);
});

// the COMPUTED-leaf twin of the kept guard: the erased optional hops re-hang their `?.` onto a
// `['Array']` leaf, and the connector must keep the computed spelling - a bare `?[` does not even
// parse, so getting this wrong is a build break rather than a wrong value. the answer stays
// environment-dependent exactly like the dotted twin above
QUnit.test('global-proxy: kept optional guard re-hung on a computed leaf', assert => {
  const hasWindow = globalThis.window !== undefined;
  let a;
  // eslint-disable-next-line dot-notation -- the computed spelling IS the subject here
  const indexed = (a = globalThis.window)?.self?.self['Array'].prototype.indexOf.call([2], 2);
  assert.same(indexed, hasWindow ? 0 : undefined);
  assert.same(a, globalThis.window);
  let b;
  // eslint-disable-next-line dot-notation -- the computed spelling IS the subject here
  const made = (b = globalThis.window)?.self['Array'].from([3]);
  assert.same(hasWindow ? made[0] : made, hasWindow ? 3 : undefined);
  assert.same(b, globalThis.window);
});

// the UNGUARDED twin of the same value: with no `?.` there is nothing to short-circuit, so an off-browser
// read throws exactly as the source does - the collapse must decline rather than rescue it off the pure
// root. the ponyfilled twin (`(s = globalThis.self)`) still collapses and still runs in Node: core-js
// DEFINES `self`, so its value provably is the global. that split is the whole rule
testUnlessDetectLowered('global-proxy: unguarded chain-assign over an unpolyfilled hop stays faithful', assert => {
  const hasWindow = globalThis.window !== undefined;
  let n;
  function readWindowValued() {
    return (n = globalThis.window).self.Array.prototype.flat.call([1, [2]]);
  }
  if (hasWindow) assert.deepEqual(readWindowValued(), [1, 2]);
  else assert.throws(readWindowValued, TypeError);
  assert.same(n, globalThis.window);
  // the ponyfilled value collapses in both environments
  let s;
  assert.same((s = globalThis.self).self.Array.prototype.at.call([9], 0), 9);
  assert.same(s, globalThis);
  let m, k;
  assert.true((m = k = globalThis).self.Array.prototype.includes.call([7], 7));
  assert.same(m, globalThis);
  assert.same(k, globalThis);
  // the DESTRUCTURE-source shape drops the nav and keeps the static - which global named it does not matter
  // - but the READ it discards is one the source performed on the stored value, and off-browser THAT is what
  // throws. so the consume re-emits it beside the kept write, at any hop depth and in either spelling: the
  // store's own value decides, never the run standing over it
  let d;
  function destructureWindowValued() {
    const { of } = (d = globalThis.window).self.Array;
    return of;
  }
  if (hasWindow) assert.same(typeof destructureWindowValued(), 'function');
  else assert.throws(destructureWindowValued, TypeError, 'the discarded read throws where the source did');
  assert.same(d, globalThis.window);
  let o;
  function destructureOverOptionalHop() {
    // eslint-disable-next-line no-unsafe-optional-chaining -- the short-circuit's own throw is the subject
    const { of } = (o = globalThis.window).self?.window.Array;
    return of;
  }
  if (hasWindow) assert.same(typeof destructureOverOptionalHop(), 'function');
  else assert.throws(destructureOverOptionalHop, TypeError, 'and so does the optional spelling of the same run');
  assert.same(o, globalThis.window);
  // a store the realm ALWAYS fills has nothing to throw: the read over it is the vacuous one, and the
  // extraction binds the ponyfill in every environment
  let g;
  function destructureOverDefinedStore() {
    const { of } = (g = globalThis).self.Array;
    return of;
  }
  assert.same(typeof destructureOverDefinedStore(), 'function');
  assert.same(g, globalThis);
  // an effect the source ran BEFORE the discarded read runs exactly ONCE, and the store write runs
  // before the discarded read throws off-window (or binds the ponyfill on-window)
  const prefixRuns = [];
  let s1 = 'unwritten';
  function discardOverSequencePrefix() {
    const { of } = (prefixRuns.push('pre'), (s1 = globalThis.window).Array);
    return of;
  }
  if (hasWindow) assert.same(typeof discardOverSequencePrefix(), 'function');
  else assert.throws(discardOverSequencePrefix, TypeError, 'off-window discarded read throws TypeError');
  assert.same(prefixRuns.length, 1, 'the prefix effect ran exactly once');
  assert.same(s1, globalThis.window, 'and the store holds what the source stored');
  // ... and the same for a CONSTRUCTOR key, whose extraction reads nothing off the store at all:
  // what the consume owes is the discarded read, not the binding it hands back
  let c;
  function destructureCtorKeyOverStore() {
    const { Map: M } = (c = globalThis.window).self;
    return M;
  }
  if (hasWindow) assert.same(typeof destructureCtorKeyOverStore(), 'function');
  else assert.throws(destructureCtorKeyOverStore, TypeError, 'the constructor key owes the same read');
  assert.same(c, globalThis.window);
  // an effect the sequence around a kept root carries is not the assignment: the root re-emits itself, but
  // that effect still has to run, exactly once, before the guard tests the value
  let count = 0;
  let sq;
  function seAroundKeptRoot() {
    return (count++, sq = globalThis.window)?.self.Array.prototype.findIndex.call([1], x => x === 1);
  }
  assert.same(seAroundKeptRoot(), hasWindow ? 0 : undefined);
  assert.same(count, 1);
  assert.same(sq, globalThis.window);
  // Effects inside a stored value and a native computed hop run once in source order.
  let log = [];
  let va;
  function effectInsideValue() {
    return (va = (log.push('v'), globalThis.window)).self.Array.prototype.flat.call([1, [2]]);
  }
  if (hasWindow) assert.deepEqual(effectInsideValue(), [1, 2]);
  else assert.throws(effectInsideValue, TypeError);
  assert.deepEqual(log, ['v']);
  assert.same(va, globalThis.window);
  log = [];
  let kb;
  function effectInHopKey() {
    // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence key is the native fallback under test
    return (kb = globalThis.window)?.[(log.push('k'), 'self')].Array.prototype.at.call([5], 0);
  }
  // The effectful key stays in the native read, past the guard and before the instance claim.
  if (hasWindow) assert.same(effectInHopKey(), 5);
  else assert.same(effectInHopKey(), undefined);
  assert.same(kb, globalThis.window);
  // the key only evaluates past the guard - absent window short-circuits before it, as the source does
  assert.deepEqual(log, hasWindow ? ['k'] : []);
  // a wrapper SEALS an optional chain: what follows it reads unconditionally off the guarded result, so an
  // absent window throws rather than short-circuits. re-hanging the guard onto the collapsed root must keep
  // that seal - letting the rest of the chain go optional too would swallow a throw the source performs
  let wd;
  function sealedByWrapper() {
    // eslint-disable-next-line no-unsafe-optional-chaining -- the throw-on-short-circuit IS the subject here
    return ((wd = globalThis.window)?.self).Array.prototype.findLast.call([1], x => x === 1);
  }
  if (hasWindow) assert.same(sealedByWrapper(), 1);
  else assert.throws(sealedByWrapper, TypeError);
  assert.same(wd, globalThis.window);
  // the well-known-symbol strand collapses the same receiver on its own: it must answer for the object the
  // source named, not read the symbol off OUR global and discard the assigned one
  let it;
  function symbolOffWindowValued() {
    return (it = globalThis.window).self[Symbol.iterator];
  }
  if (hasWindow) assert.same(symbolOffWindowValued(), globalThis.window[Symbol.iterator]);
  else assert.throws(symbolOffWindowValued, TypeError);
  assert.same(it, globalThis.window);
});

// the WRITE twin of the faithful reads above: every write host through the stored probe acts on
// the stored value, so off-window it throws where the source throws and reaches no realm slot
testUnlessDetectLowered('global-proxy: a write through a stored window probe lands on the store', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    let w;
    function lands(name, write) {
      let thrown = null;
      try {
        write();
      } catch (error) {
        thrown = error instanceof TypeError ? 'TypeError' : 'other';
      }
      try {
        assert.same(thrown, live ? null : 'TypeError', `${ name } throws only off-window`);
        assert.same(Object.hasOwn(globalThis, name), live, `${ name } reaches the realm only through a window`);
        assert.same(w, globalThis.window, `${ name } keeps the store`);
      } finally {
        delete globalThis[name];
      }
    }
    const key = 'e2eStoredProbeKeyed';
    lands('e2eStoredProbeAssigned', () => { (w = globalThis.window).self.e2eStoredProbeAssigned = 1; });
    lands(key, () => { (w = globalThis.window).self[key] = 1; });
    lands('e2eStoredProbeUpdated', () => { (w = globalThis.window).self.e2eStoredProbeUpdated++; });
    lands('e2eStoredProbeDefaulted', () => { (w = globalThis.window).self.e2eStoredProbeDefaulted ||= 1; });
    // eslint-disable-next-line unicorn/no-unreadable-array-destructuring -- a member pattern target is the form under test
    lands('e2eStoredProbeElement', () => { [(w = globalThis.window).self.e2eStoredProbeElement] = [1]; });
    lands('e2eStoredProbeProperty', () => { ({ v: (w = globalThis.window).self.e2eStoredProbeProperty } = { v: 1 }); });
    lands('e2eStoredProbeHead', () => { for ((w = globalThis.window).self.e2eStoredProbeHead of [1]); });
    lands('e2eStoredProbeDeep', () => { (w = globalThis.window).self.self.e2eStoredProbeDeep = 1; });
    // eslint-disable-next-line dot-notation -- the computed literal hop key is the form under test
    lands('e2eStoredProbeComputed', () => { (w = globalThis['window']).self.e2eStoredProbeComputed = 1; });
  });
});

// ... and through a store whose probe a CALL reads off the realm, or which the source wraps with a
// prefix of its own: the write still acts on the stored value, and the prefix runs once
testUnlessDetectLowered('global-proxy: a write through a call-rooted or prefixed window store lands on the store', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    let w;
    let runs = 0;
    function prefix() {
      runs++;
    }
    function lands(name, write) {
      let thrown = null;
      try {
        write();
      } catch (error) {
        thrown = error instanceof TypeError ? 'TypeError' : 'other';
      }
      try {
        assert.same(thrown, live ? null : 'TypeError', `${ name } throws only off-window`);
        assert.same(Object.hasOwn(globalThis, name), live, `${ name } reaches the realm only through a window`);
        assert.same(w, globalThis.window, `${ name } keeps the store`);
      } finally {
        delete globalThis[name];
      }
    }
    const owner = { realm() { return globalThis; } };
    lands('e2eCallStoreArrow', () => { (w = (() => globalThis)().window).self.e2eCallStoreArrow = 1; });
    lands('e2eCallStoreUpdated', () => { (w = (() => globalThis)().window).self.e2eCallStoreUpdated++; });
    lands('e2eCallStoreProperty', () => { ({ v: (w = (() => globalThis)().window).self.e2eCallStoreProperty } = { v: 1 }); });
    lands('e2eCallStoreDeep', () => { (w = (() => globalThis)().window).self.self.e2eCallStoreDeep = 1; });
    lands('e2eCallStoreMember', () => { (w = owner.realm().window).self.e2eCallStoreMember = 1; });
    lands('e2eCallStorePrefixed', () => { (prefix(), w = globalThis.window).self.e2eCallStorePrefixed = 1; });
    assert.same(runs, 1, 'the prefix runs once');
  });
});

// ... and the READ twin spelled with a computed hop key: the store still holds the environment probe,
// so the read through it keeps the throw the source has off-window, whatever spells the key
testUnlessDetectLowered('global-proxy: a read through a stored window probe keeps its throw whatever spells the key', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    let w;
    const key = 'window';
    function reads(name, read) {
      let thrown = null;
      try {
        read();
      } catch (error) {
        thrown = error instanceof TypeError ? 'TypeError' : 'other';
      }
      assert.same(thrown, live ? null : 'TypeError', `${ name } throws only off-window`);
      assert.same(w, globalThis.window, `${ name } keeps the store`);
    }
    // eslint-disable-next-line dot-notation -- the computed literal hop key is the form under test
    reads('a literal key', () => (w = globalThis['window']).self.e2eStoredProbeRead);
    reads('a bound key', () => (w = globalThis[key]).self.e2eStoredProbeRead);
    // eslint-disable-next-line dot-notation -- the computed literal hop key is the form under test
    reads('a deeper run', () => (w = globalThis['window']).self.self.e2eStoredProbeRead);
  });
});

// a guarded receiver reading a probe run on answers off the realm the probe read: the realm hops past
// the probe re-test nothing, and a slot read off the run is the realm's own
QUnit.test('global-proxy: a probe run read on through realm hops answers off the realm', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    assert.deepEqual(globalThis.window?.window?.Array.of(2).flat(), live ? [2] : undefined, 'no backed hop');
    assert.same(globalThis.window?.self.window?.Array.of(3).at(-1), live ? 3 : undefined, 'an unbacked hop over a backed one');
    assert.same(globalThis.window?.window?.window?.Array.of(4).includes(4), live ? true : undefined, 'a deeper run');
    withRealmSlot('e2eProbeRunBox', [5], () => {
      assert.same(globalThis.window?.window?.e2eProbeRunBox.at(0), live ? 5 : undefined, 'a slot read off the run');
    });
  });
});

// a `delete` through a SEALED probe run read on by a `?.` realm hop acts only behind a present window,
// and reaches the realm slot there
testUnlessDetectLowered('global-proxy: a delete through a sealed probe run read on optionally', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    withRealmSlot('e2eSealedRunSlot', 1, () => {
      // eslint-disable-next-line @stylistic/no-extra-parens -- the seal under the optional continuation is the form under test
      assert.true(delete (globalThis.window?.self)?.window.e2eSealedRunSlot, 'an unbacked hop past the seal');
      assert.same(Object.hasOwn(globalThis, 'e2eSealedRunSlot'), !live, 'deletes only behind a present window');
    });
    withRealmSlot('e2eSealedCallSlot', 1, () => {
      // eslint-disable-next-line @stylistic/no-extra-parens -- the seal under the optional continuation is the form under test
      assert.true(delete ((() => globalThis)().window?.self)?.window.e2eSealedCallSlot, 'a call root');
      assert.same(Object.hasOwn(globalThis, 'e2eSealedCallSlot'), !live, 'the call root deletes only behind a window');
    });
    // a PLAIN read past the seal is the source's own throw off-window, a `?.` further on included
    let thrown = null;
    try {
      // eslint-disable-next-line no-unsafe-optional-chaining -- the throw of a read past the sealed short-circuit is under test
      delete (globalThis.window?.self).window?.Array.of(1).e2eSealedPlainSlot;
    } catch (error) {
      thrown = error instanceof TypeError ? 'TypeError' : 'other';
    }
    assert.same(thrown, live ? null : 'TypeError', 'a plain read past the seal throws only off-window');
  });
});

// an SE-bearing init no longer blocks the proxy-hop fold: the effect replays exactly once
// ahead of the re-anchored read, and the folded `self` hop answers where the raw residual
// read `.self` off the pure root would throw (self is absent in Node)
testUnlessDetectLowered('proxy-hop: SE-prefixed init folds the self hop and replays the effect once', assert => {
  let calls = 0;
  function eff() { calls += 1; }
  const { self: { totallyCustomKeyA: v } } = (eff(), globalThis);
  assert.same(typeof v, 'undefined');
  assert.same(calls, 1);
  // chain-assignment init: the binding update replays whole and the hop still folds
  let q;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the paren-wrapped chain-assignment INIT is the form under test
  const { self: { totallyCustomKeyB: v2 } } = (q = globalThis);
  assert.same(typeof v2, 'undefined');
  assert.same(q, globalThis);
  // ctor-key zero-extraction residual: the prefix runs before the re-anchored read, once
  const order = [];
  const { Set: { totallyCustomKeyC: v3 } } = (order.push('se'), globalThis);
  order.push('after');
  assert.same(typeof v3, 'undefined');
  assert.deepEqual(order, ['se', 'after']);
  // assignment-form host: the cascade lifts the prefix once and the hop still folds
  let v4;
  // eslint-disable-next-line prefer-const -- the init-less `let` + destructuring WRITE is the form under test
  ({ self: { totallyCustomKeyD: v4 } } = (eff(), globalThis));
  assert.same(typeof v4, 'undefined');
  assert.same(calls, 2);
  // assignment-form + chain-assignment: the rescued assignment replays whole
  let q5, v5;
  // eslint-disable-next-line prefer-const, @stylistic/no-extra-parens -- the destructuring WRITE with a paren-wrapped chain-assignment INIT is the form under test
  ({ self: { totallyCustomKeyE: v5 } } = (q5 = globalThis));
  assert.same(typeof v5, 'undefined');
  assert.same(q5, globalThis);
  // deferred host buried in a consumed init's prefix: the fold reaches it and the chain
  // setup survives on both the binding and the effect count
  let q6, v6;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the buried assignment host + chain INIT are the forms under test
  const { keys: pickedKeys } = (({ self: { totallyCustomKeyF: v6 } } = (q6 = globalThis)), Object);
  assert.same(typeof pickedKeys, 'function');
  assert.same(typeof v6, 'undefined');
  assert.same(q6, globalThis);
  // bodyless-if host: the effect stays CONDITIONAL - the untaken branch runs nothing
  let v7;
  const before = calls;
  if (globalThis.neverSetFlagSeInit) ({ self: { totallyCustomKeyG: v7 } } = (eff(), globalThis));
  assert.same(calls, before);
  assert.same(typeof v7, 'undefined');
  // for-init-buried host: the fold reaches the sink's re-embedded slot - the self hop
  // answers off-engine and the chain setup lands on the binding
  let q8, v8, out8;
  // eslint-disable-next-line @stylistic/no-extra-parens, no-unreachable-loop -- buried assignment host + chain INIT + single-step loop
  for (const { keys: fk } = (({ self: { totallyCustomKeyH: v8 } } = (q8 = globalThis)), Object); !out8;) {
    out8 = fk;
    break;
  }
  assert.same(typeof out8, 'function');
  assert.same(typeof v8, 'undefined');
  assert.same(q8, globalThis);
  // multi-declarator host: the replayed effect stays BETWEEN sibling inits (a lift to the
  // declaration would hoist it above the pre-sibling, reordering the native evaluation)
  const ord = [];
  function mark(tag) {
    ord.push(tag);
    return tag;
  }
  // eslint-disable-next-line @stylistic/one-var-declaration-per-line -- the multi-declarator HOST is the form under test
  const sA = mark('a'), { self: { totallyCustomKeyI: v9 } } = (mark('se'), globalThis), sB = mark('b');
  assert.deepEqual(ord, ['a', 'se', 'b']);
  assert.same(typeof v9, 'undefined');
  assert.same(sA, 'a');
  assert.same(sB, 'b');
  // a symbol-iterator leaf in a buried host folds to the synth read off the anchored ctor
  // (a WeakSet constructor is not iterable - undefined on any engine), with the residual
  // sibling read first and the prefix effect exactly once
  let it10, cWS10;
  const preSym = calls;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the buried assignment host is the form under test
  const { keys: symKeys } = (({ WeakSet: { [Symbol.iterator]: it10, totallyCustomKeyJ: cWS10 } } = (eff(), globalThis)), Object);
  assert.same(typeof symKeys, 'function');
  assert.same(typeof it10, 'undefined');
  assert.same(typeof cWS10, 'undefined');
  assert.same(calls, preSym + 1);
  // FULL consume with an SE-bearing init: the prefix runs exactly once ahead of the synth
  // assign, and a chain-assignment target keeps its write
  let it11;
  const preFull = calls;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the buried assignment host is the form under test
  const { values: symVals } = (({ Map: { [Symbol.iterator]: it11 } } = (eff(), globalThis)), Object);
  assert.same(typeof symVals, 'function');
  assert.same(typeof it11, 'undefined');
  assert.same(calls, preFull + 1);
  let q12, it12;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the buried assignment host + chain INIT are the forms under test
  const { entries: symEnts } = (({ Set: { [Symbol.iterator]: it12 } } = (q12 = globalThis)), Object);
  assert.same(typeof symEnts, 'function');
  assert.same(typeof it12, 'undefined');
  assert.same(q12, globalThis);
  // a DEFAULTED symbol leaf keeps the key-swap: the constructor has no own iterator method,
  // so the user default FIRES (an extraction dropping the default would leave undefined)
  let it13, bnd13;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the buried assignment host is the form under test
  const { assign: symAsg } = (({ WeakMap: { [Symbol.iterator]: it13 = 'fallback' } } = globalThis), Object);
  assert.same(typeof symAsg, 'function');
  assert.same(it13, 'fallback');
  // eslint-disable-next-line prefer-const -- the init-less `let` + destructuring WRITE is the form under test
  ({ Promise: { [Symbol.iterator]: { bind: bnd13 } = { bind: 'patternFallback' } } } = globalThis);
  assert.same(bnd13, 'patternFallback');
  // a scope-shadowed `Symbol` keeps the user's own key: 'constructor' IS defined on the
  // ctor where the iterator method is not - an extraction would read the wrong slot
  {
    const Symbol = { iterator: 'constructor' };
    const { WeakSet: { [Symbol.iterator]: sh14 } } = globalThis;
    assert.same(typeof sh14, 'function');
  }
  // an SE-BEARING symbol key on an anchored host keeps the key-swap: the effect runs
  // exactly once through the kept key, values and defaults on raw-read semantics
  let se15, se16;
  const preKey = calls;
  // eslint-disable-next-line prefer-const -- the init-less `let` + destructuring WRITE is the form under test
  ({ WeakSet: { [(eff(), Symbol.iterator)]: se15 } } = globalThis);
  assert.same(calls, preKey + 1);
  assert.same(typeof se15, 'undefined');
  // eslint-disable-next-line prefer-const -- the init-less `let` + destructuring WRITE is the form under test
  ({ Map: { [(eff(), Symbol.iterator)]: se16 = 'keyFallback' } } = globalThis);
  assert.same(calls, preKey + 2);
  assert.same(se16, 'keyFallback');
  // a consumed static beside a verbatim computed sibling binds the PURE implementation,
  // not the (possibly buggy) native one
  let av17, fv17, o17;
  // eslint-disable-next-line @stylistic/no-extra-parens, no-unreachable-loop -- buried assignment host + single-step loop
  for (const { getOwnPropertyDescriptor: g17 } = (({ Array: { [Symbol.asyncIterator]: av17, from: fv17 } } = globalThis), Object); !o17;) {
    o17 = g17;
    break;
  }
  assert.same(typeof o17, 'function');
  assert.same(typeof av17, 'undefined');
  // the polyfill-vs-native TIER is unobservable here (the pure entry delegates to a
  // compliant native), so the binding itself is what this locks; the tier is locked by
  // the fixtures and the cross-parser import sets
  assert.same(typeof fv17, 'function');
  assert.same(fv17([7]).length, 1);
  // a ctor-alias host buried in a consumed init folds to the pure ctor binding
  let m18;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the buried assignment host is the form under test
  const { getOwnPropertyNames: gop18 } = (({ Map: m18 } = globalThis), Object);
  assert.same(typeof gop18, 'function');
  const M18 = m18;
  assert.same(new M18([[1, 2]]).get(1), 2);
  // Rest keeps a present constructor; an absent one takes its ponyfill before coercion.
  let fv19, rv19, ov19;
  let failure;
  try {
    // eslint-disable-next-line @stylistic/no-extra-parens, no-unreachable-loop -- buried assignment host + single-step loop
    for (const { defineProperty: dp19 } = (({ Promise: { allSettled: fv19, ...rv19 } } = globalThis), Object); !ov19;) {
      ov19 = dp19;
      break;
    }
  } catch (error) { failure = error; }
  assert.same(failure, undefined);
  assert.same(typeof ov19, 'function');
  assert.same(typeof fv19, 'function');
  assert.same(typeof rv19, 'object');
  assert.false(Object.hasOwn(rv19, 'allSettled'));
});

QUnit.test('lagged alias binding: sibling redeclarations and for-of head write', assert => {
  // a redecl-with-init after the ctor-alias write: the member binds the redecl value's variant
  // eslint-disable-next-line no-var -- the var redeclaration is the form under test
  var M;
  // eslint-disable-next-line no-useless-assignment -- the overwritten alias write is the form under test
  ({ Map: M } = globalThis);
  // eslint-disable-next-line no-var, no-redeclare -- the var redeclaration is the form under test
  var M = [1, 2];
  assert.same(M.at(0), 1);
  // a bare redecl writes no value and keeps the alias narrow
  // eslint-disable-next-line no-var -- the var redeclaration is the form under test
  var B;
  ({ Map: B } = globalThis);
  // eslint-disable-next-line no-var, no-redeclare -- the var redeclaration is the form under test
  var B;
  assert.same(B.groupBy([1], it => it).get(1)[0], 1);
  // a for-of head write past the alias: the member reads the loop's last value
  let F;
  ({ Map: F } = globalThis);
  let laps = 0;
  for (F of [[[3]]]) laps++;
  assert.same(laps, 1);
  assert.deepEqual(F.flat(), [3]);
});

QUnit.test('alias written on one path: the read takes the value that ran', assert => {
  function read(flag) {
    let early;
    if (flag) ({ Map: early } = globalThis);
    // a read ahead of the write below, so the binding writes are indexed before that write is rendered
    const before = typeof early?.groupBy;
    let M;
    flag && ({ Map: M } = globalThis);
    try {
      return [before, M.groupBy([1, 2], it => it % 2).get(1)[0]];
    } catch (error) {
      return [before, error instanceof TypeError];
    }
  }
  assert.deepEqual(read(true), ['function', 1]);
  assert.deepEqual(read(false), ['undefined', true]);
});

testUnlessDetectLowered('global-proxy: parens seal the chain and the call throws on the absent root', assert => {
  // the parens end the chain, so the call runs on whatever it produced. this suite runs in Node AND
  // in browsers, and the host decides which half is observable: absent, the sealed value is
  // undefined and the call throws where the unsealed spelling short-circuits it away; present,
  // nothing short-circuits and every spelling runs
  /* eslint-disable no-unsafe-optional-chaining, sonarjs/no-redundant-parentheses,
     @stylistic/no-extra-parens -- the parens around the chain ARE the form under test: they seal
     it, so what the call does on the short-circuited value is the asserted behavior */
  const WINDOW_PRESENT = typeof window != 'undefined';
  if (WINDOW_PRESENT) {
    assert.deepEqual((globalThis.window?.Array.of)(5), [5], 'sealed static call runs on a present host');
    assert.same((globalThis.window?.self.Math.trunc)(1.5), 1, 'sealed deep nav call runs');
    assert.deepEqual(((globalThis.window?.Array.of))(5), [5], 'a doubled wrapper seals the same');
    assert.deepEqual((globalThis.window?.Array.of)?.(5), [5], 'sealed optional call runs');
    assert.deepEqual(globalThis.window?.Array.of(5), [5], 'in-chain call runs');
  } else {
    assert.throws(() => (globalThis.window?.Array.of)(5), TypeError, 'sealed static call throws');
    assert.throws(() => (globalThis.window?.self.Math.trunc)(1.5), TypeError, 'sealed deep nav call throws');
    assert.throws(() => ((globalThis.window?.Array.of))(5), TypeError, 'a doubled wrapper seals the same');
    // the user's own optional call short-circuits on the guarded undefined instead of throwing
    assert.same((globalThis.window?.Array.of)?.(5), undefined, 'sealed optional call short-circuits');
    // unsealed control: the call is inside the chain and never happens
    assert.same(globalThis.window?.Array.of(5), undefined, 'in-chain call short-circuits');
  }
  // a defined root runs the sealed call for real
  assert.deepEqual((globalThis.globalThis?.Array.of)(5), [5], 'sealed call on a present root runs');
  /* eslint-enable no-unsafe-optional-chaining, sonarjs/no-redundant-parentheses,
     @stylistic/no-extra-parens -- end of the sealed-chain forms */
});

testUnlessDetectLowered('global-proxy: a wrapper between the rewrites still composes', assert => {
  // the outer rewrite renders its spans off peeled nodes while the nested one's range carries the
  // grouping parens the source wrote - the value has to come out the same as without them
  function getArr() {
    return [[1]];
  }
  /* eslint-disable @stylistic/no-extra-parens, no-unsafe-optional-chaining -- the wrapper between
     the two rewrites IS the form under test, and so is the call it terminates */
  assert.same((getArr().flat?.()?.flatMap)(x => x)?.at(0), 1, 'wrapped callee at statement start');
  assert.same((globalThis).Array.of(3, 4).at(-1), 4, 'wrapped plain root');
  assert.same(
    (globalThis.window)?.self.Array.of(2).at(0),
    typeof window == 'undefined' ? undefined : 2,
    'wrapped chain root follows its host',
  );
  assert.same((globalThis.globalThis)?.Array.of(2).at(0), 2, 'wrapped chain root on a present hop');
  /* eslint-enable @stylistic/no-extra-parens, no-unsafe-optional-chaining -- end of the wrapped forms */
});

// a legacy self-guard (`var P = P || fallback`) declares a name the file also binds as a destructure
// alias of the global. resolving the inner name re-enters the resolver through the adapter, which
// carries no cycle state - the recursion used to blow the stack and abort the build. the outer alias
// keeps the polyfill; the inner name is the LOCAL var, so it must read the caller's value.
QUnit.test('global-proxy: a self-guarded redeclaration beside a destructure alias', assert => {
  const { Promise: Outer } = globalThis;
  assert.same(typeof Outer.allSettled, 'function', 'the outer alias resolves to the polyfilled global');
  function guarded(fallback) {
    // eslint-disable-next-line no-shadow, no-var -- the self-guard IS the form under test
    var Outer = Outer || fallback;
    return Outer;
  }
  const shim = { tag: 'user' };
  assert.same(guarded(shim), shim, 'the guarded local reads the fallback, not the global');
  assert.same(guarded(shim).tag, 'user', "the local's value is the user's object");
});

// a seal whose sealed value the collapse ABSORBS: the hop right above the parens is itself a proxy
// hop (`.self`), so it folds away and the paren goes with it. the read at that hop is the source's
// own throw - it must survive the fold, in every consumer position, and it must not come back as a
// `?.` the source never wrote. the host decides which half is observable, as everywhere here
testUnlessDetectLowered('global-proxy: a seal under an absorbed proxy hop keeps its read', assert => {
  /* eslint-disable @stylistic/no-extra-parens, no-unsafe-optional-chaining -- the parens ARE
     the form under test: they seal the chain so the hop above them reads a possibly-absent value */
  const WINDOW_PRESENT = typeof window != 'undefined';
  function paramDefault({ at } = ((globalThis.window?.self).self.missingBox) ?? { at: 'fallback' }) {
    return at;
  }
  let stored = 'unwritten';
  function chainAssign() {
    return (stored = (globalThis.window?.self).self.missingBox).at;
  }
  function deleted() {
    return delete (globalThis.window?.self).self.missingBox.at;
  }
  if (WINDOW_PRESENT) {
    assert.same(paramDefault(), 'fallback', 'a present host reads the absent box and takes the default');
    // the host being present only moves WHERE the throw comes from: the box itself is absent, so the
    // read and the delete land on `undefined` one hop later instead of on the short-circuited nav
    assert.throws(chainAssign, TypeError, 'the assignment stores the absent box, then the read off it throws');
    assert.same(stored, undefined, 'and the store is observable - it ran before the throw');
    assert.throws(deleted, TypeError, 'the delete operand reads off the absent box and throws too');
  } else {
    assert.throws(paramDefault, TypeError, 'the sealed read throws instead of folding to the default');
    assert.throws(chainAssign, TypeError, 'the sealed read throws before the assignment');
    assert.same(stored, 'unwritten', 'so nothing is stored');
    assert.throws(deleted, TypeError, 'the delete operand is read plainly, no `?.` invented');
  }
  // the OPPOSITE polarity: the `?.` sits OUTSIDE the seal, so the sealed value is what it produced
  // and the plain read above it throws on either host - the negative that must not follow the fix
  let held = 'unwritten';
  assert.throws(
    () => ((held = globalThis.window)?.self).self.missingBox.at(0),
    TypeError,
    'a `?.` outside the seal still leaves a plain read above it',
  );
  assert.same(held, globalThis.window, 'the write below the seal still ran');
  /* eslint-enable @stylistic/no-extra-parens, no-unsafe-optional-chaining -- end of the sealed forms */
});

// the same seal under a claim the RECEIVER channel erases: `(nav).Map` collapses to the ponyfill
// ctor, and the instance dispatch above it reads off that ctor. the read the source performs on the
// sealed value has to be re-emitted as a throw probe, exactly as the claim channel already does for
// the shapes that keep the receiver
testUnlessDetectLowered('global-proxy: a sealed nav under an instance dispatch keeps its probe', assert => {
  /* eslint-disable no-unsafe-optional-chaining -- the seal is the form under test */
  const WINDOW_PRESENT = typeof window != 'undefined';
  if (WINDOW_PRESENT) {
    assert.same(typeof (globalThis.window?.self).Map.name, 'string', 'a present host reads the ctor name');
    assert.same(typeof (globalThis.window?.self).Promise.name, 'string', 'and any other ponyfilled ctor');
    assert.same(typeof (globalThis.window?.self).Map.name.length, 'number', 'a tail above it reads too');
    assert.same(typeof (globalThis.window?.Map).name, 'string', 'the seal over the ctor itself reads too');
    // ... and where the run DOES reach the realm the mutation lands on it, whichever hop spells the
    // span under the probe - what decides is the branch the source wrote, not the collapse
    withRealmSlot('Box', 'before', () => {
      (globalThis.self.window?.self).Box = 1;
      assert.same(globalThis.Box, 1, 'the sealed write host reaches the realm slot');
      assert.true(delete (globalThis.self.window?.self).Box, 'and the delete host empties it');
      assert.false('Box' in globalThis, 'which the snapshot confirms');
    });
  } else {
    assert.throws(() => (globalThis.window?.self).Map.name, TypeError, 'the sealed read throws');
    assert.throws(() => (globalThis.window?.self).Promise.name, TypeError, 'for every ponyfilled ctor');
    assert.throws(() => (globalThis.window?.self).Map.name.length, TypeError, 'and through a tail');
    // the consumers that always kept the probe stay put - one per shape family
    assert.throws(() => (globalThis.window?.self).Map.prototype, TypeError, 'prototype read');
    assert.throws(() => (globalThis.window?.self).Array.of(1), TypeError, 'static call');
    assert.throws(() => (globalThis.window?.self).Number.MAX_SAFE_INTEGER, TypeError, 'ctor static');
    // the seal one level further out: the nav ENDS at the ponyfilled ctor, so the collapse keeps
    // the guard around the value instead of a probe ahead of it - the read above still throws
    assert.throws(() => (globalThis.window?.Map).name, TypeError, 'seal over the claimed ctor itself');
    assert.throws(() => (globalThis.window?.self.Map).name, TypeError, 'and one hop deeper');
    // a seal over a nav that ends AT the claim keeps the read too - the guard is built from the
    // erase verdict's own `?.` object where the nav plan has no hop leaf to render
    assert.throws(() => (globalThis.window?.self.Promise).resolve, TypeError, 'sealed nav ending at the claim');
    // a `?.` over a DEEPER unbacked hop reads the host environment exactly like one off the bare
    // root: the hop below it is a span pure lands ALWAYS-DEFINED, which changes what SPELLS the run
    // and not what it reads. a READ there may answer the ponyfill - the value canon's accepted
    // price - but a write, a delete and an update PERFORM the act, so off-window they throw where
    // the source throws and the realm's own slot is never reached
    withRealmSlot('Box', 'kept', () => {
      assert.throws(() => { (globalThis.self.window?.self).Box = 1; }, TypeError, 'the sealed write host throws');
      assert.same(globalThis.Box, 'kept', 'leaving the realm slot alone');
      assert.throws(() => delete (globalThis.self.window?.self).Box, TypeError, 'and so does the delete host');
      assert.true('Box' in globalThis, 'whose slot the snapshot still carries');
    });
    withRealmSlot('n', 1, () => {
      assert.throws(() => (globalThis.self.window?.self).n++, TypeError, 'the update host throws on the same read');
      assert.same(globalThis.n, 1, 'leaving the value it never reached');
    });
    // a leaf core-js ponyfills no constructor for still gets its read reproduced, off the global's
    // own name - the claim beside it keeps the polyfill
    assert.throws(() => (globalThis.window?.Array).of(1), TypeError, 'sealed nav ending at an unponyfilled ctor');
    // a sealed CALLEE: the seal ends the chain, so the call applies to whatever the chain produced
    // and has to throw on the short-circuited value. folded into the guarded branch it would answer
    // undefined instead - the call must stay OUTSIDE the guard, in each invoking position
    assert.throws(() => (globalThis.window?.self)(1), TypeError, 'sealed callee');
    // eslint-disable-next-line new-cap -- the lowercase callee IS the form: a sealed nav in `new` position
    assert.throws(() => new (globalThis.window?.self)(), TypeError, 'sealed callee under new');
    assert.throws(() => (globalThis.window?.self)`x`, TypeError, 'sealed callee as a template tag');
    let assigned;
    assert.throws(() => ((assigned = globalThis.window)?.self)(1), TypeError, 'sealed callee over a chain-assign root');
    assert.same(assigned, globalThis.window, 'and the assignment below the seal still ran');
  }
  // the effects the source wrote BEFORE the nav run before the read the probe reproduces, on
  // either host - a sequence prefix is not part of the guarded value
  let seq = 0;
  let seqCompleted = false;
  let seqError;
  try {
    /* eslint-disable-next-line sonarjs/no-redundant-parentheses -- the seal over the sequence IS the form */
    ((seq++, globalThis.window?.self)).Array.of(1);
    seqCompleted = true;
  } catch (error) {
    seqError = error;
  }
  assert.same(seqCompleted, WINDOW_PRESENT, WINDOW_PRESENT ? 'the sealed read succeeds on-window' : 'the sealed read throws off-window');
  if (!WINDOW_PRESENT) assert.true(seqError instanceof TypeError, 'the sealed read throws TypeError off-window');
  assert.same(seq, 1, 'the sequence prefix runs exactly once, ahead of the sealed read');
  /* eslint-enable no-unsafe-optional-chaining -- end of the probe forms */
});

// an ALL-proxy chain as a destructure SOURCE drops every hop to the root - but only when the chain
// really is the invariant realm global. one whose VALUE short-circuits (a live `?.`, or one hidden
// under a seal) is not: dropping the hops there answers a defined object where the source
// destructures undefined and throws
testUnlessDetectLowered('global-proxy: an all-proxy destructure source keeps its short-circuit', assert => {
  /* eslint-disable no-unsafe-optional-chaining -- the seal is the form under test */
  const WINDOW_PRESENT = typeof window != 'undefined';
  // the pattern names NO polyfillable prop on purpose: a claimed one is owned by the synth-swap
  // channel, and only an unclaimed pattern (and an array pattern) reaches the hop-dropping collapse
  function sealedSource() {
    const { at } = (globalThis.window?.self).window;
    return typeof at;
  }
  function optionalSource() {
    const { at } = globalThis.window?.self.window;
    return typeof at;
  }
  function arraySource() {
    const [first] = (globalThis.window?.self).window;
    return typeof first;
  }
  if (WINDOW_PRESENT) {
    assert.same(sealedSource(), 'undefined', 'a present host destructures the realm global');
    assert.same(optionalSource(), 'undefined', 'and so does the unsealed spelling');
  } else {
    assert.throws(sealedSource, TypeError, 'the sealed read throws where the hops would have dropped');
    assert.throws(optionalSource, TypeError, 'and the short-circuited value cannot be destructured');
    assert.throws(arraySource, TypeError, 'an array pattern reaches the same collapse');
  }
  // the accepted boundary stays: an ALL-PLAIN deep nav collapses whole, `self` being erasable anywhere
  const { Map: Plain } = globalThis.self.window;
  assert.same(typeof Plain, 'function', 'an all-plain deep nav still collapses to the root');
  /* eslint-enable no-unsafe-optional-chaining -- end of the source forms */
});

// a receiver the emit RE-EMITS keeps its own proxy-global substitution. the marking that says
// "no second rewrite inside my span" was read as "my render consumes this global", and
// an instance claim's render does not: it hands the receiver to the helper as an argument. every
// shape that memoizes such a receiver then froze a raw `globalThis` (ReferenceError in the stripped
// realm) - and a `delete` target, which renders nothing at all, froze one with no render to blame
QUnit.test('global-proxy: a re-emitted sequence receiver keeps its own substitution', assert => {
  let effects = 0;
  const arr = [7, 8];
  // the DIRECT call is the shape that memoizes the receiver; `.call` on the same claim wraps it
  // plainly and never did leak - both are here so the pair stays discriminating
  assert.same((effects++, globalThis).Array.prototype.at(0), undefined, 'instance call through a sequence receiver');
  assert.same((effects++, globalThis).String.prototype.at(0), undefined, 'the same shape on another family');
  assert.same((effects++, globalThis).Array.prototype.at?.(0), undefined, 'optional call form');
  assert.same((effects++, globalThis).Array.prototype.at.call(arr, -1), 8, 'and the plainly-wrapped `.call` beside it');
  assert.same(typeof (effects++, globalThis).Array.prototype.at, 'function', 'the receiver without a call');
  assert.same(effects, 5, 'every sequence prefix ran exactly once');
});

// the kept guard memo substitutes its probe root through the canonical chain-root descent, which
// peels a sequence tail at EVERY hop. a hand-rolled walk stopped at a NESTED sequence and froze the
// raw global inside `null == (_ref = (d++, c++, globalThis)) ? ...`
QUnit.test('global-proxy: a nested-sequence probe root substitutes in the guard memo', assert => {
  let outer = 0;
  let inner = 0;
  const arr = [4, 5];
  /* eslint-disable @stylistic/no-extra-parens -- the NESTED sequence is the form under test */
  assert.same(typeof (outer++, (inner++, globalThis))?.Array.prototype.at, 'function', 'nested sequence under an optional receiver');
  assert.same((outer++, (inner++, globalThis))?.Array.prototype.at.call(arr, -1), 5, 'and its call form');
  assert.same((outer++, (inner++, (outer++, globalThis)))?.Array.prototype.at.call(arr, 0), 4, 'three levels deep');
  /* eslint-enable @stylistic/no-extra-parens -- end of the nested-sequence forms */
  assert.same(inner, 3, 'the inner prefixes ran once each');
  assert.same(outer, 4, 'and so did the outer ones');
});

// an effect the source wrote AHEAD of a guarded claim's root has a home of its own: it runs before
// the guard test, wrapping the whole claim. the SE classifier knew only two regions - inside the
// test and between the root and the claim - so a sequence prefix left the claim standing down RAW,
// shipping both an unpolyfilled static and a raw global read
testUnlessDetectLowered('global-proxy: a leading effect keeps its guarded claim', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  let effects = 0;
  const staticClaim = (effects++, globalThis.window?.self)?.Array.of(5);
  const ctorClaim = (effects++, globalThis.window?.self)?.Map;
  const navClaim = (effects++, globalThis.window?.self)?.window.Array.of(6);
  if (WINDOW_PRESENT) {
    assert.deepEqual(staticClaim, [5], 'the claim answers through its polyfill where the host is present');
    assert.same(typeof ctorClaim, 'function', 'and a constructor claim resolves too');
    assert.deepEqual(navClaim, [6], 'a hop above the probe rides the same guard');
  } else {
    assert.same(staticClaim, undefined, 'an absent host short-circuits the claim, as the source does');
    assert.same(ctorClaim, undefined, 'the constructor claim short-circuits with it');
    assert.same(navClaim, undefined, 'and so does the one behind an extra hop');
  }
  assert.same(effects, 3, 'each leading effect ran exactly once, on either branch');
});

// the hop that NAMES the polyfilled constructor decides one claim, and the claim has to answer the
// same however that key is written. the folded spellings under-resolved: the swap read the ctor raw
// off the global (`_globalThis[(keys++, 'Set')]` - the method's target engines have no `Set` there),
// and where the swap did fire it DROPPED the key's own effect. `.add` is deliberately
// a prototype method with no pure entry of its own - one WITH an entry resolves as an instance claim
// and never reaches the constructor swap this locks. `.globalThis.` spells the redundant hop, so the
// chain runs in Node too, where `self` / `window` do not exist
QUnit.test('global-proxy: a ctor hop claims the same in every key spelling', assert => {
  let keys = 0;
  const dotted = globalThis.globalThis.Set.prototype.add;
  // eslint-disable-next-line dot-notation -- the computed STRING spelling of the key is the subject
  const computed = globalThis.globalThis['Set'].prototype.add;
  // eslint-disable-next-line dot-notation, @stylistic/quotes -- as above, for the single-quasi TEMPLATE spelling
  const template = globalThis.globalThis[`Set`].prototype.add;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: its effect must survive the swap
  const sequence = globalThis.globalThis[(keys++, 'Set')].prototype.add;
  const iife = globalThis.globalThis[(() => 'Set')()].prototype.add;
  assert.same(typeof dotted, 'function', 'the dotted spelling reaches the ponyfilled prototype');
  assert.same(dotted, PureSet.prototype.add, 'and matches the explicit pure Set prototype method');
  assert.same(computed, dotted, 'a static-string computed key names the same constructor');
  assert.same(template, dotted, 'and so does a single-quasi template key');
  assert.same(sequence, dotted, 'and a key whose sequence prefix carries an effect');
  assert.same(iife, dotted, 'and one folded out of a pure zero-argument call');
  assert.same(keys, 1, 'the effect buried in that key ran exactly once');
  // the same claim under a receiver-WRAPPING helper, the other owner of this route
  let names = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- as above: the KEY carries the effect
  const wrapped = globalThis.globalThis[(names++, 'Set')].prototype.add.name;
  assert.same(typeof wrapped, 'string', 'the wrapped read resolves through the same claim');
  assert.same(names, 1, 'and runs its key effect exactly once');
});

// the chain-assign root of that same claim is a RECEIVER effect: the source runs it BEFORE the key
// it precedes. it re-emits through the swap's own absorber, which APPENDED it - past the key effect
// harvested from the same sub-receiver. both emitters agreed on that order, so nothing but a runtime
// observable catches it: the key reads what the assignment stored, and read the wrong thing
QUnit.test('global-proxy: a chain-assign root evaluates before the key it precedes', assert => {
  let target;
  // eslint-disable-next-line no-useless-assignment -- the initial value is what a key evaluated too EARLY would leave
  let seenAtKey = 'unset';
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject
  const method = (target = globalThis).globalThis[(seenAtKey = target, 'Set')].prototype.add;
  assert.same(typeof method, 'function', 'the claim still reaches the ponyfilled prototype');
  assert.same(target, globalThis, 'the assignment stored the realm global');
  assert.same(seenAtKey, globalThis, 'and it had already run when the key was evaluated');
});

// a BARE probed nav as a destructure source (`{ structuredClone } = (globalThis.window?.self)`): the
// collapse consumes the whole pattern, so the read native performs off the probe VALUE is re-emitted
// as a throw probe. the slot was read as an Identifier key only, so the same slot spelled as a static
// string or a template lost that probe and ANSWERED where native throws. every spelling names one slot
// and owes one behaviour; a computed SE key is the deliberate exception - it keeps its residual channel
testUnlessDetectLowered('global-proxy: a bare probed nav throws in every spelling of its slot', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  /* eslint-disable @stylistic/no-extra-parens, no-unsafe-optional-chaining, no-useless-computed-key, @stylistic/quotes -- the SUBJECT is a sealed
     probe nav destructured by one slot in three spellings: the parens are the seal, the short-circuit is
     the throw under test, and the computed / template keys are the spellings that used to lose it */
  function dotted() {
    const { structuredClone: sc } = (globalThis.window?.self);
    return typeof sc;
  }
  function computed() {
    const { ['structuredClone']: sc } = (globalThis.window?.self);
    return typeof sc;
  }
  function template() {
    const { [`structuredClone`]: sc } = (globalThis.window?.self);
    return typeof sc;
  }
  /* eslint-enable @stylistic/no-extra-parens, no-unsafe-optional-chaining, no-useless-computed-key, @stylistic/quotes -- end of the three-spelling subject */
  if (WINDOW_PRESENT) {
    assert.same(dotted(), 'function', 'a present host binds the polyfilled slot');
    assert.same(computed(), 'function', 'and the computed spelling of the same slot binds it too');
    assert.same(template(), 'function', 'and the template spelling');
  } else {
    assert.throws(dotted, TypeError, 'an absent host throws destructuring the probe value');
    assert.throws(computed, TypeError, 'the computed spelling of the same slot throws with it');
    assert.throws(template, TypeError, 'and so does the template spelling');
  }
});

// a chain-assign root is the OBJECT being read, so the source evaluates it before any key above it.
// Static reads and claim keys both observe the assignment first. The key reads the stored value,
// which makes their order observable; effectful realm-hop collapse is outside this contract.
testUnlessDetectLowered('global-proxy: a chain-assign root evaluates before every key above it', assert => {
  function staticRead() {
    let t;
    /* eslint-disable-next-line @stylistic/no-extra-parens, es/no-nonstandard-set-properties -- the parenthesized sequence
       KEY is the subject; the absent static `Set.size` is the read that keeps this route on the fallback swap */
    const v = (t = globalThis)[(order.push(t === undefined ? 'key-first' : 'assign-first'), 'Set')].size;
    return [typeof v, order.pop()];
  }
  function claimHopKey() {
    let m;
    // eslint-disable-next-line @stylistic/no-extra-parens -- as above: the key sits on the CLAIM hop
    const v = (m = globalThis).globalThis[(order.push(m === undefined ? 'key-first' : 'assign-first'), 'Set')].name;
    return [typeof v, order.pop()];
  }
  const order = [];
  assert.deepEqual(staticRead(), ['undefined', 'assign-first'], 'a static READ runs the assignment first');
  assert.deepEqual(claimHopKey(), ['string', 'assign-first'], 'and a key on the claim hop itself');
  assert.same(order.length, 0, 'each row observed exactly one key evaluation');
});

// a KEPT chain-assign VALUE collapses its pony hops whatever claim stands above it, and the realm
// hop it is READ THROUGH folds onto the ponyfill leaf - so the three claim shapes below store the
// same realm global and read through it on every host, window-less realms included
testUnlessDetectLowered('global-proxy: a kept chain-assign value collapses under every claim', assert => {
  let stored;
  function instanceCall() {
    return (stored = globalThis.self.window).Array.prototype.at.call([1, 2], -1);
  }
  function instanceGet() {
    return typeof (stored = globalThis.self.window).Array.prototype.at;
  }
  function staticClaim() {
    return (stored = globalThis.self.window).Array.of(3);
  }
  // compared by IDENTITY through a boolean: the realm global itself is not a value the reporter
  // can serialize when an assertion around it fails
  stored = 'unwritten';
  assert.same(instanceCall(), 2, 'the instance claim reads through the collapsed value');
  assert.true(stored === globalThis, 'instanceCall stored the realm global');
  stored = 'unwritten';
  assert.same(instanceGet(), 'function', 'and so does its get form');
  assert.true(stored === globalThis, 'instanceGet stored the realm global');
  stored = 'unwritten';
  assert.deepEqual(staticClaim(), [3], 'the static claim beside them is unchanged');
  assert.true(stored === globalThis, 'staticClaim stored the realm global');
});

// a guard ROOT reading through a seal over a PLAIN nav collapses with it: the seal hides no
// short-circuit, so the value canon reads the nav as the proxy global it navigates and the claim needs
// no test at all. spelling the probe there read the host environment off the ponyfill - undefined in
// exactly the realms the polyfill exists for, so the claim answered `void 0` or threw one hop later
testUnlessDetectLowered('global-proxy: a sealed guard root collapses onto its ponyfill', assert => {
  const order = [];
  /* eslint-disable @stylistic/no-extra-parens -- the parens ARE the seal under test: they terminate
     the chain, so the read above them is plain */
  function plainRead() {
    return ((globalThis.window).self)?.window.Promise.resolve(1);
  }
  function bareClaim() {
    return ((globalThis.window).self)?.Promise.resolve(1);
  }
  function seqPrefix() {
    return ((order.push('prefix'), globalThis.window).self)?.window.Promise.resolve(1);
  }
  function claimSideEffect() {
    return ((globalThis.window).self)?.window.Promise.resolve(order.push('claim'));
  }
  /* eslint-enable @stylistic/no-extra-parens -- the seal ends here; the assertions below are plain */
  // OFF-WINDOW IS THE POINT: the ponyfill exists so this code runs on a host WITHOUT `window`, so a
  // seal over a PLAIN navigation collapses with it and the claim runs on either host. an emit that
  // kept the source read - in the guard test or anywhere else - threw INSIDE the polyfilled output.
  // `instanceof Promise` is not the probe here: the stripped realm removes the native class, and the
  // ponyfill's thenable is the whole point - so the assertion asks what the value IS, not whose it is
  for (const fn of [plainRead, bareClaim, claimSideEffect, seqPrefix]) {
    assert.same(typeof fn()?.then, 'function', 'the claim answers a thenable on either host');
  }
  assert.same(order.filter(entry => entry === 'prefix').length, 1, 'the sequence prefix ran exactly once');
  assert.same(order.filter(entry => entry === 'claim').length, 1, "and the claim's own argument ran once");
});

// the guard TEST an optional claim renders is the render's own spelling, not source: left for the
// visitors, a claim collapsed it to the leaf ponyfill and erased the read a seal makes observable,
// while without a probe under the seal it kept a native `self` read where the ponyfill is the point
testUnlessDetectLowered('global-proxy: an optional claim spells its own guard test', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  /* eslint-disable @stylistic/no-extra-parens -- the parens ARE the seal under test: they end the
     chain, so the read under them is observable */
  function probeUnderSeal() {
    return (globalThis.window.self)?.Promise?.resolve(1);
  }
  function erasableUnderSeal() {
    return (globalThis.self).window?.Array.of(5);
  }
  /* eslint-enable @stylistic/no-extra-parens -- seal ends here */
  // the erasable hop is a DEEP one - a realm self-reference the collapse assumes present - so the
  // seal over it changes nothing and the claim answers on either host
  assert.deepEqual(erasableUnderSeal(), [5], 'the erasable hop collapses and the claim answers');
  if (WINDOW_PRESENT) {
    assert.true(probeUnderSeal() instanceof Promise, 'on-window the claim runs through its ponyfill');
  } else {
    // the probe row's observable is NOT stable across legs by design - a `pre+post` pass
    // re-collapses the kept read (the accepted class this suite's area records), so its TEXT is what
    // the fixture locks, not a runtime value here
    assert.same(typeof probeUnderSeal, 'function', 'the probe row builds on every leg');
  }
});

// an INSTANCE dispatch reading through a sealed nav: the receiver render owns a span of its own, and
// the claim splices that text into its argument slot - a render that walked past the node's end there
// left a dangling `?.` behind, which is not a program at all. so this row locks the BUILD as much as
// the values, and it locks them on the host the ponyfill exists for
testUnlessDetectLowered('global-proxy: a sealed nav feeding an instance dispatch still builds', assert => {
  /* eslint-disable @stylistic/no-extra-parens -- the parens ARE the seal under test */
  assert.same((globalThis.window).self?.Array.prototype.at.call([7], 0), 7, 'a sealed nav under a prototype dispatch');
  assert.same(((globalThis.window).self).Array.prototype.at.call([8], 0), 8, 'and with the seal one layer out');
  assert.same(typeof (globalThis.window).self?.Array.prototype.at, 'function', 'the bare method read answers too');
  /* eslint-enable @stylistic/no-extra-parens -- seal ends here */
});

// an INVOKED claim is not a delete target at all (the operand is a call), so it keeps its polyfill and
// its prefix effect instead of standing down raw. the DELETE-TARGET row of the family - a claim NAME
// under the delete, whose nav collapses whole while the delete still reaches the REALM slot - lives in
// mutated-slots.js: deleting a claim slot WRITES that name, and a slot write deopts the name for the
// whole file (area AGENTS.md). hosted here it left every `WeakSet` read in this module raw, which is
// not what the fold rows above are about and throws outright on an engine with no native WeakSet
// LOWERED legs are excluded by the second-pass class the provider's `agents/global-proxies.md` records: an already-lowered
// input carries no `?.` for the rule to reach and keeps its own `== null ||` short-circuit
testUnlessDetectLowered('global-proxy: an invoked claim under a delete keeps its polyfill', assert => {
  let n = 0;
  let calls = 0;
  /* eslint-disable @stylistic/no-extra-parens, sonarjs/no-redundant-parentheses -- the `?.` under
     the delete IS the form under test, and so are the parens that carry it */
  const invoked = delete ((globalThis.window).self?.Array?.of(++calls));
  assert.true(invoked, 'an invoked claim under the delete answers true');
  const invokedSeq = delete (((n++, globalThis.window)).self?.Array?.of(++calls));
  assert.true(invokedSeq, 'and so does its sequence-rooted twin');
  /* eslint-enable @stylistic/no-extra-parens, sonarjs/no-redundant-parentheses -- end of the forms */
  assert.same(n, 1, 'the sequence prefix ran exactly once');
  assert.same(calls, 2, 'both calls evaluated their arguments once');
});

// an INSTANCE dispatch memoizes its receiver: when that receiver is a proxy nav carrying the probe,
// the memo must hold the COLLAPSED value. spelled raw it read `.window` off the ponyfill and then the
// next hop off the undefined that answers - a throw inside the polyfilled output, on the very branch
// the source short-circuits past
testUnlessDetectLowered('global-proxy: an instance memo over a probe nav holds the collapsed value', assert => {
  // the nav's LEAF is a hop pure can spell, so its value is the realm on every host and the `?.`
  // over it guards nothing: the memo holds the collapsed value and the dispatch runs everywhere,
  // exactly as the probe-less twin below does
  const flat = globalThis.window.self?.Array?.prototype.flat;
  assert.same(typeof flat, 'function', 'the memo holds the collapsed value');
  const called = globalThis.window.self?.Array?.prototype.flat.call([[7]]);
  assert.deepEqual(called, [7], 'and the dispatch through it runs');
  assert.same(globalThis.self?.Array?.prototype.flat.call([[8]])[0], 8, 'the probe-less twin always runs');
});

// TWO live `?.` over a SEALED short-circuiting value: both take their undefinedness from the same
// probe under the seal, so ONE test expresses them. counted as two sources the claim stood DOWN and
// shipped a NATIVE static, which off-target is no polyfill at all. the one test both legs render is
// the probe itself - the same shape the unsealed spelling gets, and the only one that still answers
// through the ponyfill in a stripped realm
testUnlessDetectLowered('global-proxy: two optionals over a sealed short-circuit still polyfill', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  /* eslint-disable @stylistic/no-extra-parens -- the seal over the live `?.` IS the form under test */
  const made = ((globalThis.window?.self)?.Array?.of(5));
  const method = ((globalThis.window?.self)?.Promise?.resolve);
  const bare = globalThis.window?.self?.Array?.of(5);
  /* eslint-enable @stylistic/no-extra-parens -- end of the sealed forms */
  assert.deepEqual(made, WINDOW_PRESENT ? [5] : undefined, 'the static answers its host');
  assert.same(typeof method, WINDOW_PRESENT ? 'function' : 'undefined', 'and so does the method read');
  // the sealed spelling and the bare one answer the SAME thing - the seal decides where a `?.`
  // guards, never whether the claim keeps its polyfill
  assert.deepEqual(made, bare, 'the seal changes nothing the unsealed spelling does not');
});

// a nav whose LEAF is the environment probe (`globalThis.self.window?.X`): the hops BELOW the probe
// collapse onto their ponyfill and the probe read keeps its own `?.`, so off-window the chain
// short-circuits to `undefined` instead of throwing. kept raw, the emit read a NATIVE `self` off the
// ponyfill - undefined in Node - and the next hop threw INSIDE the polyfilled output
testUnlessDetectLowered('global-proxy: a nav whose leaf is the probe collapses its hops below it', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  // the leaf is `document`, not a modern ctor: it has to be a name core-js has no module for - so the
  // read stays RAW off the probe value - and present on every karma browser alike. `WeakRef` is not:
  // IE11 has `window` and no `WeakRef`, and the row read `undefined` off a host it called present
  // a DEEPER unbacked hop is a realm self-reference the collapse assumption defines, so the `?.`
  // over it guards nothing and the whole nav folds: the raw leaf read answers the realm's own slot
  // (absent in Node, present in a browser) and a claim above it answers its ponyfill on every host
  assert.same(
    typeof globalThis.self.window?.document,
    WINDOW_PRESENT ? 'object' : 'undefined',
    'the folded leaf read answers the realm, and never throws',
  );
  assert.same(globalThis.self.window?.Symbol?.iterator, Symbol.iterator, 'a claim above the folded nav answers through its ponyfill');
  // the `?.`-free twin of the same nav collapses whole - the multihop canon, unchanged by this
  globalThis.deepNavProbeKey = 'here';
  assert.same(globalThis.self.window.deepNavProbeKey, 'here', 'the plain spelling collapses whole');
  delete globalThis.deepNavProbeKey;
});

// the member a `delete` NAMES is never read, so it is never polyfilled - swapped, the operand became a
// CALL (`delete _nameMaybeFunction(...)`) and the delete stopped deleting anything. the members BELOW
// it are read on the way there and keep their claims
testUnlessDetectLowered('global-proxy: a deleted member is not polyfilled, the ones below it are', assert => {
  const box = { fn: { name: 'named' } };
  assert.same(box.fn.name, 'named', 'the own name is there to start with');
  assert.true(
    delete globalThis.self.Object.getOwnPropertyDescriptor(box, 'fn').value.name,
    'a delete through a collapsed nav answers true',
  );
  assert.false(Object.hasOwn(box.fn, 'name'), 'the polyfillable leaf was actually deleted');
  // the claim BELOW the deleted member still runs through its ponyfill
  assert.same(typeof globalThis.self.Array.prototype.flat, 'function', 'the read below it keeps its polyfill');
});

// a KEPT chain-assign holds the probe read, and the hop above it is read PLAIN: evaluating it THROWS
// off-window, exactly as the source does. anchoring the dispatch guard one hop lower tested the probe
// value instead and answered `undefined` where the source throws - a swallowed exception, on the leg
// that spells it differently from the other
testUnlessDetectLowered('global-proxy: a kept assign keeps the throw of the plain hop above it', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  let w;
  function read() {
    return (w = globalThis.window).self?.Array?.prototype.flat.name;
  }
  if (WINDOW_PRESENT) {
    assert.same(read(), 'flat', 'on a host with the probe the read answers through the ponyfill');
  } else assert.throws(read, TypeError, 'off-window the plain hop throws, as the source does');
  assert.same(w, globalThis.window, 'and the kept assign stored what the source stores');
});

// a WRITE below the probe hops is the source's own first act. the guard base substitutes the whole
// prefix for an always-defined ponyfill (the owner-decided price of that base), and the write went with
// it - a compensating re-emit above the test then ran AFTER a read that throws, leaving it unwritten
testUnlessDetectLowered('global-proxy: a write below the probe hops runs where the source runs it', assert => {
  let w;
  function read() {
    return (w = globalThis).self.window?.self?.Array.of(5);
  }
  // every `?.` in the run reads a value the collapse assumption defines (its leaf is a hop pure can
  // spell), so the nav folds whole and the claim answers on every host. the WRITE is what this row
  // is about: it survives the fold as the sequence prefix, where the source performs it
  assert.same(read()[0], 5, 'the claim answers through its ponyfill on every host');
  assert.same(w, globalThis, 'and the write below the hops stored what the source stores');
});

// the guard a dispatch renders under a `delete` must be PARENTHESIZED: spelled bare, `delete null ==
// _ref ? ...` parses as `(delete null) == _ref ? ...` - a comparison, not a deletion, and the operand
// the source names is never touched
testUnlessDetectLowered('global-proxy: a delete over a rendered guard keeps its parens', assert => {
  for (const present of [false, true]) withWindowPresence(present, live => {
    let reads = 0;
    // Keep the polyfillable leaf without mutating a builtin function's legacy locked name.
    const method = Object.defineProperty({}, 'name', {
      configurable: true,
      get() { throw new Error('delete must not read its leaf'); },
    });
    const list = Object.defineProperty([[1]], 'at', {
      get() { reads++; return method; },
    });
    withRealmSlot('deleteGuardBox', { list }, () => {
      const dropped = delete globalThis.window?.self.deleteGuardBox.list.at.name;
      assert.same(dropped, true, 'the operand is a delete, not a comparison');
      assert.same(Object.hasOwn(method, 'name'), !live, 'only the live guard deletes the leaf');
      assert.same(reads, live ? 1 : 0, 'the guard evaluates its receiver once or short-circuits');
      assert.same(list[0][0], 1, 'and the object below it survives');
    });
  });
});

// every hop RESOLVES (no probe in the nav): the whole navigation collapses onto the root ponyfill, so
// the dispatch memo holds it. left raw, the memo read `self` off the ponyfill root - undefined in a
// realm without one - and the chain short-circuited where the collapsed spelling answers
testUnlessDetectLowered('global-proxy: a fully resolving nav collapses inside the dispatch memo', assert => {
  assert.same(globalThis.self?.Array?.prototype.flat.name, 'flat', 'the memo answers through the ponyfill');
  assert.deepEqual(globalThis.self?.Array?.prototype.flat.call([[3]]), [3], 'and the dispatch through it runs');
});

// a CONDITIONALLY-assigned optional callee short-circuits through its own `?.()` - the yield
// is a source of undefined nothing above re-tests. host-independent: the flag is never set
QUnit.test('global-proxy: an optional call on a conditionally-assigned callee keeps its guard', assert => {
  /* eslint-disable no-unsafe-optional-chaining -- the short-circuited yield IS the form under test */
  let unsetFn;
  if (globalThis.thisFlagIsNeverSet) unsetFn = () => globalThis;
  assert.same(unsetFn?.()?.Array.of(1), undefined, 'the static call short-circuits');
  assert.same(unsetFn?.()?.Array.of, undefined, 'the static read short-circuits');
  assert.same(unsetFn?.()?.Number.MAX_SAFE_INTEGER, undefined, 'the static field short-circuits');
  assert.same(typeof unsetFn?.()?.Array.of, 'undefined', 'typeof reads the short-circuit');
  assert.same(unsetFn?.()?.self.Array.of(2), undefined, 'a deep hop short-circuits');
  assert.throws(() => new (unsetFn?.()?.Map)(), TypeError, 'new on the short-circuited value throws');
  assert.throws(() => unsetFn()?.Array.of(3), TypeError, 'the plain call throws on the unassigned binding');
  const { of } = unsetFn?.()?.Array ?? {};
  assert.same(of, undefined, 'the destructured static reads the fallback');
  function definedFn() {
    return globalThis;
  }
  assert.deepEqual(definedFn?.()?.Array.of(4), [4], 'control: a proven callee keeps the collapse');
  /* eslint-enable no-unsafe-optional-chaining -- end of the short-circuited forms */
});

// an ALIAS holding an absent-able value: the PLAIN member read is the source's own throw and
// must survive the claim; the OPTIONAL twin short-circuits. host decides which half runs
QUnit.test('global-proxy: a plain read off an alias holding a probe nav', assert => {
  const held = globalThis.window?.Array;
  if (typeof window == 'undefined') {
    assert.throws(() => held.of(1), TypeError, 'the plain read throws where the alias is undefined');
    assert.throws(() => held.from, TypeError, 'the plain property read throws the same way');
    assert.same(held?.of(2), undefined, 'the optional twin short-circuits');
  } else {
    assert.deepEqual(held.of(1), [1], 'a present host runs the claim');
    assert.same(held?.of(2).length, 1, 'the optional twin runs too');
  }
  const allPlain = globalThis.globalThis.Array;
  assert.deepEqual(allPlain.of(3), [3], 'control: a defined held value keeps the collapse');
});

// a call root FORWARDING the real global through an object literal: the shorthand binding IS
// the constructor, so the claim polyfills; a user object with its own method stays untouched
QUnit.test('global-proxy: a literal-forwarded global keeps its polyfill', assert => {
  function forwards() {
    return { window: { Array } };
  }
  assert.deepEqual(forwards()?.window?.Array.of(13), [13], 'the forwarded constructor answers the static');
  function custom() {
    return { Array: { of: x => [x, 'custom'] } };
  }
  assert.deepEqual(custom()?.Array.of(14), [14, 'custom'], "control: the user's own method runs");
});

// wrapped twins of the plain alias read: a paren seal over the bare alias hides no
// short-circuit, and an SE sequence peels to the tail with its prefix running BEFORE the
// probe - native order on both hosts
QUnit.test('global-proxy: wrapped twins of the alias probe read', assert => {
  const held = globalThis.window?.Array;

  let effects = 0;
  if (typeof window == 'undefined') {
    // eslint-disable-next-line @stylistic/no-extra-parens -- the seal IS the form under test
    assert.throws(() => (held).of(1), TypeError, 'the paren-sealed read throws');
    assert.throws(() => (effects++, held).of(2), TypeError, 'the sequence-wrapped read throws');
    assert.same(effects, 1, 'the sequence prefix ran before the throw, as native does');
  } else {
    // eslint-disable-next-line @stylistic/no-extra-parens -- the seal IS the form under test
    assert.deepEqual((held).of(1), [1], 'the paren-sealed read runs');
    assert.deepEqual((effects++, held).of(2), [2], 'the sequence-wrapped read runs');
    assert.same(effects, 1, 'the sequence prefix ran exactly once');
  }
});

// a nav kept by a user WRITE owns its short-circuit whatever stands above it: the store is the
// source's own act, so folding the guard away hands the variable the ponyfill where native stores
// `undefined`. the rows are the shapes that reach the store through a different channel each -
// a `delete` consumer (whose own navigation folds, the store below it does not) and the write
// BELOW the hops (its value is the bare root, so the outer store carries the navigation). the
// STACKED prefix opening them is the boundary: every realm hop in it is READ THROUGH a ponyfill,
// so the whole spine folds and there is no short-circuit left for the store to keep
testUnlessDetectLowered('global-proxy: a kept write keeps the short-circuit its value spells', assert => {
  const hasWindow = globalThis.window !== undefined;
  let stacked;
  const fixed = (stacked = globalThis.self?.window?.self).Number.MAX_SAFE_INTEGER;
  assert.same(fixed, Number.MAX_SAFE_INTEGER, 'the claim answers its ponyfill either way');
  assert.same(stacked, globalThis, 'the read-through spine folded onto the ponyfill');
  let deleted;
  const gone = delete (deleted = globalThis.window?.self)?.Promise.noSuchStatic;
  assert.same(gone, true, 'the delete answers true on both hosts');
  assert.same(deleted, hasWindow ? globalThis : undefined, 'the delete folded its own nav, not the store');
  let below;
  const missing = (below = globalThis).window?.self.noSuchStatic;
  assert.same(missing, undefined, 'the claimless read answers undefined on both hosts');
  assert.same(below, globalThis, 'the write below the hops stored the bare root');
  let outer;
  let inner;
  const nested = (outer = (inner = globalThis).window?.self)?.Array.of(3);
  assert.deepEqual(nested, hasWindow ? [3] : undefined, 'the doubly-kept nav answers through the guard');
  assert.same(inner, globalThis, 'the inner write stored the root');
  assert.same(outer, hasWindow ? globalThis : undefined, 'the outer write stored the short-circuit');
  let alias;
  let seqKept;
  const rooted = (alias = globalThis, seqKept = alias.window?.self)?.Array.of(4);
  assert.deepEqual(rooted, hasWindow ? [4] : undefined, 'a sequence-rooted store answers the same way');
  assert.same(seqKept, hasWindow ? globalThis : undefined, 'and stores the same short-circuit');
  let seqDeleted;
  const seqGone = delete (alias = globalThis, seqDeleted = alias.window?.self)?.Promise.noSuchStatic;
  assert.same(seqGone, true, 'the delete over that store answers true');
  assert.same(seqDeleted, hasWindow ? globalThis : undefined, 'and the store keeps its short-circuit under it');
});

// a `delete` reads nothing over its navigation, so the ctor below the deleted member folds with it
// and the slot is reached off the PONYFILL - the deleted member's own claim renders nothing, so it
// subsumes no receiver. left raw, the ctor is read off the realm, which a stripped one does not have
QUnit.test('global-proxy: a delete reaches its slot off the ponyfilled ctor', assert => {
  assert.same(delete globalThis.Promise.prototype.noSuchMethod, true, 'the plain stripped ctor receiver deletes');
  assert.same(delete globalThis.window?.self?.Promise.prototype.noSuchMethod, true, 'and so does the navigated one');
  assert.same(typeof globalThis.Promise.prototype.then, 'function', 'the stripped ctor the delete reached is still whole');
  assert.same(delete globalThis.Map.prototype.noSuchMethod, true, 'the Map ctor receiver deletes too');
  assert.same(delete globalThis.window?.self?.Map.prototype.noSuchMethod, true, 'and so does the navigated Map one');
  assert.same(typeof new globalThis.Map().has, 'function', 'the Map ctor the delete reached is still whole');
});

// a constructor below a COMPUTED key is the claim it spells: the key names no claim of its own, so
// stopping the walk there left the ctor reading off the environment surface - `undefined[key]` in a
// realm with no native. under a `delete` the navigation folds whole, so the read lands on the
// ponyfill on every host and the assertion runs in Node too
QUnit.test('global-proxy: a constructor below a computed key keeps its polyfill', assert => {
  const key = String.fromCharCode(112, 114, 111, 116, 111, 116, 121, 112, 101);
  assert.same(delete globalThis.window?.self?.Promise[key].noSuchSlot, true, 'the folded delete reaches the ponyfill');
  assert.same(typeof globalThis.Promise[key].then, 'function', 'and the ctor it reached is still whole');
});

// a `?.` over a chain-assign STORE weighs the value the store hands on, not the write: off-window the
// store holds undefined and destructuring it throws exactly as the source does. reading the write as
// opaque called the init defined and answered the polyfill where native throws
QUnit.test('global-proxy: a stored probe keeps the destructure read', assert => {
  const hasWindow = globalThis.window !== undefined;
  let held;
  function read() {
    // eslint-disable-next-line no-unsafe-optional-chaining -- destructuring the short-circuit IS the case under test
    const { trunc } = (held = globalThis.window?.self)?.window.Math;
    return trunc;
  }
  if (hasWindow) assert.same(typeof read(), 'function', 'on a window host the read answers the polyfill');
  else assert.throws(read, TypeError, 'off-window the destructure of the short-circuit throws');
  assert.same(held, hasWindow ? globalThis : undefined, 'and the store kept the value the source wrote');
});

// a SEAL ends nothing for the hop run reading THROUGH it: the paren is printer trivia, and stopping
// the collapse's upward climb on it left the run half-folded - the surviving `window` read then threw
// on a host that has none, where the unsealed twin answers the folded value
QUnit.test('global-proxy: a sealed nav folds the hop above it', assert => {
  /* eslint-disable @stylistic/no-extra-parens -- the seal IS the form under test */
  assert.same((globalThis.window.self)?.window.noSuchStatic, undefined, 'the sealed run answers the fold');
  assert.same(globalThis.window.self?.window.noSuchStatic, undefined, 'and its unsealed twin answers the same');
  assert.same(
    (globalThis.window.self).window.Number.MAX_SAFE_INTEGER,
    Number.MAX_SAFE_INTEGER,
    'a backed claim above the seal still lands',
  );
  /* eslint-enable @stylistic/no-extra-parens -- end of the sealed forms */
});

// a realm hop reading a KEPT STORE folds onto the guarded value the store hands on, whichever
// spelling roots the probe - the probe's own `?.` slides one member up and still short-circuits a
// void store. a PLAIN hop instead erases the `?.` above: a void store then throws on the member
// above exactly where the source threw on the hop, and the hop at the CHAIN END keeps its shape
QUnit.test('global-proxy: a realm hop over a kept store folds on every root spelling', assert => {
  const hasWindow = globalThis.window !== undefined;
  const alias = globalThis;
  let aliased, bare, plained, ended;
  assert.same((aliased = alias.window?.self)?.window.noSuchStatic, undefined, 'the alias-rooted store folds');
  assert.same((bare = globalThis.window?.self)?.window.noSuchStatic, undefined, 'and the bare-rooted one the same');
  function plainHop() {
    return (plained = alias.window?.self).window?.noSuchStatic;
  }
  function chainEnd() {
    return (ended = alias.window?.self).window;
  }
  if (hasWindow) {
    assert.same(plainHop(), undefined, 'on a window host the plain hop reads the realm');
    assert.same(chainEnd(), globalThis, 'and the chain-end hop answers the realm');
  } else {
    assert.throws(plainHop, TypeError, 'off-window the plain hop still throws on the read above');
    assert.throws(chainEnd, TypeError, 'and the chain-end hop keeps the source throw');
  }
  const expected = hasWindow ? globalThis : undefined;
  assert.same(aliased, expected, 'each store kept the value the source wrote');
  assert.same(bare, expected, '... the bare-rooted one too');
  assert.same(plained, expected, '... under the plain hop too');
  assert.same(ended, expected, '... and at the chain end');
});

// the `?.` over a CONSTRUCTOR read off the realm is dead - the static below it substitutes an
// always-defined binding - but the deopt named its host through the proxy-HOP resolver, which
// answers for `self` and not for `Number`. with no name the guard stayed live and the static read
// natively off the ponyfill, which a realm without it answers `undefined` for. the PROBE-store twin
// stays out of the runtime assertion: on the POST leg the chain arrives already lowered, so no `?.`
// reaches this verdict and the read throws off-window as the source does - its shape is fixed by
// the fixture instead
QUnit.test('global-proxy: a constructor read names its static host', assert => {
  let held;
  const stored = (held = globalThis.self).Number?.isInteger;
  assert.true(stored(5), 'the stripped static read below the dead guard keeps its polyfill');
  assert.same(held, globalThis, 'and the store kept the surface the source wrote');
});

// The optional read observes the stored terminal probe just as an optional inside the
// source run does. Lowered input carries no optional syntax for this verdict to reach.
testUnlessDetectLowered('global-proxy: a stored terminal realm hop keeps its optional probe', assert => {
  const hasWindow = globalThis.window !== undefined;
  // eslint-disable-next-line no-useless-assignment -- sentinel catches a dropped write when window is undefined
  let held = 'unwritten';
  const value = (held = globalThis.self.window)?.Number.isInteger;
  assert.same(held, hasWindow ? globalThis : undefined, 'the optional observes the stored probe');
  if (hasWindow) assert.true(value(5), 'the stripped static read resolves on the present branch');
  else assert.same(value, undefined, 'the static read stays absent off-window');
  const windowValue = globalThis.window;
  const deep = globalThis.window?.self.window.Number.isInteger;
  if (windowValue === undefined) assert.same(deep, undefined, 'the probe still discriminates a window-less realm');
  else assert.true(deep(5), 'and resolves the stripped static read when window is present');
});

// an alias write proven in the SAME execution region is trusted for the read beside it, whatever
// host defers that region: the store lands the ponyfill on every one of them, where a raw `g.self`
// read answers `undefined` in a realm without `self` and the read above it throws. the conditional
// write beside them dominates nothing and keeps its raw read
testUnlessDetectLowered('global-proxy: an alias write is trusted for the read in its own region', assert => {
  let v;
  let g1;
  const atTop = (g1 = globalThis, v = g1.self).Array.prototype.at;
  assert.same(typeof atTop, 'function', 'the statement-level store reads through the ponyfill');
  assert.true(v === globalThis, 'and stored the realm global');
  let g2;
  assert.same(typeof [() => (g2 = globalThis, v = g2.self).Array.prototype.at][0](), 'function', 'an arrow body proves the same write');
  let g3;
  function inBody() {
    return (g3 = globalThis, v = g3.self).Array.prototype.at;
  }
  assert.same(typeof inBody(), 'function', 'and so does a function body');
  let g4;
  class WithField {
    f = (g4 = globalThis, v = g4.self).Array.prototype.at;
  }
  assert.same(typeof new WithField().f, 'function', 'and a class-field initializer');
});

// a `??` / `||` DEFAULT over a guaranteed realm name is dead on its right side - `globalThis` by
// the language, `self` by its own ponyfill entry - so a static read THROUGH the carrier collapses
// to its polyfill and answers on a realm without the native. `window` has no entry and stays the
// probe: its spelling is raw, so a window-less realm throws on the bare name exactly like the
// source, and a SHADOWED name is the user's binding with a genuinely live right side
QUnit.test('global-proxy: a logical default over a guaranteed realm name is dead', assert => {
  const isInt = (globalThis ?? {}).Number.isInteger;
  assert.true(isInt(5), 'the realm spelling reads the stripped polyfilled static');
  // the `self` rows read statics the stripped realm removes, so a missed collapse fails there
  // instead of riding the surviving native
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the `self` alias is the case under test
  assert.true((self ?? {}).Number.isInteger(5), 'the ponyfill-backed `self` reads the polyfilled static');
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the `self` alias is the case under test
  assert.deepEqual((self ?? {}).Array.from('ab'), ['a', 'b'], '... a second static family too');
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the `self` alias is the case under test
  assert.true((self || {}).Object.hasOwn({ k: 1 }, 'k'), '... under the `||` spelling too');
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the `self` alias is the case under test
  assert.deepEqual(((self ?? {}) || {}).Array.of(9), [9], '... and at a nested level of the default');
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the `self` alias is the case under test
  const map = new (self ?? {}).Map([['k', 1]]);
  assert.same(map.get('k'), 1, 'and a ctor claim through the carrier constructs the ponyfill');
  const marker = {};
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the `self` alias is the case under test
  const weak = new (self ?? {}).WeakSet([marker]);
  assert.true(weak.has(marker), '... including a ctor the stripped realm removes whole');
});

QUnit.test('global-proxy: a logical default keeps its boundaries', assert => {
  const hasWindow = globalThis.window !== undefined;
  if (hasWindow) {
    // eslint-disable-next-line unicorn/prefer-global-this -- the raw `window` probe is the case under test
    assert.same(typeof (window ?? {}).Math.floor, 'function', 'a window host answers the raw probe natively');
  } else {
    // eslint-disable-next-line unicorn/prefer-global-this -- the raw `window` probe is the case under test
    assert.throws(() => (window ?? {}).Math, ReferenceError, 'a window-less realm throws on the raw probe');
  }
  function shadowed(self) {
    return (self ?? { Number: { MAX_SAFE_INTEGER: 'dead-arm' } }).Number.MAX_SAFE_INTEGER;
  }
  assert.same(shadowed({ Number: { MAX_SAFE_INTEGER: 'user' } }), 'user', 'a shadowed name reads the user binding');
  assert.same(shadowed(null), 'dead-arm', '... and its right side is genuinely live');
});

// an alias holding a probe-hop READ (`const { window: W } = globalThis`) is as absent-able as the
// nav spelling of the same value: the `?.` over it is load-bearing and must short-circuit where
// the realm has no `window`, instead of the collapse answering the ponyfill there
QUnit.test('global-proxy: a destructured probe alias keeps its own guard', assert => {
  const { window: W } = globalThis;
  const viaAlias = W?.Array.from([1]);
  const viaNav = globalThis.window?.Array.from([1]);
  if (globalThis.window === undefined) {
    assert.same(viaAlias, undefined, 'a window-less realm short-circuits the alias spelling');
    assert.same(viaNav, undefined, '... exactly like the nav spelling');
  } else {
    assert.deepEqual(viaAlias, [1], 'a window host runs the claim through the alias');
    assert.deepEqual(viaNav, [1], '... and through the nav');
  }
  // an ENTRY-BACKED alias stays erasable - `self` is the realm object by its ponyfill
  const { self: S } = globalThis;
  assert.deepEqual(S?.Array.of(2), [2], 'an entry-backed alias claim always answers');
});

// a computed key on a guarded probe alias evaluates only past the guard: native short-circuits
// at `W?.` before ever reaching the key, so its effect must not run on the nullish path
QUnit.test('global-proxy: a dropped key effect over a probe alias runs only past the guard', assert => {
  const { window: W } = globalThis;
  let keyRuns = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: its SE must ride the guard
  const value = W?.[(keyRuns++, 'Array')].of(1);
  if (globalThis.window === undefined) {
    assert.same(keyRuns, 0, 'the nullish path never evaluates the key');
    assert.same(value, undefined, 'and the claim short-circuits');
  } else {
    assert.same(keyRuns, 1, 'a window host evaluates the key once');
    assert.deepEqual(value, [1], 'and answers the claim');
  }
});

// a proxy root captured through a CALL is the realm the callee returns, so a static read off the
// alias resolves like the bare form. resolving the alias by name alone gave the read a `*/constructor`
// binding - statics-free by construction - and every static off it threw where the source works
QUnit.test('global-proxy: a call-captured realm alias serves its statics', assert => {
  function makeRealm() { return globalThis; }
  const viaCall = makeRealm();
  assert.deepEqual(viaCall.Map.groupBy([1, 2, 3], x => x % 2).get(1), [1, 3], 'a static off a call-captured realm');
  assert.deepEqual(viaCall.Array.from('ab'), ['a', 'b'], '... and a second static family');
  function identity(value) { return value; }
  const viaIdentity = identity(globalThis);
  assert.deepEqual(viaIdentity.Map.groupBy([4, 5], x => x % 2).get(0), [4], 'an identity-call capture answers the same');
  const marker = {};
  const weak = new viaCall.WeakSet([marker]);
  assert.true(weak.has(marker), 'and a ctor claim through the capture constructs the ponyfill');
});

// a namespace CONTAINER reached through an alias or a member hop indexes the same as the bare
// literal: `super.<static>` off such a base resolves the inherited static, where a walk that
// handed the alias init back verbatim indexed nothing and left the call native
QUnit.test('global-proxy: a container reached through hops serves its inherited statics', assert => {
  const direct = { Base: Map };
  const viaAlias = direct;
  const outer = { inner: { Base: Map } };
  const viaMember = outer.inner;
  class FromAlias extends viaAlias.Base {
    static grouped() { return super.groupBy([1, 2], x => x % 2); }
  }
  class FromMember extends viaMember.Base {
    static grouped() { return super.groupBy([3], x => x % 2); }
  }
  assert.deepEqual(FromAlias.grouped().get(1), [1], 'an alias hop to the container');
  assert.deepEqual(FromMember.grouped().get(1), [3], '... and a member hop to it');
  let effects = 0;
  class FromEffectfulBase extends (effects++, direct.Base) {
    static grouped() { return super.groupBy([6], x => x % 2); }
  }
  assert.deepEqual(FromEffectfulBase.grouped().get(0), [6], 'an effect-wrapped base names the same statics');
  assert.same(effects, 1, '... and its effect ran exactly once');
});

// the `?.` over a store of a defined realm value is dead, so the guard erases and the store folds
// into the collapsed receiver. what the emitted TEXT cannot say is that the fold keeps the effects:
// the assignment - and any sequence prefix around it - must still run EXACTLY once, and the binding
// must still end up holding the realm. the probe-valued twin keeps its guard and short-circuits
QUnit.test('global-proxy: an erased store guard folds its effects exactly once', assert => {
  const realm = globalThis;
  let effects = 0;
  let stored;
  const named = (effects++, stored = realm)?.self.Set.prototype.add.name;
  assert.same(effects, 1, 'the sequence prefix ran once');
  assert.same(stored, globalThis, 'and the store left the realm in the binding');
  assert.same(typeof named, 'string', '... while the read answered off the ponyfill');
  let held;
  assert.same((held = realm)?.Array.of(5).at(0), 5, 'a receiver-DEPENDENT tail erases the same way');
  assert.same(held, globalThis, '... and its store is just as observable');
  // the environment PROBE keeps its guard: the store runs BEFORE the `?.` check, storing `undefined`
  // off-window and then short-circuiting the tail, while on-window the read answers through it
  const probe = globalThis.window;
  // eslint-disable-next-line no-useless-assignment -- sentinel catches a dropped write when window is undefined
  let overProbe = 'unwritten';
  const probed = (overProbe = probe)?.self.Map.prototype.has.name;
  if (probe === undefined) {
    assert.same(overProbe, undefined, 'a probe-valued store writes undefined before short-circuiting');
    assert.same(probed, undefined, '... and yields undefined, as the source does');
  } else {
    assert.same(overProbe, probe, 'with a window present the store runs');
    assert.same(typeof probed, 'string', '... and the read answers through it');
  }
});

// the base of a dropped backed hop can be a CALL the inline canon proves (`() => globalThis`):
// the hop's `?.` is then dead and the collapse folds onto the ponyfill, keeping the base's
// observable work - a sequence prefix, an effectful body or argument - exactly once. the value
// is 1 where the fold ran (or where `window` is present) and `undefined` only off-window on a leg
// whose input arrived already lowered (no `?.` left for the rules to reach - the documented
// sandwich boundary); what no leg may do is THROW on the raw realm hop, and the effects run
// exactly once everywhere. the claimless deep receiver folds its raw `.window` hop away, so the
// read answers `undefined` on every host
QUnit.test('global-proxy: a proven call root under a live optional folds onto the ponyfill', assert => {
  const expected = typeof E2E_DETECT_LOWERED === 'undefined' || globalThis.window !== undefined ? 1 : undefined;
  // eslint-disable-next-line unicorn/consistent-function-style -- the proven arrow callee IS the case under test
  const dh = () => globalThis;
  assert.same(
    (0, dh())?.self?.window.Array.of(1).at(0),
    expected,
    'the sequence-wrapped proven base folds, and never throws on the raw hop',
  );
  assert.same(dh()?.self?.window.Array.of(1).at(0), expected, 'the bare proven base folds the same way');
  let effects = 0;
  // eslint-disable-next-line unicorn/consistent-function-style -- the proven arrow callee IS the case under test
  const eff = () => {
    effects++;
    return globalThis;
  };
  assert.same(eff()?.self?.window.Array.of(1).at(0), expected, 'an effectful body still folds');
  assert.same(effects, 1, '... and runs exactly once');
  // eslint-disable-next-line sonarjs/no-extra-arguments -- the effect in the unused argument slot is the case
  assert.same(dh(effects++)?.self?.window.Array.of(1).at(0), expected, 'an effectful argument folds too');
  assert.same(effects, 2, '... running once as well');
  assert.same((effects++, dh())?.self?.window.Array.of(1).at(0), expected, 'a live sequence prefix folds');
  assert.same(effects, 3, '... with the prefix running once');
  // TWO buried effects: a nested prefix level, and an effectful argument under a prefix -
  // the fold replays BOTH, in source order; a per-level walk lost exactly the second one
  // eslint-disable-next-line @stylistic/no-extra-parens -- the nested sequence LEVEL is the case
  assert.same((effects++, (effects++, dh()))?.self?.window.Array.of(1).at(0), expected, 'a nested sequence prefix folds');
  assert.same(effects, 5, '... with both levels running once');
  assert.same(
    // eslint-disable-next-line sonarjs/no-extra-arguments -- the effect in the unused argument slot is the case
    (effects++, dh(effects++))?.self?.window.Array.of(1).at(0),
    expected,
    'an effectful argument under a prefix folds',
  );
  assert.same(effects, 7, '... with both effects running once');
  // the claimless deep receiver: folded it answers `undefined`, and a lowered-input leg
  // reproduces the native off-window throw instead - the fixture locks WHICH legs fold;
  // what no leg may produce is a third outcome (a leaked value off the raw hop)
  let deep;
  try {
    deep = typeof (() => globalThis)().window.foo?.[Symbol.iterator];
  } catch {
    deep = 'native-throw';
  }
  assert.same(deep === 'undefined' || deep === 'native-throw', true, 'the claimless deep receiver folds away or keeps the native throw');
  // eslint-disable-next-line unicorn/consistent-function-style -- the probe-yielding arrow callee IS the case
  const dw = () => globalThis.window;
  const hasWindow = globalThis.window !== undefined;
  assert.same(dw()?.self?.window.Array.of(1)?.at(0), hasWindow ? 1 : undefined, 'a probe-yielding call keeps its own guard');
});

// a kept write storing the environment probe hands its RAW value to the member above: a plain
// realm hop between them folds away WITH the `?.` above it, so the read throws off-window exactly
// where the source threw on the hop; a hop spelled `?.` slides its probe onto that member instead
testUnlessDetectLowered('global-proxy: realm hop over a kept probe store hands its `?.` verdict up', assert => {
  const hasWindow = globalThis.window !== undefined;
  let c;
  let plainHop;
  try {
    plainHop = String((c = globalThis.window).self?.customBox);
  } catch {
    plainHop = 'threw';
  }
  assert.same(plainHop, hasWindow ? 'undefined' : 'threw');
  assert.same(c, globalThis.window);
  let optionalHop;
  try {
    optionalHop = String((c = globalThis.window)?.self?.customBox);
  } catch {
    optionalHop = 'threw';
  }
  assert.same(optionalHop, 'undefined');
});

// a claimless nav on a DEFINED-yield call root collapses onto the ROOT ponyfill (the identifier
// twin's canon), the probe-yield twin onto its leaf - one realm object either way, and the
// plain-window fold answers the slot in EVERY realm (the accepted price the identifier twin
// pays); the effects still run exactly once
testUnlessDetectLowered('global-proxy: a defined-yield call root collapses like its identifier twin', assert => {
  globalThis.callRootSlot = 'crs';
  assert.same((() => globalThis)().window.self.callRootSlot, 'crs');
  let seq = 0;
  assert.same((seq++, (() => globalThis)()).window.self.callRootSlot, 'crs');
  assert.same(seq, 1);
  let eff = 0;
  // eslint-disable-next-line unicorn/consistent-function-style -- the proven arrow callee IS the case
  const dhEff = () => {
    eff++;
    return globalThis;
  };
  assert.same(dhEff().window.self.callRootSlot, 'crs');
  assert.same(eff, 1);
  // eslint-disable-next-line unicorn/consistent-function-style -- the probe-yielding arrow callee IS the case
  const dhProbe = () => globalThis.window;
  assert.same(dhProbe().self.callRootSlot, 'crs');
  delete globalThis.callRootSlot;
});

// the probe-yield guard decomposition: ONE test on the call value, the realm hops folded onto
// it - the value, the short-circuit and the buried effects all match native in every realm
testUnlessDetectLowered('global-proxy: a probe-yield call root guards on the call itself', assert => {
  const hasWindow = globalThis.window !== undefined;
  // eslint-disable-next-line unicorn/consistent-function-style -- the probe-yielding arrow callee IS the case
  const dhw = () => globalThis.window;
  assert.same(dhw()?.self?.window.Array.of(1).at(0), hasWindow ? 1 : undefined);
  globalThis.memoSlot = { arr: [7] };
  assert.same(dhw()?.self?.window.memoSlot.arr?.at(0), hasWindow ? 7 : undefined);
  delete globalThis.memoSlot;
  let counted = 0;
  assert.same(
    // eslint-disable-next-line @stylistic/no-extra-parens -- the nested sequence LEVEL is the case
    (counted++, (counted++, dhw()))?.self?.window.Array.of(2).at(0),
    hasWindow ? 2 : undefined,
  );
  assert.same(counted, 2);
});

// a seal DIRECTLY under the member on the fallback swap: the guarded read rides ahead of the
// re-based member, so the void seal still throws where native does
testUnlessDetectLowered('global-proxy: a sealed fallback receiver keeps the source throw', assert => {
  const hasWindow = globalThis.window !== undefined;
  let out;
  try {
    // eslint-disable-next-line no-unsafe-optional-chaining -- the SEALED short-circuit read IS the case
    out = String((globalThis.window?.Promise).noSuchStatic);
  } catch {
    out = 'threw';
  }
  assert.same(out, hasWindow ? 'undefined' : 'threw');
});

// an alias HOLDING the probe makes every read through it observable: a static claim one dotted
// run below the alias re-emits the erased reads as a throw probe, and an SE computed key in the
// run - which no probe may respell without doubling its effect - stands the claim down whole
QUnit.test('global-proxy: reads through a probe-holding alias keep the source throw', assert => {
  const hasWindow = globalThis.window !== undefined;
  const held = globalThis.window;
  let claimed;
  try {
    claimed = held.Array.of(5).join('');
  } catch {
    claimed = 'threw';
  }
  assert.same(claimed, hasWindow ? '5' : 'threw');
  let sealedClaimed;
  try {
    // eslint-disable-next-line @stylistic/no-extra-parens -- the SEAL spelling IS the case
    sealedClaimed = (held.Array).of(6).join('');
  } catch {
    sealedClaimed = 'threw';
  }
  assert.same(sealedClaimed, hasWindow ? '6' : 'threw');
});

testUnlessDetectLowered('global-proxy: an SE-keyed run through a probe-holding alias declines the claim', assert => {
  const hasWindow = globalThis.window !== undefined;
  let k = 0;
  const held = globalThis.window?.self;
  let out;
  try {
    // eslint-disable-next-line no-sequences -- the SE computed key IS the case under test
    out = held[k++, 'Object'].freeze({ a: 1 }).a;
  } catch {
    out = 'threw';
  }
  assert.same(out, hasWindow ? 1 : 'threw');
  assert.same(k, 1);
});

// a destructure consuming the bare probe reads a value that is absent exactly off-env: the
// residual keeps the raw kept hop (`_globalThis.window`), so the pattern throws where native
// does instead of destructuring the always-defined root. the lowered-input leg sees no pattern
// at all - a single-prop pattern lowers to a plain nav, whose window hop keeps the accepted
// plain-hop collapse - so the fold legs alone lock this
testUnlessDetectLowered('global-proxy: destructure off the bare probe keeps the source throw', assert => {
  const hasWindow = globalThis.window !== undefined;
  let flat;
  try {
    const { setTimeout: st } = globalThis.window;
    flat = typeof st;
  } catch {
    flat = 'threw';
  }
  assert.same(flat, hasWindow ? 'function' : 'threw');
  // The static below the rest-bearing level is polyfilled on the present probe branch.
  let withRest;
  try {
    const { Array: { of: ofX }, ...others } = globalThis.window;
    withRest = `${ ofX(1)[0] === 1 }:${ typeof others }`;
  } catch {
    withRest = 'threw';
  }
  assert.same(withRest, hasWindow ? 'true:object' : 'threw');
});

// the minted-guard alias chain: the alias holds our rendered guard, the claim classifies
// through its marked defined branch on both legs and rides the throw probe - absent-env the
// read throws exactly where native does, on-env the ponyfill answers
testUnlessDetectLowered('global-proxy: a chain run through a minted-guard alias probes and polyfills', assert => {
  const hasWindow = globalThis.window !== undefined;
  const held = globalThis.window?.self;
  let out;
  try {
    out = String(held.self?.window.Array.of(31).at(0));
  } catch {
    out = 'threw';
  }
  assert.same(out, hasWindow ? '31' : 'threw');
});

// a probe-yield call under a chain guard: the rendered test reads the PROBE (the call), never
// a member of it - off-env the guard short-circuits where the raw member read would throw
testUnlessDetectLowered('global-proxy: a probe-yield call root guards on the call value', assert => {
  const hasWindow = globalThis.window !== undefined;
  function dw() { return globalThis.window; }
  let out;
  try {
    out = String(dw().self?.window.Array.of(32).at(0));
  } catch {
    out = 'threw';
  }
  // off-env the rendered guard reads the PROBE and short-circuits (the accepted price where
  // native throws on the `.self` read); a test reading a MEMBER of the probe would have
  // fabricated '32' there instead
  assert.same(out, hasWindow ? '32' : 'undefined');
});

// the delete fold over a DEFINED-yield call root lands the root ponyfill - one slot on the one
// realm object, whatever the spelling; the probe-yield twin lands the deepest backed spelling
QUnit.test('global-proxy: delete through a defined-yield call root folds to the realm object', assert => {
  function dh() { return globalThis; }
  globalThis.customDelSlotA = 1;
  const deleted = delete dh().self.window.customDelSlotA;
  assert.true(deleted);
  assert.same(globalThis.customDelSlotA, undefined);
});

// a sequence PREFIX around a folded call-rooted run re-emits where the source ran it: each
// effect exactly once, in source order, on the read and on the `delete` alike
QUnit.test('global-proxy: a prefixed call-rooted fold keeps its effects once and in order', assert => {
  function dh() { return globalThis; }
  const log = [];
  // the read and the delete take separate slots: a `delete` is a slot mutation, and sharing
  // the key would move the read into the mutated family
  const readValue = (log.push('a'), log.push('b'), dh()).window.customPrefixRead;
  assert.same(readValue, undefined);
  globalThis.customPrefixDel = 1;
  const deleted = delete (log.push('c'), dh()).window.customPrefixDel;
  assert.true(deleted);
  assert.same(globalThis.customPrefixDel, undefined);
  assert.same(log.join(''), 'abc');
});

// a probe-ONLY run off a defined-yield call folds like its identifier twin: an ordinary leaf
// reads THROUGH the probe, so both spellings answer the root ponyfill's slot - the erased
// off-env `.window` throw is the fold's owner-priced divergence, identical on both
QUnit.test('global-proxy: a probe-only run off a defined-yield call folds like its identifier twin', assert => {
  function dh() { return globalThis; }
  let viaCall;
  try {
    viaCall = String(dh().window.customQ);
  } catch {
    viaCall = 'threw';
  }
  let viaIdent;
  try {
    viaIdent = String(globalThis.window.customQ);
  } catch {
    viaIdent = 'threw';
  }
  assert.same(viaCall, 'undefined');
  assert.same(viaCall, viaIdent);
});

// the fallback receiver probe must survive the pre+post sandwich: a second pass recognizing
// our own render (`(held.Promise, _Promise).member`) leaves it alone - eaten, the read stops
// throwing exactly where native throws
QUnit.test('global-proxy: the fallback receiver probe survives a second pass', assert => {
  const hasWindow = globalThis.window !== undefined;
  const held = globalThis.window;
  let out;
  try {
    out = typeof held.Promise.noSuchStatic;
  } catch {
    out = 'threw';
  }
  assert.same(out, hasWindow ? 'undefined' : 'threw');
});

// the delete-deciding guard on a call-rooted run: a live short-circuit protecting the deleted
// member survives the fold - off-env nothing is deleted exactly where native short-circuits,
// on-env the delete reaches the realm slot
QUnit.test('global-proxy: a live guard on a call-rooted delete decides the delete', assert => {
  const hasWindow = globalThis.window !== undefined;
  function ut() { return globalThis; }
  globalThis.customDelSlotB = 1;
  const deleted = delete ut()?.window?.self?.customDelSlotB;
  assert.true(deleted);
  assert.same(globalThis.customDelSlotB, hasWindow ? undefined : 1);
  delete globalThis.customDelSlotB;
});

// ... and the same guard where the call root is OPAQUE and the deleted LEAF wears a `?.` of its
// own. an optional member above a probe claim absorbs its guard only when it RENDERS, and this one
// names nothing the pure package spells - one token from the provable twin above, and standing
// down for it deleted a slot the source never reaches off-env. the observable is WHICH slot
// survives: the operator answers true on the right run and on the wrong one alike
QUnit.test('global-proxy: an opaque call root keeps the delete-deciding guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  function owns(key) {
    return Object.getOwnPropertyDescriptor(globalThis, key) !== undefined;
  }
  let calls = 0;
  function ut() {
    calls++;
    return globalThis;
  }
  globalThis.customDelSlotOpaque = 1;
  assert.true(owns('customDelSlotOpaque'), 'the slot stands before the delete');
  const deleted = delete ut()?.window?.self?.customDelSlotOpaque;
  assert.true(deleted, 'the operator answers true on both realms, so it is not the observable');
  assert.same(calls, 1, 'the opaque root ran exactly once');
  assert.same(owns('customDelSlotOpaque'), !hasWindow, 'off-env the guard short-circuits and the slot survives');
  delete globalThis.customDelSlotOpaque;
  // ... and the reading twin rides the same guard, its root running once
  globalThis.customReadSlotOpaque = 7;
  const read = ut()?.window?.self?.customReadSlotOpaque;
  assert.same(calls, 2, 'the read ran the opaque root once too');
  assert.same(read, hasWindow ? 7 : undefined, 'and short-circuits to undefined off-env');
  delete globalThis.customReadSlotOpaque;
});

// ... and a NAME root keeps that guard too: the root claim proves the ROOT, never the environment
// probe above it, and folding the run on the root's word deleted a slot the source never reaches
// off-env. spelled through the carriers a name root wears - a store and a sequence prefix, whose
// own effects run either way while the delete does not
QUnit.test('global-proxy: a name root keeps the delete-deciding guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  function owns(key) {
    return Object.getOwnPropertyDescriptor(globalThis, key) !== undefined;
  }
  let seq = 0;
  let held;
  globalThis.customDelSlotBare = 1;
  assert.true(owns('customDelSlotBare'), 'the slot stands before the delete');
  const bare = delete globalThis.window?.self.customDelSlotBare;
  assert.true(bare, 'the operator answers true on both realms, so it is not the observable');
  assert.same(owns('customDelSlotBare'), !hasWindow, 'off-env the guard short-circuits and the slot survives');
  delete globalThis.customDelSlotBare;
  // ... a STORE standing at the root: the write runs on both realms, the deletion only on one
  globalThis.customDelSlotStore = 2;
  delete (held = globalThis).window?.self?.customDelSlotStore;
  assert.same(held, globalThis, 'the store ran whatever the guard answered');
  assert.same(owns('customDelSlotStore'), !hasWindow, 'off-env the stored root short-circuits too');
  delete globalThis.customDelSlotStore;
  // ... and a SEQUENCE prefix, whose effect runs exactly once either way
  globalThis.customDelSlotSeq = 3;
  delete (seq++, globalThis).window?.self.customDelSlotSeq;
  assert.same(seq, 1, 'the sequence prefix ran exactly once');
  assert.same(owns('customDelSlotSeq'), !hasWindow, 'off-env the prefixed root short-circuits as well');
  delete globalThis.customDelSlotSeq;
});

// A prefixed call and an effectful key both retain the backed self landing and run once.
QUnit.test('global-proxy: a kept store of a prefixed call nav stores the backed value', assert => {
  function ut() { return globalThis; }
  let held;
  let ticks = 0;
  globalThis.customStoreSlotC = 5;
  const read = (held = (ticks++, ut()).window.self)?.customStoreSlotC;
  assert.same(ticks, 1, 'the store prefix ran exactly once');
  assert.same(read, 5);
  assert.same(held, globalThis);
  delete globalThis.customStoreSlotC;
});

// the same guard with a sequence buried at the call root: the prefix rides inside the
// rendered test, running exactly once, and the guard still decides the delete / the read
QUnit.test('global-proxy: a sequence prefix at a call root rides the guard once', assert => {
  const hasWindow = globalThis.window !== undefined;
  function ut() { return globalThis; }
  let ticks = 0;
  globalThis.customDelSlotC = 1;
  const deleted = delete (ticks++, ut())?.window?.self?.customDelSlotC;
  assert.true(deleted);
  assert.same(ticks, 1, 'the delete prefix ran exactly once');
  assert.same(globalThis.customDelSlotC, hasWindow ? undefined : 1);
  delete globalThis.customDelSlotC;
  globalThis.customReadSlotC = 7;
  const read = (ticks++, ut())?.window?.self?.customReadSlotC;
  assert.same(ticks, 2, 'the read prefix ran exactly once');
  assert.same(read, hasWindow ? 7 : undefined);
  delete globalThis.customReadSlotC;
});

// a LOCAL binding wearing a realm name holds the USER's object: a delete through it must act on
// that object, never on the ponyfill the collapse would substitute. the realm-named parameter and
// the realm-named lexical are the same question - detection asks it of every claim, and the spine
// that walks a run's root itself owes the same answer
QUnit.test('global-proxy: a shadowed realm name is the user object, not the realm', assert => {
  function viaParam(globalThis) {
    const deleted = delete globalThis.self.customShadowSlot;
    return [deleted, globalThis.self.customShadowSlot];
  }
  function viaHopName(self) {
    return delete self.window.customShadowSlot;
  }
  function viaLexical() {
    const globalThis = { self: { customShadowSlot: 3 } };
    delete globalThis.self.customShadowSlot;
    return globalThis.self.customShadowSlot;
  }
  const own = { self: { customShadowSlot: 1 }, window: { customShadowSlot: 2 } };
  globalThis.customShadowSlot = 'realm';
  const [deleted, after] = viaParam(own);
  assert.true(deleted);
  assert.same(after, undefined, 'the delete acted on the local object');
  assert.true(viaHopName(own));
  assert.same(own.window.customShadowSlot, undefined, 'and so did the hop-named twin');
  assert.same(viaLexical(), undefined, 'a realm-named lexical is the user object too');
  assert.same(globalThis.customShadowSlot, 'realm', 'nothing touched the realm slot');
  // ... and the same shape off the REAL realm still reaches the realm object
  assert.true(delete globalThis.self.customShadowSlot);
  assert.same(globalThis.customShadowSlot, undefined);
});

// a `delete` lands the ROOT binding whatever stands at the run's root: a carrier there - a sequence
// prefix, the user's own store - decides what RUNS, never what the delete acts on. the runtime half
// of that rule is what this row holds: the carrier runs exactly once, in source order, the store
// keeps the realm object the source put there, and the slot really leaves the realm
QUnit.test('global-proxy: a carrier at the root runs once and the delete still lands the realm', assert => {
  let ticks = 0;
  let held;
  globalThis.customCarrierSlot = 1;
  assert.true(delete (ticks++, globalThis).self.customCarrierSlot);
  assert.same(ticks, 1, 'the sequence prefix ran once');
  assert.same('customCarrierSlot' in globalThis, false, 'and the delete reached the realm slot');
  globalThis.customCarrierSlot = 2;
  assert.true(delete (held = globalThis).self.customCarrierSlot);
  assert.same(held, globalThis, 'the store kept the realm object');
  assert.same('customCarrierSlot' in globalThis, false);
  globalThis.customCarrierSlot = 3;
  assert.true(delete (ticks++, held = globalThis).self.window.self.customCarrierSlot);
  assert.same(ticks, 2, 'and the prefix beside a store still runs once');
  assert.same(held, globalThis);
  assert.same('customCarrierSlot' in globalThis, false, 'through a deep run as well');
  // NEGATIVE: a DEAD prefix observes nothing, so the fold spells the bare twin and nothing re-runs
  globalThis.customCarrierSlot = 4;
  assert.true(delete (0, globalThis).self.customCarrierSlot);
  assert.same(ticks, 2);
  assert.same('customCarrierSlot' in globalThis, false);
});

// an ALIAS holding a rendered guard (`globalThis.window?.self` is `null == _globalThis.window ?
// void 0 : _self` once rendered) holds a value that can be absent, and its own `?.` stays
// load-bearing: the value canon reads the guard's defined branch to classify the alias, and a
// second predicate that asked only WHICH name the alias resolves to called it always-defined and
// erased the guard - a static answered where the source short-circuits, a member read answered
// `undefined` where the source throws. lowered input carries no `?.` for the verdict to reach
testUnlessDetectLowered('global-proxy: an alias holding a rendered guard keeps its own optional', assert => {
  const hasWindow = globalThis.window !== undefined;
  const A = globalThis.window?.self;
  assert.deepEqual(A?.self.Array.of(1), hasWindow ? [1] : undefined, 'the static short-circuits with the alias');
  assert.same(typeof A?.self.Array, hasWindow ? 'function' : 'undefined', 'and so does a value read');
  function sealedRead() {
    // eslint-disable-next-line no-unsafe-optional-chaining -- the seal's throw is the point
    return (A?.self).customAliasSlot;
  }
  if (hasWindow) assert.same(sealedRead(), undefined, 'a sealed read off the alias reads the realm');
  else assert.throws(sealedRead, TypeError, 'and throws off-window like the source');
  // the chain through a second, vestigial `?.` tests the alias too, whichever leg memoizes it
  assert.same(A?.self?.window.Array.of(1).at(0), hasWindow ? 1 : undefined, 'a memoized instance chain over the alias');
});

// a store whose value ends on an UNBACKED hop hands on the raw host read, and an unbacked hop
// over it with no ponyfill to read through folds nowhere: re-reading the realm root there
// answered a value where native throws off-window. through a backed hop the run folds as over
// any ponyfill
QUnit.test('global-proxy: an unbacked hop over a probe-valued store reads the stored value', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w1, w2, w3;
  function plainHop() {
    return (w1 = globalThis.window).window.customStoreSlot;
  }
  function valueRead() {
    return typeof (w2 = globalThis.window).window.Array;
  }
  function backedRun() {
    return (w3 = globalThis.window).self.window.customStoreSlot;
  }
  if (hasWindow) {
    assert.same(plainHop(), undefined, 'on a window host the hop reads the realm slot');
    assert.same(valueRead(), 'function');
    assert.same(backedRun(), undefined, 'and a run through a backed hop folds like any ponyfill read');
  } else {
    assert.throws(plainHop, TypeError, 'off-window the hop throws on the stored value');
    assert.throws(valueRead, TypeError);
    assert.throws(backedRun, TypeError, 'and the backed run throws at its first hop');
  }
  const expected = hasWindow ? globalThis : undefined;
  assert.same(w1, expected, 'each store kept the value the source wrote');
  assert.same(w2, expected);
  assert.same(w3, expected);
});

// a full consume off a probe-valued store discards a read the source performs: native
// destructuring throws on the absent value before any key is read, so the read lifts with the
// write as the throw probe. dropping it bound the polyfill where native throws. the lowered
// text hands the post leg a memo chain with no store read to lift, so that leg stays out
testUnlessDetectLowered('global-proxy: a full consume off a probe store keeps the throw', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w;
  function consume() {
    const { of } = (w = globalThis.window).Array;
    return of;
  }
  if (hasWindow) assert.same(typeof consume(), 'function', 'on a window host the extraction binds the polyfill');
  else assert.throws(consume, TypeError, 'off-window the discarded read still throws');
  assert.same(w, hasWindow ? globalThis : undefined, 'and the store kept its value');
});

// a `delete` over a SEALED navigation: the seal ends the short-circuit inside it, so the deleted
// member is read plainly off the sealed value - a void store or a probe-yielding call throws
// there where the unsealed spelling deletes nothing and answers true. the `?.` the fold drops
// may not slide across the seal, and the guard on a call yielding the probe decides the delete
testUnlessDetectLowered('global-proxy: a delete over a sealed navigation keeps the seal\'s throw', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w;
  function dh() {
    return globalThis.window;
  }
  globalThis.customSealedDeleteSlot = 1;
  function overStore() {
    // eslint-disable-next-line no-unsafe-optional-chaining -- the seal's throw is the point
    return delete ((w = globalThis.window)?.self?.window).customSealedDeleteSlot;
  }
  function overCall() {
    // eslint-disable-next-line no-unsafe-optional-chaining -- the seal's throw is the point
    return delete (dh()?.self?.window).customSealedDeleteSlot;
  }
  if (hasWindow) {
    assert.true(overStore(), 'on a window host the delete reaches the realm slot through the store');
    assert.same('customSealedDeleteSlot' in globalThis, false);
    globalThis.customSealedDeleteSlot = 2;
    assert.true(overCall(), 'and through the call');
    assert.same('customSealedDeleteSlot' in globalThis, false);
  } else {
    assert.throws(overStore, TypeError, 'off-window the sealed read throws before the delete');
    assert.throws(overCall, TypeError, 'for a probe-yielding call as well');
    assert.same(globalThis.customSealedDeleteSlot, 1, 'and nothing was deleted');
    delete globalThis.customSealedDeleteSlot;
  }
  // NEGATIVE: the UNSEALED twin short-circuits the whole delete and answers true either way
  assert.true(delete (w = globalThis.window)?.self?.window.customSealedDeleteSlot);
  assert.same(w, hasWindow ? globalThis : undefined, 'the store kept its value on every spelling');
});

// a bare probe NAME at a run's root, and an alias holding a probe read, are the run's deepest
// source of undefined: the `?.` over them tests the root itself, whichever hops fold above it and
// however the instance chain over it is memoized. asked of the hops alone, the root counted as
// no source and the collapse read the ponyfill where the source short-circuits
testUnlessDetectLowered('global-proxy: a probe-holding root keeps its optional over folded hops', assert => {
  const hasWindow = globalThis.window !== undefined;
  const A = globalThis.window;
  assert.deepEqual(A?.self?.window.Array.of(1), hasWindow ? [1] : undefined, 'the static over the alias root');
  assert.same(A?.self?.window.Array.of(1).at(0), hasWindow ? 1 : undefined, 'and the memoized instance chain');
  assert.same(typeof A?.self.Array, hasWindow ? 'function' : 'undefined', 'and a value read through the folded hop');
  assert.same(A?.self?.Array.prototype.at.call([7], 0), hasWindow ? 7 : undefined, 'and an instance split over a constructor leaf');
});

// a `delete` naming a slot on what a DISPATCH returned is not a fold of the run under it: the run
// is an ordinary read, so it rides the deepest hop the pure build can back, and only the operand
// itself belongs to the operator. the two spellings of the root - an identifier and a proven call -
// must answer the same, which is where they used to part company
testUnlessDetectLowered('global-proxy: a delete past a dispatch reads the run, folds nothing', assert => {
  function dh() {
    return globalThis;
  }
  // the deleted slot never exists on the dispatch result, so the operator answers true and the
  // realm keeps every slot the run navigates
  assert.true(delete globalThis.self.Array.prototype.flat.customDispatchSlot, 'off an identifier root');
  assert.true(delete dh().self.Array.prototype.flat.customDispatchSlot, 'and off a proven call root');
  assert.same(globalThis.self.Array.prototype.flat.call([1, [2]]).length, 2, 'the dispatch still runs');
  // ... while a slot named ON the run itself is the operator's own target
  globalThis.customRunSlot = 5;
  assert.true(delete dh().self.customRunSlot, 'a run slot deletes through the call root');
  assert.same('customRunSlot' in globalThis, false, 'and it is gone from the realm');
});

// an alias whose init navigates an unbacked hop to a BACKED leaf folds whole to that ponyfill, so
// the binding holds the realm object however the read above it is spelled. a store reading it hands
// on a value nothing can absent, and the `?.` over that store guards nothing - while an alias of a
// TERMINAL probe read, and the same probe named directly, keep theirs
testUnlessDetectLowered('global-proxy: a store of a folded-hop alias keeps no guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  let w, v, u;
  const folded = globalThis.window.self;
  assert.deepEqual((w = folded)?.Array.of(1), [1], 'the alias holds the realm object, so the static runs');
  assert.same(w, globalThis, 'and the store received that object');
  const probe = globalThis.self.window;
  assert.deepEqual((v = probe)?.Array.of(2), hasWindow ? [2] : undefined, 'a terminal-probe alias short-circuits off-window');
  assert.same(v, hasWindow ? globalThis : undefined, 'and its store keeps the value the probe read');
  assert.deepEqual((u = globalThis.window.self)?.Array.of(3), [3], 'the direct spelling has the same backed landing as the alias');
  assert.same(u, globalThis, 'and stores the same backed value');
});

// a seal, a store and a sequence hand their value on unchanged, and the optional census stops at
// each of them - so a live `?.` below one is a source of undefined it never counted, and erasing
// the guard over the carrier ran the static where the source short-circuits
testUnlessDetectLowered('global-proxy: a carrier hides no live optional from the guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  const probe = globalThis.self.window;
  let w, v;
  let seq = 0;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the seal is the form under test
  assert.deepEqual((probe?.Array)?.of(1), hasWindow ? [1] : undefined, 'behind a seal');
  assert.deepEqual((w = probe?.Array)?.of(2), hasWindow ? [2] : undefined, 'behind a store');
  assert.same(typeof w, hasWindow ? 'function' : 'undefined', 'and the store kept what it handed on');
  assert.deepEqual((seq++, probe?.Array)?.of(3), hasWindow ? [3] : undefined, 'behind a sequence prefix');
  assert.same(seq, 1, 'whose effect ran exactly once');
  assert.deepEqual((v = w = probe?.Array)?.of(4), hasWindow ? [4] : undefined, 'behind a nested store');
  assert.same(typeof v, hasWindow ? 'function' : 'undefined', 'which kept the same value');
  assert.same(w, v, 'through both stores of the chain');
  // NEGATIVE: a PLAIN read below the carrier hands on a value nothing can absent
  if (hasWindow) {
    assert.deepEqual((w = probe.Array)?.of(5), [5], 'a plain read below the store keeps no guard');
    assert.same(w, probe.Array, 'and the store received that plain read');
  }
});

// an alias holds a value the value canon calls absent-able through an inline CALL, a source the
// hop-based alias walk cannot see - the held nav has no unbacked hop of its own. the read is
// visited before the declarator is rendered, so the alias arm is the only answer available, and
// erasing the guard it earns runs the static where the source short-circuits
testUnlessDetectLowered('global-proxy: an alias holding a call-rooted probe keeps its guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  let q;
  function read() {
    return (q = w?.Array)?.of(1);
  }
  function dw() {
    return globalThis.window;
  }
  const w = dw()?.self;
  assert.deepEqual(read(), hasWindow ? [1] : undefined, 'the call-rooted alias short-circuits off-window');
  assert.same(typeof q, hasWindow ? 'function' : 'undefined', 'and the store kept what the read handed on');
  // NEGATIVE: a call yielding the always-defined root leaves nothing for the alias to hold absent
  function dg() {
    return globalThis;
  }
  const g = dg()?.self;
  assert.deepEqual(g?.Array.of(2), [2], 'a defined-yield alias keeps no guard and the static runs');
});

// a VESTIGIAL `?.` at the root of an unbacked realm run, read by a non-call INSTANCE claim: the hop
// erases and the claim still has to reach the ponyfill. routed off the un-erased spelling the read
// stood down and the claim was lost outright - the fixture text holds that loss, and the sequence
// prefix is what says the root effect still ran exactly once on either route
testUnlessDetectLowered('global-proxy: a vestigial root optional keeps its instance claim', assert => {
  let seq = 0;
  const effectRoot = (seq++, globalThis)?.window.Array.name;
  assert.same(seq, 1, 'the root effect ran exactly once');
  assert.same(typeof effectRoot, 'string', 'and the instance claim answered through the ponyfill');
  // NEGATIVE: a BACKED hop collapses through its own claim instead, and counts the same
  let backed = 0;
  const backedHop = (backed++, globalThis)?.self.Number.name;
  assert.same(backed, 1, 'a backed hop runs its root effect once too');
  assert.same(typeof backedHop, 'string', 'and keeps the claim');
});

// a claim resolving to an INSTANCE helper re-emits its receiver as the helper's argument, so the
// proxy global at the bottom of that receiver stays a live read - and losing it leaves a bare
// `globalThis` in the guard test. NEITHER Node NOR any karma browser can see that loss: both answer
// `globalThis` natively, and the ReferenceError it causes is on the ie:11 floor alone. What this row
// holds is the shape around it - the source short-circuit off-window and the root effect running
// exactly once, on the sequence root and on the call root alike; the import set itself is held by
// the fixture `usage-pure/instance-claim-receiver-keeps-its-root-global`
testUnlessDetectLowered('global-proxy: an instance claim keeps its receiver root read', assert => {
  const hasWindow = globalThis.window !== undefined;
  let seq = 0;
  const sequenceRoot = (seq++, globalThis).window?.window.Array.name;
  assert.same(seq, 1, 'the sequence prefix ran exactly once');
  assert.same(sequenceRoot, hasWindow ? 'Array' : undefined, 'and the guard answers the source short-circuit');
  let calls = 0;
  function bump() {
    calls++;
    return globalThis;
  }
  const callRoot = (bump(), globalThis).window?.window.Array.name;
  assert.same(calls, 1, 'a call prefix runs once too');
  assert.same(callRoot, hasWindow ? 'Array' : undefined, 'and answers the same');
  const iifeRoot = (() => globalThis)().window?.window.Array.name;
  assert.same(iifeRoot, hasWindow ? 'Array' : undefined, 'the call-rooted twin the guard memoizes answers the same');
  // NEGATIVE: a STATIC claim's import is receiver-less, so its chain really is subsumed
  const staticConsumer = (seq++, globalThis).window?.window.Array.from([1]);
  assert.deepEqual(staticConsumer, hasWindow ? [1] : undefined, 'the static consumer short-circuits the same way');
  assert.same(seq, 2, 'and ran its own prefix once');
});

// a computed realm hop under a SEQUENCE-prefixed root: the `?.` below it tests the environment
// probe, and the prefix around the root is no reason to read the hop as always-defined. dropped,
// the render answered the ponyfill AND ran the key's effect on a branch the source never reaches -
// which is why the counter matters here as much as the value
testUnlessDetectLowered('global-proxy: a sequence-rooted computed hop keeps its probe test', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  let seq = 0;
  const log = [];
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject
  const read = (seq++, globalThis)?.window?.[(log.push('k'), 'self')]?.Array.name;
  assert.same(seq, 1, 'the root prefix ran exactly once');
  assert.same(read, WINDOW_PRESENT ? 'Array' : undefined, 'and the probe test answers the source short-circuit');
  assert.same(log.length, WINDOW_PRESENT ? 1 : 0, 'the key effect runs only on the branch the source reaches');
  // NEGATIVE: the dotted twin of the same hop already answered this way
  let dotted = 0;
  assert.same(
    (dotted++, globalThis).window?.self?.Array.name,
    WINDOW_PRESENT ? 'Array' : undefined,
    'the dotted spelling answers the same',
  );
  assert.same(dotted, 1, 'and counts its prefix once too');
});

// an SE-bearing hop key over an OPAQUE root: nothing downstream re-drives a claim standing down
// there, so the peeled-SE route owes the guard itself - turned away, the whole chain shipped raw,
// with no ponyfill on it at all. neither Node nor a modern browser sees that loss - off-window the
// chain throws before the claim is reached, and every modern host answers `flat` natively; the
// ie:11 karma cell is the one that reads `undefined` off a raw chain. what this row holds
// everywhere is the shape around it: the hop key runs once, and the source's own throw stands
testUnlessDetectLowered('global-proxy: an opaque root with an SE hop key keeps its claim', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  let keys = 0;
  function probeHost() {
    return globalThis.window;
  }
  function read() {
    // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject
    return probeHost().window[(keys++, 'window')]?.window.Array.prototype.flat;
  }
  if (WINDOW_PRESENT) {
    assert.same(typeof read(), 'function', 'the claim answers through its ponyfill');
    assert.same(keys, 1, 'and the hop key effect ran exactly once');
  } else {
    assert.throws(read, TypeError, 'off-window the opaque host read throws, as the source does');
    assert.same(keys, 0, 'and the key never runs, exactly as the source orders it');
  }
});

// the guard test spells the read it performs: a polyfillable CTOR at its leaf is the environment
// question, not a value to substitute. swapped in, the test read an always-defined ponyfill and
// answered the branch native short-circuits past - the call then ran on a realm with no `window`
testUnlessDetectLowered('global-proxy: a guard test keeps the ctor read it performs', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  const nativePromise = Object.getOwnPropertyDescriptor(globalThis, 'Promise')?.value;
  // eslint-disable-next-line no-useless-assignment -- sentinel catches a dropped write when window is undefined
  let stored = 'unwritten';
  const answered = (stored = globalThis.self.window?.Promise)?.resolve(1);
  if (WINDOW_PRESENT) {
    // the ie:11 floor and stripped --window carry `window` and no `Promise`: comparing against the
    // own host descriptor rejects an always-defined ponyfill answering the environment question
    assert.same(stored, nativePromise, 'the guard reads the host Promise slot, not the ponyfill');
    if (nativePromise === undefined) assert.same(answered, undefined, 'absent host Promise short-circuits the call');
    else assert.same(typeof answered?.then, 'function', 'present host Promise runs the call');
  } else {
    assert.same(stored, undefined, 'off-window the test reads the absent slot');
    assert.same(answered, undefined, 'and the source short-circuit stands');
  }
});

// the run a kept store hands on lands on the ponyfill it collapses to, and everything the landed
// span spells BELOW its own key is discarded with it: a sequence prefix ahead of the root, the write
// the source performs under it. Dropped with the span, they never run at all - and the value the
// test answers is the same either way, so the counters are the whole observable here
testUnlessDetectLowered('global-proxy: a stored realm run keeps the acts under its span', assert => {
  const expectedPromise = typeof window == 'undefined' ? undefined : Object.getOwnPropertyDescriptor(globalThis, 'Promise')?.value;
  let seq = 0;
  // eslint-disable-next-line no-useless-assignment -- sentinel catches a dropped write when window is undefined
  let stored = 'unwritten';
  const answered = (stored = (seq++, globalThis).self.window?.Promise)?.resolve(1);
  assert.same(seq, 1, 'the sequence prefix under the landing ran exactly once');
  // compare against the host descriptor so an always-defined ponyfill cannot pass on stripped --window / IE11
  assert.same(stored, expectedPromise, 'the store records the host Promise slot');
  if (expectedPromise === undefined) assert.same(answered, undefined, 'and the call short-circuits when absent');
  else assert.same(typeof answered?.then, 'function', 'and the call runs when present');
  const expectedArray = typeof window == 'undefined' ? undefined : Array;
  let root;
  // eslint-disable-next-line no-useless-assignment -- sentinel catches a dropped write when window is undefined
  let held = 'unwritten';
  const read = (held = (root = globalThis).self.window?.Array)?.of(1);
  assert.same(root, globalThis, 'the write the source performs under the run still happens');
  assert.same(held, expectedArray, 'the store records the host Array slot');
  assert.deepEqual(read, expectedArray === undefined ? undefined : [1], 'and the read rides its own test verdict');
});

// ... and a `?.` the source wrote INSIDE that span is a branch, not a spelling: landed away, the
// store holds an always-defined ponyfill where the source short-circuits, and every reader of the
// store answers off-window as if the environment carried the hop
testUnlessDetectLowered('global-proxy: the probe inside a stored span still short-circuits', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  let probed;
  const probedRead = (probed = globalThis.window?.self.Object)?.keys({ a: 1 });
  assert.same(probed === undefined, !WINDOW_PRESENT, 'the store holds the probe verdict, not the ponyfill');
  assert.same(probedRead === undefined, !WINDOW_PRESENT, 'and the read rides it');
});

// the probe standing INSIDE the carrier with the `?.` ABOVE it: what a sequence or a store hands on
// is the short-circuit's own `undefined`, so that `?.` decides whether the CLAIM above it is even
// reached - while the carrier's effects run either way, exactly once, ahead of the guard. the effect
// COUNT decides nothing here: a two-effect prefix guards exactly like a one-effect one, and the
// deleted key's own effect is the observable, running only on the branch the source reaches
QUnit.test('global-proxy: a carrier holding the probe keeps the delete-deciding guard', assert => {
  const hasWindow = globalThis.window !== undefined;
  let ticks = 0;
  let keys = 0;
  let held;
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: it runs only past the guard
  const deleted = delete (ticks++, globalThis.window?.self)?.Promise[(keys++, 'customCarrierKey')];
  assert.true(deleted, 'the operator answers true on both realms, so it is not the observable');
  assert.same(ticks, 1, 'the sequence prefix ran exactly once, ahead of the guard');
  assert.same(keys, hasWindow ? 1 : 0, 'off-env the guard short-circuits before the deleted key runs');
  // ... and a prefix of TWO effects, which no count may decide
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: it runs only past the guard
  delete (ticks++, ticks++, globalThis.window?.self)?.Promise[(keys++, 'customCarrierKey')];
  assert.same(ticks, 3, 'both prefix effects ran exactly once');
  assert.same(keys, hasWindow ? 2 : 0, 'the two-effect carrier keeps the same guard');
  // ... and a STORE carrier, which holds the short-circuit's own undefined
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: it runs only past the guard
  delete (held = globalThis.window?.self)?.Promise[(keys++, 'customCarrierKey')];
  assert.same(held === undefined, !hasWindow, 'the store holds the probe verdict, not the ponyfill');
  assert.same(keys, hasWindow ? 3 : 0, 'and the stored carrier short-circuits before the key as well');
  // ... and the READ twin of the two-effect carrier rides the same guard
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized sequence KEY is the subject: it runs only past the guard
  const read = (ticks++, ticks++, globalThis.window?.self)?.Promise[(keys++, 'customCarrierKey')];
  assert.same(ticks, 5, 'the read ran both prefix effects once');
  assert.same(keys, hasWindow ? 4 : 0, 'and reads the key only past the guard');
  assert.same(read, undefined, 'the slot itself is one no realm carries');
});

// ... and the same guard once the emit has LOWERED it into an instance dispatch's memo: the
// scaffold's own null test IS the source's `?.`, so a fold reaching into it would answer the probe
// instead of running it - the dispatch and its key then run on the branch the source never takes
QUnit.test('global-proxy: a lowered guard test keeps the run its dispatch memoizes', assert => {
  const hasWindow = globalThis.window !== undefined;
  let keys = 0;
  globalThis.customMemoBox = { list: [[1]] };
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized carrier and KEY are the subject: both run only where the source runs them
  const deleted = delete (globalThis.window?.self)?.customMemoBox.list.at[(keys++, 'customMemoKey')];
  assert.true(deleted, 'the operator answers true on both realms, so it is not the observable');
  assert.same(keys, hasWindow ? 1 : 0, 'off-env the guard short-circuits before the dispatch and its key');
  // ... and the prototype-rooted spelling, whose memo the same scaffold holds
  // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized carrier and KEY are the subject: both run only where the source runs them
  const protoDeleted = delete (globalThis.window?.self)?.Array?.prototype.flat[(keys++, 'customMemoKey')];
  assert.true(protoDeleted);
  assert.same(keys, hasWindow ? 2 : 0, 'the prototype spelling rides the same guard');
  delete globalThis.customMemoBox;
});

// A realm run whose ROOT sits under an SE-bearing SEQUENCE prefix. The prefix is what the root's own
// substitution lands INSIDE, so the hops above it are not that claim's to fold, and `self` - the one
// hop here carrying a pure entry - used to ride out as a raw realm read.
// `withWindowWithoutSelf` builds the separating host in Node (`window` present, `self` absent), so a
// surviving raw `.self` read answers `undefined` instead of `'seq'` on every non-lowered leg; outside
// it Node also keeps the absent-window short-circuit.
QUnit.test('global-proxy: a sequence-prefixed root lands its backed hop like its bare twin', assert => {
  const aliasRoot = globalThis;
  function runChecks(expectLive) {
    return withRealmSlot('customSeqSlot', 'seq', () => {
      let ticks = 0;
      const readIdent = (ticks++, globalThis)?.window?.self?.customSeqSlot;
      assert.same(ticks, 1, 'the prefix runs exactly once, whatever the realm');
      assert.same(readIdent, expectLive ? 'seq' : undefined, 'and the value follows the realm');
      const readAlias = (ticks++, aliasRoot)?.window?.self?.customSeqSlot;
      assert.same(ticks, 2, 'the alias-rooted twin runs its own prefix once');
      assert.same(readAlias, expectLive ? 'seq' : undefined, 'and answers the same way');
      const readTwoHops = (ticks++, globalThis)?.window?.window?.self?.customSeqSlot;
      assert.same(ticks, 3, 'a second probe below the backed hop changes neither');
      assert.same(readTwoHops, expectLive ? 'seq' : undefined);
      // ... and the delete flavor, whose `?.` over the probe decides whether the delete HAPPENS
      const deleted = delete (ticks++, globalThis)?.window?.self?.customSeqSlot;
      assert.true(deleted, 'the operator answers true on both realms, so it is not the observable');
      assert.same(ticks, 4, 'the delete ran its prefix once as well');
      assert.same('customSeqSlot' in globalThis, !expectLive, 'the slot goes only where the run reaches it');
    });
  }
  if (globalThis.window === undefined) runChecks(false);
  if (typeof E2E_DETECT_LOWERED === 'undefined') {
    withWindowWithoutSelf(() => runChecks(true));
  } else if (globalThis.window !== undefined) {
    runChecks(true);
  }
});

// A destructure source reached through a carrier that OBSERVES its value (`&&`, `||`, a ternary
// arm). The carrier changes nothing about the receiver: the run lands on the deepest span pure can
// back, so `.self` is gone at compile time and these lines run at all only because of that - a
// surviving `_globalThis.self` reads undefined in Node and throws on the hop above it. The pattern
// claims a key the mirror cannot serve (the other arm has no such member), which is what keeps the
// receiver spelled instead of replaced.
QUnit.test('global-proxy: an observed destructure source lands its run (runs without .self)', assert => {
  const hasWindow = globalThis.window !== undefined;
  const { from } = globalThis.self.Array && { from: 'and' };
  assert.same(from, 'and');
  const { of } = globalThis.self.window.Array && { of: 'readthrough' };
  assert.same(of, 'readthrough', 'a probe a member reads through folds with the rest of the run');
  const { isInteger } = globalThis.window.self.Number && { isInteger: 'midhop' };
  assert.same(isInteger, 'midhop');
  // NEGATIVE: a probe TERMINAL in the observed value keeps its own read, so the carrier still sees
  // what the environment holds
  globalThis.customObservedSlot = 'probe';
  const { customObservedSlot } = globalThis.self.window || { customObservedSlot: 'fallback' };
  assert.same(customObservedSlot, hasWindow ? 'probe' : 'fallback');
  delete globalThis.customObservedSlot;
});

// A realm run STORED under a claim the source guards with `?.`. That `?.` observes the store's
// absence, so a probe hop the landing would swallow is lowered into the guard test and the store
// holds what the environment holds; a probe standing ABOVE the landing with a member reading
// through it folds away, and its store holds the realm object on every host. Every row runs in
// Node only because the `.self` between the hops collapsed.
// The lowered branch ITSELF is not this suite's to hold: a POST leg reads an input whose `?.` a
// prior pass already lowered, so no guard is rendered there and the run answers its folded value.
// The fixture locks the branch byte-wise; what holds in every phase is that the run EXECUTES (a
// surviving `_globalThis.self` reads undefined in Node and throws on the hop above it) and that a
// window-present host answers through it.
QUnit.test('global-proxy: a stored run spells the probe its guard observes', assert => {
  const hasWindow = globalThis.window !== undefined;
  let swallowed;
  const midHop = (swallowed = globalThis.window.self.Number)?.isInteger(1);
  assert.same(midHop, swallowed === undefined ? undefined : true, 'the call follows the stored receiver');
  const heldOrAbsent = swallowed === undefined || typeof swallowed === 'function';
  assert.true(heldOrAbsent, 'and the store holds the realm constructor or nothing at all');
  if (hasWindow) assert.true(midHop, 'a host that has the probe answers through it');
  let readThrough;
  const above = (readThrough = globalThis.self.window.Number)?.isInteger(2);
  assert.true(above, 'a probe a member reads through folds, so the claim answers on every realm');
  assert.same(typeof readThrough, 'function', 'and the store holds the realm constructor');
  // ... and the plain-claim twin of the first row: nothing observes the store's absence, so the
  // slot takes the navigation's own value
  let plain;
  const twin = (plain = globalThis.window.self.Number).parseFloat('1.5');
  assert.same(twin, 1.5);
  assert.same(typeof plain, 'function');
});

// WHERE a realm run lands when the only thing this build can spell is the run's own ROOT. A backed
// name spelled BARE is the deepest thing pure can back, so the run lands there and every rule the
// landing carries reaches it: a probe a plain member READS THROUGH folds onto the binding, and the
// `?.` standing directly on that binding is dead text. Every row here runs in Node at all only
// because of that - a surviving `self` read is a ReferenceError there - and the plain-claim twin
// beside each row is the point: the fold does not move with a `?.` standing over the claim.
testUnlessDetectLowered('global-proxy: a run rooted in a bare backed name lands that root', assert => {
  let bare;
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the bare `self` root is the form under test
  const guarded = (bare = self.window.Number)?.isInteger(1);
  assert.true(guarded, 'the run lands its bare root, so the claim answers on every realm');
  assert.same(typeof bare, 'function', 'and the store holds the realm constructor');
  let plain;
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the bare `self` root is the form under test
  const twin = (plain = self.window.Number).isInteger(2);
  assert.true(twin, 'the plain-claim twin answers the same');
  assert.same(typeof plain, 'function');
  let vestigial;
  // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the bare `self` root is the form under test
  const dead = (vestigial = self?.window.Number)?.isInteger(3);
  assert.true(dead, 'and the `?.` the landing makes vestigial goes with the hop it guarded');
  assert.same(typeof vestigial, 'function');
});

// ... and the same landing under a `delete`. `window` has no pure entry, so the fold has no ROOT to
// land and rides the deepest span pure CAN back instead of standing the run down raw - which is
// again why these lines run in Node, where a surviving `window` read is a ReferenceError. The slot
// the operator names is written by the host module: writing it here would route the run through the
// mutated-slot channel and the rows would go vacuous.
testUnlessDetectLowered('global-proxy: a delete fold with no spellable root rides the backed span', assert => {
  withRealmSlot('e2eLandingDeleteHost', { box: { slot: 1 } }, () => {
    // eslint-disable-next-line @stylistic/no-extra-parens, unicorn/prefer-global-this -- the unspellable `window` root is the form under test
    delete (window.self).e2eLandingDeleteHost.box.slot;
    assert.same(globalThis.e2eLandingDeleteHost.box.slot, undefined, 'the delete lands on the ponyfill');
  });
  withRealmSlot('e2eLandingDeleteHost', { box: { slot: 1 } }, () => {
    // eslint-disable-next-line @stylistic/no-extra-parens, unicorn/prefer-global-this -- the unspellable `window` root is the form under test
    delete (window.self)?.e2eLandingDeleteHost.box.slot;
    assert.same(globalThis.e2eLandingDeleteHost.box.slot, undefined, 'and so does its guarded twin');
  });
  // ... and the boundary: a run with no backed hop at all has nothing to ride, so it stays raw whole
  // and only a host that HAS the name answers - off-window the read is the environment's own
  // ReferenceError, which is exactly what the rows above no longer raise
  const hasWindow = globalThis.window !== undefined;
  withRealmSlot('e2eLandingDeleteHost', { box: { slot: 1 } }, () => {
    let threw = false;
    try {
      // eslint-disable-next-line @stylistic/no-extra-parens, unicorn/prefer-global-this -- the run with no backed hop under it is the form under test
      delete (window.window)?.e2eLandingDeleteHost.box.slot;
    } catch { threw = true; }
    assert.same(threw, !hasWindow, 'a run with nothing backed under it stays raw whole');
    assert.same(
      globalThis.e2eLandingDeleteHost.box.slot,
      hasWindow ? undefined : 1,
      'so the delete lands only where the environment answers the read',
    );
  });
});

// a realm run rooted in an inline-provable CALL: the fold that takes such a run reaches the hops
// ABOVE the claim it fired on, so the `?.` that decides whether the delete HAPPENS is asked of the
// whole deleted run. read off the anchored member alone that `?.` went unseen and the delete fired
// on exactly the branch the source short-circuits past - a slot the program never touches
testUnlessDetectLowered('global-proxy: a call-rooted delete keeps the guard that decides it', assert => {
  const WINDOW_PRESENT = typeof window != 'undefined';
  function dh() { return globalThis; }
  withRealmSlot('e2eCallRootGuardHost', { box: { slot: 1 } }, () => {
    delete dh().self.window?.e2eCallRootGuardHost.box.slot;
    assert.same(
      globalThis.e2eCallRootGuardHost.box.slot,
      WINDOW_PRESENT ? undefined : 1,
      'the delete happens only where the probe the source guards on answers',
    );
  });
  withRealmSlot('e2eCallRootGuardHost', { box: { slot: 1 } }, () => {
    delete dh().self.window?.e2eCallRootGuardHost.box.missing;
    assert.same(globalThis.e2eCallRootGuardHost.box.slot, 1, 'a sibling slot is untouched either way');
  });
  // the DEAD `?.` over the proven call is the negative that pins it: nothing can short-circuit
  // there, so the run folds whole and the delete lands the root binding on every host
  withRealmSlot('e2eCallRootGuardHost', { box: { slot: 1 } }, () => {
    delete dh()?.window.self.e2eCallRootGuardHost.box.slot;
    assert.same(
      globalThis.e2eCallRootGuardHost.box.slot,
      undefined,
      'a `?.` over the proven call guards nothing, so the delete lands the root',
    );
  });
});

// a run cloned into a LOWERED guard test: the branch that test spells was the source's own `?.`,
// consumed by the test, so the clone carries none for these rules to reach. folding it there is
// right only where the landing is the run's own ROOT - and standing down for every clone left the
// call spelled, whose raw `.window` read throws on a host that has none
testUnlessDetectLowered('global-proxy: a call-rooted run folds inside a lowered guard test', assert => {
  function dh() { return globalThis; }
  let stored;
  const built = (stored = dh().window.Array)?.from([1, 2]);
  assert.deepEqual(built, [1, 2], 'the guarded read answers on every host, `window` or not');
  assert.same(typeof stored, 'function', 'and the store holds the ponyfilled constructor');
});

QUnit.test('array slot: realm navigation supplies a static after stripping', assert => {
  const sources = [globalThis.Array];
  assert.deepEqual(sources[0].from({ 0: 'slot', length: 1 }), ['slot']);
});

QUnit.test('array slot: a sequence keeps its effects before a realm static', assert => {
  let count = 0;
  const sources = [(count++, globalThis.Array)];
  assert.deepEqual(sources[0].of('value'), ['value']);
  assert.same(count, 1);
});

QUnit.test('array slot: a replacement keeps its own receiver and method', assert => {
  const sources = [globalThis.Array];
  sources[0] = { value: 'custom', from() { return this.value; } };
  assert.same(sources[0].from([1]), 'custom');
});

QUnit.test('array slot: a shadowed realm name keeps the supplied member', assert => {
  function read(globalThis) {
    const sources = [globalThis.Array];
    return sources[0].from([1]);
  }
  assert.same(read({ Array: { from() { return 'local'; } } }), 'local');
});

QUnit.test('branch selection: an absent realm operand retains its failure', assert => {
  let held;
  function ternary(flag) {
    return (flag ? held = globalThis.window : globalThis).Promise.length;
  }
  assert.same(ternary(false), Promise.length, 'the realm arm provides Promise without a window probe');
  if (typeof window === 'undefined') {
    assert.throws(
      () => ((held = globalThis.window) && globalThis).Promise.length,
      TypeError,
      'an absent stored AND operand keeps the throwing member read',
    );
    assert.same(held, undefined, 'the AND store holds the absent value');
    assert.throws(() => ternary(true), TypeError, 'the selected absent ternary arm still throws');
    assert.same(held, undefined, 'the ternary store holds the absent value');
    // eslint-disable-next-line unicorn/prefer-global-this -- the missing bare binding is the tested failure
    assert.throws(() => (window && globalThis).Promise.length, ReferenceError, 'a missing bare window operand retains its ReferenceError');
  } else {
    assert.same(ternary(true), Promise.length, 'the present window arm provides Promise');
    assert.same(
      ((held = globalThis.window) && globalThis).Promise.length,
      Promise.length,
      'a present stored AND operand reaches the constructor',
    );
    assert.same(held, globalThis, 'the AND store retains the present window');
    // eslint-disable-next-line unicorn/prefer-global-this -- retain the bare environment probe
    assert.same((window && globalThis).Promise.length, Promise.length, 'the bare window AND reaches the constructor');
  }
});

QUnit.test('branch selection: a guaranteed realm AND reaches the Promise static', assert => {
  // eslint-disable-next-line unicorn/no-duplicate-logical-operands -- both selecting operands must be realm objects
  return (globalThis && globalThis).Promise.resolve(1).then(value => {
    assert.same(value, 1, 'the selected resolve static works without a native Promise');
  });
});

QUnit.test('branch selection: a stored ternary realm reaches the Promise static', assert => {
  let held;
  // eslint-disable-next-line no-constant-condition -- preserve the stored ternary continuation under test
  return (true ? held = globalThis : globalThis).Promise.resolve(2).then(value => {
    assert.same(value, 2, 'the selected resolve static works without a native Promise');
    assert.same(held, globalThis, 'the stored identity survives the static continuation');
  });
});

QUnit.test('branch selection: stored realm values retain their constructor and effects', assert => {
  for (const flag of [false, true]) {
    let held;
    const events = [];
    function check(Constructor, stores, label) {
      const loweredNullish = label === 'nullish' && typeof E2E_DETECT_LOWERED !== 'undefined';
      assert.same(Constructor, Map, `${ label }: the selected realm provides the constructor`);
      assert.same(new Constructor([['key', 9]]).get('key'), 9, `${ label }: the constructor works`);
      assert.same(
        held === globalThis,
        stores && (!loweredNullish || typeof window !== 'undefined'),
        `${ label }: the stored identity survives`,
      );
      assert.deepEqual(events, stores ? ['store'] : [], `${ label }: only the selected store runs`);
      held = undefined;
      events.length = 0;
    }

    check((flag ? held = (events.push('store'), globalThis.self).window : globalThis).Map, flag, 'consequent');
    check((flag ? globalThis : held = (events.push('store'), globalThis.self).window).Map, !flag, 'alternate');
    check(((held = (events.push('store'), globalThis.self).window) || globalThis).Map, true, 'or');
    check(((held = (events.push('store'), globalThis.self).window) ?? globalThis).Map, true, 'nullish');
    check((globalThis && (held = (events.push('store'), globalThis.self).window)).Map, true, 'and right');
    check(((held = (events.push('store'), globalThis.self).window) && globalThis).Map, true, 'and left');
  }
});

QUnit.test('branch selection: a shadowed or custom arm keeps its own constructor', assert => {
  function CustomMap() {
    this.custom = true;
  }
  const custom = { Map: CustomMap };
  let held;
  function shadowed(self, flag) {
    return (flag ? held = globalThis : self).Map;
  }
  function mixed(flag) {
    return (flag ? held = globalThis : custom).Map;
  }
  assert.same(shadowed(custom, false), CustomMap, 'a shadowed arm retains its own constructor');
  assert.same(mixed(false), CustomMap, 'a plain user object retains its own constructor');
  assert.same(held, undefined, 'the unselected stores never run');
  assert.same(shadowed(custom, true), Map, 'the realm beside a shadowed arm provides the polyfill');
  assert.same(mixed(true), Map, 'the realm beside a custom arm provides the polyfill');
  assert.same(held, globalThis, 'the selected store retains the realm');
  assert.throws(() => shadowed(null, false), TypeError, 'a selected null still throws');
});

QUnit.test('branch selection: live optionals and plain sequence effects retain their boundaries', assert => {
  // a realm-selected arm provides the polyfill whatever selects it, an optional hop included: the
  // narrow tests the selected value against the realm and serves the ponyfill only where the two are
  // the same object, so a foreign realm still answers with its own constructor. the sequence arm
  // below and every operator in the test above it assert exactly this
  for (const flag of [false, true]) {
    let held;
    const events = [];
    const optional = (flag ? held = globalThis.window?.self : globalThis)?.Map;
    const absent = flag && typeof window === 'undefined';
    assert.same(optional, absent ? undefined : Map, 'the optional arm keeps its selected value');
    assert.same(held === globalThis, flag && !absent, 'the optional store keeps its selected identity');

    const sequence = (flag ? (events.push('selected'), globalThis.self) : globalThis).Map;
    assert.same(sequence, Map, 'the effectful realm arm provides the polyfill');
    assert.deepEqual(events, flag ? ['selected'] : [], 'only the selected sequence effect runs');
  }
});

QUnit.test('branch selection: a plain read above an optional arm retains the throw', assert => {
  let held;
  function read(flag) {
    return (flag ? held = globalThis.window?.self : globalThis).Map;
  }
  assert.same(read(false), Map, 'the other arm provides the polyfill');
  if (typeof window === 'undefined') {
    assert.throws(() => read(true), TypeError, 'the plain read still throws on the selected undefined');
    assert.same(held, undefined, 'the optional store keeps undefined');
  } else {
    assert.same(read(true), Map, 'the present optional arm provides the polyfill');
    assert.same(held, globalThis, 'the optional store retains the realm');
  }
});

/* eslint-disable no-var, block-scoped-var, no-useless-assignment, prefer-const -- guarded and replaced aliases are the source shapes under test */

QUnit.test('opposite realm initializer preserves the throw before call arguments', assert => {
  let calls = 0;
  function read(enabled) {
    if (enabled) {
      var realm = globalThis;
    } else return realm.Promise.allSettled((calls++, []));
  }
  assert.throws(() => read(false), TypeError);
  assert.same(calls, 0);
  assert.same(read(true), undefined);
});

QUnit.test('opposite realm arms retain values from earlier executions', assert => {
  function loop() {
    for (let i = 0; i < 2; i++) {
      if (!i) {
        var realm = globalThis;
      } else return realm.Array.of(7)[0];
    }
  }
  let held;
  function read(enabled) {
    if (enabled) held = globalThis;
    else return held.Array.of(8)[0];
  }
  assert.same(loop(), 7);
  read(true);
  assert.same(read(false), 8);
});

QUnit.test('guarded realm static calls preserve receiver and argument evaluation', assert => {
  const events = [];
  function read(useRealm, source) {
    let held;
    if (useRealm) held = globalThis;
    else held = source;
    return held.Array.of((events.push('arg'), [7].at(0)));
  }
  assert.deepEqual(read(true), [7], 'the native constructor receives its static polyfill');
  events.length = 0;
  const source = Object.defineProperty({}, 'Array', {
    get() {
      events.push('get');
      return { tag: 9, of(value) { return [this.tag, value]; } };
    },
  });
  assert.deepEqual(read(false, source), [9, 7], 'custom method keeps this and the polyfilled argument');
  assert.deepEqual(events, ['get', 'arg'], 'receiver is read once before the argument');
  for (const method of [undefined, 0]) {
    events.length = 0;
    assert.throws(() => read(false, Object.defineProperty({}, 'Array', {
      get() { events.push('get'); return { of: method }; },
    })), TypeError);
    assert.deepEqual(events, ['get', 'arg'], 'a non-callable method throws after its argument');
  }
  events.length = 0;
  assert.throws(() => read(false, Object.defineProperty({}, 'Array', {
    get() { events.push('get'); return null; },
  })), TypeError);
  assert.deepEqual(events, ['get'], 'null constructor throws before the argument');
  events.length = 0;
  assert.throws(() => read(false, null), TypeError);
  assert.deepEqual(events, [], 'null realm throws before the argument');
});

QUnit.test('guarded constructor reads carry statics through a later alias', assert => {
  function read() {
    try { var realm = globalThis; } finally { /* The read is outside the guarded initializer. */ }
    const held = realm;
    return held.Promise.allSettled([]);
  }
  assert.same(typeof read().then, 'function');
});

QUnit.test('overwritten realm reads keep the supplied constructor and custom receiver', assert => {
  function read(source) {
    let realm = globalThis;
    [realm] = source;
    return realm.Map.groupBy([1, 2, 3], value => value % 2);
  }
  // The opaque assignment replaces the proven realm. Even when its value happens to be
  // globalThis, this read belongs to that supplied value, including a missing native static.
  const NativeMap = Object.getOwnPropertyDescriptor(globalThis, 'Map')?.value;
  if (NativeMap?.groupBy) assert.deepEqual(read([globalThis]).get(1), [1, 3]);
  else assert.throws(() => read([globalThis]), TypeError);
  const custom = {
    marker: 40,
    groupBy(values) { return this.marker + values.length; },
  };
  assert.same(read([{ Map: custom }]), 43);
});

QUnit.test('conditional realm reads carry well-known symbol members', assert => {
  function read(enabled, value) {
    if (enabled) { var realm = globalThis; }
    return realm.Symbol.iterator in value;
  }
  assert.true(read(true, []));
  assert.throws(() => read(false, []), TypeError);
});

// a chain ROOTED at a selection names its candidates by the arms: the realm arm - reached through a
// call the census resolves, or spelled - gets the identity guard, and an opaque arm keeps its own
// value; a constructor's statics read off the family entry (the narrow one answered undefined)
QUnit.test('a chain rooted at a selection with an opaque arm keeps the realm arm polyfilled', assert => {
  const log = [];
  function realm() {
    log.push('realm');
    return globalThis;
  }
  function opaque() {
    log.push('opaque');
    return {
      Array: { of(value) { return ['custom', value]; } },
      Map: { groupBy() { return 'custom'; } },
    };
  }
  function read(flag) {
    return (flag ? realm() : opaque()).Array.of(1);
  }
  function readAlias(flag) {
    const held = (flag ? realm() : opaque()).Array;
    return held.of(1);
  }
  function readStatic(flag) {
    return (flag ? realm() : opaque()).Map.groupBy([1, 2], value => value % 2);
  }
  assert.deepEqual(read(true), [1]);
  assert.deepEqual(read(false), ['custom', 1]);
  assert.deepEqual(readAlias(true), [1]);
  assert.deepEqual(readAlias(false), ['custom', 1]);
  assert.deepEqual(readStatic(true).get(1), [1]);
  assert.same(readStatic(false), 'custom');
  assert.deepEqual(log, ['realm', 'opaque', 'realm', 'opaque', 'realm', 'opaque'], 'each selection ran once');
});

// a sequence prefix on the conditional realm's read names the same receiver as the bare alias: the
// prefix runs once ahead of the identity test, the constructor keeps its statics and a static under
// it dispatches
QUnit.test('conditional realm reads through a sequence prefix keep the constructor namespace', assert => {
  const log = [];
  function readSymbol(enabled) {
    if (enabled) { var realm = globalThis; }
    return (log.push('s'), realm).Symbol.iterator;
  }
  function readStatic(enabled) {
    if (enabled) { var realm = globalThis; }
    return (log.push('g'), realm).Map.groupBy;
  }
  function callStatic(enabled) {
    if (enabled) { var realm = globalThis; }
    return (log.push('a'), realm).Array.of(7);
  }
  assert.same(readSymbol(true), Symbol.iterator);
  assert.same(typeof readStatic(true), 'function');
  assert.deepEqual(callStatic(true), [7]);
  assert.deepEqual(log, ['s', 'g', 'a']);
  assert.throws(() => readSymbol(false), TypeError);
  assert.deepEqual(log, ['s', 'g', 'a', 's'], 'the prefix ran before the absent realm threw');
});

// a constructor read off the conditional realm and STORED whole keeps its statics through the
// binding it lands in
QUnit.test('a constructor read off a conditional realm keeps its statics through a local', assert => {
  function read(enabled) {
    if (enabled) { var realm = globalThis; }
    const held = realm.Map;
    return typeof held.groupBy;
  }
  assert.same(read(true), 'function');
  assert.throws(() => read(false), TypeError);
});

// an optional hop past the conditional realm keeps the chain's short-circuit where the realm is
// absent; the present realm's read stays the host's own slot (native on the karma floor)
QUnit.test('an optional hop past a conditional realm keeps the short-circuit', assert => {
  function readSymbol(enabled) {
    if (enabled) { var realm = globalThis; }
    return realm?.Symbol.iterator;
  }
  function readStatic(enabled) {
    if (enabled) { var realm = globalThis; }
    return realm?.Map.groupBy;
  }
  function readSurface(enabled) {
    if (enabled) { var realm = globalThis; }
    return realm?.Map.prototype;
  }
  // a `?.` on the NEXT step reads the guard's own value, so the narrow stays at member level
  function readMidChain(enabled) {
    if (enabled) { var realm = globalThis; }
    return realm?.Map?.groupBy;
  }
  // a SEAL makes the source read the short-circuited value: the native throw is kept
  function readSealed(enabled) {
    if (enabled) { var realm = globalThis; }
    // eslint-disable-next-line no-unsafe-optional-chaining -- the throw IS what this asserts
    return (realm?.Map).groupBy;
  }
  assert.same(readSymbol(false), undefined);
  assert.same(readStatic(false), undefined);
  assert.same(readSurface(false), undefined);
  assert.same(readMidChain(false), undefined);
  assert.same(typeof readSurface(true), 'object');
  assert.same(typeof readStatic(true), 'function');
  assert.same(typeof readMidChain(true), 'function');
  assert.same(typeof readSealed(true), 'function');
  assert.throws(() => readSealed(false), TypeError);
  if (!Symbol.sham) assert.same(readSymbol(true), Symbol.iterator);
});

QUnit.test('guarded and direct constructor reads use one imported identity', assert => {
  function read(enabled) {
    if (enabled) { var realm = globalThis; }
    const same = realm.Promise === Promise;
    return [same, typeof realm.Promise.allSettled];
  }
  assert.deepEqual(read(true), [true, 'function']);
});

QUnit.test('destructuring after a realm overwrite keeps the supplied static slot', assert => {
  function read(source) {
    let realm = globalThis;
    [realm] = source;
    const { allSettled } = realm.Promise;
    return allSettled;
  }
  const NativePromise = Object.getOwnPropertyDescriptor(globalThis, 'Promise')?.value;
  if (NativePromise) assert.same(read([globalThis]), NativePromise.allSettled);
  else assert.throws(() => read([globalThis]), TypeError);
  assert.same(read([{ Promise: { allSettled: 'custom' } }]), 'custom');
});

QUnit.test('nested constructor patterns retain guarded slots and assignment values', assert => {
  function read(enabled, source) {
    if (enabled) { var realm = globalThis; }
    if (source) realm = source;
    const { Promise: { allSettled } } = realm;
    return allSettled;
  }
  function assign(source) {
    let realm = globalThis;
    [realm] = source;
    let method;
    ({ Promise: { allSettled: method } } = realm);
    return method;
  }
  assert.same(typeof read(true), 'function');
  assert.same(read(false, { Promise: { allSettled: 'custom' } }), 'custom');
  assert.throws(() => read(false), TypeError);
  const NativePromise = Object.getOwnPropertyDescriptor(globalThis, 'Promise')?.value;
  if (NativePromise) assert.same(assign([globalThis]), NativePromise.allSettled);
  else assert.throws(() => assign([globalThis]), TypeError);
  assert.same(assign([{ Promise: { allSettled: 'custom' } }]), 'custom');
});

QUnit.test('nested guarded constructor defaults keep their own polyfills', assert => {
  function read(enabled) {
    if (enabled) { var realm = globalThis; }
    const { Promise: { missing = Array.of(7) } } = realm;
    return missing;
  }
  assert.deepEqual(read(true), [7]);
});

QUnit.test('nested guarded assignment returns the original source after its default', assert => {
  function read(enabled, source) {
    if (enabled) { var realm = globalThis; }
    if (source) realm = source;
    let missing;
    const returned = { Promise: { missing = Array.of(7) } } = realm;
    return [missing, returned, realm];
  }
  const native = read(true);
  assert.deepEqual(native[0], [7]);
  assert.same(native[1], native[2]);
  const custom = { Promise: { missing: 'custom' } };
  const overridden = read(false, custom);
  assert.same(overridden[0], 'custom');
  assert.same(overridden[1], custom);
  assert.throws(() => read(false), TypeError);
});
/* eslint-enable no-var, block-scoped-var, no-useless-assignment, prefer-const -- end of the source forms above */

export function readRepeatedWindowProbe() {
  // eslint-disable-next-line unicorn/consistent-function-style -- preserve the arrow call root under test
  const realm = () => globalThis;
  return realm()?.window?.self?.window?.chrome;
}

QUnit.test('optional proxy links share their environment probe', assert => {
  const probeAlias = globalThis.window;
  let calls = 0;
  const value = probeAlias?.self?.window.Array.of(++calls);
  assert.deepEqual(value, typeof window === 'undefined' ? undefined : [1]);
  assert.same(calls, typeof window === 'undefined' ? 0 : 1);
});

QUnit.test('optional constructor and method links share their environment probe', assert => {
  const probe = globalThis.self.window;
  let calls = 0;
  const value = probe?.Array?.of(++calls);
  assert.deepEqual(value, typeof window === 'undefined' ? undefined : [1]);
  assert.same(calls, typeof window === 'undefined' ? 0 : 1);
});

QUnit.test('optional carriers preserve their store and argument boundary', assert => {
  const probe = globalThis.self.window;
  let stored;
  let calls = 0;
  const value = (stored = probe?.Array)?.of(++calls);
  assert.deepEqual(value, typeof window === 'undefined' ? undefined : [1]);
  assert.same(calls, typeof window === 'undefined' ? 0 : 1);
  assert.same(stored, typeof window === 'undefined' ? undefined : Array);
});

QUnit.test('optional user receivers retain independent nullish branches', assert => {
  function read(probe) {
    let calls = 0;
    const value = probe?.Array?.of(++calls);
    return [value, calls];
  }
  const custom = {
    Array: {
      marker: 40,
      of(value) { return this.marker + value; },
    },
  };
  assert.deepEqual(read(undefined), [undefined, 0]);
  assert.deepEqual(read({}), [undefined, 0]);
  assert.deepEqual(read(custom), [41, 1]);
});

export function readAliasedRepeatedWindowProbe() {
  const held = globalThis;
  return held.window?.self?.window.chrome;
}

// Arguments of a kept realm-returning call stay live while its surrounding guard is rebuilt.
// A different method in the claim tail makes a missing argument rewrite fail independently.
/* eslint-disable sonarjs/no-extra-arguments -- the kept unused argument is the source form under test */
QUnit.test('realm-call guards keep nested argument polyfills', assert => {
  // eslint-disable-next-line unicorn/consistent-function-style -- the proven arrow callee is the source form under test
  const realm = () => globalThis;
  const values = [1, 2, 3];
  let effects = 0;
  const guarded = realm((effects++, values.at(1))).self.window?.Array.of(9).includes(9);
  assert.same(guarded, typeof window === 'undefined' ? undefined : true, 'a terminal probe keeps its guard');
  assert.same(effects, 1, 'the call argument runs before the environment probe');
});

// The post-only pass sees native lowered reads; the other lanes own plain proxy navigation.

testUnlessDetectLowered('realm-call guards fold plain middle hops on every host', assert => {
  // eslint-disable-next-line unicorn/consistent-function-style -- the proven arrow callee is the source form under test
  const realm = () => globalThis;
  const plain = realm().window.window.self?.Array.of(1).at(0);
  assert.same(plain, 1, 'an effect-free proven call folds before the guard');
  const threeHops = realm().window.window.window.self?.Array.of(2).at(0);
  assert.same(threeHops, 2, 'every plain middle hop belongs to that fold');
  // eslint-disable-next-line dot-notation -- the computed hop is the source form under test
  const keyedHop = realm().window['window'].self?.Array.of(3).at(0);
  assert.same(keyedHop, 3, 'a literal computed hop keeps the same landing');
  let plainTailCalls = 0;
  const live = realm()?.window?.window.self?.Array.of(++plainTailCalls).at(0);
  assert.same(live, typeof window === 'undefined' ? undefined : 1);
  assert.same(plainTailCalls, typeof window === 'undefined' ? 0 : 1);
  const values = [1, 2, 3];
  const alias = globalThis;
  let stored;
  let effects = 0;
  const exact = realm((effects++, values.at(0))).window.window.self?.Array.of(9).at(0);
  assert.same(exact, 9, 'the call reaches its backed leaf with or without window');
  const direct = (effects++, values.at(0), globalThis).window.window.self?.Array.of(9).at(0);
  assert.same(direct, exact, 'the direct identifier spelling has the same value');
  const aliased = (effects++, values.at(0), alias).window.window.self?.Array.of(9).at(0);
  assert.same(aliased, exact, 'the alias spelling has the same value');
  assert.same(effects, 3, 'each root effect runs once');
  const storedRoot = (stored = realm(values.at(0))).window.window.self?.Array.of(9).at(0);
  assert.same(storedRoot, exact, 'a kept root assignment keeps its argument claim');
  assert.same(stored === globalThis, true, 'the kept assignment stores the realm value');
  const optionalArgument = realm(values?.at(0)).window.window.self?.Array.of(10).includes(10);
  assert.same(optionalArgument, true, 'the argument keeps its own optional chain');
  const text = 'abc';
  const stringArgument = realm(text.at(1)).window.window.self?.Array.of(11).includes(11);
  assert.same(stringArgument, true, 'a string argument keeps its receiver family');
  let tailCalls = 0;
  const innerOptional = realm((effects++, values.at(0))).window?.self?.Array.of(++tailCalls).at(0);
  assert.same(innerOptional, typeof window === 'undefined' ? undefined : 1, 'an inner optional keeps its probe');
  assert.same(tailCalls, typeof window === 'undefined' ? 0 : 1, 'the inner guard controls the claim arguments');
  assert.same(effects, 4, 'the root argument still runs before the inner guard');
});
/* eslint-enable sonarjs/no-extra-arguments -- end of the source forms above */

// A guard reads the environment value stored before it; backing its base must keep that probe.
// The post-only pass sees lowered guards, whose explicit tests preserve the same value.
QUnit.test('proxy guard keeps a stored terminal environment probe', assert => {
  let stored;
  let calls = 0;
  let effects = 0;
  const plain = (stored = globalThis.self.window)?.Array.from([++calls]);
  assert.same(stored === globalThis.window, true, 'the store keeps the environment value');
  assert.deepEqual(plain, typeof window === 'undefined' ? undefined : [1], 'plain terminal probe');
  const prefixed = (stored = (effects++, globalThis).self.window)?.Array.of(++calls);
  assert.same(stored === globalThis.window, true, 'a prefix keeps the same stored value');
  assert.deepEqual(prefixed, typeof window === 'undefined' ? undefined : [2], 'prefix stays inside the value');
  const called = (stored = (() => globalThis)().self.window)?.Array.of(++calls);
  assert.same(stored === globalThis.window, true, 'a proven call keeps the same probe');
  assert.deepEqual(called, typeof window === 'undefined' ? undefined : [3], 'call-rooted terminal probe');
  assert.same(calls, typeof window === 'undefined' ? 0 : 3, 'the guarded arguments run only in a window realm');
  assert.same(effects, 1, 'the value effect runs once before its guard');
  const staticTail = (stored = globalThis.self.window)?.Map.length;
  assert.same(stored === globalThis.window, true, 'a residual static read keeps the same probe');
  assert.same(
    typeof staticTail,
    typeof window === 'undefined' ? 'undefined' : 'number',
    'a residual static read runs only on the reached branch',
  );
});

// Standalone post sees already-lowered native reads; the other lanes own the proxy collapse.

testUnlessDetectLowered('plain middle proxy hop keeps prefix effects without a probe guard', assert => {
  let stored;
  let effects = 0;
  let calls = 0;
  const result = (stored = (effects++, globalThis).window.self)?.Array.of(++calls);
  assert.deepEqual(result, [1], 'the backed leaf answers the plain realm navigation');
  assert.same(stored === globalThis, true, 'the store receives the backed realm value');
  assert.same(effects, 1, 'the prefix runs once');
  assert.same(calls, 1, 'the absent window does not invent a guard for a plain middle hop');
});

testUnlessDetectLowered('destructure consumers keep the stored realm value after their receiver is lifted', assert => {
  let stored;
  let effects = 0;
  const { Map: Declared } = stored = (effects++, globalThis.self).window;
  assert.same(stored === globalThis, true, 'the declaration consumes the stored realm value');
  assert.same(typeof Declared, 'function', 'the declared constructor remains polyfilled');
  let Assigned;
  // eslint-disable-next-line prefer-const -- the assignment-pattern host is under test
  ({ Map: Assigned } = stored = (effects++, globalThis.self).window);
  assert.same(stored === globalThis, true, 'the assignment consumes the same stored value');
  assert.same(typeof Assigned, 'function', 'the assigned constructor remains polyfilled');
  const { Map: PrefixOnly } = (stored = (effects++, globalThis.self).window, globalThis);
  assert.same(stored === globalThis.window, true, 'a discarded source prefix does not consume its store');
  assert.same(typeof PrefixOnly, 'function', 'the later receiver supplies the constructor');
  assert.same(effects, 3, 'each lifted store runs its prefix once');
});

// A post-only detection pass sees lowered guards, which retain the native proxy reads.

testUnlessDetectLowered('proxy guard: stored plain navigation is independent of its spelling', assert => {
  let stored;
  let calls = 0;
  function inline() {
    return (stored = globalThis.window.self)?.Array.of(++calls);
  }
  function aliased() {
    const value = globalThis.window.self;
    return (stored = value)?.Array.of(++calls);
  }
  function destructured() {
    const [value] = [globalThis.window.self];
    return (stored = value)?.Array.of(++calls);
  }
  // Plain realm navigation collapses onto its backed leaf even on a window-less host.
  // The returned value, argument effect and stored identity must agree across all spellings.
  assert.deepEqual(inline(), [1], 'the inline value reaches the claim');
  assert.same(stored === globalThis, true, 'the inline store holds the realm object');
  assert.deepEqual(aliased(), [2], 'the aliased value reaches the same claim');
  assert.same(stored === globalThis, true, 'the aliased store holds the realm object');
  assert.deepEqual(destructured(), [3], 'the extracted value reaches the same claim');
  assert.same(stored === globalThis, true, 'the extracted store holds the realm object');
  assert.same(calls, 3, 'each claim evaluates its argument exactly once');
});

QUnit.test('proxy guard: an optional inside the stored run keeps its branch', assert => {
  let stored;
  let calls = 0;
  function inline() {
    return (stored = globalThis.window?.self)?.Array.of(++calls);
  }
  function aliased() {
    const value = globalThis.window?.self;
    return (stored = value)?.Array.of(++calls);
  }
  if (typeof window === 'undefined') {
    assert.same(inline(), undefined, 'the inline optional skips the call off-window');
    assert.same(stored, undefined, 'the inline store holds the short-circuit value');
    assert.same(aliased(), undefined, 'the aliased optional skips the call off-window');
    assert.same(stored, undefined, 'the aliased store holds the short-circuit value');
    assert.same(calls, 0, 'the skipped calls evaluate no arguments');
  } else {
    assert.deepEqual(inline(), [1], 'the inline optional reaches the call on-window');
    assert.same(stored === globalThis, true, 'the inline store holds the realm object');
    assert.deepEqual(aliased(), [2], 'the aliased optional reaches the call on-window');
    assert.same(stored === globalThis, true, 'the aliased store holds the realm object');
    assert.same(calls, 2, 'the reached calls each evaluate their argument once');
  }
});

/* eslint-disable unicorn/prefer-global-this -- A bare unbacked window is the regression's root. */

QUnit.test('unbacked window: assigned aliases keep the second probe before instance calls', assert => {
  withChangingWindow(synthetic => {
    let realm;
    // eslint-disable-next-line prefer-const -- the later assignment is the source form under test
    realm = globalThis.window;
    const events = [];
    withRealmSlot('aliasNavBox', {
      get list() { events.push('receiver'); return [4, 5]; },
    }, () => {
      const value = realm?.window?.self.aliasNavBox.list.at((events.push('argument'), -1));
      assert.same(value, synthetic ? undefined : 5, 'the second window read owns its guard');
      assert.arrayEqual(events, synthetic ? [] : ['receiver', 'argument'], 'receiver and arguments stay guarded');
    });
  });
  withChangingWindow(synthetic => {
    let realm;
    // eslint-disable-next-line prefer-const -- the later assignment is the source form under test
    realm = globalThis.window;
    let calls = 0;
    withRealmSlot('aliasNavBox', [4, 5], () => {
      // eslint-disable-next-line dot-notation -- the static computed hop shares the probe boundary
      const value = realm?.['window']?.self.aliasNavBox.at((calls++, -1));
      assert.same(value, synthetic ? undefined : 5, 'a computed window read keeps the same guard');
      assert.same(calls, synthetic ? 0 : 1, 'the computed probe guards its arguments');
    });
  });
});

QUnit.test('unbacked window: stored tails preserve the second environment read', assert => {
  withChangingWindow(synthetic => {
    let held;
    const result = (held = globalThis.window?.self.window?.Array)?.of(1);
    assert.deepEqual(result, synthetic ? undefined : [1]);
    assert.same(typeof held, synthetic ? 'undefined' : 'function');
  });
  withChangingWindow(synthetic => {
    let held;
    // eslint-disable-next-line dot-notation -- The computed spelling reaches a different guard boundary.
    const result = (held = globalThis.window?.self['window']?.Array)?.of(1);
    assert.deepEqual(result, synthetic ? undefined : [1]);
    assert.same(typeof held, synthetic ? 'undefined' : 'function');
  });
});

// A bare window has no pure entry. Resolving its name cannot prove that its nested probe
// succeeded: both the optional continuation and the arguments it owns stay conditional.
QUnit.test('unbacked window: dotted probes keep their optional continuation', assert => {
  for (const absent of [true, false]) {
    withNestedWindow(absent, synthetic => {
      const shorted = synthetic && absent;
      let args = 0;
      // Array stays the raw baseline constructor here, so this does not assert a wrapper's name.
      assert.same(window.window.window?.window.Array.name, shorted ? undefined : 'Array');
      const result = window.window.window?.window.Array.of(++args);
      assert.deepEqual(result, shorted ? undefined : [1]);
      assert.same(args, shorted ? 0 : 1, 'arguments belong to the defined continuation');
    });
  }
});

/* eslint-enable unicorn/prefer-global-this -- end of the source forms above */

/* eslint-disable no-var, block-scoped-var -- the guarded realm alias (a `var` written under a branch) is the source form */
QUnit.test('a constructor without a pure entry held off a guarded realm alias dispatches its static', assert => {
  let count = 0;
  function eff() { return count++; }
  function read(flag) {
    if (flag) { var realm = globalThis; }
    const held = realm.Array;
    const heldPure = (0, realm).Array;
    const heldEffect = (eff(), realm).Array;
    return [realm.Array.of(7)[0], held.of(7)[0], heldPure.of(7)[0], heldEffect.of(7)[0], typeof realm.Map.groupBy];
  }
  assert.deepEqual(read(true), [7, 7, 7, 7, 'function']);
  assert.same(count, 1, 'the prefix effect runs once, in the held read');
});
/* eslint-enable no-var, block-scoped-var -- end of the guarded-alias form */

// A run of optional hops sharing the probe's name reads one value under the realm-self-reference
// assumption: the guard tests `globalThis.window` alone and the deeper `?.` are dead text, on both
// legs. The rig's third level is a full realm, so the collapsed static answers there like a browser.
QUnit.test('unbacked window: a self-reference run of optional hops tests the probe alone', assert => {
  withNestedWindow(false, () => {
    const g = globalThis;
    assert.deepEqual(globalThis?.window?.window?.window?.Array?.of(1), [1]);
    assert.deepEqual(globalThis.window?.window?.window?.Array?.of(2), [2]);
    // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- the self root is the shape under test
    assert.deepEqual(self?.window?.window?.window?.Array?.of(3), [3]);
    assert.deepEqual(g?.window?.window?.window?.Array?.from([4]), [4]);
    let n = 0;
    assert.deepEqual((n++, globalThis?.window?.window?.window?.Array?.of(5)), [5]);
    assert.same(n, 1);
  });
});

// A value-SELECTING receiver every branch of which yields the REALM is dead weight, not a branch to
// swap: the probe reads undefined off-window and the fallback behind it is that same realm, so the
// polyfill binds unconditionally and a host that HAS `window` - every browser - lands it too, where
// a single-branch swap left the destructure reading the realm natively. A BARE name pure does not
// back is no such selection: nothing stands in for the source's read of an undeclared binding.
QUnit.test('realm selection: every branch the realm binds the polyfill on either host', assert => {
  function viaProbeHop() {
    const { Map: { groupBy } } = globalThis.window ?? globalThis;
    return typeof groupBy;
  }
  function viaBackedHop() {
    const { Map: { groupBy } } = globalThis.self ?? globalThis;
    return typeof groupBy;
  }
  function viaBareBacked() {
    // eslint-disable-next-line no-restricted-globals, unicorn/prefer-global-this -- a bare proxy name is the shape under test
    const { Map: { groupBy } } = self ?? globalThis;
    return typeof groupBy;
  }
  assert.same(viaProbeHop(), 'function');
  assert.same(viaBackedHop(), 'function');
  assert.same(viaBareBacked(), 'function');
  // ... and on the host whose probe ANSWERS, which is the one the polyfill exists for
  withWindowWithoutSelf(() => {
    assert.same(viaProbeHop(), 'function');
    assert.same(viaBackedHop(), 'function');
    assert.same(viaBareBacked(), 'function');
  });
});

// ... and what lands is the PONYFILL, not the realm's own static. On a host carrying the native -
// every browser this rule exists for, where no strip makes the value question sharp - a
// single-branch swap is visible by identity alone. The realm's own static is read through a key
// nothing folds; a member spelling would resolve through the ponyfill and compare against itself.
testUnlessDetectLowered('realm selection: the collapsed read binds the ponyfill, not the realm static', assert => {
  function liveStatic(ctor, key) {
    return globalThis[ctor] && globalThis[ctor][key];
  }
  function viaProbeHopValue() {
    const { Map: { groupBy } } = globalThis.window ?? globalThis;
    return groupBy;
  }
  const liveGroupBy = liveStatic('Map', 'groupBy');
  if (typeof liveGroupBy !== 'function') return assert.same(typeof viaProbeHopValue(), 'function');
  assert.notSame(viaProbeHopValue(), liveGroupBy);
  withWindowWithoutSelf(() => {
    assert.notSame(viaProbeHopValue(), liveGroupBy);
  });
});

// ... and a BARE unbacked name reads the same way, which is the whole point of the rule: the three
// proxy names are ONE object, so wherever that name resolves it IS the realm and the collapse binds
// the ponyfill on every host - a host that HAS `window` included, where a standing mirror left the
// source reading the realm natively. The price is the ReferenceError an undeclared read owes, which
// the author's own fallback answers instead
// ... and a flat CONSTRUCTOR slot rides the same collapse, where the pattern holds no nested prop to
// lead a flatten. What it proves is the absence of the read: untransformed this source throws a
// ReferenceError in every realm that does not spell the name
testUnlessDetectLowered('realm selection: a flat ctor slot off a bare name collapses too', assert => {
  function viaBareCtor() {
    // eslint-disable-next-line unicorn/prefer-global-this -- the unbacked bare name is the shape under test
    const { Set: S } = window ?? globalThis;
    return S;
  }
  assert.same(new (viaBareCtor())([1, 1, 2]).size, 2);
});

testUnlessDetectLowered('realm selection: a bare unbacked name collapses like a probe hop', assert => {
  function viaBareUnbacked() {
    // eslint-disable-next-line unicorn/prefer-global-this -- the unbacked bare name is the shape under test
    const { Map: { groupBy } } = window ?? globalThis;
    return groupBy;
  }
  const liveGroupBy = Reflect.get(globalThis, 'Map') && Reflect.get(Reflect.get(globalThis, 'Map'), 'groupBy');
  if (typeof liveGroupBy !== 'function') return assert.same(typeof viaBareUnbacked(), 'function');
  assert.notSame(viaBareUnbacked(), liveGroupBy);
  withWindowWithoutSelf(() => {
    assert.notSame(viaBareUnbacked(), liveGroupBy);
  });
});

// a computed hop key spelled by a CALL runs exactly once where the source runs it, when the hop
// collapses onto its polyfill - a read, a destructure and an optional member alike
QUnit.test('global proxies: a call-keyed hop runs its key once', assert => {
  let calls = 0;
  function key(name) {
    calls++;
    return name;
  }
  assert.same(typeof globalThis[key('Map')].groupBy, 'function');
  const { try: attempt } = globalThis[key('Promise')];
  assert.same(typeof attempt, 'function');
  assert.same(typeof globalThis[key('Iterator')]?.from, 'function');
  assert.same(calls, 3);
});

// a selection every arm of which yields the realm names the realm: the claim above it reads its pure
// static, and the arm the test takes runs its own effect exactly once
QUnit.test('global proxies: a realm selection with effectful arms runs the taken arm once', assert => {
  let effects = 0;
  function read(flag) {
    return (flag ? (effects++, globalThis) : (effects--, globalThis)).Map.groupBy;
  }
  assert.same(typeof read(true), 'function');
  assert.same(effects, 1);
  assert.same(typeof read(false), 'function');
  assert.same(effects, 0);
  assert.deepEqual((effects ? globalThis : (effects++, globalThis)).Array.from('ab'), ['a', 'b']);
  assert.same(effects, 1);
});
