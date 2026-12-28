// Class statics preserve subclass receivers, own slots, captured bases and native opt-out controls.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import { transform as lower } from '@swc/core';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { nativeErrorBrandImport } from '../transpiler-differential/native-error-brand.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';
import { loadBabelOptions } from './fixture-options.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { parseAsync, transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('class-static-runtime', { tsc: 'Runtime class reassignment, TDZ and inherited static APIs are intentional JavaScript probes.' });
const OPTIONS = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
const CONCURRENT_CASES = 4;
const TMP = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(TMP);
const DIR = await fs.mkdtemp(path.join(TMP, 'class-static-'));
const brokenGroupBy = "Object.groupBy = () => ({ a: ['broken', 'wrong'] });";
const cases = [
  [
    'borrowed-optional-static-call',
    `export class Lists extends Array { static first() { return this.from?.().at(0); } }
    export const effects = [];
    let threw = false;
    try { Lists.first.call({ from: { call() { return [1]; } } }); }
    catch (error) { threw = error instanceof TypeError; }
    const from = new Proxy(function () { return [this.value]; }, {
      get(target, key) { effects.push(String(key)); return target[key]; },
    });
    export const r = [threw, Lists.first.call({ from, value: 77 })];`,
    [true, 77],
    [],
  ],
  [
    'borrowed-nullish-static-default',
    `export class Lists extends Array { static select({ of } = this ?? globalThis.Array) { return of; } }
    export const effects = [];
    const foreign = { get of() { effects.push('of'); return 3; } };
    export const r = [typeof Lists.select(), Lists.select({ of: 2 }), Lists.select.call(foreign), typeof Lists.select.call(null)];`,
    ['function', 2, 3, 'function'],
    ['of'],
  ],
  // A static with unseen callers can remove or replace a static of the constructor a visible call hands it. Only a
  // removal that takes place ends the replacement of the static, with the native method and, where the removal names
  // its receiver and its key, without it.
  ...[
    ['named', 'if (d) delete x.from;'],
    ['returned', 'return d ? delete x.from : 0;'],
    ['optional', 'return d ? delete x?.from : 0;'],
    // eslint-disable-next-line no-template-curly-in-string -- the interpolation belongs to the source under test
    ['template-key', 'if (d) delete x[`${ k }`];', false],
    ['folded-key', "if (d) delete x['fr' + 'om'];"],
    ['unread-key', 'if (d) delete x[k];'],
    ['unread-key-unrelated', 'delete x[d ? k : "none"];', false],
    ['loop-key', 'if (d) for (const each of [k]) delete x[each];'],
    ['alias', 'const y = x; if (d) delete y[k];'],
    ['assigned-alias', 'let y = x; y = x; if (d) delete y.from;'],
    ['alternative-alias', 'const y = x || {}; if (d) delete y.from;'],
    ['pattern-alias', 'const { y } = { y: x }; if (d) delete y[k];'],
    ['sequence', 'let y = x; y = x; return d ? delete (0, y).from : 0;', false],
    ['reflect', "if (d) Reflect.deleteProperty(x, 'from');"],
    ['reflect-returned', 'return d && Reflect.deleteProperty(x, k);'],
    ['reflect-called', "if (d) Reflect.deleteProperty.call(null, x, 'from');", false],
    ['named-beside-unread', 'if (d) delete x[k]; if (!x) delete x.from;'],
    ['dead-install', 'if (false) x.from = null; if (d) delete x[k];'],
  ].flatMap(([label, body, stripped = true]) => [false, true].map(removed => [
    `open-static-removal/${ label }/${ removed ? 'taken' : 'skipped' }`,
    `class C { constructor(key) { new.target[key]?.(); } static drop(x, k, d) { ${ body } } }
    new C();
    C.drop(Array, 'from', effects.length ${ removed ? '===' : '!==' } 0);
    try { return Array.from([1]); } catch (error) { return error.name; }`,
    removed ? 'TypeError' : [1],
    [],
    stripped,
  ])),
  [
    'open-static-removal/default-beside-a-visible-argument',
    `class C { constructor(key) { new.target[key]?.(); } static drop(x = Array, k) { delete x[k]; } }
    new C();
    C.drop(Array, 'other');
    const kept = Array.of(1);
    C.drop(undefined, 'of');
    try { return Array.of(2); } catch (error) { return [kept, error.name]; }`,
    [[1], 'TypeError'],
    [],
  ],
  // the removal converts its key to a property name, and the mark beside it does not convert the key once more
  ...[
    ['parameter', 'delete x[k];'],
    ['returned', 'return delete x[k];'],
    ['alternative-receiver', 'delete (x || pick())[k];'],
    ['reflect-alternative-receiver', 'Reflect.deleteProperty(x || pick(), k);'],
  ].flatMap(([label, body]) => [[
    `open-static-removal/converted-key/${ label }`,
    `function pick() { return Array; }
    class C { constructor(key) { new.target[key]?.(); } static drop(x, k) { ${ body } } }
    new C();
    C.drop(pick(), ['other']);
    const kept = Array.from([1]);
    C.drop(pick(), ['from']);
    try { return Array.from([2]); } catch (error) { return [kept, error.name]; }`,
    [[1], 'TypeError'],
    [],
    false,
  ], [
    `open-static-removal/key-converted-once/${ label }`,
    `function pick() { return Array; }
    const key = {
      valueOf() { throw new Error('the key is a name'); },
      toString() { effects.push('key'); return 'other'; },
    };
    class C { constructor(key) { new.target[key]?.(); } static drop(x, k) { ${ body } } }
    new C();
    C.drop(pick(), key);
    return Array.from([1]);`,
    [1],
    ['key'],
  ]]),
  // a wrapped receiver is the receiver, and a key that rebinds the receiver leaves the removal to the native slot
  ...[
    ['wrapped-receiver', "if (d) Reflect.deleteProperty((x), 'from');"],
    ['wrapped-receiver-returned', "return d && Reflect.deleteProperty((x), 'from');"],
  ].flatMap(([label, body]) => [false, true].map(removed => [
    `open-static-removal/${ label }/${ removed ? 'taken' : 'skipped' }`,
    `class C { constructor(key) { new.target[key]?.(); } static drop(x, d) { ${ body } } }
    new C();
    C.drop(Array, effects.length ${ removed ? '===' : '!==' } 0);
    try { return Array.from([1]); } catch (error) { return error.name; }`,
    removed ? 'TypeError' : [1],
    [],
  ])),
  ...[
    ['delete', "delete x[(x = {}, 'from')]"],
    ['reflect', "Reflect.deleteProperty(x, (x = {}, 'from'))"],
  ].map(([label, body]) => [
    `open-static-removal/key-rebinding-the-receiver/${ label }`,
    `class C { constructor(key) { new.target[key]?.(); } static drop(x) { return ${ body }; } }
    new C();
    C.drop(Array);
    try { return Array.from([1]); } catch (error) { return error.name; }`,
    'TypeError',
    [],
  ]),
  // an install in an expression cannot be marked, the removal beside it still is
  ...[
    ['assignment', 'return x.from = v;'],
    ['reflect', "return Reflect.set(x, 'from', v);"],
    ['assign', 'Object.assign(x, { from: v, other: 1 });'],
    ['chained', 'x.other = x.from = v;'],
  ].flatMap(([label, body]) => [
    ['untouched', 'const read = Array.from([1]); C.put(target(), () => 9); C.drop(target()); return read;', [1]],
    ['installed', 'C.put(target(), () => 9); return Array.from([1]);', 9],
    ['removed', 'C.put(target(), () => 9); C.drop(target()); try { return Array.from([1]); } catch (error) { return error.name; }', 'TypeError'],
  ].map(([state, calls, expected]) => [
    `open-static-removal/beside-an-install/${ label }/${ state }`,
    `function target() { return Array; }
    class C { constructor(key) { new.target[key]?.(); } static put(x, v) { ${ body } } static drop(x) { delete x.from; } }
    new C();
    ${ calls }`,
    expected,
    [],
  ])),
  [
    'open-static-removal/unread-key-beside-a-dead-removal',
    `class C { constructor(key) { new.target[key]?.(); } static drop(x, k) { if (false) delete x.from; delete x[k[0]]; } }
    new C();
    C.drop(Array, ['other']);
    return Array.from([1]);`,
    [1],
    [],
  ],
  [
    'open-static-removal/unread-key-beside-a-dead-write',
    `if (false) Array.from = null;
    class C { constructor(key) { new.target[key]?.(); } static drop(x, k) { delete x[k[0]]; } }
    new C();
    C.drop(Array, ['other']);
    return Array.from([1]);`,
    [1],
    [],
  ],
  [
    'open-static-removal/shadowed-native-in-a-module-called-early',
    `import 'node:path';
    export const effects = [];
    export function run() { return Array.from([1]); }
    class C { constructor(key) { new.target[key]?.(); }
      static drop(x, d) { const Array = {}; if (d) delete x.from; return Array; } }
    new C();
    C.drop(Array, false);
    export const r = run();`,
    [1],
    [],
  ],
  // a local of the constructor's name leaves the constructor the parameter holds the one to compare with
  [
    'open-static-removal/shadowed-constructor',
    `class C { constructor(key) { new.target[key]?.(); }
      static drop(x) { const Promise = {}; delete x.withResolvers; return Promise; }
      static read(x) { return typeof x.withResolvers; } }
    new C();
    const before = C.read(Promise);
    C.drop(Promise);
    return [before, C.read(Promise)];`,
    ['function', 'undefined'],
    [],
  ],
  [
    'open-static-removal/replaced-function',
    `let drop = x => x;
    if (effects.length === 0) drop = (x, k) => { delete x[k]; };
    drop(Array, 'other');
    const kept = Array.from([1]);
    drop(Array, 'from');
    try { return Array.from([2]); } catch (error) { return [kept, error.name]; }`,
    [[1], 'TypeError'],
    [],
  ],
  // ... and a dead or skipped write by an unread key does not stand for a live one.
  [
    'open-static-write/dead-unread-key-beside-a-skipped-install',
    `class C { constructor(key) { new.target[key]?.(); }
      static read(x, k) { if (effects.length) x.from = null; if (false) x[k] = null; return x.from([1]); } }
    new C();
    return [C.read(Array, 'from'), Array.from([2])];`,
    [[1], [2]],
    [],
  ],
  [
    'open-static-write/unread-key',
    `class C { constructor(key) { new.target[key]?.(); } static put(x, k, v) { x[k] = v; } }
    new C();
    C.put(Array, 'other', null);
    const kept = Array.from([1]);
    C.put(Array, 'from', () => 9);
    return [kept, Array.from([2])];`,
    [[1], 9],
    [],
  ],
  // A static with unseen callers takes its argument from a slot that holds another member read or an inherited static.
  ...[
    ['member-of-a-member', 'const a = { s: { c: Array } }, b = { t: a.s };', 'b.t.c'],
    ['alias-of-a-member', 'const a = { s: { c: Array } }, b = a.s;', 'b.c'],
    ['pattern-of-a-member', 'const a = { s: { c: Array } }, { s: b } = a;', 'b.c'],
    ['inherited-static', 'class A { static c = Array; } class B extends A {}', 'B.c'],
    ['inherited-getter', 'class A { static get c() { return Array; } } class B extends A {}', 'B.c'],
    ['path-off-an-inherited-static', 'class A { static s = { c: Array }; } class B extends A {}', 'B.s.c'],
    ['pattern-of-an-inherited-static', 'class A { static s = { c: Array }; } class B extends A {} const { s: b } = B;', 'b.c'],
    [
      'inherited-static-behind-a-cycle',
      'let K = class { static c = Array; }; const g = () => Z.w; class Z extends K {} Z.w = Z; K = g();',
      'K.c',
    ],
  ].map(([label, setup, argument]) => [
    `open-static-argument/${ label }`,
    `${ setup } class C { constructor(key) { new.target[key]?.(); } static read(x) { return x.from([1]); } } new C(); return C.read(${ argument });`,
    [1],
    [],
  ]),
  // The slots form a cycle, and a read that met it half way says nothing to the read that comes next.
  ...[
    ['literal', 'const x = { a: { b: { c: Array } } }, y = { p: x.a.b }; if (effects.length) x.a = y.p;', 'x.a.b'],
    ['variable', 'const x = { a: { b: { c: Array } } }; let z = { q: x.a.b }; const y = { p: z.q }; if (effects.length) x.a = z.q;', 'x.a.b'],
    ['inherited', 'class A { static s = { b: { c: Array } }; } class B extends A {} const y = { p: B.s.b }; if (effects.length) A.s = y.p;', 'B.s.b'],
  ].flatMap(([label, setup, other]) => [
    ['after', `C.keep(${ other }); return C.read(w.u.c);`],
    ['before', `const read = C.read(w.u.c); C.keep(${ other }); return read;`],
  ].map(([order, calls]) => [
    `open-static-argument/slot-cycle/${ label }/${ order }-another-read`,
    `${ setup } const w = { u: y.p };
    class C { constructor(key) { new.target[key]?.(); } static keep(x) { return x; } static read(x) { return x.from([1]); } }
    new C();
    ${ calls }`,
    [1],
    [],
  ])),
  // An object written over the slot that held it is held elsewhere too: one row of its values serves every holder.
  ...[
    ['cleared', 'list.head.next = null; const state = { current: node };', 'state.current.next', null],
    ['replaced', 'list.head.next = shim; const state = { current: node };', 'state.current.next.from([1])', 9],
    [
      'replaced-by-an-unread-key',
      "list.head.next = Array; const state = { current: node }; list.head[effects.length ? 'other' : 'next'] = shim;",
      'state.current.next.from([1])',
      9,
    ],
    [
      'beside-a-constructor',
      "list.head.next = null; const state = { current: node, ctor: Array }; state[effects.length ? 'ctor' : 'other'] = 1;",
      'state.ctor.from([1])',
      [1],
    ],
  ].map(([label, writes, read, expected]) => [
    `shared-slot-row/${ label }`,
    `const shim = { from: () => 9 }, node = {}, list = { head: { next: node } };
    list.head = node;
    ${ writes }
    return ${ read };`,
    expected,
    [],
  ]),
  ...[false, true].map(missing => [
    `observed-static-write/spread-receiver/${ missing ? 'missing' : 'broken' }`,
    `function appendReceiver(items) { items.push(Array); }
    function read(install) {
      const items = [Map, 'from', function () { return this === Array ? 71 : 0; }];
      if (install) appendReceiver((items));
      Reflect.set(...items);
      try { return Array.from([1]); } catch (error) { return error.name; }
    }
    return [read(false), read(true)];`,
    [missing ? 'TypeError' : 99, 71],
    [],
    false,
    [[1], 71],
    missing ? 'delete Array.from;' : 'Array.from = () => 99;',
  ]),
  [
    'observed-static-write/borrowed-param-default-this',
    `export const key = 'of';
    export class C extends Array {
      static run({ of } = this) { return of(2); }
      static withNameFirst({ name, of } = this) { return [name, of(2)[0]]; }
      static withComputedKey({ name, [key]: of } = this) { return [name, of(2)[0]]; }
      static withShadowedComputedKey({ name, [key]: of } = this) {
        const key = 'from';
        return of(key)[0];
      }
      static withIifeThis() { return (({ name, of } = this) => [name, of(2)[0]])(); }
      static withIifeAlias() {
        const self = this;
        return (({ name, of } = self) => [name, of(2)[0]])();
      }
      static withSymbol({ of, [Symbol.toStringTag]: tag } = this) { return [of, tag]; }
      static withAlias() {
        const receiver = this;
        const read = ({ of } = receiver) => of(2);
        return read();
      }
    }
    class D extends C {}
    let hits = 0;
    const direct = C.run();
    const nameFirst = C.withNameFirst();
    const computedKey = C.withComputedKey();
    const shadowedComputedKey = C.withShadowedComputedKey();
    const nameFirstOrder = [];
    const nameFirstBorrowed = C.withNameFirst.call({
      get name() { nameFirstOrder.push('name'); return 'B'; },
      get of() { nameFirstOrder.push('of'); return () => [7]; },
    });
    const iifeThis = C.withIifeThis();
    const iifeAlias = C.withIifeAlias();
    const override = C.run({ of: () => 42 });
    const borrowed = C.run.call({ get of() { hits++; return () => 99; } });
    let order = 0;
    const symbolOrder = C.withSymbol.call({
      get of() { return ++order; },
      get [Symbol.toStringTag]() { return ++order; },
    });
    const aliasDirect = C.withAlias();
    const aliasBorrowed = C.withAlias.call({ of: () => 43 });
    const sub = D.run();
    C.of = () => 88;
    const own = C.run();
    export const effects = [];
    export const r = [
      direct[0], nameFirst, computedKey, shadowedComputedKey, nameFirstBorrowed, nameFirstOrder, iifeThis, iifeAlias,
      override, borrowed, hits, symbolOrder, aliasDirect[0], aliasBorrowed, sub[0], own,
    ];`,
    [2, ['C', 2], ['C', 2], 'from', ['B', 7], ['name', 'of'], ['C', 2], ['C', 2], 42, 99, 1, [1, 2], 2, 43, 2, 88],
    [],
  ],
  [
    'observed-static-write/borrowed-super-computed-method',
    `const key = 'read';
    class Base extends Array {
      static [key]() { return this.from([1]); }
      static 1() { return this.from([3]); }
      static 2n() { return this.from([4]); }
    }
    class Sub extends Base {
      static pick() { return super.read; }
      static pickNum() { return super[1]; }
      static pickBigInt() { return super['2']; }
    }
    function runDynamic(name) {
      class DynBase extends Array {
        static [name]() { return this.from([2]); }
      }
      class DynSub extends DynBase {
        static pick() { return super.read; }
      }
      return [DynSub.pick().call({ from() { return 84; } }), DynBase.read()[0]];
    }
    return [
      Sub.pick().call({ from() { return 83; } }),
      Base.read()[0],
      Sub.pickNum().call({ from() { return 85; } }),
      Base[1]()[0],
      Sub.pickBigInt().call({ from() { return 86; } }),
      Base['2']()[0],
      ...runDynamic('read'),
    ];`,
    [83, 1, 85, 3, 86, 4, 84, 2],
    [],
  ],
  [
    'observed-static-write/sealed-optional-tail-method-call',
    `const obj = { v: 7, m(d = 0) { return this.v + d; } };
    function runRequired(mode) {
      const C = mode === 0 ? Array : mode === 1 ? { from: () => obj } : mode === 2 ? { from: null } : null;
      let args = 0;
      try { return [(C?.from?.().m)((args++, 1)), args]; }
      catch (error) { return [error.name, args]; }
    }
    function runOptional(mode) {
      const C = mode === 0 ? Array : mode === 1 ? { from: () => obj } : mode === 2 ? { from: null } : null;
      let args = 0;
      return [(C?.from?.().m)?.((args++, 1)) ?? null, args];
    }
    function runMember(mode) {
      const C = mode === 1 ? { from: obj } : mode === 0 ? Array : null;
      try { return (C?.from.m)(2); }
      catch (error) { return error.name; }
    }
    function runParenReceiver(flag) {
      let n = 0;
      const C = flag ? Array : null;
      try { return [((C?.from)?.().m)(++n), n]; }
      catch (error) { return [error.name, n]; }
    }
    function runOptionalTail(flag) {
      let n = 0;
      const C = flag ? Array : { from: () => [] };
      try { return [(C?.from?.([]).m?.().n)(++n), n]; }
      catch (error) { return [error.name, n]; }
    }
    function runNonOptionalFrom(flag) {
      let n = 0;
      const C = flag ? Array : { from: () => ({}) };
      try { return [(C?.from().m?.().n)(++n), n]; }
      catch (error) { return [error.name, n]; }
    }
    function runSealedTag(mode) {
      const C = mode === 0 ? Array : mode === 1
        ? { from: () => ({ v: 7, read(s) { return \`\${ this.v }:\${ s[0] }\`; } }) } : null;
      try { return (C?.from?.().read)\`x\`; }
      catch (error) { return error.name; }
    }
    function runFilteredTag(flag, query) {
      const C = flag ? Array : { from: x => x };
      try { return (C?.from?.(query).filter)\`enabled\`; }
      catch (error) { return error.name; }
    }
    const id = s => s;
    const box = { v: 1, m(s) { return [this.v, s]; } };
    function runTagIdentity(flag) {
      const C = flag ? Array : { from: a => a };
      return (C?.from?.([box])[0].m)(id\`x\`);
    }
    const t1 = runTagIdentity(true);
    const t2 = runTagIdentity(false);
    return [
      runRequired(1),
      runRequired(2),
      runRequired(3),
      runOptional(1),
      runOptional(2),
      runOptional(3),
      runMember(1),
      runMember(2),
      runParenReceiver(false),
      runOptionalTail(true),
      runOptionalTail(false),
      runNonOptionalFrom(false),
      runSealedTag(1),
      runSealedTag(2),
      runFilteredTag(true, [1]),
      runFilteredTag(false, { tag: 'ok', filter(s) { return \`\${ this.tag }:\${ s[0] }\`; } }),
      t1[0],
      t2[0],
      t1[1] === t2[1],
    ];`,
    [
      [8, 1],
      ['TypeError', 1],
      ['TypeError', 1],
      [8, 1],
      [null, 0],
      [null, 0],
      9,
      'TypeError',
      ['TypeError', 1],
      ['TypeError', 1],
      ['TypeError', 1],
      ['TypeError', 1],
      '7:x',
      'TypeError',
      'TypeError',
      'ok:enabled',
      1,
      1,
      true,
    ],
    [],
  ],
  [
    'observed-static-write/sealed-optional-nested-method-call',
    `function runNestedSeal(mode) {
      const C = mode === 0 ? Array : mode === 1
        ? { from: () => ({ next: () => ({ v: 7, read() { return this.v; } }) }) } : null;
      try { return ((C?.from?.().next)?.().read)(); }
      catch (error) { return error.name; }
    }
    return [runNestedSeal(1), runNestedSeal(2)];`,
    [7, 'TypeError'],
    [],
  ],
  [
    'observed-static-write/optional-call-getter-rebinds-receiver',
    `function callMember(k = 'from') {
      let C = Array;
      Object.defineProperty(C, k, {
        configurable: true,
        get() {
          C = null;
          return function () { return this === Array; };
        },
      });
      return C.from?.('a');
    }
    function callBoth(k = 'from', clear = false) {
      let C = clear ? null : Array;
      if (C) Object.defineProperty(C, k, {
        configurable: true,
        get() {
          C = null;
          return function () { return this === Array; };
        },
      });
      return C?.from?.('a');
    }
    return [callMember(), callBoth('from', false), callBoth('from', true) === undefined];`,
    [true, true, true],
    [],
  ],
  [
    'observed-static-write/dynamic-method-identity',
    `function read(key, value) {
      Object.defineProperty(Array, key, { configurable: true, value });
      try { return Array.from((effects.push('arg'), [4])); } catch (error) { return error.name; }
    }
    const custom = function () { return this === Array ? 71 : 0; };
    return [read('other', custom), read('from', custom), read('from', null)];`,
    [99, 71, 'TypeError'],
    ['arg', 'arg', 'arg'],
    false,
    [[4], 71, 'TypeError'],
    'Array.from = () => 99;',
  ],
  [
    'observed-static-write/external-key-and-missing-method',
    `function read(key) {
      Object.defineProperty(Array, globalThis.externalKey(key), { configurable: true, value: undefined });
      return Array.from?.([4]) ?? null;
    } return [read('other'), read('from')];`,
    [null, null],
    [],
    false,
    [[4], [4]],
    'delete Array.from; globalThis.externalKey = key => key;',
  ],
  [
    'observed-static-write/authored-method-comparison',
    `export const effects = [];
    import from from '@core-js/pure/actual/array/from';
    function same(_nativeArray$from) { return Array.from === _nativeArray$from; }
    export const r = same(from);`,
    false,
    [],
    false,
    true,
    'Array.from = () => 99;',
  ],
  [
    'observed-static-write/computed-undefined',
    `function read(install) {
      const key = install ? 'from' : 'other';
      Array[key] = undefined;
      return Array.from?.([1]) ?? null;
    } return [read(false), read(true)];`,
    [null, null],
    [],
    false,
    [[1], null],
    'Array.from = undefined;',
  ],
  [
    'observed-static-write/computed-getter',
    `function read(key) {
      Object.defineProperty(Array, key, { configurable: true, get() {
        effects.push('get'); return function () { return this === Array ? 71 : 0; };
      } });
      const { from } = Array;
      return [from([1]), Array.from([2])];
    } return [read('other'), read('from')];`,
    [[99, 99], [0, 71]],
    ['get', 'get'],
    false,
    [[[1], [2]], [0, 71]],
    'Array.from = () => 99;',
  ],
  [
    'inherited-static-after-delete-on-broken-native',
    `class Bag extends Array { static from() { return [9]; } }
    const own = Bag.from([1])[0]; delete Bag.from;
    return [own, Bag.from([1]) instanceof Bag, Bag.from([1])[0]];`,
    [9, false, 99],
    [],
    false,
    [9, true, 1],
    'Array.from = () => [99];',
  ],
  [
    'observed-static-write/super-broken-native',
    `class E extends RangeError { static read() { return super.isError(0); } }
    function read(install) { if (install) Error.isError = () => 71; return E.read(); }
    return [read(false), read(true)];`,
    [99, 71],
    [],
    false,
    [false, 71],
    'Error.isError = () => 99;',
  ],
  [
    'observed-static-write/subclass-reads',
    `class Mid extends Array {}
    class Sub extends Mid {
      static named() { return Sub.from([1]); }
      static own() { return this.from([1]); }
      static inherited() { return super.from([1]); }
    }
    function read(install) {
      if (install) Array.from = () => [71];
      return [Sub.named(), Sub.own(), Sub.inherited()].map(r => [r[0], r instanceof Sub]);
    } return [read(false), read(true)];`,
    [Array(3).fill([99, false]), Array(3).fill([71, false])],
    [],
    false,
    [Array(3).fill([1, true]), Array(3).fill([71, false])],
    'Array.from = () => [99];',
  ],
  [
    'observed-static-write/inherited-method-identity',
    `class E extends RangeError { static read() { return super.isError(0); } }
    function read(install) {
      const changed = install && (Error.isError = () => 17);
      return [RangeError.isError(0), E.read()];
    } return [read(false), read(true)];`,
    [[99, 99], [17, 17]],
    [],
    false,
    [[false, false], [17, 17]],
    'Error.isError = () => 99;',
  ],
  [
    'observed-static-write/rebound-base-constructor',
    `const original = Error;
    function replace(g, C) { g.Error = C; }
    function read(C) {
      replace(globalThis, C);
      Error.isError = () => 31;
      return [RangeError.isError(0), Error.isError(0)];
    } return [read(class {}), read(original)];`,
    [[99, 31], [31, 31]],
    [],
    false,
    [[false, 31], [31, 31]],
    'Error.isError = () => 99;',
  ],
  [
    'observed-static-write/authored-super-choice',
    `export const effects = []; import check from '@core-js/pure/actual/range-error/is-error';
    class E extends RangeError {
      static read(userFlag, install) {
        if (install) Error.isError = () => 71;
        return (!userFlag ? check : super.isError)(0);
      }
    }
    export const r = [E.read(true, false), E.read(true, true)];`,
    [99, 71],
    [],
    false,
    [false, 71],
    'Error.isError = () => 99;',
  ],
  [
    'one-call-deletes-the-same-imported-static-repeatedly',
    `export const effects = [];
    import M from '@core-js/pure/actual/map/constructor';
    function clear(C) { ${ 'delete C.groupBy;'.repeat(65) } }
    clear(M);
    export const r = M.groupBy?.('a', String)?.get('a')?.[0] ?? null;`,
    null,
    [],
  ],
  [
    'array-writer-runs-after-the-first-group',
    `function put(x) { x.groupBy = () => 81; }
    const list = [put];
    const first = Object.groupBy('a', String).a[0];
    list[0](Object);
    return [first, Object.groupBy('a', String)];`,
    ['broken', 81],
    [],
    false,
    ['a', 81],
    brokenGroupBy,
  ],
  [
    'argument-slot-replaced-after-the-call',
    `function put(x) { x.groupBy = () => 81; }
    const box = { C: {} }; put(box.C); box.C = Object;
    return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ],
  [
    'reversed-array-selects-the-empty-writer',
    `function put(x) { x.groupBy = () => 81; }
    const writers = [put, () => {}]; writers.reverse(); writers[0](Object);
    return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ],
  [
    'replaced-argument-slot-selects-another-object',
    `function put(x) { x.groupBy = () => 81; }
    const box = { C: Object }; Reflect.set(box, 'C', {}); put(box.C);
    return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ],
  [
    'borrowed-static-with-broken-native-of',
    `class List extends Array { static other() { return this.of(2); } }
    class Own extends List { static of() { return 61; } }
    const read = List.other;
    const foreign = new Proxy({}, {
      has() { throw new RangeError('unexpected has'); },
      getPrototypeOf() { throw new RangeError('unexpected prototype'); },
      getOwnPropertyDescriptor() { throw new RangeError('unexpected descriptor'); },
      get(_, key) { effects.push(key); return function () { return this === foreign && 83; }; }
    });
    const Other = globalThis.externalList;
    const local = read.call(List);
    const inherited = read.call(Other);
    globalThis.replaceOf();
    return [local instanceof List, local[0], inherited instanceof Other, inherited[0], read.call(foreign), read.call(Other), Own.other()];`,
    [false, 2, false, 2, 83, 101, 61],
    ['of'],
    false,
    [true, 2, true, 2, 83, 101, 61],
    `Array.of = function (...values) { return values; };
    globalThis.externalList = class extends Array {};
    globalThis.replaceOf = () => { Array.of = function () { return this === globalThis.externalList && 101; }; };`,
  ],
  [
    'borrowed-static-missing-constructor',
    `class List extends Array { static read() { return this.from([4]); } }
    const read = List.read;
    function build() { return class extends List { static items = this.read(); }; }
    const Sub = build();
    const Other = globalThis.foreignCtor;
    let borrowed;
    try { const values = read.call(Other); borrowed = [values instanceof Other, values[0]]; }
    catch (error) { borrowed = error.name; }
    return [Sub.items instanceof Sub, Sub.items[0], borrowed];`,
    [true, 4, 'TypeError'],
    [],
    true,
    [true, 4, 'TypeError'],
    'global.foreignCtor = function Other() {};',
    [true, 4, [true, 4]],
  ],
  [
    'borrowed-static-optional-missing-receiver',
    `class List extends Array { static read() { return this?.from?.((count++, [4])); } }
    const read = List.read;
    let count = 0;
    const values = read.call(globalThis.foreignCtor);
    const object = read.call({ get from() { effects.push('object'); } });
    return [values?.[0] ?? null, object ?? null, read.call(null) ?? null, count];`,
    [null, null, null, 0],
    ['object'],
    true,
    [null, null, null, 0],
    `global.foreignCtor = new Proxy(function Other() {}, {
      has() { throw new RangeError(); },
      getPrototypeOf() { throw new RangeError(); },
      getOwnPropertyDescriptor() { throw new RangeError(); }
    });`,
    [4, null, null, 1],
  ],
  [
    'borrowed-static-get-before-arguments',
    `class List extends Array {
      static read() { return this.from; }
      static run(arg) { return this.from(arg()); }
      static maybe(arg) { return this.from?.(arg()); }
    }
    const { read, run, maybe } = List;
    const fn = new Proxy(function (n) { return this === other && n; }, { get() { throw new RangeError(); } });
    let method = fn;
    const other = { get from() { effects.push('get'); return method; } };
    const arg = () => { effects.push('arg'); return 7; };
    const same = read.call(other) === fn;
    const value = run.call(other, arg);
    method = 0;
    let caught;
    try { maybe.call(other, arg); } catch (error) { caught = error.name; }
    method = null;
    return [same, value, caught, maybe.call(other, arg) === undefined];`,
    [true, 7, 'TypeError', true],
    ['get', 'get', 'arg', 'get', 'arg', 'get'],
  ],
  [
    'borrowed-static-overlapping-instance-key',
    `class Table extends Object { static read(value) { return this.entries(value); } }
    const read = Table.read;
    const other = new Proxy({}, {
      getPrototypeOf() { throw new RangeError('unexpected prototype'); },
      get(_, key) { effects.push(key); return function (v) { return this === other && v; }; }
    });
    return read.call(other, 7);`,
    7,
    ['entries'],
  ],
  [
    'borrowed-static-wrapped-this',
    `class List extends Array {
      static make() { return (this as typeof List).from([4]); }
      static ofOne() { return (this).of(5); }
    }
    const { make, ofOne } = List;
    const result = make.call(List);
    return [result instanceof List, result[0], ofOne.call({ of(n) { return n; } })];`,
    [true, 4, 5],
    [],
  ],
  [
    'borrowed-static-noncallable-with-accessor-descriptor',
    `class List extends Array { static read() { return this.of; } }
    const read = List.read;
    const other = { get of() { effects.push('get'); return 0; } };
    globalThis.watchDescriptor(effects);
    try { return read.call(other); } finally { globalThis.restoreDescriptor(); }`,
    0,
    ['get'],
    false,
    0,
    `Object.defineProperty(Array, 'of', { configurable: true, get() { return 4; } });
    globalThis.watchDescriptor = effects => Object.defineProperty(Object.prototype, 'value', {
      configurable: true, get() { effects.push('descriptor'); throw new RangeError(); }
    });
    globalThis.restoreDescriptor = () => { delete Object.prototype.value; };`,
  ],
  [
    'observed-static-write/visible-writer-and-external-receiver',
    `export const effects = [];
    export class Base extends Array { static make() { return this.of(2)[0]; } }
    class Mid extends Base {} class Sub extends Mid {}
    const foreign = globalThis.foreignConstructor;
    const external = globalThis.makeSubclass(Base);
    function read(C) { try { return Base.make.call(C); } catch (error) { return error.name; } }
    const before = read(Base);
    Mid.of = undefined;
    const mid = read(Sub);
    delete Mid.of;
    const cleared = read(Sub);
    Base.of = undefined;
    export const r = [before, mid, cleared, read(Base), read(foreign), read(external)];`,
    ['TypeError', 'TypeError', 'TypeError', 'TypeError', 'TypeError', 'TypeError'],
    [],
    true,
    [2, 2, 2, 2, 2, 2],
    `Object.defineProperty(Array, 'of', { configurable: true, writable: true, value: undefined });
    const realm = Function('return this')();
    realm.makeSubclass = Base => class extends Base {};
    realm.foreignConstructor = new Proxy(function Foreign() {}, {
      has() { throw new RangeError(); },
      getOwnPropertyDescriptor() { throw new RangeError(); },
      getPrototypeOf() { throw new RangeError(); }
    });`,
  ],
  [
    'borrowed-static-explicit-undefined',
    `class List extends Array { static read() { return this.from([4]); } }
    const read = List.read;
    List.from = undefined;
    try { return read.call(List)[0]; } catch (error) { return error.name; }`,
    'TypeError',
    [],
    true,
    'TypeError',
    undefined,
    4,
  ],
  [
    'borrowed-static-visible-subclass-write',
    `const Base = class extends Array { static read() { return this.from([4]); } };
    const f = Base.read;
    class Field extends Base { static from = undefined; }
    class Assigned extends Base {}
    function check(C) { try { return f.call(C)[0]; } catch (error) { return error.name; } }
    const before = check(Assigned);
    Assigned.from = Base.from = undefined;
    return [before, check(Assigned), check(Field), check(Base), check({ from() { return [83]; } })];`,
    [4, 'TypeError', 'TypeError', 'TypeError', 83],
    [],
    true,
    [4, 'TypeError', 'TypeError', 'TypeError', 83],
    undefined,
    [4, 4, 4, 4, 83],
  ],
  [
    'borrowed-static-while-subclass-is-initializing',
    `class Base extends Array { static read() { return this.from([4]); } }
    const borrow = Base.read;
    function check(C) { try { return borrow.call(C)[0]; } catch (error) { return error.name; } }
    const early = check(globalThis.otherConstructor);
    class Sub extends Base { static from = undefined; static initial = check(this); }
    return [early, Sub.initial, check(Sub)];`,
    ['TypeError', 'TypeError', 'TypeError'],
    [],
    true,
    ['TypeError', 'TypeError', 'TypeError'],
    `global.otherConstructor = new Proxy(function Other() {}, {
      has() { throw new RangeError(); },
      getOwnPropertyDescriptor() { throw new RangeError(); },
      getPrototypeOf() { throw new RangeError(); }
    });`,
    [4, 4, 4],
  ],
  [
    'borrowed-static-computed-subclass-field',
    `class Base extends Array { static read() { return this.from([4]); } }
    const borrow = Base.read;
    const key = globalThis.borrowedFieldKey;
    class Sub extends Base {
      static [key] = undefined;
      static first = (() => { try { return this.read()[0]; } catch (error) { return error.name; } })();
    }
    return [Sub.first, borrow.call({ from() { return 83; } })];`,
    ['TypeError', 83],
    [],
    true,
    ['TypeError', 83],
    "global.borrowedFieldKey = 'from';",
    [4, 83],
  ],
  [
    'borrowed-static-through-recorded-arguments',
    `class List extends Array { static read() { return this.from([4]); } }
    function hold(C) { return C.read; }
    function pick({ read }) { return read; }
    const other = { from() { return this === other && 83; } };
    return [hold(List).call(other), pick(List).call(other), Reflect.get(List, 'read').call(other)];`,
    [83, 83, 83],
    [],
  ],
  [
    'borrowed-static-native-promise',
    `class P extends Promise { static run(fn) { return this.try(fn); } }
    const run = P.run;
    const owner = { get try() { effects.push('get'); return function () { return this === owner && 83; }; } };
    return run.call(owner, () => 1);`,
    83,
    ['get'],
  ],
  [
    'selected-static-before-and-after-install',
    `export const effects = [];
    const pickMap = globalThis.useMap;
    const box = pickMap ? { C: Map } : { C: Object };
    const early = box.C.groupBy('x', String).x[0];
    if (pickMap) box.C.groupBy = () => 37;
    const later = box.C.groupBy('y', String).y[0];
    box.C.groupBy = function () { return this === box.C && 31; };
    export const r = [early, later, box.C.groupBy()];`,
    ['x', 'y', 31],
    [],
  ],
  [
    'selected-static-presence-installer',
    `const box = globalThis.useMap ? { C: Map } : { C: Object };
    const prior = box.C.groupBy;
    if (!prior) box.C.groupBy = function () { return this === box.C && 23; };
    return box.C.groupBy();`,
    23,
    [],
    false,
    23,
    'delete Object.groupBy;',
  ],
  ...[true, false].map(observe => [
    `saved-reader-identity-${ observe }`,
    `export const effects = [];
    const other = { enabled: false };
    const x = { enabled: true, put(C) {
      ${ observe ? "effects.push(this === x ? 'owner' : 'other');" : '' }
      if (this.enabled) C.groupBy = () => 81;
      return this.enabled;
    } };
    const f = x.put;
    function read() { const v = Object.groupBy('z', String); return typeof v === 'number' ? v : v.z[0]; }
    f.call(x, Object);
    export const r = [read(), effects];`,
    [81, observe ? ['owner'] : []],
    observe ? ['owner'] : [],
  ]),
  ...[true, false].map(enabled => [
    `saved-reader-other-${ enabled }`,
    `const receiver = { enabled: ${ enabled } };
    const writer = { put(C) {
      effects.push(this === writer ? 'owner' : 'other');
      if (this.enabled) C.groupBy = () => 81;
    } };
    const saved = writer.put;
    saved.call(receiver, Object);
    const result = Object.groupBy('z', String);
    return typeof result === 'number' ? result : result.z[0];`,
    enabled ? 81 : -8,
    ['other'],
    false,
    enabled ? 81 : 'z',
    'Object.groupBy = () => -8;',
  ]),
  ...[true, false].map(early => [
    `saved-reader-closed-false-${ early }`,
    `const receiver = { enabled: ${ early ? '-0' : "''" } };
    const writer = { put(C) {
      ${ early ? 'if (!this.enabled) return this.enabled; C.groupBy = () => 81;' : 'if (this.enabled) C.groupBy = () => 81;' }
      return this.enabled;
    } };
    const saved = writer.put;
    const value = saved.call(receiver, Object);
    effects.push(receiver.enabled === value);
    const groups = Object.groupBy('z', String);
    return [typeof groups === 'number' ? groups : groups.z[0], 1 / value === -Infinity ? '-0' : value];`,
    [-8, early ? '-0' : ''],
    [true],
    false,
    ['z', early ? '-0' : ''],
    'Object.groupBy = () => -8;',
  ]),
  ...['writer.put(Object)', 'writer.put.call(other, Object)', 'writer.put.bind(other)(Object)'].map((call, index) => [
    `saved-reader-call-receiver-${ index }`,
    `const other = { enabled: true };
    const writer = { enabled: false, put(C) {
      effects.push(this === writer ? 'owner' : 'other');
      if (this.enabled) C.groupBy = () => 81;
      return this.enabled;
    } };
    const returned = ${ call };
    const groups = Object.groupBy('z', String);
    return [typeof groups === 'number' ? groups : groups.z[0], returned];`,
    [index ? 81 : -8, !!index],
    [index ? 'other' : 'owner'],
    false,
    [index ? 81 : 'z', !!index],
    'Object.groupBy = () => -8;',
  ]),
  [
    'saved-reader-getter',
    `const receiver = { get enabled() { effects.push('get'); return false; } };
    const writer = { put(C) {
      effects.push(this === writer ? 'owner' : 'other');
      const enabled = this.enabled;
      if (enabled) C.groupBy = () => 81;
      return enabled;
    } };
    const saved = writer.put;
    const enabled = saved.call(receiver, Object);
    return [enabled, Object.groupBy('z', String).z[0]];`,
    [false, 'z'],
    ['other', 'get'],
  ],
  [
    'saved-reader-skipped-call',
    `const writer = { put(C) { effects.push(this === writer); if (this.enabled) C.groupBy = () => 81; } };
    const saved = writer.put;
    if (false) saved.call(writer, Object);
    const groups = Object.groupBy('z', String);
    return typeof groups === 'number' ? groups : groups.z[0];`,
    -8,
    [],
    false,
    'z',
    'Object.groupBy = () => -8;',
  ],
  ...['saved.call(writer, Object)', 'Reflect.apply(saved, writer, [Object])'].map((call, index) => [
    `saved-literal-writer-${ index }`,
    `const writer = { put(C) { C.groupBy = () => 31; } };
    const saved = writer.put;
    ${ call };
    return Object.groupBy('z', String);`,
    31,
    [],
  ]),
  ...[true, false].map(before => [
    `saved-literal-writer-store-${ before ? 'before' : 'after' }`,
    `const writer = { put(C) { C.groupBy = () => 31; } };
    ${ before ? 'writer.put = () => {};' : '' }
    const saved = writer.put;
    ${ before ? '' : 'writer.put = () => {};' }
    saved.call(writer, Object);
    const groups = Object.groupBy('z', String);
    return typeof groups === 'number' ? groups : groups.z[0];`,
    before ? 'z' : 31,
    [],
  ]),
  ...[true, false].map(replace => [
    `saved-literal-writer-external-${ replace }`,
    `const writer = { put(C) { C.groupBy = () => 31; } };
    const saved = writer.put;
    globalThis.touchWriter(writer);
    saved.call(writer, Object);
    const groups = Object.groupBy('z', String);
    return typeof groups === 'number' ? groups : groups.z[0];`,
    replace ? 'z' : 31,
    [],
    true,
    replace ? 'z' : 31,
    `global.touchWriter = ${ replace ? 'writer => { writer.put.call = () => {}; }' : '() => {}' };`,
  ]),
  [
    'saved-literal-writer-own-call',
    `const writer = { put(C) { C.groupBy = () => 31; } };
    const saved = writer.put;
    writer.put.call = () => {};
    saved.call(writer, Object);
    return Object.groupBy('z', String).z[0];`,
    'z',
    [],
  ],
  [
    'getter-runs-after-method-selection',
    `const writer = { get arm() { this.put = C => { C.groupBy = () => 83; }; }, put() { effects.push('old'); } };
    writer.put((effects.push('argument'), writer.arm, Object));
    const groups = Object.groupBy('k', String);
    return typeof groups === 'number' ? groups : groups.k[0];`,
    -8,
    ['argument', 'old'],
    false,
    'k',
    'Object.groupBy = () => -8;',
  ],
  [
    'getter-runs-before-method-selection',
    `const writer = { get arm() { this.put = C => { C.groupBy = () => 83; }; }, put() { effects.push('old'); } };
    (effects.push('receiver'), writer.arm, writer).put((effects.push('argument'), Object));
    return Object.groupBy('k', String);`,
    83,
    ['receiver', 'argument'],
  ],
  [
    'static-call-result-controls-its-install',
    `const groups = Object.groupBy('a', String);
    if (groups.a[0] === 'x') Object.groupBy = () => 81;
    if (Object.groupBy('b', String).b[0] === 'x') Object.groupBy = () => 82;
    return Object.groupBy('c', String).c[0];`,
    'c',
    [],
  ],
  [
    'extracted-static-call-controls-its-install',
    `const group = Object.groupBy;
    if (group('a', String).a[0] === 'x') Object.groupBy = () => 81;
    if (group.call(Object, 'a', String).a[0] === 'x') Object.groupBy = () => 82;
    if (group.apply(Object, ['a', String]).a[0] === 'x') Object.groupBy = () => 83;
    if (Reflect.apply(group, Object, ['a', String]).a[0] === 'x') Object.groupBy = () => 84;
    return Object.groupBy('b', String).b[0];`,
    'b',
    [],
  ],
  ...[
    ['direct', "if (!Object.groupBy?.((effects.push('arg'), 'a'), String))"],
    ['call', "if (!Object.groupBy?.call(Object, (effects.push('arg'), 'a'), String))"],
    ['extracted', "const group = Object.groupBy; if (!group?.((effects.push('arg'), 'a'), String))"],
  ].map(([name, probe]) => [
    `optional-static-install-${ name }`,
    `${ probe } Object.groupBy = () => 81; return Object.groupBy('a', String);`,
    81,
    [],
    true,
    81,
    'delete Object.groupBy;',
  ]),
  [
    'unreached-getter-preserves-pure-static',
    `const writer = { get swap() { this.put = C => { C.groupBy = () => 91; }; }, put() {} };
    function read({ swap } = writer) {}
    read({});
    if (false) read();
    writer.put(Object);
    const groups = Object.groupBy('x', String);
    return typeof groups === 'number' ? groups : groups.x[0];`,
    -5,
    [],
    false,
    'x',
    'Object.groupBy = () => -5;',
  ],
  ...[
    ['iterator-next', `const proto = Object.getPrototypeOf([][Symbol.iterator]());
      const next = proto.next;
      proto.next = () => ({ done: true });
      try { Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b])); }
      finally { proto.next = next; }`],
    ['iterator-held-in-slot', `const box = { iterator: Object.getPrototypeOf([][Symbol.iterator]()) };
      const next = box.iterator.next;
      box.iterator.next = () => ({ done: true });
      try { Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b])); }
      finally { box.iterator.next = next; }`],
    ['iterator-borrowed-this', `const proto = Object.getPrototypeOf([][Symbol.iterator]());
      const next = proto.next;
      function patch(fn) { this.next = fn; }
      patch.call(proto, () => ({ done: true }));
      try { Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b])); }
      finally { patch.call(proto, next); }`],
    ['factory-stored-in-slot', `const box = { proto: Object.getPrototypeOf([]) };
      const values = box.proto.values;
      box.proto.values = () => Object.getPrototypeOf([][Symbol.iterator]());
      const iterator = [].values();
      const next = iterator.next;
      iterator.next = () => ({ done: true });
      box.proto.values = values;
      try { Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b])); }
      finally { iterator.next = next; }`],
    ['iterator-returned-by-get', `const p = Reflect.get({ p: Object.getPrototypeOf([][Symbol.iterator]()) }, 'p');
      const next = p.next;
      p.next = () => ({ done: true });
      try { Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b])); }
      finally { p.next = next; }`],
    ['empty-spread-before-value', `const items = [0]; items.shift();
      Reflect.set(Object, 'groupBy', ...items, () => 81);`],
    ['pushed-arguments', `const items = [];
      items.push(Object, 'groupBy', () => 81);
      Reflect.set(...items);
      items.push(a);`],
    ['moved-receiver', `const items = [{}, 'groupBy', () => 81];
      items[2] = Object;
      items.splice(2, 0, () => 81);
      Reflect.set(...items);`],
    ['spread-into-splice', `const items = [{}, 'groupBy', () => 81];
      const patch = [0, 1, Object];
      items.splice(...patch);
      Reflect.set(...items);`],
    ['define-with-prototype-iterator', `const desc = { value: () => 81, configurable: true };
      const items = [{}, 'groupBy', desc];
      const original = Array.prototype[Symbol.iterator];
      Array.prototype[Symbol.iterator] = function* () { yield Object; yield 'groupBy'; yield desc; };
      try { Object.defineProperty(...items); } finally { Array.prototype[Symbol.iterator] = original; }`],
    ['iterator-via-prototype-alias', `const items = [{}, 'groupBy', () => 81];
      const proto = Object.getPrototypeOf([]);
      const original = proto[Symbol.iterator];
      proto[Symbol.iterator] = function* () { yield Object; yield 'groupBy'; yield () => 81; };
      try { Reflect.set(...items); } finally { proto[Symbol.iterator] = original; }`],
    ['two-fields-one-list', `const items = [{}, 'groupBy', () => 81], alias = items;
      class K { a = (alias[0] = {}); b = items.splice(0, 1, Object); }
      new K(); Reflect.set(...items);`],
    ['iterator-changed-between-calls', `const fn = () => 81, args = [{}, 'groupBy', fn];
      const original = Array.prototype[Symbol.iterator];
      function* replacement() { yield Object; yield 'groupBy'; yield fn; }
      function put() { Reflect.set(...args); Array.prototype[Symbol.iterator] = replacement; }
      try { put(); put(); } finally { Array.prototype[Symbol.iterator] = original; }`],
    ['changed-list-with-prototype-iterator', `const args = [{}, 'groupBy', () => 0];
      if (a) args.push(a);
      const original = Array.prototype[Symbol.iterator];
      Array.prototype[Symbol.iterator] = function* () { yield Object; yield 'groupBy'; yield () => 81; };
      try { Reflect.set(...args); } finally { Array.prototype[Symbol.iterator] = original; }`],
    ['next-supplies-other-target', `const proto = Object.getPrototypeOf([][Symbol.iterator]()), original = proto.next;
      const values = [Object, 'groupBy', () => 81]; let i = 0;
      proto.next = () => i < values.length ? { value: values[i++], done: false } : { done: true };
      try { Reflect.set(...[{}, 'groupBy', () => 0]); } finally { proto.next = original; }`],
    ['call-after-index-store', `const items = [{}, 'groupBy', () => 81];
      function fix() { items[0] = Object; }
      items[0] = {};
      fix();
      Reflect.set(...items);`],
    ['repeated-splice', `const items = [Object, 'groupBy', () => 81, {}, {}];
      for (let i = 0; i < 2; i++) items.splice(3, 1);
      Reflect.set(...items);`],
    ['shift-in-loop', `const items = [a, b];
      for (let i = 0; i < 2; i++) items.shift();
      Reflect.set(Object, 'groupBy', () => 81, ...items);`],
    ['pushed-before-loop', `const items = [];
      items.push(Object, 'groupBy', () => 81, a, b);
      for (let i = 0; i < 2; i++) items.pop();
      Reflect.set(...items);`],
    ['derived-early-return-before-super', `const items = [Object, 'groupBy', () => 81];
      class C extends Object { constructor() { if (true) return {}; super(); } field = (items[0] = {}); }
      new C(); Reflect.set(...items);`],
    ['derived-return-skips-field', `const items = [Object, 'groupBy', () => 81];
      class C extends Object { constructor() { return {}; } field = (items[0] = {}); static { new this(); } }
      Reflect.set(...items);`],
    ['empty-leading-spread', `const items = [{}]; items.pop();
      Object.assign(...items, Object, { groupBy: () => 81 });`],
    ['empty-iterator-before-target', `const items = [{}]; items[Symbol.iterator] = () => ({ next: () => ({ done: true }) });
      Object.defineProperty(...items, Object, 'groupBy', { value: () => 81 });`],
    ['repeat-class-through-instance', `const items = [{}, 'groupBy', () => 81];
      class K { field = (items[0] = Object); }
      const instance = new K(); items[0] = {}; new instance.constructor(); Reflect.set(...items);`],
    ['repeat-function-through-instance', `const items = [{}, 'groupBy', () => 81];
      function install() { items[0] = Object; }
      const instance = new install(); items[0] = {}; instance.constructor(); Reflect.set(...items);`],
    ['repeat-named-function', `const items = [{}, 'groupBy', () => 81]; let again;
      const install = function own() { items[0] = (again = own, Object); };
      install(); items[0] = {}; again(); Reflect.set(...items);`],
    ['repeat-through-new-target', `const items = [{}, 'groupBy', () => 81]; let again;
      class K {
        field = (items[0] = Object);
        constructor() { again = new.target.run.bind(new.target); }
        static run() { new this(); }
      }
      new K(); items[0] = {}; again(); Reflect.set(...items);`],
    ['base-retains-constructor', `const items = [{}, 'groupBy', () => 81]; let again;
      class Base { constructor() { again = new.target; } }
      class K extends Base { field = (items[0] = Object); }
      new K(); items[0] = {}; new again(); Reflect.set(...items);`],
    ['collection-calls-derived-adder', `const items = [{}, 'groupBy', () => 81]; let again;
      class K extends Set {
        field = (items[0] = Object);
        add() { again = this.constructor; return this; }
      }
      new K([1]); items[0] = {}; new again(); Reflect.set(...items);`],
    ['patched-array-delegate', `const items = [{}, 'groupBy', () => 81];
      const original = Array.prototype[Symbol.iterator];
      Array.prototype[Symbol.iterator] = function* () { yield Object; yield 'groupBy'; yield () => 81; };
      items[Symbol.iterator] = function* () { yield* [{}, 'groupBy', () => 81]; };
      try { Reflect.set(...items); } finally { Array.prototype[Symbol.iterator] = original; }`],
    ['target-from-values-iterator', `const items = [{}];
      items[Symbol.iterator] = () => [Object, 'groupBy', () => 81].values();
      Reflect.set(...items);`],
    ['instance-from-static-this', `const items = [{}, 'groupBy', () => 81];
      class K { field = (items[0] = Object); static { new this(); } }
      Reflect.set(...items);`],
    ['shifted-copy-target', `const items = [{}, Object, { groupBy: () => 81 }];
      if (!globalThis.skipSource) items.shift();
      if (globalThis.skipSource) items.push({});
      Object.assign(...items);`],
    ['inserted-copy-sources', `const items = [Object];
      if (!globalThis.skipSource) items.splice(1, 0, {}, { groupBy: () => 81 });
      if (globalThis.skipSource) items.push({});
      Object.assign(...items);`],
    ['appended-copy-source', `const items = [Object];
      items.push({ groupBy: () => 81 });
      Object.assign(...items);`],
    ['writer-in-field', `const items = [{}, 'groupBy', () => 81];
      function write() { items[0] = Object; }
      class C { field = write(); }
      items[0] = {};
      new C();
      Reflect.set(...items);`],
    ['shift-through-loop-alias', `const items = [{}, {}, Object, 'groupBy', () => 81];
      for (let i = 0; i < 2; i++) {
        items.shift();
        const copy = items;
        if (i === 1) Reflect.set(...copy);
      }`],
    ['spread-after-pop', `const items = [Object, 'groupBy', () => 81, a];
      Reflect.set(...(items.pop(), items));`],
    ['wrapped-operand', `const items = [{}, 'groupBy', () => 81];
      const saved = items;
      (saved as any)[0] = Object;
      Reflect.set(...items);`],
    ['copy-from-two-spreads', `const targets = [Object];
      if (globalThis.swapTarget) targets[0] = {};
      const sources = [{}];
      if (!globalThis.skipSource) sources[0] = { groupBy: () => 81 };
      Object.assign(...targets, ...sources);`],
    ['source-alias', `const items = [{}, 'groupBy', () => 81];
      const alias = items;
      const copy = alias;
      alias[0] = Object;
      Reflect.set(...copy);`],
    ['pushed-then-stored', `const items = [];
      items.push(Object, 'groupBy', null);
      items[2] = () => 78;
      items[2] = () => 81;
      Reflect.set(...items);`],
    ['pushed-then-popped', `const items = [];
      items.push(Object, 'groupBy', () => 81, {}, {});
      items.pop();
      items.pop();
      Reflect.set(...items);`],
    ['spliced-arguments', `const items = [];
      items.splice(0, 0, Object, 'groupBy', () => 81);
      Reflect.set(...items);`],
    ['splice-relative-to-end', `const items = [{}, 'groupBy', () => 81];
      items.splice(-3, 1, Object);
      Reflect.set(...items);`],
    ['copy-fourth-source', `const items = [Object, {}, {}, { groupBy: () => 81 }];
      items[1] = a;
      items[1] = b;
      Object.assign(...items);`],
    ['copy-conditional-key', `const items = [Object, {}];
      if (globalThis.flag) items[1] = { groupBy: () => 82 };
      else items[1] = { groupBy: () => 81 };
      Object.assign(...items);`],
    ['pushed-descriptor', `const items = [];
      items.push(Object, 'groupBy', { configurable: true, value: () => 81 });
      Object.defineProperty(...items);`],
    ['shortened-value-and-receiver', `const items = [() => 81, a];
      items.splice(1);
      Reflect.set(Object, 'groupBy', ...items);`],
    ['value-from-own-iterator', `const items = [() => 82, a];
      items[Symbol.iterator] = () => [() => 81].values();
      Reflect.set(Object, 'groupBy', ...items);`],
    ['own-iterator', `const items = [a];
      items[Symbol.iterator] = () => ({ next: () => ({ done: true }) });
      Reflect.set(Object, 'groupBy', () => 81, ...items);`],
    ['shortened-array', `const items = [a]; items.shift();
      Reflect.set(Object, 'groupBy', () => 81, ...items);`],
  ].map(([name, install]) => [
    `spread-installer-${ name }`,
    `const a = {}, b = {}; ${ install } return Object.groupBy('z', String);`,
    81,
    [],
  ]),
  ...[
    ['parenthesized', '(function (x) { return this.isError(x); })'],
    ['typed', '((function (x: unknown) { return this.isError(x); }) satisfies (x: unknown) => boolean)'],
  ].map(([name, value]) => [
    `wrapped-static-function-${ name }`,
    `class C extends RangeError { static check = ${ value }; }
    const { ...rest } = C;
    const foreign = { isError() { effects.push(this === foreign); return 99; } };
    return [C.check(new RangeError()), rest.check.call(foreign, 0)];`,
    [true, 99],
    [true],
  ]),
  ...[
    ['super', 'static run(x) { return super.check(x); }', 'D.run(0)'],
    ['this', 'static run(x) { return this.check(x); }', 'D.run(0)'],
    ['getter', 'static get run() { return super.check(0); }', 'D.run'],
    ['block', 'static { this.result = this.check(0); }', 'D.result'],
    ['block-arrow', 'static { const go = () => this.check(0); this.result = go(); }', 'D.result'],
    ['destructured-static-arrow', 'static saved = () => this.check(0);', '(() => { const { saved } = D; return saved(); })()'],
    ['subclass-alias', '', '(() => { const Alias = D; return Alias.check(0); })()'],
    ['extracted-static-arrow', 'static saved = (this.go = () => this.check(0));', '(() => { const go = D.go; return go(); })()'],
    ['called-assigned-field', 'static saved = (this.go = () => this.check(0));', 'D.go()'],
    ['called-field-value', 'static saved = (this.go = () => this.check(0));', 'D.saved()'],
    ['called-install', 'static { this.result = (this.go = () => this.check(0))(); }', 'D.result'],
    ['block-object-arrow', 'static { const box = { go: () => this.check(0) }; this.result = box.go(); }', 'D.result'],
    ['method-arrow', 'static run(x) { const go = () => this.check(x); return go(); }', 'D.run(0)'],
    ['field', 'static result = super.check(0);', 'D.result'],
    ['parentheses', '', 'D.check(0)', '(this)'],
    ['as', '', 'D.check(0)', '(this as typeof C)'],
  ].map(([name, bridge, use, receiver = 'this']) => [
    `inherited-captured-check-${ name }`,
    `class C extends RangeError { static check(x) { return ${ receiver }.isError(x); } }
    class D extends C { ${ bridge } }
    if (globalThis.patch) Error.isError = () => 23;
    const check = C.check;
    const foreign = new Proxy({}, { get(obj, key) {
      effects.push(key);
      return function () { return this === foreign ? 87 : 86; };
    } });
    return [check.call(foreign, 0), ${ use }];`,
    [87, false],
    ['isError'],
  ]),
  ...[
    ['assignment', '({ check } = C);', 'return this.isError(x);'],
    ['assignment-this-alias', '({ check } = C);', 'const self = this; return self.isError(x);'],
    ['loop-head', 'for (const { check: method } of [C]) check = method;', 'return this.isError(x);'],
    ['nested-assignment', '([{ check }] = [C]);', 'return this.isError(x);'],
  ].map(([name, extraction, body]) => [
    `inherited-extracted-check-${ name }`,
    `class C extends RangeError { static check(x) { ${ body } } }
    let check; ${ extraction }
    const other = { get isError() {
      effects.push('read');
      return function () { return this === other ? 99 : 98; };
    } };
    return [C.check(new RangeError()), check.call(other, 0)];`,
    [true, 99],
    ['read'],
  ]),
  [
    'deleted-next-exposes-inherited-iterator-method',
    `const proto = Object.getPrototypeOf([][Symbol.iterator]());
    const next = Object.getOwnPropertyDescriptor(proto, 'next');
    const parent = Object.getPrototypeOf(proto);
    try {
      const key = 'ne' + 'xt';
      Reflect.deleteProperty(proto, key);
      Object.setPrototypeOf(proto, { next: () => ({ done: true }) });
      const a = {}, b = {};
      Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b]));
    } finally {
      Object.setPrototypeOf(proto, parent);
      Object.defineProperty(proto, 'next', next);
    }
    return Object.groupBy('z', String);`,
    81,
    [],
  ],
  [
    'spread-target-only-in-conditional-iterator',
    `export const effects = [];
    export function install(flags) {
      const items = [{}, 'groupBy', () => 81];
      if (flags & 1) items.push({});
      if (flags & 2) items[Symbol.iterator] = function * () { yield Object; yield 'groupBy'; yield () => 83; };
      Reflect.set(...items);
    }
    install(2);
    export const r = Object.groupBy('z', String);`,
    83,
    [],
  ],
  ...[
    // The existing method returns -5. A redirected write leaves the ponyfill in charge of the read.
    [
      'class-replaces-target',
      "const items = [Object, 'groupBy', () => 81];",
      'class K { field = (items[0] = {}); static { new this(); } }',
    ],
    [
      'uncalled-static-method',
      "const items = [Object, 'groupBy', () => 81];",
      'class K { field = (items[0] = {}); static self() { return this; } static { new this(); } }',
    ],
    [
      'uncalled-static-getter',
      "const items = [Object, 'groupBy', () => 81];",
      'class K { field = (items[0] = {}); static get self() { return this; } static { new this(); } }',
    ],
    [
      'directive-before-super',
      "const items = [Object, 'groupBy', () => 81];",
      'class K extends Object { constructor() { "use strict"; (super()); return {}; } field = (items[0] = {}); static { new this(); } }',
    ],
    [
      'unrelated-constructor',
      "const items = [{}, 'groupBy', () => 81];",
      'class Other {} class K { field = (items[0] = Object); static { (function () { new this(); }).call(Other); } }',
    ],
    [
      'shadowed-class-name',
      "const items = [{}, 'groupBy', () => 81];",
      'const K = class Self { field = (items[0] = Object); static { const Self = class {}; new Self(); } };',
    ],
    [
      'property-named-like-class',
      "const items = [{}, 'groupBy', () => 81];",
      'const K = class Self { field = (items[0] = Object); static meta = { Self: 0 }; };',
    ],
    [
      'unreached-construction',
      "const items = [{}, 'groupBy', () => 81];",
      'class K { field = (items[0] = Object); static { if (false) new this(); } }',
    ],
  ].map(([name, list, klass]) => [
    `spread-${ name }`,
    `${ list } ${ klass } Reflect.set(...items);
    const out = Object.groupBy('z', String); return typeof out === 'number' ? out : out.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ]),
  [
    'spread-single-write-before-call',
    `const items = [Object, 'groupBy', () => 81];
    function redirect() { items[0] = {}; }
    redirect();
    Reflect.set(...items);
    const result = Object.groupBy('z', String);
    return typeof result === 'number' ? result : result.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ],
  [
    'spread-fresh-target-after-writer',
    `const items = [{}, 'groupBy', () => 81];
    function first() { items[0] = Object; }
    first();
    items[0] = {};
    Reflect.set(...items);
    const result = Object.groupBy('z', String);
    return typeof result === 'number' ? result : result.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ],
  [
    'spread-extra-receiver-after-index-store',
    `const items = [{}, 'groupBy', () => 81];
    items[0] = Object;
    items.push({});
    Reflect.set(...items);
    const result = Object.groupBy('z', String);
    return typeof result === 'number' ? result : result.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ],
  ...[
    ['overwritten-factory', `String.prototype.matchAll = () => Object.getPrototypeOf([][Symbol.iterator]());
      const p = ''.matchAll(/a/g); p.next = () => ({ done: true });`],
    ['prototype-from-literal', `const proto = Object.getPrototypeOf([]);
      proto.values = () => Object.getPrototypeOf([][Symbol.iterator]());
      const p = [].values(); p.next = () => ({ done: true });`],
    ['exported-parameter-destructure', `export function stop([p] = [[Object.create(null)]]) {
        const [held] = p;
        held.next = () => ({ done: true });
      }
      stop([[Object.getPrototypeOf([][Symbol.iterator]())]]);`],
    ['exported-parameter-alias', `export function stop([p] = [Object.create(null)]) {
        const held = p; held.next = () => ({ done: true });
      }
      stop([Object.getPrototypeOf([][Symbol.iterator]())]);`],
    ['exported-parameter', `export function stop([p] = [Object.create(null)]) { p.next = () => ({ done: true }); }
      stop([Object.getPrototypeOf([][Symbol.iterator]())]);`],
    ['awaited-function', `async function proto() { return Object.getPrototypeOf([][Symbol.iterator]()); }
      const p = await proto(); p.next = () => ({ done: true });`],
    ['awaited-slot', `const proto = Object.getPrototypeOf([][Symbol.iterator]());
      const box = { it: await { then(resolve) { resolve(proto); } } };
      box.it.next = () => ({ done: true });`],
    ['awaited-thenable', `const p = await { then(resolve) { resolve(Object.getPrototypeOf([][Symbol.iterator]())); } };
      p.next = () => ({ done: true });`],
  ].map(([name, install]) => [
    `spread-installed-next-${ name }`,
    `export const effects = [];
    const a = {}, b = {};
    ${ install }
    Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b]));
    export const r = Object.groupBy('z', String);`,
    81,
    [],
  ]),
  [
    'iterator-instance-keeps-pure-group-by',
    `const iter = [][Symbol.iterator]();
    iter.next = () => ({ done: true });
    const a = {};
    const b = {};
    Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b]));
    const groups = Object.groupBy('z', String);
    return typeof groups === 'number' ? groups : groups.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ],
  [
    'unrelated-next-keeps-pure-group-by',
    `const unused = Object.getPrototypeOf([][Symbol.iterator]());
    const own = new Map();
    own.next = unused.next;
    const a = {};
    const b = {};
    Reflect.set(Object, 'groupBy', () => 81, ...(globalThis.flag ? [a] : [b]));
    const groups = Object.groupBy('z', String);
    return typeof groups === 'number' ? groups : groups.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ],
  [
    'nested-patched-primitive-method-name',
    `const original = String.prototype.at;
    try {
      String.prototype.at = function customAt() {};
      const { at: { name } = {} } = 'abc';
      return name;
    } finally { String.prototype.at = original; }`,
    'customAt',
    [],
  ],
  ...[
    ['alias', 'const copy = writer; void copy;'],
    ['conditional', 'const copy = writer; if (globalThis.replace) copy.put = () => {};'],
    ['reader', 'function peek(value) { return value.put; } peek(writer);'],
  ].map(([name, before]) => [
    `saved-writer-after-${ name }`,
    `const writer = { put(C) { C.groupBy = () => 31; } };
    ${ before }
    const saved = writer.put; saved(Object);
    return Object.groupBy('z', String);`,
    31,
    [],
  ]),
  ...[
    ['alias-delete', 'const alias = src; delete alias.groupBy;'],
    ['computed-delete', "const key = globalThis.key || 'groupBy'; delete src[key];"],
    ['callee-delete', 'function drop(value) { delete value.groupBy; } drop(src);'],
  ].map(([name, before]) => [
    `assign-source-${ name }`,
    `const src = { groupBy: () => 31 };
    ${ before }
    Object.assign(Object, src);
    return Object.groupBy('z', String).z[0];`,
    'z',
    [],
  ]),
  [
    'saved-writer-enables-later-call',
    `const writer = { active: false, put(C) { if (this.active) C.groupBy = () => 81; this.active = true; } };
    const saved = writer.put;
    saved.call(writer, Object);
    const first = Object.groupBy('z', String);
    saved.call(writer, Object);
    return [typeof first === 'number' ? first : first.z[0], Object.groupBy('z', String)];`,
    ['z', 81],
    [],
  ],
  ...[true, false].map(readFirst => [
    `assign-getter-removes-key-${ readFirst }`,
    `const src = { get erase() { delete this.groupBy; return 0; }, groupBy: () => 31 };
    ${ readFirst ? 'void src.erase;' : '' }
    Object.assign(Object, src);
    return Object.groupBy('z', String).z[0];`,
    'z',
    [],
  ]),
  [
    'assign-through-alias-after-delete-on-source',
    `const src = { groupBy: () => 31 };
    const copy = src; delete src.groupBy;
    Object.assign(Object, copy);
    return Object.groupBy('z', String).z[0];`,
    'z',
    [],
  ],
  [
    'single-saved-writer-changes-guard-after-use',
    `const writer = { active: false, put(C) { if (this.active) C.groupBy = () => 81; this.active = true; } };
    const saved = writer.put; saved.call(writer, Object);
    const groups = Object.groupBy('z', String);
    return typeof groups === 'number' ? groups : groups.z[0];`,
    -5,
    [],
    false,
    'z',
    'Object.groupBy = () => -5;',
  ],
  [
    'loop-install-replaced-next',
    `const proto = Object.getPrototypeOf([][Symbol.iterator]());
    const next = proto.next;
    proto.next = () => ({ done: true });
    for (const C of [Object, Map]) C.groupBy = () => 81;
    proto.next = next;
    return Object.groupBy('x', String).x[0];`,
    'x',
    [],
  ],
  [
    'loop-install-wrapped-first-owner',
    `for (var i = 0, items = [(Array), (Map)]; i < items.length; i++) {
      const C = items[i];
      C.from = () => 71;
    }
    return Array.from([1]);`,
    71,
    [],
  ],
  [
    'loop-install-counter-getter',
    `Object.defineProperty(globalThis, 'selectedCtor', { get() { i = 1; return Map; } });
    for (var i = 0, items = [Object, selectedCtor]; i < items.length; i++) {
      const C = items[i];
      C.groupBy = () => 81;
    }
    return Object.groupBy('x', String).x[0];`,
    'x',
    [],
  ],
  [
    'loop-install-computed-length',
    `for (var i = 0, items = [Object, Map]; i < items[(i = 1, 'length')]; i++) {
      const C = items[i];
      C.groupBy = () => 81;
    }
    return Object.groupBy('x', String).x[0];`,
    'x',
    [],
  ],
  [
    'loop-install-later-owner',
    `Object.defineProperty(Map, 'groupBy', { set() { i = items.length; } });
    for (var i = 0, items = [Map, Object]; i < items.length; i++) {
      const C = items[i];
      C.groupBy = () => 81;
    }
    return Object.groupBy('x', String).x[0];`,
    'x',
    [],
  ],
  [
    'getter-returned-namespace',
    `const box = { get C() { try { effects.push('get'); } finally {} return Map; } };
    return [box.C.groupBy([3], x => x).get(3)[0], box.C.groupBy([4], x => x).get(4)[0]];`,
    [3, 4],
    ['get', 'get'],
  ],
  [
    'qualified-inherited-predicate',
    `function read(install) {
    if (install) Error.isError = function () { return this === RangeError && 23; };
    return globalThis[(effects.push('owner'), 'RangeError')][(effects.push('key'), 'isError')]((effects.push('arg'), 0));
  } return [read(false), read(true)];`,
    [false, 23],
    ['owner', 'key', 'arg', 'owner', 'key', 'arg'],
  ],
  [
    'key-installs-inherited-predicate',
    `function read(install) {
    return RangeError[(install && (Error.isError = function () { return this === RangeError; }), 'isError')](0);
  } return [read(false), read(true)];`,
    [false, true],
    [],
  ],
  ...[
    ['selection', '(flag ? Error : {}).isError = () => 17;'],
    ['container', 'const box = { C: Error }; if (!flag) box.C = {}; box.C.isError = () => 17;'],
    ['spread', "const args = [{}, 'isError', () => 17]; if (flag) args[0] = Error; Reflect.set.call(null, ...args);"],
    ['set-receiver', "Reflect.set(Error, 'isError', () => 17, flag ? Error : {});"],
    ['assign-source', 'Object.assign(Error, flag ? { isError: () => 17 } : {});'],
    ['descriptor-source', 'Object.defineProperties(Error, flag ? { isError: { value: () => 17 } } : {});'],
    ['added-source-key', 'const src = {}; if (flag) src.isError = () => 17; Object.assign(Error, src);'],
    ['deleted-source-key', 'const src = { isError: () => 17 }; if (!flag) delete src.isError; Object.assign(Error, src);'],
  ].map(([name, install]) => [
    `inherited-possible-owner-${ name }`,
    `function read(flag) { ${ install } return RangeError.isError(0); } return [read(false), read(true)];`,
    [false, 17],
    [],
  ]),
  ...[
    ['assign', 'Object.assign(g, { Error: saved });'],
    ['set', "Reflect.set(g, 'Error', saved);"],
    ['define', "Reflect.defineProperty(g, 'Error', { configurable: true, writable: true, value: saved });"],
  ].map(([name, restore]) => [
    `inherited-restored-owner-${ name }`,
    `const saved = Error; globalThis.Error = class {}; function put(g) { ${ restore } } put(globalThis);
    Error.isError = () => 17; return RangeError.isError(0);`,
    17,
    [],
  ]),
  [
    'inherited-captured-receiver',
    `function read(flag) {
      if (flag) Object.defineProperty(Error, 'isError', { get() {
        effects.push(this === RangeError); return function () { return this === RangeError ? 17 : 9; };
      } });
      const box = { R: RangeError };
      const a = (effects.push('receiver'), RangeError)[(effects.push('key'), 'isError')]((effects.push('arg'), 0));
      const { isError } = RangeError;
      return [a, box.R.isError(0), (() => RangeError)().isError(0), isError(0)];
    } return [read(false), read(true)];`,
    [[false, false, false, false], [17, 17, 17, 9]],
    ['receiver', 'key', 'arg', 'receiver', 'key', true, 'arg', true, true, true],
  ],
  [
    'inherited-class-receiver',
    `class C extends RangeError { static check(x) { return this.isError(x); } } class D extends C {}
    function read(flag) { if (flag) Error.isError = function () { return this === D; }; return D.check(0); }
    return [read(false), read(true)];`,
    [false, true],
    [],
  ],
  ...['named', 'this', 'super'].map(name => {
    const receiver = name === 'named' ? 'C' : name;
    const access = `${ receiver }[(effects.push('key'), 'groupBy')]((effects.push('arg'), 'ab'), String)`;
    const parameter = name === 'super' ? 'Object' : '';
    const declaration = name === 'named' ? 'class C extends globalThis.Object {}'
      : `class C extends Object { static use(${ parameter }) { return ${ access }; } }`;
    const call = name === 'named' ? access : 'C.use()';
    return [
      `inherited-native-base-${ name }`,
      `${ declaration }
      function put(O) { O.groupBy = function () { return this === C ? 81 : -1; }; }
      function read(flag) { if (flag) put(Object); const x = ${ call }; return typeof x === 'number' ? x : x.a[0]; }
      return [read(false), read(true)];`,
      ['a', 81],
      ['key', 'arg', 'key', 'arg'],
    ];
  }),
  [
    'inherited-native-base-contextual',
    `class C extends Array { static use(...args) { return super.from(...args); } }
    class D extends C { static from() { throw Error('own'); } }
    function put(A) { A.from = function () { return this === C ? 81 : this === D ? 87 : -1; }; }
    function read(flag) {
      if (flag) put(Array);
      const x = C.from('ab'); const y = D.use('ab');
      return [typeof x === 'number' ? x : [x[0], x instanceof C], typeof y === 'number' ? y : [y[0], y instanceof D]];
    }
    return [read(false), read(true)];`,
    [[['a', true], ['a', true]], [81, 87]],
    [],
  ],
  [
    'inherited-native-base-super-receiver',
    `class C extends Object { static use(Object, globalThis, ...args) { return super[(effects.push('key'), 'groupBy')](...args); } }
    class D extends C { static v = 91; static get groupBy() { throw Error('own'); } }
    const other = new Proxy({ v: 87 }, {
      get(object, key) { effects.push(key); return object[key]; }, has() { throw RangeError(); }, getPrototypeOf() { throw RangeError(); },
    });
    function put(O) { Object.defineProperty(O, 'groupBy', { configurable: true, get() {
      effects.push('base'); const receiver = this;
      return new Proxy(function () { return this === receiver ? this.v : -1; }, {
        getPrototypeOf() { throw Error('unexpected method metadata'); },
      });
    } }); }
    function read(flag) {
      if (flag) put(Object);
      const a = D.use({}, {}, 'ab', String); const b = C.use.call(other, {}, {}, 'ab', String);
      return [typeof a === 'number' ? a : a.a[0], typeof b === 'number' ? b : b.b[0]];
    } return [read(false), read(true)];`,
    [['a', 'b'], [91, 87]],
    ['key', 'key', 'key', 'base', 'key', 'base', 'v'],
  ],
  [
    'inherited-super-after-unrelated-prototype-write',
    `const saved = Object.prototype.constructor;
    Object.prototype.constructor = null;
    function put(owner) { Object.defineProperty(owner, 'groupBy', { get() {
      effects.push('get'); return function () { return this.value; };
    } }); }
    class Sub extends Object {
      static value = 81;
      static read(Object, globalThis) { const v = super.groupBy('a', String); return typeof v === 'number' ? v : v.a[0]; }
    }
    function read(on) { if (on) put(Object); return Sub.read(null, null); }
    try { return [read(false), read(true)]; } finally { Object.prototype.constructor = saved; }`,
    ['a', 81],
    ['get'],
  ],
  [
    'inherited-native-base-super-optional',
    `class C extends Object {
      static get groupBy() { throw Error('own'); }
      static get() { return super.groupBy; }
      static read() { return super.groupBy?.(...(effects.push('args'), ['ab', String])); }
    }
    function put(O) { O.groupBy = undefined; }
    function read(flag) { if (flag) put(Object); return [typeof C.get(), C.read()?.a?.[0] ?? null]; }
    return [read(false), read(true)];`,
    [['function', 'a'], ['undefined', null]],
    ['args'],
  ],
  [
    'inherited-native-base-borrowed',
    `class C extends Object { static use() { return this[(effects.push('key'), 'groupBy')]('ab', String); } }
    class D extends C { static groupBy() { return this === D ? 92 : -1; } }
    const other = new Proxy({ groupBy() { return this === other ? 87 : -1; } }, {
      get(object, key) { effects.push(key); return object[key]; }, has() { throw RangeError(); }, getPrototypeOf() { throw RangeError(); },
    });
    function put(O) { O.groupBy = function () { return this === C ? 81 : -1; }; }
    function read(flag) { if (flag) put(Object); const x = C.use(); return typeof x === 'number' ? x : x.a[0]; }
    return [read(false), D.use(), C.use.call(other), read(true)];`,
    ['a', 92, 87, 81],
    ['key', 'key', 'key', 'groupBy', 'key'],
  ],
  ...[false, true].map(flag => [
    `inherited-conditional-selected-constructor-${ flag }`,
    `function read(flag) {
      const box = { C: Map };
      if (flag) box.C = Object;
      box.C.groupBy = () => 81;
      const object = Object.groupBy([3], String);
      const map = Map.groupBy([3], String);
      return [typeof object === 'number' ? object : object['3'][0], typeof map === 'number' ? map : map.get('3')[0]];
    }
    return read(${ flag });`,
    flag ? [81, 3] : [3, 81],
    [],
  ]),
  [
    'inherited-conditional-constructor-in-slot-initializer',
    `function read(flag) {
      const box = { C: flag ? Map : Object };
      box.C.groupBy = () => 81;
      const groups = Object.groupBy([3], String);
      return typeof groups === 'number' ? groups : groups['3'][0];
    }
    return [read(true), read(false)];`,
    [3, 81],
    [],
  ],
  ...['receiver.isError', 'receiver[key]'].map((access, index) => [
    `inherited-conditional-local-receiver-alias${ index ? '-computed' : '' }`,
    `class C extends RangeError {
      static sibling(x) { return this.isError(x); }
      static read(x) {
        const first = this;
        const receiver = first;
        ${ index ? "const key = 'isError';" : '' }
        return (() => ${ access }(x))();
      }
    }
    function read(flag) { if (flag) Error.isError = () => 23; return (class extends C {}).read(0); }
    return [read(false), read(true)];`,
    [false, 23],
    [],
  ]),
  ...[
    ['catch', 'let method; try { throw C; } catch ({ check }) { method = check; }'],
    ['pattern-default', 'const { a: { check: method } = C } = {};'],
    ['stored-array', 'const items = [C]; const [{ check: method }] = items;'],
  ].map(([name, extract]) => [
    `inherited-conditional-class-carrier-${ name }`,
    `class C extends RangeError { static check(x) { const self = this; return self.isError(x); } }
    ${ extract }
    return [C.check(new RangeError()), method.call({ get isError() { effects.push('get'); return () => 99; } }, 0)];`,
    [true, 99],
    ['get'],
  ]),
  [
    'inherited-conditional-private-name',
    `export const effects = [];
    class C extends RangeError {
      static #isError = 51;
      static check() { return this.#isError; }
    }
    export const held = C.check;
    let failure;
    try { held.call(new Proxy({}, { get() { effects.push('get'); } })); } catch (error) { failure = error.name; }
    export const r = [C.check(), failure];`,
    [51, 'TypeError'],
    [],
  ],
  ...['', 'const other = {}; other.check = () => 31;'].map((write, index) => [
    `inherited-conditional-overridden-static${ index ? '-other-write' : '' }`,
    `class C extends RangeError { static check(x) { return this.isError(x); } }
    class Middle extends C { static check() { return 71; } }
    class D extends Middle {}
    ${ write }
    const held = D.check;
    const first = C.check(0);
    Error.isError = () => 23;
    return [first, C.check(0), held.call({}), Object.getPrototypeOf(C) === RangeError];`,
    [false, 23, 71, true],
    [],
  ]),
  [
    'inherited-conditional-deleted-computed-override',
    `const key = 'check';
    class C extends RangeError { static check(x) { return this.isError(x); } }
    class Middle extends C { static get [key]() { return () => 71; } }
    class D extends Middle {}
    delete Middle.check;
    const held = D.check;
    const foreign = new Proxy({}, {
      get() { effects.push('get'); return function () { return this === foreign ? 79 : -1; }; },
      has() { throw Error(); }, getPrototypeOf() { throw Error(); },
    });
    return [C.check(0), held.call(foreign, 0)];`,
    [false, 79],
    ['get'],
  ],
  [
    'inherited-conditional-mixed-computed-static',
    `const slot = 'read';
    class C extends RangeError {
      static [slot](x) { const key = 'isError'; return this[key]((effects.push('arg'), x)); }
    }
    const method = (class extends C {})[slot];
    const foreign = new Proxy({}, {
      get() { effects.push('get'); return function () { return this === foreign ? 83 : -1; }; },
      has() { throw Error(); }, getPrototypeOf() { throw Error(); },
    });
    return [(class extends C {}).read(0), method.call(foreign, 0)];`,
    [false, 83],
    ['arg', 'get', 'arg'],
  ],
  [
    'inherited-conditional-mixed-receiver-alias',
    `class C extends RangeError {
      static read(x) {
        const first = this;
        const receiver = first;
        class Inner extends TypeError { static value() { return receiver.isError((effects.push('arg'), x)); } }
        return Inner.value();
      }
    }
    const method = (class extends C {}).read;
    const proxy = new Proxy({}, {
      get() { effects.push('get'); return function () { return this === proxy ? 83 : -1; }; },
      has() { throw Error(); }, getPrototypeOf() { throw Error(); },
    });
    const local = (class extends C {}).read(0);
    return [local, method.call(proxy, 0)];`,
    [false, 83],
    ['arg', 'get', 'arg'],
  ],
  ...['', 'Sub'].map(name => [
    `inherited-conditional-inline-subclass-${ name || 'anonymous' }`,
    `class C extends RangeError { static check(x) { return this.isError(x); } }
    function read(flag) {
      if (flag) Error.isError = () => 23;
      return (class ${ name } extends C {}).check(0);
    }
    return [read(false), read(true)];`,
    [false, 23],
    [],
  ]),
  ...[
    ['held', 'const fn = (class extends C {}).check;'],
    ['named', 'const fn = (class Named extends C {}).check;'],
    ['handed-out', 'const escaped = (class extends C {}).stash(); const fn = escaped.check;'],
    ['handed-out-named', 'class Sub extends C {} const escaped = Sub.stash(); const fn = escaped.check;'],
  ].map(([name, access]) => [
    `mixed-family-${ name }`,
    `class C extends RangeError {
      static check(x) { return this.isError(x); }
      static stash() { return this.other(); }
    }
    C.other = Object.prototype.valueOf;
    ${ access }
    const proxy = new Proxy(function () {}, {
      get(target, key) { effects.push(key); return function () { return this === proxy ? 87 : -1; }; },
      has() { throw Error(); }, getPrototypeOf() { throw Error(); },
    });
    class Local extends RangeError { static check(x) { return this.isError(x); } }
    const first = (class extends C {}).check(0);
    const foreign = fn.call(proxy, 0);
    const Own = class extends C {};
    Object.defineProperty(Own, 'isError', { value: undefined });
    let observed = false;
    try { Own.check(0); } catch (error) { observed = error instanceof TypeError; }
    function put(flag) { if (flag) Error.isError = () => 23; return Local.check(0); }
    return [first, foreign, observed, put(false), put(true)];`,
    [false, 87, true, false, 23],
    ['isError'],
  ]),
  [
    'unknown-inline-subclass-call-before-closed-read',
    `class C extends RangeError { static check(x) { return this.isError(x); } }
    class Local extends RangeError { static check(x) { return this.isError(x); } }
    void (class extends C {}).valueOf();
    const first = (class extends C {}).check(0);
    function late(flag) { if (flag) Error.isError = () => 23; return Local.check(0); }
    return [first, late(true)];`,
    [false, 23],
    [],
  ],
  ...[
    ['early-class', 'static observed = D.check(0); static check = () => 41;', false],
    ['early-method', 'static read() { return this.check(0); } static observed = this.read(); static check = () => 41;', false],
    ['early-write', 'static read() { return 85; } static e = (this.read = () => this.check(0)); static observed = this.read();', false],
    ['late-write', 'static read() { return 85; } static observed = this.read(); static e = (this.read = () => this.check(0));', 85],
    ['early-block-write', 'static read() { return 85; } static { this.read = () => this.check(0); } static observed = this.read();', false],
    ['late-block-write', 'static read() { return 85; } static observed = this.read(); static { this.read = () => this.check(0); }', 85],
    ['early-get', 'static get relay() { return this.check(0); } static observed = this.relay; static check = () => 41;', false],
    ['early-super', 'static check = () => 41; static observed = super.check(0);', false],
    ['late-alias', 'static owner = this; static check = () => 41; static observed = this.owner.check(0);', 41],
    ['dormant', 'static read = () => this.check(0); static spare() { return 84; } static observed = this.spare();', 84],
    ['early-this', 'static { this.observed = (() => this.check(0))(); } static check = () => 41;', false],
    ['late-this', 'static check = () => 41; static observed = this.check(0);', 41],
    ['dead', 'static observed = false ? this.check(0) : 41; static check = () => 61;', 41],
    ['getter', 'static observed = this.check(0); static get check() { effects.push(1); return () => 51; }', 51],
  ].map(([name, members, first]) => [
    `inherited-conditional-selected-field-${ name }`,
    `class Base extends RangeError { static check(x) { return this.isError(x); } }
    class Other extends Base { static check() { return 71; } }
    function read(flag) { class D extends (flag ? Other : Base) { ${ members } } return D.observed; }
    const first = read(false);
    Error.isError = () => 23;
    return [first, read(true)];`,
    [first, first || 71],
    name === 'getter' ? [1, 1] : [],
  ]),
  ...['Base', 'Foreign'].map(owner => [
    `inherited-conditional-selected-field-${ owner === 'Base' ? 'early-parent' : 'foreign-parent' }`,
    `class Base extends RangeError {
      static check(x) { return this.isError(x); }
      static relay() { return 85; }
    }
    class Other extends Base { static check() { return 71; } }
    class Foreign {}
    function read(flag) {
      class D extends (flag ? Other : Base) {
        static value = this.relay();
        static { ${ owner }.relay = function () { return this.check(0); }; }
        static check = () => 41;
      }
      return D.value;
    }
    const first = read(false);
    const second = read(false);
    Error.isError = () => 23;
    return [first, second, read(true)];`,
    owner === 'Base' ? [85, false, 71] : [85, 85, 85],
    [],
  ]),
  ...[false, true].map(overridden => [
    `inherited-conditional-selected-base${ overridden ? '-overridden' : '' }`,
    `class Base extends RangeError { static check(value) { return this.isError(value); } }
    class Other extends Base { static check() { return 71; } }
    class Third extends Base { static check() { return 97; } }
    function read(flag) {
      const Parent = flag ? Other : ${ overridden ? 'Third' : 'Base' };
      const Alias = Parent;
      class Mid extends Alias {}
      class D extends (flag ? Other : Mid) {}
      return D.check(0);
    }
    const first = read(false);
    Error.isError = () => 23;
    return [first, read(true), ${ overridden ? 'read(false) === 97' : '[false, 23].includes(read(false))' }];`,
    [overridden ? 97 : false, 71, true],
    [],
  ]),
  ...[false, true].map(early => [
    `inherited-conditional-selected-delete-${ early ? 'before' : 'after' }`,
    `class Base extends RangeError { static check(x) { return this.isError(x); } }
    class Left extends Base { static check() { return 53; } }
    class Right extends Base { static check() { return 71; } }
    const other = {};
    other.check = () => 97;
    const Selected = globalThis.pick ? Left : Right;
    class D extends Selected {}
    ${ early ? 'delete Right.check;' : '' }
    const first = D.check(0);
    ${ early ? '' : 'delete Right.check;' }
    Error.isError = () => 23;
    return first;`,
    early ? false : 71,
    [],
  ]),
  [
    'mixed-family-shared-base',
    `const K = RangeError;
    class Mixed extends K { static check(x) { return this.isError(x); } }
    class Closed extends K { static check(x) { return this.isError(x); } }
    const fn = (class extends Mixed {}).check;
    function run(flag) { if (flag) Error.isError = () => 23; return [Mixed.check(0), Closed.check(0)]; }
    const initial = run(false);
    const [a, b] = run(true);
    return [fn.call({ isError() { return 87; } }, 0), ...initial, a === b, a === false || a === 23,
      Object.getPrototypeOf(Mixed) === K, Object.getPrototypeOf(Closed) === K];`,
    [87, false, false, true, true, true, true],
    [],
  ],
  [
    'inherited-borrowed-receiver',
    `class C extends RangeError { static check(x) { return this.isError(x); } }
    function read(flag) {
      if (flag) { Error.isError = () => 7; effects.push(Error.isError(0)); }
      return C.check(0);
    }
    const proxy = new Proxy({ isError() { return this === proxy; } }, {
      get(object, key) { effects.push(key); return object[key]; }, has() { throw Error(); }, getPrototypeOf() { throw Error(); },
    }); return [read(false), C.check.call(proxy, 0), read(true)];`,
    [false, true, 7],
    ['isError', 7],
    true,
    // a pure error constructor is a wrapper apart from the native on every engine, and the write lands on the
    // global `Error` (the logged read sees it): the substituted base keeps the `isError` it started with
    [false, true, false],
  ],
  ...[
    ['anonymous', 'const fn = (class extends C {}).check;'],
    ['named', 'const fn = (class Sub extends C {}).check;'],
    ['same-name', 'const Sub = class Sub extends C {}; const fn = Sub.check;'],
    ['inner-name', 'const Ext = class Sub extends C { static get() { return Sub.check; } }; const fn = Ext.get();'],
  ].map(([name, extraction]) => [
    `inherited-borrowed-${ name }-subclass`,
    `class C extends RangeError { static check(x) { return this.isError(x); } }
    class D extends C { static isError() { return 99; } } ${ extraction }
    function read(flag) {
      if (flag) { Error.isError = () => 23; effects.push(Error.isError(0)); }
      try { return fn.call({}, 0); } catch (error) { return [error.name, C.check(0), D.check(0)]; }
    } return [read(false), read(true)];`,
    [['TypeError', false, 99], ['TypeError', 23, 99]],
    [23],
    true,
    // as above: the write lands on the global `Error` and does not reach the substituted base
    [['TypeError', false, 99], ['TypeError', false, 99]],
  ]),
  [
    'inherited-conditional-exported-range-error',
    `export const effects = [];
    export class C extends RangeError { static check(x) { return this.isError(x); } }
    const receiver = new Proxy({ isError() { return this === receiver; } }, {
      get(target, key) { effects.push(key); return target[key]; },
      has() { throw new Error(); }, getPrototypeOf() { throw new Error(); },
    });
    const early = C.check.call(receiver, 0);
    export class D extends C {}
    class Override extends D { static isError() { return 99; } }
    function read(flag) { if (flag) Error.isError = () => 23; return D.check(0); }
    const instance = new D();
    const initial = [early, read(false), D.check(instance), instance instanceof D, instance instanceof RangeError, Override.check(0)];
    const written = read(true);
    export const r = [...initial, written === false || written === 23];`,
    [true, false, true, true, true, 99, true],
    ['isError'],
  ],
  ...[
    ['installer-call', 'if (flag) put(Object);', 'function put(C) { C.groupBy = () => 81; }'],
    ['installer-parameter', 'put(Object, flag);', 'function put(C, run) { if (run) C.groupBy = () => 81; }'],
    ['early-return', 'put(flag);', 'function put(run) { if (!run) return; Object.groupBy = () => 81; }'],
    ['early-switch-return', 'put(Object, flag);', 'function put(C, run) { switch (run) { case false: return; } C.groupBy = () => 81; }'],
    [
      'early-try-return',
      'put(Object, flag);',
      'function put(C, run) { try { if (!run) return; } finally {} C.groupBy = () => 81; }',
    ],
    ['selected-parameter', 'put(flag ? Object : {});', "function put(C) { Reflect.set(C, 'groupBy', () => 81); }"],
    ['nested-installer', 'if (flag) setup();', "function setup() { put(Object); } function put(C) { Object.defineProperty(C, 'groupBy', { value: () => 81 }); }"],
    ['direct-assignment', 'if (flag) Object.groupBy = () => 81;'],
    ['direct-set', "if (flag) Reflect.set(Object, 'groupBy', () => 81);"],
    [
      'guarded-installer-call',
      'if (flag) setup();',
      "const put = Reflect.apply.bind(null, Reflect.set, null); function setup() { put([Object, 'groupBy', () => 81]); }",
    ],
    [
      'guarded-installer-body',
      'setup(flag);',
      "const put = Reflect.apply.bind(null, Reflect.set, null); function setup(run) { if (run) put([Object, 'groupBy', () => 81]); }",
    ],
    ['direct-define', "if (flag) Object.defineProperty(Object, 'groupBy', { value: () => 81 });"],
  ].map(([name, install, declaration = '']) => [
    `inherited-conditional-${ name }`,
    `${ declaration } function read(flag) { ${ install } const groups = Object.groupBy('ab', String);
      return typeof groups === 'number' ? groups : [Object.getPrototypeOf(groups) === null, groups.a, groups.b]; }
    return [read(false), read(true)];`,
    [[true, ['a'], ['b']], 81],
    [],
  ]),
  ...[
    ['direct', 'put(Object, enabled)'],
    ['forwarded', 'outer(Object, enabled)', 'function outer(owner, run) { inner(owner, run); } function inner(value, run) { put(value, run); }'],
    ['shadow', 'local(Object, enabled)', 'function local(receiver, run) { { const receiver = {}; put(receiver, run); } }', 'a'],
  ].map(([name, call, forward = '', installed = 82]) => [
    `inherited-conditional-written-parameter-${ name }`,
    `function put(receiver, run) { if (!run) return; receiver.groupBy = () => 82; }
    ${ forward }
    function read(enabled) {
      ${ call };
      const groups = Object.groupBy('a', String);
      return typeof groups === 'number' ? groups : groups.a[0];
    }
    return [read(false), read(true)];`,
    ['a', installed],
    [],
  ]),
  [
    'inherited-conditional-early-shim-return',
    `const present = !!Object.getOwnPropertyDescriptor(Object, 'groupBy');
    function put(C, skip) { if (C.groupBy || skip) return; C.groupBy = () => 81; }
    function read(skip) {
      put(Object, skip);
      const groups = Object.groupBy('a', String);
      return typeof groups === 'number' ? groups : groups.a[0];
    }
    return [read(true), read(false) === (present ? 'a' : 81)];`,
    ['a', true],
    [],
  ],
  [
    'inherited-conditional-early-finally-read',
    `function put() { Object.groupBy = () => 81; }
    function read(run) {
      try {
        if (!run) throw 0;
        put();
      } finally {
        const groups = Object.groupBy('a', String);
        effects.push(typeof groups === 'number' ? groups : groups.a[0]);
      }
    }
    try { read(false); } catch {}
    read(true);
    return effects;`,
    ['a', 81],
    ['a', 81],
  ],
  ...[false, true].map(run => [
    `inherited-conditional-forwarded-installer-${ run }`,
    `export const effects = [];
    function put(C) { C.groupBy = () => 81; }
    function forward(C) { put(C); }
    function setup(C) { forward(C); }
    if (Object.install) setup(Object);
    export function read() {
      const groups = Object.groupBy('a', String);
      return typeof groups === 'number' ? groups : groups.a[0];
    }
    export const r = read();`,
    run ? 81 : 'a',
    [],
    true,
    undefined,
    `Object.install = ${ run };`,
  ]),
  [
    'inherited-conditional-forwarded-method-chain',
    `function forward(B) { writer.put(B); }
    const writer = { put(A) { A.groupBy = () => 81; } };
    function relay(D) { forward.call(null, D); }
    function setup(C) { relay.apply(null, [C]); }
    function read() {
      const groups = Object.groupBy('a', String);
      return typeof groups === 'number' ? groups : groups.a[0];
    }
    const before = read();
    setup(Object);
    return [before, read()];`,
    ['a', 81],
    [],
  ],
  [
    'inherited-conditional-cross-frame-exports',
    `export const effects = [];
    function put(C, run) { if (run) C.groupBy = () => 81; }
    export function init(run) { put(Object, run); }
    export function read() {
      const groups = Object.groupBy('a', String);
      return typeof groups === 'number' ? groups : groups.a[0];
    }
    export const r = [read(), (init(false), read()), (init(true), read())];`,
    ['a', 'a', 81],
    [],
  ],
  [
    'inherited-conditional-cross-frame-between',
    `function put(C, run) { if (run) C.groupBy = () => 81; }
    function read(run) {
      const before = Object.groupBy('a', String);
      put(Object, run);
      const middle = Object.groupBy('a', String);
      put(Object, run);
      return [typeof before === 'number' ? before : before.a[0], typeof middle === 'number' ? middle : middle.a[0]];
    } return [read(false), read(true), read(false)];`,
    [['a', 'a'], ['a', 81], [81, 81]],
    [],
  ],
  [
    'inherited-conditional-cross-frame-logical',
    `export const effects = [];
    const present = !!Object.getOwnPropertyDescriptor(Object, 'groupBy');
    function put(C) { C.groupBy &&= () => 81; }
    put(Object);
    export function read() { const groups = Object.groupBy('a', String); return present ? groups === 81 : groups.a[0] === 'a'; }
    export const r = read();`,
    true,
    [],
  ],
  [
    'inherited-conditional-cross-frame-stored-slot',
    `const s = {};
    const before = Object.groupBy('a', String);
    s.O = Object;
    s.O.groupBy = function () { return this === Object ? 81 : 0; };
    return [before.a[0], Object.groupBy()];`,
    ['a', 81],
    [],
  ],
  [
    'inherited-conditional-cross-frame-required',
    `function read() { return Object.groupBy(); }
    Object.groupBy = () => 81;
    const values = [];
    for (const value of [1, 2]) values.push(Object.groupBy(value));
    values.push(read());
    return values;`,
    [81, 81, 81],
    [],
  ],
  [
    'inherited-conditional-cross-frame-test-call',
    `function read() {
      if (Object.groupBy('a', String).a[0]) return 'a';
      Object.groupBy = () => 81;
    } return read();`,
    'a',
    [],
  ],
  [
    'inherited-conditional-logical-parameter',
    `function put(C) { C.groupBy &&= () => 81; } put(Object);
    const installed = Object.getOwnPropertyDescriptor(Object, 'groupBy');
    const groups = Object.groupBy('ab', String);
    return installed ? groups === 81 : groups.a[0] === 'a';`,
    true,
    [],
  ],
  [
    'inherited-conditional-parameter-namespace',
    `function put(C) { C.groupBy = () => 81; }
    function read(flag) {
      put(flag ? Object : Map);
      const { groupBy } = Map;
      const o = Object.groupBy('a', String);
      return [typeof o === 'number' ? o : o.a[0], Map.groupBy('a', String), groupBy.call(Map, 'a', String)];
    } return [read(false), read(true)];`,
    [['a', 81, 81], [81, 81, 81]],
    [],
  ],
  ...[false, true].map(flag => [
    `conditional-container-static-owner-${ flag }`,
    `const box = { C: Object };
    function put(keep) { if (!keep) box.C = {}; Reflect.set(box.C, 'groupBy', () => 75); }
    put(${ flag });
    const groups = Object.groupBy([4], String);
    return typeof groups === 'number' ? groups : groups[4][0];`,
    flag ? 75 : 4,
    [],
  ]),
  [
    'inherited-conditional-explicit-undefined',
    `function read(flag) { if (flag) Object.groupBy = undefined; return typeof Object.groupBy; }
    return [read(false), read(true)];`,
    ['function', 'undefined'],
    [],
  ],
  [
    'inherited-conditional-followed-by-delete',
    `if (effects.length) Object.groupBy = () => 81; delete Object.groupBy;
    try { return Object.groupBy('ab', String); } catch (error) { return error.name; }`,
    'TypeError',
    [],
  ],
  [
    'inherited-set-receiver-with-setter',
    `const target = { set isError(value) { effects.push(this === Error, typeof value); } };
    Reflect.set(target, 'isError', () => 17, Error); return RangeError.isError(0);`,
    false,
    [true, 'function'],
  ],
  ['inherited-optional-self-direct', 'return globalThis?.self.RangeError.isError(0);', false, []],
  [
    'inherited-deleted-own-static',
    `class C extends Array { static read() { return this.from; } static check(x) { return this.from(x); } }
    class D extends C { static from() { return 99; } } delete Array.from;
    try { return C.check([1]); } catch (error) { return [error.name, typeof C.read(), D.read() === D.from, D.check([1])]; }`,
    ['TypeError', 'undefined', true, 99],
    [],
  ],
  [
    'inherited-optional-self',
    `function read(flag) { if (flag) Error.isError = () => 23; return globalThis?.self.RangeError.isError(0); }
    return [read(false), read(true)];`,
    [false, 23],
    [],
  ],
  [
    'inherited-dead-global-replacement',
    `function read(R) { R.apply.call(null, R.set, null, [Object, 'groupBy', () => 73]);
      const groups = Object.groupBy([3], String); return typeof groups === 'number' ? groups : groups['3'][0]; }
    const result = [read({ apply() {}, set() {} }), read(Reflect)]; if (false) globalThis.Object = {}; return result;`,
    [3, 73],
    [],
  ],
  [
    'conditional-method-replacement',
    `function swap() { this.put = () => 0; }
    function read(replace) { const w = { put(C) { C.groupBy = () => 7; }, swap };
      if (replace) w.swap(); w.put(Object); const groups = Object.groupBy([3], String);
      return typeof groups === 'number' ? groups : groups['3'][0]; }
    return [read(true), read(false)];`,
    [3, 7],
    [],
  ],
  ...[
    ['alias', "const p = s.prototype; p.at = () => 'patched';", 'put(String);', 'patched'],
    ['alias skipped', "const p = s.prototype; p.at = () => 'patched';", '', 'a'],
    ['alias foreign', "const p = s.prototype; p.at = () => 'patched';", 'class Local {} put(Local);', 'a'],
    ['mixed Reflect', "M.set(s.prototype, 'at', () => 'patched');", 'put(Object, { set() {} }); put(String, Reflect);', 'patched'],
    ['custom Reflect', "M.set(s.prototype, 'at', () => 'patched');", 'put(String, { set() {} });', 'a'],
  ].map(([name, write, call, result]) => [
    `parameter prototype/${ name }`,
    `function put(s, M) { ${ write } } ${ call } return 'ab'.at(0);`,
    result,
    [],
  ]),
  [
    'replaceable-prototype-writer',
    `function read(replace) {
      const w = { put(s) { const p = s.prototype; p.at = () => 'patched'; }, swap() { this.put = () => 0; } };
      if (replace) w.swap(); w.put(String); return 'ab'.at(0);
    }
    return [read(true), read(false)];`,
    ['a', 'patched'],
    [],
  ],
  [
    'patched-primitive-method',
    `const read = value => value.at(0);
    function install(g) {
      g.String.prototype.at = function (i) { effects.push(typeof this, i); return this === 'ab' ? 17 : 0; };
    }
    const before = read('ab');
    install(globalThis);
    return [before, read('ab'), read({ at() { effects.push('own'); return 23; } })];`,
    ['a', 17, 23],
    ['string', 0, 'own'],
  ],
  [
    'primitive-prototype-getter',
    `Object.defineProperty(String.prototype, 'at', {
      configurable: true, get() { effects.push(typeof this, this === 'ab'); return function () { return this === 'ab'; }; },
    });
    return 'ab'.at(0);`,
    true,
    ['string', true],
  ],
  [
    'conditional-trim-on-defective-native',
    "function read(set) { if (set) String.prototype.trim = () => 'custom'; return '\\uFEFFx'.trim(); } return [read(false), read(true)];",
    ['\uFEFFx', 'custom'],
    [],
    false,
    ['x', 'custom'],
    'String.prototype.trim = function () { return String(this); };',
  ],
  [
    'conditional-to-fixed-on-defective-native',
    "function read(set) { if (set) Number.prototype.toFixed = () => 'custom'; return (1.255).toFixed(2); } return [read(false), read(true)];",
    ['broken', 'custom'],
    [],
    false,
    ['1.25', 'custom'],
    "Number.prototype.toFixed = function () { return 'broken'; };",
  ],
  [
    'compared-method-owner-can-still-write',
    `const w = { put(C) { C.groupBy = () => 77; }, tag() { effects.push(this === w); } };
    w.tag\`x\`; w.put(Object); return Object.groupBy();`,
    77,
    [true],
  ],
  ...[
    ['direct', 'void writer.swap;', 29, []],
    ['pattern', 'const { swap } = writer;', 29, []],
    ['rest', 'const { ...copy } = writer;', 29, []],
    ['spread', 'const copy = { ...writer };', 29, []],
    ['assign', 'Object.assign({}, writer);', 29, []],
    ['nested', 'const [{ swap }] = [writer];', 29, []],
    ['called-reader', 'function read(w) { return w.swap; } read(writer);', 29, []],
    ['forwarded-reader', 'function read(w) { return w.swap; } function relay(x) { return read(x); } relay(writer);', 29, []],
    ['forwarded-pattern', 'function read({ swap }) {} function relay(x) { read(x); } relay(writer);', 29, []],
    ['unused-argument', 'function ignore(w) {} ignore(writer);', 'b', []],
    ['unread', 'const { put } = writer;', 'b', []],
    ['other-receiver', "Reflect.get(writer, 'swap', { set put(fn) { effects.push(typeof fn); } });", 'b', ['function']],
  ].map(([name, access, result, events]) => [
    `getter-replaces-writer-${ name }`,
    `const writer = { put() {}, get swap() { this.put = C => { C.groupBy = () => 29; }; return 1; } };
    ${ access }
    writer.put(Object);
    const groups = Object.groupBy('b', String); return typeof groups === 'number' ? groups : groups.b[0];`,
    result,
    events,
  ]),
  ...[
    ['unreached-relay', 'function read({ arm }) {} function relay(x) { if (false) read(x); } relay(w);', 'a'],
    ['before-await-resumes', 'async function run() { await 0; void w.arm; } run();', 'a', ['call', 'get']],
    ['after-await-resumes', 'async function run() { await 0; void w.arm; } run(); await 0;', 83],
    ['empty-yield-delegate', 'function * run() { yield* []; void w.arm; } run().next();', 83],
    ['unrelated-default', 'function f(x = 1) { return x; } function * run() { yield; void w.arm; } run().next();', 'a'],
    [
      'custom-next',
      `function * run() { yield; void w.arm; }
      const gp = Object.getPrototypeOf(Object.getPrototypeOf((function * () {})())); const next = gp.next;
      try { Object.assign(gp, { next() { next.call(this); return next.call(this); } }); run().next(); }
      finally { Object.assign(gp, { next }); }`,
      83,
    ],
    ['before-second-next', 'function * run() { yield; void w.arm; } run().next();', 'a'],
    ['after-second-next', 'function * run() { yield; void w.arm; } const it = run(); it.next(); it.next();', 83],
    ['throw-before-start', 'function * run() { void w.arm; } try { run().throw(1); } catch {}', 'a'],
  ].map(([name, drive, result, events = result === 83 ? ['get', 'call'] : ['call']]) => [
    `suspended-static-writer-${ name }`,
    `export const effects = [];
    const w = { go() {}, get arm() { effects.push('get'); this.go = C => { C.groupBy = () => 83; }; } };
    ${ drive } w.go(Object); effects.push('call');
    const groups = Object.groupBy('a', String); export const r = typeof groups === 'number' ? groups : groups.a[0];`,
    result === 83 ? 83 : 'broken',
    events,
    false,
    result,
    brokenGroupBy,
  ]),
  [
    'getter-replaces-writer-two-stores',
    `const w = { go() {}, get arm() { this.ready = true; this.go = C => { C.groupBy = () => 83; }; } };
    function read({ arm }) {} function relay(x) { read(x); } relay(w); w.go(Object); return Object.groupBy();`,
    83,
    [],
  ],
  [
    'getter-replaces-writer-write-only',
    `const writer = { put() {}, get swap() { this.put = C => { C.groupBy = () => 29; }; }, set swap(x) { effects.push(x); } };
    writer.swap = 1; delete writer.swap; writer.put(Object); return Object.groupBy('b', String).b[0];`,
    'wrong',
    [1],
    false,
    'b',
    "Object.groupBy = () => ({ b: ['wrong'] });",
  ],
  [
    'opened-method-owner-can-skip-writer',
    `const w = { put(C) { C.groupBy = () => 77; } };
    function replace(owner) { owner.put = () => effects.push('replacement'); }
    replace(w); w.put(Object); return Object.groupBy([3], String)['3'][0];`,
    3,
    ['replacement'],
  ],
  [
    'tag-disables-writer',
    `const w = { put(C) { C.groupBy = () => 7; }, swap() { this.put = () => 0; } };
    w.swap\`\`; w.put(Object); return Object.groupBy([3], String)['3'][0];`,
    3,
    [],
  ],
  [
    'called-installer-enables-writer',
    `const w = { put() {}, swap() { this.put = C => { C.groupBy = () => 29; }; } };
    function install(receiver) { receiver.swap(); } install(w); w.put(Object); return Object.groupBy();`,
    29,
    [],
  ],
  [
    'tag-enables-writer',
    `const w = { put() {}, swap() { this.put = C => { C.groupBy = () => 29; }; } };
    w.swap\`\`; w.put(Object); return Object.groupBy();`,
    29,
    [],
  ],
  [
    'mixed-mutator-and-invoker',
    `function read(R, O) {
      R.apply.call(null, O.set, null, [Object, 'groupBy', () => 73]);
      const v = Object.groupBy([3], String); return typeof v === 'number' ? v : v['3'][0];
    } return [read(Reflect, { set() {} }), read(Reflect, Reflect)];`,
    [3, 73],
    [],
  ],
  [
    'computed-install-needs-the-called-slot',
    `function read(flag, key) {
      if (flag) Object[key] = () => 81;
      const v = Object.groupBy('ab', String);
      return typeof v === 'number' ? v : v.a[0];
    }
    const key = JSON.parse('"groupBy"'); const other = JSON.parse('"other"');
    return [read(false, key), read(true, other), read(true, key)];`,
    ['a', 'a', 81],
    [],
  ],
  ...[false, true].map(missing => [
    `computed-descriptor-preserves-the-called-slot/${ missing ? 'missing' : 'present' }`,
    `function read(key, descriptor) {
      Object.defineProperty(Array, key, descriptor);
      try { return Array.from((effects.push('arg'), 'x')); } catch (error) { return error.name; }
    }
    const key = JSON.parse('"from"');
    const first = read(JSON.parse('"other"'), { value: 0 });
    const cleared = read(key, { value: undefined, configurable: true });
    const getter = read(key, { get() {
      effects.push('get');
      return function () { return this === Array ? 73 : -1; };
    } });
    return [first, cleared, getter];`,
    [missing ? 'TypeError' : ['x'], 'TypeError', 73],
    ['arg', 'arg', 'get', 'arg'],
    missing,
    [['x'], missing ? ['x'] : 'TypeError', 73],
    missing ? 'delete Array.from;' : '',
  ]),
  [
    'computed-install-on-selected-owner',
    `function read(flag, key) {
      (flag ? Number : JSON)[key] = () => 71;
      const value = JSON.rawJSON('1');
      return [Number.isFinite(1), typeof value === 'number' ? value : value.rawJSON];
    }
    try { return [read(true, JSON.parse('"other"')), read(true, JSON.parse('"isFinite"')), read(false, JSON.parse('"rawJSON"'))]; }
    catch (error) { return error.name; }`,
    'TypeError',
    [],
    false,
    [[true, '1'], [71, '1'], [71, 71]],
    'delete Number.isFinite; delete JSON.rawJSON;',
  ],
  [
    'computed-install-preserves-the-presence-test',
    `const key = JSON.parse('"other"');
    const missing = !Reflect.getOwnPropertyDescriptor(Object, 'groupBy');
    if (!Object.groupBy) Object.groupBy = () => 85;
    Object[key] = () => 81;
    const v = Object.groupBy('ab', String);
    return missing ? v === 85 : v.a[0] === 'a';`,
    true,
    [],
  ],
  [
    'computed-install-many-known-sites',
    `function read(flag) {
      ${ 'if (flag) Object.groupBy = () => 81;'.repeat(65) }
      const v = Object.groupBy('ab', String);
      return typeof v === 'number' ? v : v.a[0];
    } return [read(false), read(true)];`,
    ['a', 81],
    [],
  ],
  [
    'opaque-reader-keeps-known-method-writer',
    `function read(flag) {
      const w = { name: 'w', put() {}, swap() { this.put = C => { C.groupBy = () => 29; }; }, log() { return this.name; } };
      w.log(); if (flag) w.swap(); w.put(Object);
      const v = Object.groupBy('ab', String); return typeof v === 'number' ? v : v.a[0];
    } return [read(false), read(true)];`,
    ['a', 29],
    [],
  ],
  [
    'conditional-spread-owner',
    `function read(other) {
      const args = [Object, 'groupBy', () => 7]; if (other) args[0] = {}; Reflect.set.call(null, ...args);
      const v = Object.groupBy([3], String); return typeof v === 'number' ? v : v['3'][0];
    } return [read(true), read(false)];`,
    [3, 7],
    [],
  ],
  ...['undefined', 'Map'].map(receiver => [
    `conditional-spread-receiver-${ receiver }`,
    `function read() {
      const o = Object.groupBy('z', String);
      const m = Map.groupBy('z', String);
      return [typeof o === 'number' ? o : o.z[0], typeof m === 'number' ? m : m.get('z')[0]];
    }
    function put(C, flag) { Reflect.set(C, 'groupBy', () => 81, ...(flag ? [${ receiver }] : [])); }
    put(Object, true); const first = read(); put(Object, false); return [first, read()];`,
    receiver === 'Map' ? [['z', 81], [81, 81]] : [['z', 'z'], [81, 'z']],
    [],
  ]),
  ...[['left', 'right'], ['undefined', ',']].map(([left, right], index) => [
    `conditional-spread-receiver-always-present-${ index }`,
    `const left = {}, right = {};
    function put(C, flag) { Reflect.set(C, 'groupBy', () => 81, ...(flag ? [${ left }] : [${ right }])); }
    put(Object, true); put(Object, false);
    try { return [Object.groupBy('z', String).z[0], left.groupBy?.() ?? null, right.groupBy?.() ?? null]; }
    catch (error) { return error.name; }`,
    'TypeError',
    [],
    false,
    index ? ['z', null, null] : ['z', 81, 81],
    "Object.groupBy = () => { throw new TypeError('broken native'); };",
  ]),
  [
    'conditional-spread-receiver-changed-iterator',
    `const native = Array.prototype[Symbol.iterator];
    function put(C, flag) { Reflect.set(C, 'groupBy', () => 81, ...(flag ? [{}] : [{}])); }
    try { Array.prototype[Symbol.iterator] = function* () {}; put(Object, true); }
    finally { Array.prototype[Symbol.iterator] = native; }
    return Object.groupBy('z', String);`,
    81,
    [],
  ],
  ...[
    ['assignment', 'const proto = readProtocolRoot(); proto[Symbol.iterator] = function* () {};'],
    ['defined', 'Reflect.defineProperty(readProtocolRoot(), Symbol.iterator, { value: function* () {} });'],
    ['mixed', 'const proto = globalThis.pick ? {} : readProtocolRoot(); proto[Symbol.iterator] = function* () {};'],
    ['reassigned', 'let proto = {}; proto = readProtocolRoot(); proto[Symbol.iterator] = function* () {};'],
  ].map(([name, write]) => [
    `conditional-spread-receiver-opaque-${ name }`,
    `function put(C, flag) { Reflect.set(C, 'groupBy', () => 81, ...(flag ? [{}] : [{}])); }
    try { ${ write } put(Object, true); return Object.groupBy('z', String); }
    finally { restoreProtocol(); }`,
    81,
    [],
    true,
    81,
    `const iterator = Array.prototype[Symbol.iterator];
    global.readProtocolRoot = () => Array.prototype;
    global.restoreProtocol = () => { Array.prototype[Symbol.iterator] = iterator; };`,
  ]),
  ...['const proto = {};', 'const own = {}; const proto = own;'].map((declaration, index) => [
    `conditional-spread-receiver-opaque-foreign-${ index }`,
    `${ declaration } proto[Symbol.iterator] = function* () {};
    function put(C, flag) { Reflect.set(C, 'groupBy', () => 81, ...(flag ? [{}] : [{}])); }
    put(Object, true);
    try { return Object.groupBy('z', String).z[0]; } catch (error) { return error.name; }`,
    'TypeError',
    [],
    false,
    'z',
    "Object.groupBy = () => { throw new TypeError('broken native'); };",
  ]),
  [
    'assign-runs-setter',
    `const box = { get C() { return Object; }, set C(v) { Object.defineProperty(this, 'C', { value: v }); } };
    Object.assign(box, { C: {} }); box.C.groupBy = () => 17; return [box.C.groupBy(), Object.groupBy([3], String)['3'][0]];`,
    [17, 3],
    [],
  ],
  [
    'installed-argument-iterator',
    `const args = [{}, 'groupBy', () => 7];
    args[Symbol.iterator] = function * () { yield Object; yield 'groupBy'; yield () => 13; };
    Reflect.set.call(null, ...args); return Object.groupBy();`,
    13,
    [],
  ],
  ...[
    ['member', 'C.groupBy = function () { return this === Object ? 81 : 0; };'],
    ['reflect', "Reflect.set(C, 'groupBy', function () { return this === Object ? 81 : 0; });"],
  ].map(([kind, write]) => [
    `observed-static-write/replaced-method/${ kind }`,
    `function read(skip) {
      const holder = { put(C) { ${ write } }, replace() { this.put = () => {}; } };
      if (skip) holder.replace();
      holder.put(Object);
      const value = Object.groupBy('a', String);
      return typeof value === 'number' ? value : value.a[0];
    }
    return [read(true), read(false), read(true)];`,
    ['broken', 81, 81],
    [],
    false,
    ['a', 81, 81],
    brokenGroupBy,
  ]),
  ...[
    ['broken', 'Array.from = () => [99];', [99, 109]],
    ['undefined', 'Array.from = undefined;', ['TypeError', 'TypeError']],
  ].map(([kind, setup, native]) => [
    `wrapped-static-store/decorated/${ kind }`,
    `let before, after;
    try { before = Array.from([1])[0]; } catch (error) { before = error.name; }
    function decorate(fn) { return xs => [fn(xs)[0] + 10]; }
    (Array.from as any) = decorate(Array.from);
    try { after = Array.from([2])[0]; } catch (error) { after = error.name; }
    return [before, after];`,
    native,
    [],
    false,
    [1, 12],
    setup,
  ]),
  ...[false, true].map(missing => [
    `wrapped-static-store/logical/${ missing }`,
    `const box = flag ? { C: Map } : { C: Object };
    (box.C.groupBy as any) ||= (effects.push('rhs'), () => 81);
    const value = box.C.groupBy('a', String);
    return typeof value === 'number' ? value : value.a[0];`,
    missing ? 81 : 'broken',
    missing ? ['rhs'] : [],
    false,
    missing ? 81 : 'a',
    `globalThis.flag = false; ${ missing ? 'delete Object.groupBy;' : brokenGroupBy }`,
  ]),
  [
    'observed-static-write/computed-slot',
    `function read(flag) {
      const key = 'O';
      const box = {};
      box[key] = Object;
      if (flag) box[key].groupBy = () => 81;
      const value = Object.groupBy('a', String);
      return typeof value === 'number' ? value : value.a[0];
    }
    return [read(false), read(true), read(false)];`,
    ['broken', 81, 81],
    [],
    false,
    ['a', 81, 81],
    brokenGroupBy,
  ],
  ...[false, true].map(missing => [
    `observed-static-write/logical/${ missing ? 'missing' : 'broken' }`,
    `const box = flag ? { C: Map } : { C: Object };
    box.C.groupBy ||= (effects.push('rhs'), function () { return this === Object ? 81 : 0; });
    const value = box.C.groupBy('a', String);
    return typeof value === 'number' ? value : value.a[0];`,
    missing ? 81 : 'broken',
    missing ? ['rhs'] : [],
    false,
    missing ? 81 : 'a',
    `globalThis.flag = false; ${ missing ? 'delete Object.groupBy;' : brokenGroupBy }`,
  ]),
  ...[false, true].map(foreign => [
    `observed-static-write/receiver-reassigned-on-rhs/${ foreign }`,
    `let C = Object;
    if (flag) C = {};
    C.groupBy = (C = {}, () => 81);
    const value = Object.groupBy('a', String);
    return typeof value === 'number' ? value : value.a[0];`,
    foreign ? 'broken' : 81,
    [],
    false,
    foreign ? 'a' : 81,
    `globalThis.flag = ${ foreign }; ${ brokenGroupBy }`,
  ]),
  [
    'observed-static-write/mixed-owner',
    `let C;
    if (flag) C = Map; else C = Object;
    if (install) Object.groupBy = () => 81;
    return C.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    `globalThis.flag = globalThis.install = false; ${ brokenGroupBy }`,
  ],
  ...[
    ['short-circuit', 'install && (Object.groupBy = custom);'],
    ['define-property', "if (install) Object.defineProperty(Object, 'groupBy', { value: custom });"],
    ['reflect-descriptor', "install && Reflect.defineProperty(Object, 'groupBy', { value: custom });"],
    ['assign', 'if (install) Object.assign(Object, { groupBy: custom });'],
    ['define-properties', 'if (install) Object.defineProperties(Object, { groupBy: { value: custom } });'],
  ].map(([kind, write]) => [
    `observed-static-write/conditional/${ kind }`,
    `function read(map, install) {
      let C; if (map) C = Map; else C = Object;
      function custom() { return this === Object ? 81 : 0; }
      ${ write }
      const key = 'groupBy';
      const value = C[key]('a', String);
      return typeof value === 'number' ? value : value.a[0];
    }
    return [read(false, false), read(false, true)];`,
    ['broken', 81],
    [],
    false,
    ['a', 81],
    brokenGroupBy,
  ]),
  [
    'observed-static-write/short-circuit-target',
    `const box = { get C() { effects.push('target'); return Object; } };
    function install(skip) { skip || (box.C.groupBy ??= () => 81); }
    install(true); install(false);
    return Object.groupBy('a', String).a[0];`,
    'broken',
    ['target'],
    false,
    'a',
    brokenGroupBy,
  ],
  [
    'observed-static-write/partial-assign',
    `let C; if (flag) C = Map; else C = Object;
    try { Object.assign(Object, { groupBy: () => 81, get later() { throw 1; } }); } catch (error) { effects.push(error); }
    return C.groupBy();`,
    81,
    [1],
    false,
    81,
    `globalThis.flag = false; ${ brokenGroupBy }`,
  ],
  [
    'observed-static-write/unsuccessful-reflect-set',
    `function read(skip) {
      const holder = { put(C) { Reflect.set(C, 'groupBy', () => 81); }, replace() { this.put = () => {}; } };
      if (skip) holder.replace();
      holder.put(Object);
      return Object.groupBy('a', String).a[0];
    }
    return [read(true), read(false)];`,
    ['broken', 'broken'],
    [],
    false,
    ['a', 'a'],
    `${ brokenGroupBy } Object.defineProperty(Object, 'groupBy', { writable: false });`,
  ],
  ...[false, true].flatMap(skip => ['install', 'choose()'].flatMap(writer => [
    ['initial', `let write = ${ writer }; if (${ skip }) write = () => {};`],
    ['assigned', `let write = () => {}; if (globalThis.installSelected) write = ${ writer };`],
  ].map(([position, select]) => [
    `selected-static-writer-defective-native/${ position }/${ writer }/${ skip }`,
    `export const effects = [];
    function install(C) { C.groupBy = function () { return this === Object ? 81 : 0; }; }
    ${ writer === 'choose()' ? 'function choose() { return install; }' : '' }
    ${ select }
    write(Object);
    const value = Object.groupBy('a', String);
    export const r = typeof value === 'number' ? value : value.a[0];`,
    skip ? 'broken' : 81,
    [],
    false,
    skip ? 'a' : 81,
    `${ brokenGroupBy } globalThis.installSelected = ${ !skip };`,
  ]))),
  ...[false, true].map(skip => [
    `selected-static-writer-defective-native/extracted/${ skip }`,
    `export const effects = [];
    function install(C) { C.groupBy = function () { return this === undefined ? 81 : 0; }; }
    let write = install; if (${ skip }) write = () => {}; write(Object);
    const { groupBy, groupBy: again } = Object;
    export const r = [groupBy('a', String), again('a', String)].map(v => typeof v === 'number' ? v : v.a[0]);`,
    skip ? ['broken', 'broken'] : [81, 81],
    [],
    false,
    skip ? ['a', 'a'] : [81, 81],
    brokenGroupBy,
  ]),
  ...[
    ['late-var', 'write = () => {}; write(Object); var write = install;'],
    ['late-var-factory', 'function choose() { return install; } write = () => {}; write(Object); var write = choose();'],
    ['dead-call', 'const keep = [install]; if (false) install(Object);'],
    ['dead-exported-call', 'export { install }; if (false) install(Object);'],
  ].flatMap(([name, calls]) => [false, true].map(missing => [
    `selected-static-writer-defective-native/${ name }/${ missing ? 'missing' : 'broken' }`,
    `export const effects = [];
    function install(C) { C.groupBy = () => 81; } ${ calls }
    export let r;
    try { r = Object.groupBy('a', String).a[0]; } catch (error) { r = error.name; }`,
    missing ? 'TypeError' : 'broken',
    [],
    false,
    'a',
    missing ? 'delete Object.groupBy;' : brokenGroupBy,
  ])),
  [
    'selected-static-writer-defective-native/read-before-invocation',
    `export const effects = [];
    function install(C) { C.groupBy = () => 81; }
    let write = install; if (globalThis.skip) write = () => {};
    const first = Object.groupBy('a', String).a[0]; write(Object);
    export const r = [first, Object.groupBy('a', String)];`,
    ['broken', 81],
    [],
    false,
    ['a', 81],
    brokenGroupBy,
  ],
  [
    'selected-static-writer-defective-native/assignment-result',
    `export const effects = [];
    function install(C) { C.groupBy = () => 81; }
    let write = () => {}; const selected = (write = install); selected(Object);
    write = () => {}; write(Object);
    export const r = Object.groupBy('a', String);`,
    81,
    [],
    false,
    81,
    brokenGroupBy,
  ],
  ...[
    ['reassigned-after-call', 'write(Object); write = () => {};'],
    ['second-installer-call', 'install(Object); write = () => {}; write(Object);'],
    ['installer-called-through-eval', "eval('install(Object)'); write = () => {}; write(Object);"],
    ['reentered', 'function run(skip) { if (skip) write = () => {}; write(Object); } run(false); run(true);'],
  ].map(([route, calls]) => [
    `selected-static-writer-defective-native/${ route }`,
    `export const effects = [];
    function install(C) { C.groupBy = () => 81; }
    let write = install; ${ calls }
    export const r = Object.groupBy('a', String);`,
    81,
    [],
    false,
    81,
    brokenGroupBy,
  ]),
  [
    'selected-static-writer-defective-native/installed-undefined',
    `export const effects = [];
    function install(C) { C.groupBy = undefined; } let write = install;
    if (false) write = () => {}; write(Object);
    export const r = Object.groupBy?.((effects.push('argument'), 'a'), String) ?? 'skipped';`,
    'skipped',
    [],
    false,
    'skipped',
    brokenGroupBy,
  ],
  [
    'replaced-holder-keeps-broken-native-polyfilled',
    `const holder = {}; Reflect.set(holder, 'C', Object);
    (target => { target.C = {}; })(holder); holder.C.groupBy = () => 81;
    return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ],
  ...['args', 'alias'].map(source => [
    `aliased-argument-list-redirected-through-${ source }`,
    `const box = { go() {} }; function install(C) { C.groupBy = () => 81; }
    const args = [box, 'go', install]; const alias = args; ${ source }[0] = {};
    Reflect.set(...${ source === 'args' ? 'alias' : 'args' }); box.go(Object);
    return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ]),
  [
    'bound-set-uses-inherited-apply',
    `const set = Reflect.set.bind(null);
    const args = [Object, 'groupBy', () => 81];
    return [set.apply(null, args), Object.groupBy('a', String)];`,
    [true, 81],
    [],
    false,
    [true, 81],
    brokenGroupBy,
  ],
  [
    'bound-set-applies-to-another-object',
    `const other = {};
    const set = Reflect.set.bind(null);
    set.apply(null, [other, 'groupBy', () => 5]);
    return [other.groupBy(), Object.groupBy('a', String).a[0]];`,
    [5, 'broken'],
    [],
    false,
    [5, 'a'],
    brokenGroupBy,
  ],
  [
    'bound-set-calls-its-own-apply',
    `const target = { value: 5 };
    const set = Reflect.set.bind(null);
    set.apply = function () { effects.push(this === set); return 37; };
    return [set.apply(null, [target, 'value', 81]), target.value];`,
    [37, 5],
    [true],
  ],
  [
    'redirected-argument-list-keeps-broken-native-polyfilled',
    `const box = { go() {} }; function install(C) { C.groupBy = () => 81; }
    const args = [box, 'go', install]; const separate = {}; args[0] = separate;
    const unrelated = 1; Reflect.set(...args); box.go(Object);
    return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ],
  [
    'unused-installed-constructor',
    `const holder = {}; const args = [{}];
    args[Symbol.iterator] = function * () { yield holder; yield 'C'; yield Object; };
    Reflect.set(...args); return Object.groupBy('a', String).a[0];`,
    'broken',
    [],
    false,
    'a',
    brokenGroupBy,
  ],
  [
    'replaced-inherited-invoker-getter',
    `function f() { return Object; }
    Reflect.setPrototypeOf(f, {
      get call() { effects.push(this === f); return function () {
        effects.push(this === f); return { groupBy() { return 86; } };
      }; },
    });
    return f.call(null).groupBy('a', String);`,
    86,
    [true, true],
  ],
  [
    'assigned-slot-before-method-install',
    `const box = { C: Object }; Object.assign(box, { C: {} });
    box.C.groupBy = () => 17; return [box.C.groupBy(), Object.groupBy([3], String)['3'][0]];`,
    [17, 3],
    [],
  ],
  ['named', 'class Bag extends Array {} const result = Bag.from([3]); return [result[0], result instanceof Bag];', [3, true], []],
  ['carried-map-static', 'class Bag extends Map {} const groupBy = Bag.groupBy; return [groupBy === Bag.groupBy, groupBy([3], x => x).get(3)[0]];', [true, 3], []],
  ['carried-map-key', 'class Base extends Map {} class Bag extends Base {} return Bag[(effects.push("key"), "groupBy")]([3], x => x).get(3)[0];', 3, ['key']],
  [
    'carried-map-container',
    `const ns = { inner: { Base: Map } }; const alias = ns.inner;
     function read(Map) { class Bag extends alias[(effects.push("base"), "Base")] {}
       return Bag[(effects.push("key"), "groupBy")]([3], x => x).get(3)[0]; }
     return read(null);`,
    3,
    ['base', 'key'],
  ],
  ['carried-map-replaced-base', `// core-js-disable-next-line
     const Native = Map;
     const ns = { Base: Map }; ns.Base = Native;
     class Bag extends ns.Base {} return Bag.groupBy([3], x => x).get(3)[0];`, 3, []],
  ['named-static', 'class Bag extends Array { static read() { return Bag.from([3]); } } return Bag.read() instanceof Bag;', true, []],
  ['named-instance', 'class Bag extends Array { read() { return Bag.of(4); } } const result = new Bag().read(); return [result[0], result instanceof Bag];', [4, true], []],
  ['chain-super', 'class Base extends Array {} class Bag extends Base { static read() { return super.from([3]); } } return Bag.read() instanceof Bag;', true, []],
  [
    'chain-this',
    'class Base extends Array {} class Middle extends Base {} class Bag extends Middle { static read() { return this.from([3]); } } return Bag.read() instanceof Bag;',
    true,
    [],
  ],
  [
    'effectful-base',
    'const ns = { Base: Array }; class Bag extends (effects.push(\'base\'), ns.Base) { static read() { return super.of(3); } } return Bag.read() instanceof Bag;',
    true,
    ['base'],
  ],
  ['chain-name', 'class Base extends Array {} class Bag extends Base {} return Bag.from([3]) instanceof Bag;', true, []],
  [
    'super-extracted',
    'class Base extends Array {} class Bag extends Base { static read() { const from = super.from; return from.call(this, [3]); } } return Bag.read() instanceof Bag;',
    true,
    [],
  ],
  ['super-field', 'class Base extends Array {} class Bag extends Base { static f = super.from; } return Bag.f.call(Bag, [3]) instanceof Bag;', true, []],
  [
    'super-key-read',
    `class Base extends Array {} class Bag extends Base {
      static read() { const from = super[(effects.push("key"), "from")]; return from.call(this, [3]); }
    } return Bag.read() instanceof Bag;`,
    true,
    ['key'],
  ],
  [
    'inherited-method-foreign-and-anonymous',
    `class Base extends RangeError {
    static check(x) { return this.isError(x); }
    static field = function (x) { return this.isError(x); };
  }
  const { ...copy } = Base;
  const foreign = new Proxy({}, { get(target, key) {
    effects.push(key); return function () { return this === foreign && 99; };
  } });
  const check = Base.check;
  return [check.call(foreign, 0), copy.field.call(foreign, 0),
    Base.field(new RangeError()), (class extends RangeError { static f(x) { return this.isError(x); } }).f(new RangeError())];`,
    [99, 99, true, true],
    ['isError', 'isError'],
  ],
  [
    'this-key-read',
    `class Base extends Array {} class Bag extends Base {
      static read() { const from = this[(effects.push("key"), "from")]; return from.call(this, [3]); }
    } return Bag.read() instanceof Bag;`,
    true,
    ['key'],
  ],
  ['local-iterator', 'class Iterator { static from() { return "user"; } } const I = Iterator; return I.from([3]);', 'user', []],
  ['local-container', 'class Map { static groupBy() { return "user"; } } const box = { C: Map }; return box.C.groupBy([3], x => x);', 'user', []],
  ['opted-native-instance', `// core-js-disable-next-line
const C = Map;
return C.prototype.has.call(new C(), 1);`, false, []],
  ['opted-borrowed-method', `// core-js-disable-next-line
const C = Map;
const m = new Map(); m.set(1, 7);
const get = Map.prototype.get;
return [C.prototype.has.call(m, 1), Reflect.apply(get, m, [1]), m instanceof Map, m.constructor === Map,
  Object.getPrototypeOf(m) === Map.prototype, Map.groupBy([3], x => x).get(3)[0]];`, [true, 7, true, true, true, 3], []],
  ...[
    ['direct', 'return m instanceof Map;', true],
    ['callback', 'return [m].every(x => x instanceof Map);', 'TypeError'],
    ['returned-pair', 'return [m, Map];', 'TypeError'],
    ['returned-copy', 'const copy = (0, m); return [copy, Map];', 'TypeError'],
    ['collection-lookup', 'return !m.has(1) && m instanceof Map;', true],
    ['user-method', 'const user = { isPrototypeOf(x) { return x instanceof Map; } }; return user.isPrototypeOf.call(Map.prototype, m);', 'TypeError'],
    ['borrowed-callback', 'let same; m.set(1, 1); Map.prototype.forEach.call(m, (v, k, x) => { same = x instanceof Map; }); return same;', 'TypeError'],
  ].map(([name, result, onBorrow]) => [
    `opted-consumer-${ name }`,
    `function read(probe) {
      // core-js-disable-next-line
      const C = Map;
      const m = new Map();
      if (probe) C.prototype.has.call(m, 1);
      ${ result }
    }
    function check(probe) {
      try {
        const result = read(probe);
        return Array.isArray(result) ? result[0] instanceof result[1] : result;
      } catch (error) { return error.name; }
    }
    return [check(false), check(true)];`,
    [true, true],
    [],
    true,
    [true, onBorrow],
  ]),
  ...[
    ['shared-constructor', `const a = new Map(), b = new Map(), D = Map;
      return [C.prototype.has.call(a, 1), a instanceof D, b instanceof D, D.prototype.has.call(b, 1)];`, [false, true, true, false]],
    [
      'shared-new-target',
      `const m = new Map(), D = Map, other = new D([[1, 7]]);
      return [C.prototype.has.call(m, 1), m instanceof D, D.prototype.get.call(other, 1), other instanceof D, other instanceof Map];`,
      [false, true, 7, true, true],
    ],
    [
      'shared-methods',
      `const a = new Map([[1, 1]]), b = new Map([[1, 2]]), c = new Map([[1, 3]]);
      const f = Map.prototype.get, g = Map.prototype.get;
      return [g.call(c, 1), g.call(b, 1), f.call(b, 1), f.call(a, 1), C.prototype.has.call(a, 1), c instanceof Map];`,
      [3, 2, 2, 1, true, true],
    ],
    ['returned-instance', 'function make() { return new Map([[1, 7]]); } return C.prototype.get.call(make(), 1);', 7],
    ['local-holder', 'const box = { m: new Map([[1, 5]]), has: C.prototype.has }; return box.has.call(box.m, 1);', true],
    ['inline-parameter', 'return (m => C.prototype.has.call(m, 1))(new Map([[1, 7]]));', true],
    ['local-parameter', 'function read(m) { return C.prototype.has.call(m, 1); } return read(new Map([[1, 7]]));', true],
    ['iterator', 'const m = new Map([[1, 7]]), iter = C.prototype[Symbol.iterator]; return iter.call(m).next().value;', [1, 7]],
  ].map(([name, body, wanted]) => [`opted-traced-${ name }`, `// core-js-disable-next-line
const C = Map;
${ body }`, wanted, []]),
  ['opted-installed-accessor', `// core-js-disable-next-line
const C = Map;
const prior = Object.getOwnPropertyDescriptor(C.prototype, 'has');
let calls = 0;
try {
  Object.defineProperty(C.prototype, 'has', { configurable: true, get() {
    calls++; return function () { return calls * 10 + (this instanceof C); };
  } });
  return C.prototype.has.call(new Map(), 1);
} finally { Object.defineProperty(C.prototype, 'has', prior); }`, 11, []],
  ['opted-installed-opaque-accessor', `// core-js-disable-next-line
const C = Map;
const prior = Object.getOwnPropertyDescriptor(C.prototype, 'has');
let published;
function install(descriptor) { Object.defineProperty(C.prototype, 'has', descriptor); }
try {
  install({ configurable: true, get() { return function () { published = this; }; } });
  C.prototype.has.call(new Map(), 1);
  return published instanceof Map;
} finally { Object.defineProperty(C.prototype, 'has', prior); }`, true, []],
  ['opted-installed-instance-hook', `// core-js-disable-next-line
const C = Map;
const prior = Object.getOwnPropertyDescriptor(C.prototype, 'has');
let seen;
Object.defineProperty(C, Symbol.hasInstance, { configurable: true, value(x) { seen = x; return true; } });
try {
  Object.defineProperty(C.prototype, 'has', { configurable: true, value: function () { return this instanceof C; } });
  return C.prototype.has.call(new Map());
} finally {
  delete C[Symbol.hasInstance];
  Object.defineProperty(C.prototype, 'has', prior);
  effects.push(seen instanceof Map);
}`, true, [true]],
  ['opted-receiver-key-order', `// core-js-disable-next-line
const C = Map;
const fn = C[(effects.push('prototype'), 'prototype')][(effects.push('key'), 'has')];
return fn.bind((effects.push('instance'), new globalThis.Map()))((effects.push('arg'), 1));`, false, ['prototype', 'key', 'instance', 'arg']],
  ['opted-receiver-pattern', `// core-js-disable-next-line
const C = Set;
const { Set: S, Map: M } = globalThis;
const value = new S(); value.add(3);
return [C.prototype.has.apply(value, [3]), M.groupBy([5], x => x).get(5)[0]];`, [true, 5], []],
  ['opted-nested-receiver-pattern', `// core-js-disable-next-line
const C = Map;
const { Map: { prototype: p }, Set: S } = globalThis;
const local = new Map([[1, 7]]);
return [C.prototype.has.call(local, 1), p.get.call(local, 1), new S([7]).has(7)];`, [true, 7, true], []],
  ['opted-wrong-family', `// core-js-disable-next-line
const C = Map;
try { C.prototype.has.call(new Set(), (effects.push('argument'), 1)); } catch (error) { return error.name; }`, 'TypeError', ['argument']],
  [
    'opted-inherited-instance',
    `// core-js-disable-next-line
const C = Map;
class Bag extends Map { constructor() { super(); this.set(1, 7); } }
const value = new Bag();
return [C.prototype.has.call(value, 1), Map.prototype.get.call(value, 1), value instanceof Bag, Bag.groupBy([5], x => x).get(5)[0]];`,
    [true, 7, true, 5],
    [],
  ],
  ['opted-prototype-constructor', `// core-js-disable-next-line
const C = Map;
const value = new Map.prototype.constructor();
return [C.prototype.has.call(value, 1), Map.prototype.has.call(value, 1)];`, [false, false], []],
  ['opted-reflect-construction', `// core-js-disable-next-line
const C = Map;
const value = Reflect.construct(Map, [], Map);
return [C.prototype.has.call(value, 1), Map[Symbol.hasInstance](value), Function.prototype[Symbol.hasInstance].call(Map, value),
  Object.is(value.constructor, Map)];`, [false, true, true, true], []],
  ['opted-borrow-with-factory', `// core-js-disable-next-line
const C = Map;
const local = new Map();
const { has } = Map.prototype;
if (effects.length) { C.prototype.has.call(local, 1); has.call(local, 1); }
const other = Map.groupBy([7], x => x);
return [has.call(other, 7), C.prototype.has.call(new Map(), 1)];`, [true, false], []],
  ['opted-one-method-on-both-brands', `// core-js-disable-next-line
const C = Map;
const local = new Map(), other = Map.groupBy([7], x => x);
const { has } = Map.prototype;
try {
  C.prototype.has.call(local, 1); has.call(local, 1);
  return has.call(other, 7);
} catch (error) { return error.name; }`, true, [], true, 'TypeError'],
  ['opted-selected-callback-argument', `// core-js-disable-next-line
const C = Map;
const local = new Map(), has = Map.prototype.has;
function read(external) {
  if (effects.length) C.prototype.has.call(local, 7);
  return has.call(effects.length ? local : external, 7);
}
return [Map.groupBy([7], x => x)].some(read);`, true, []],
  ['opted-borrow-with-escaped-class', `// core-js-disable-next-line
const C = Map;
class Bag extends Map {}
const m = new Bag();
function read(ctor) { return ctor.groupBy([4], x => x).get(4)[0]; }
if (effects.length) C.prototype.has.call(m, 1);
return read(Bag);`, 4, []],
  ['alias-control', 'const C = Map; return C.prototype.has.call(new Map(), 1);', false, []],
  ['opted-leaf', `// core-js-disable-next-line
const C = Map;
// core-js-disable-next-line
return C.prototype.has.call(new C(), 1);`, false, []],
  ['own-method', 'class Bag extends Array { static from() { effects.push("own"); return 11; } } return Bag.from([3]);', 11, ['own']],
  ['own-getter', 'class Bag extends Array { static get from() { effects.push("get"); return function () { return this === Bag; }; } } return Bag.from([]);', true, ['get']],
  ['own-computed', 'const key = "from"; class Bag extends Array { static [key]() { return 12; } } return Bag.from([]);', 12, []],
  ['own-dynamic', 'function key() { effects.push("key"); return "from"; } class Bag extends Array { static [key()]() { return 13; } } return Bag.from([]);', 13, ['key']],
  ['parent-method', 'class Base extends Array { static from() { return this; } } class Bag extends Base {} return Bag.from([]) === Bag;', true, []],
  [
    'parent-super',
    'class Base extends Array { static from() { return this; } } class Bag extends Base { static read() { return super.from([]); } } return Bag.read() === Bag;',
    true,
    [],
  ],
  ['class-alias', 'class Bag extends Array {} const B = Bag; return B.of(3) instanceof Bag;', true, []],
  ['wrapped-class', 'class Bag extends (Array as typeof Array) {} return ((Bag as typeof Bag)!).of(3) instanceof Bag;', true, []],
  ['class-expr', 'const Bag = class extends Array {}; return Bag.of(3) instanceof Bag;', true, []],
  // A rewritten pattern splits its declaration; the declarators after it keep their callers, aliases and bases.
  [
    'joined-declaration-class-alias',
    `const { parse } = JSON, C = class extends RangeError { static m(c) { return this.isError(c); } }, D = C;
    return [parse('1'), D.m(1), D.m(new C())];`,
    [1, false, true],
    [],
  ],
  [
    'joined-declaration-selected-base',
    `const local = effects.length === 0;
    const { parse } = JSON, C = class extends RangeError { static m(c) { return this.isError(c); } }, D = local ? C : Error,
      S = class extends D { static first = this.m(parse('1')); };
    return [S.first, S.m(new S())];`,
    [false, true],
    [],
  ],
  // ... and a closure the body's declarations do not cover goes on reading the globals after the split.
  [
    'joined-declaration-in-a-parameter-default',
    `function read(a = (() => {
      const { parse } = JSON, first = Array.from([1]), second = () => Array.of(2);
      return [parse('3'), first, second()];
    })()) { var Array = { from: () => 99 }; return [a, Array.from()]; }
    return read();`,
    [[3, [1], [2]], 99],
    [],
  ],
  // Object.assign installs its source after evaluating it: a read inside the literal still sees the old slot.
  ...['step: function () { return 18; }', 'step() { return 18; }'].map((member, index) => [
    `assign-source-reads-the-receiver/${ index ? 'method' : 'function' }`,
    `class Base extends RangeError { static check(x) { return this.isError(x); } }
    const local = effects.length !== 0;
    class D extends (local ? RangeError : Base) {
      static step() { return 17; }
      static out = Object.assign(Base, { x: this.step(), ${ member } });
    }
    return [Object.getPrototypeOf(Base) === RangeError, D.out === Base];`,
    [true, true],
    [],
  ]),
  // ... and a callback the source only registers runs after the whole source is installed.
  ...['step: function () { return this.check(); }', 'step() { return this.check(); }'].map((member, index) => [
    `assign-source-registers-a-later-read/${ index ? 'method' : 'function' }`,
    `const queue = [];
    const local = effects.length !== 0;
    class Base extends RangeError {
      static check() { return this.isError?.(1) ?? 'disabled'; }
      static step() { return 'old'; }
    }
    class D extends (local ? RangeError : Base) {
      static out = Object.assign(Base, { isError: undefined, ${ member }, pending: queue.push(() => this.step()) });
    }
    return queue[0]();`,
    'disabled',
    [],
  ]),
  // ... and a method installed in a static block is placed by that block, like the property beside it.
  ...['step: function () { return 2; }', 'step() { return 2; }'].map((member, index) => [
    `assign-in-a-dead-static-block/${ index ? 'method' : 'function' }`,
    `const flag = effects.length !== 0;
    class Base extends RangeError { static check(x) { return this.isError(x); } }
    class D extends (flag ? RangeError : Base) {
      static step() { return 1; }
      static first = this.step();
      static { if (false) Object.assign(this, { ${ member } }); }
    }
    return [Object.getPrototypeOf(Base) === RangeError, D.first];`,
    [true, 1],
    [],
  ]),
  ['shadowed-scope', 'class Bag extends Array {} function read() { const Array = Object; return Bag.of(3) instanceof Bag; } return read();', true, []],
  ['base-capture', 'let Base = Array; class Bag extends Base {} Base = Object; return Bag.of(3) instanceof Bag;', true, []],
  ['key-effects', 'class Bag extends Array {} const result = Bag[(effects.push("key"), "from")]((effects.push("arg"), [3])); return result instanceof Bag;', true, ['key', 'arg']],
  ['optional', 'class Bag extends Array {} return Bag?.from?.([3]) instanceof Bag;', true, []],
  ['argument-escape', 'class Bag extends Array {} function read(from) { return from.call(Bag, [3]); } return read(Bag.from) instanceof Bag;', true, [], false],
  ['argument-read', 'class Bag extends Array {} function read(from) { return typeof from; } return read(Bag.from);', 'function', []],
  // Tags keep their native receiver; passing a class to an opaque callee also keeps its slot live.
  ['tagged-read', 'class Bag extends Array {} const result = Bag.from`x`; return [result[0], result instanceof Bag];', ['x', true], [], false],
  ['new-read', 'class Bag extends Array {} try { new Bag.from([]); return \'missed\'; } catch (error) { return error.name; }', 'TypeError', [], false],
  ['extracted', 'class Bag extends Array {} const from = Bag.from; return from.call(Bag, [3]) instanceof Bag;', true, []],
  [
    'extracted-and-method',
    `class Base extends Array {}
     class Bag extends Base { static fromBase(xs) { return super.from(xs); } read() { return Bag.of(5); } }
     const of = Bag.of; return [new Bag().read()[0], of.call(Bag, 6)[0]];`,
    [5, 6],
    [],
  ],
  [
    'extracted-apply-and-method',
    'class Bag extends Array { read() { return Bag.of(5); } } const of = Bag.of; return [new Bag().read()[0], of.apply(Bag, [6])[0]];',
    [5, 6],
    [],
  ],
  [
    'extracted-reflect-and-method',
    'class Bag extends Array { read() { return Bag.of(5); } } const of = Bag.of; return [new Bag().read()[0], Reflect.apply(of, Bag, [6])[0]];',
    [5, 6],
    [],
  ],
  [
    'extracted-before-reader',
    'class Bag extends Array {} const of = Bag.of; function read() { return Bag.of(5); } return [read()[0], of.call(Bag, 6)[0]];',
    [5, 6],
    [],
  ],
  [
    'extracted-parent-alias',
    `class Base extends Array {} const B = Base; class Bag extends B { read() { return Bag.of(5); } }
     const of = B.of; return [new Bag().read()[0], of.call(B, 6)[0]];`,
    [5, 6],
    [],
  ],
  [
    'extracted-parent-alias-write',
    `class Base extends Array {} const B = Base; class Bag extends B { read() { return Bag.of(5); } }
     const of = function () { this.of = () => 29; }; of.call(B); return new Bag().read();`,
    29,
    [],
  ],
  [
    'extracted-patched-builtin',
    `Array.of = function () { return 17; }; class Bag extends Array { read() { return Bag.of(5); } }
     const of = Bag.of; return [new Bag().read(), of.call(Bag, 6)];`,
    [17, 17],
    [],
  ],
  [
    'extracted-before-write',
    'class Bag extends Array { read() { return Bag.of(5); } } const of = Bag.of; Bag.of = () => 19; return [new Bag().read(), of.call(Bag, 6)[0]];',
    [19, 6],
    [],
  ],
  [
    'extracted-own-method',
    `class Bag extends Array { static of() { this.from = () => 23; } read() { return Bag.from([]); } }
     const of = Bag.of; of.call(Bag); return new Bag().read();`,
    23,
    [],
  ],
  [
    'extracted-unknown-method',
    'class Bag extends Array { read() { return Bag.of(5); } } const of = function () { this.of = () => 29; }; of.call(Bag); return new Bag().read();',
    29,
    [],
  ],
  [
    'extracted-constructor-write',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } static read() { return Bag.of(5); } }
     const of = Bag.of; of.call(Bag, 6); return Bag.read();`,
    31,
    [],
  ],
  [
    'constructor-write-capture',
    `class Bag extends Array { constructor(...args) { super(...args); effects.push("construct"); Bag.of = () => 31; } }
     const of = Bag.of; return [of.call(Bag, 6)[0], Bag.of(7)];`,
    [6, 31],
    ['construct'],
  ],
  [
    'constructor-write-expression',
    `const Bag = class extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } };
     const of = Bag.of; return [of.apply(Bag, [6])[0], Bag.of(7)];`,
    [6, 31],
    [],
  ],
  [
    'constructor-default-write',
    `class Bag extends Array { constructor(value = (Bag.from = () => 31)) { super(); } }
     const from = Bag.from; return [from.call(Bag, [6])[0], Bag.from([7])];`,
    [6, 31],
    [],
  ],
  [
    'constructor-write-direct',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } }
     return [Bag.of(6)[0], Bag.of(7)];`,
    [6, 31],
    [],
  ],
  [
    'constructor-write-before-capture',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } }
     new Bag(); const of = Bag.of; return of.call(Bag, 6);`,
    31,
    [],
  ],
  [
    'constructor-write-method-before',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } static make() { return new Bag(); } }
     Bag.make(); const of = Bag.of; return of.call(Bag, 6);`,
    31,
    [],
  ],
  [
    'constructor-write-field-before',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } static value = (() => new Bag())(); }
     const of = Bag.of; return of.call(Bag, 6);`,
    31,
    [],
  ],
  [
    'constructor-write-static-this-before',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } static value = new this(); }
     const of = Bag.of; return of.call(Bag, 6);`,
    31,
    [],
  ],
  [
    'constructor-write-static-closure-before',
    `function run(make) { return make(); }
     class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } static value = run(() => new Bag()); }
     const of = Bag.of; return of.call(Bag, 6);`,
    31,
    [],
  ],
  [
    'constructor-write-alias-before',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } }
     const Alias = Bag; new Alias(); const of = Bag.of; return of.call(Bag, 6);`,
    31,
    [],
  ],
  [
    'constructor-write-key-before',
    `class Bag extends Array { constructor(...args) { super(...args); Bag.of = () => 31; } }
     const of = Bag[(new Bag(), "of")]; return of.call(Bag, 6);`,
    31,
    [],
  ],
  ['written', 'class Bag extends Array {} Bag.from = function () { effects.push("write"); return this; }; return Bag.from([]) === Bag;', true, ['write']],
  ['container-base-written', 'const ns = { Base: class extends Array {} }; ns.Base.from = () => 17; class Bag extends ns.Base {} return Bag.from([]);', 17, []],
  [
    'container-base-alias-written',
    'const ns = { Base: class extends Array {} }; const Base = ns.Base; ns.Base.from = () => 17; class Bag extends Base {} return Bag.from([]);',
    17,
    [],
  ],
  [
    'this-destructure',
    'class Base extends Array {} class Bag extends Base { static read() { const { from } = this; return from.call(this, [3]); } } return Bag.read() instanceof Bag;',
    true,
    [],
  ],
  ['named-optional-result', 'class Base extends Array {} class Bag extends Base {} return Bag.from?.([3]).at(-1);', 3, []],
  [
    'this-optional-result',
    'class Base extends Array {} class Bag extends Base { static read() { return this.from?.([3]).at(-1); } } return Bag.read();',
    3,
    [],
  ],
  [
    'super-optional-result',
    'class Base extends Array {} class Bag extends Base { static read() { return super.from?.([3]).at(-1); } } return Bag.read();',
    3,
    [],
  ],
  ['written-parent', 'class Base extends Array {} Base.from = function () { return this; }; class Bag extends Base {} return Bag.from([]) === Bag;', true, []],
  ['written-prototype', 'class Bag extends Array {} Object.setPrototypeOf(Bag, { from() { return 29; } }); return Bag.from([3]);', 29, []],
  ['reassigned', 'class Bag extends Array {} Bag = class { static from() { return 17; } }; return Bag.from([]);', 17, []],
  [
    'key-reassigned',
    'class Bag extends Array {} const Original = Bag; class Other extends Array {} const r = Bag[(Bag = Other, "from")]([3]); return [r instanceof Original, r instanceof Other];',
    [true, false],
    [],
    false,
  ],
  [
    'arg-reassigned',
    'class Bag extends Array {} const Original = Bag; class Other extends Array {} const r = Bag.from((Bag = Other, [3])); return [r instanceof Original, r instanceof Other];',
    [true, false],
    [],
    false,
  ],
  ['tdz', 'try { return Bag.from([]); class Bag extends Array {} } catch (error) { return error.name; }', 'ReferenceError', []],
  ['object', 'class Bag extends Object {} return Bag.fromEntries([["value", 3]]).value;', 3, []],
  ['promise', 'class Bag extends Promise {} const result = Bag.withResolvers(); return result.promise instanceof Bag;', true, []],
  ['field-before', 'class Bag extends Array { static result = this.from([3]); } return Bag.result instanceof Bag;', true, []],
  ['field-after', 'class Bag extends Array { static result = Bag.from([3]); static from = () => 19; } return Bag.result instanceof Bag;', true, []],
  ['block-write', 'class Bag extends Array { static { this.from = () => 20; } } return Bag.from([]);', 20, []],
  ['expression-written', 'const Bag = class extends Array {}; Bag.from = function () { return 21; }; return Bag.from([]);', 21, []],
  ['expression-parent-written', 'const Base = class extends Array {}; Base.from = function () { return 22; }; class Bag extends Base {} return Bag.from([]);', 22, []],
  [
    'key-tdz',
    'try { Bag[(effects.push("key"), "from")]([]); class Bag extends Array {} } catch (error) { return error.name; }',
    'ReferenceError',
    [],
  ],
  [
    'optional-key-tdz',
    'try { Bag?.[(effects.push("key"), "from")]([]); class Bag extends Array {} } catch (error) { return error.name; }',
    'ReferenceError',
    [],
  ],
  ['value-tdz', 'try { const f = Bag.from; class Bag extends Array {} return 0; } catch (error) { return error.name; }', 'ReferenceError', []],
  [
    'named-optional-key',
    'class Bag extends Array {} const result = Bag?.[(effects.push("key"), "of")]?.((effects.push("arg"), 3)); return result instanceof Bag;',
    true,
    ['key', 'arg'],
  ],
  // A later opaque call cannot prove this assignment reached its receiver; pure keeps the native read.
  [
    'opaque-assigned-class',
    'let Bag; { const Base = Array; Bag = class extends Base {}; } function read() { const Base = Object; return Bag.of(3) instanceof Bag; } return read();',
    true,
    [],
    false,
  ],
  [
    'borrowed-static-held-via-super',
    'class List extends Array { static read() { return this.from([4]); } } '
      + 'class Sub extends List { static take() { return super.read; } } '
      + 'const read = Sub.take(); const other = { from() { return this === other ? 83 : -1; } }; '
      + 'return [List.read()[0], read.call(other)];',
    [4, 83],
    [],
  ],
  [
    'borrowed-function-returned-by-static-getter',
    'class List extends Array { static get read() { return function () { return this.from([4])[0]; }; } } '
      + 'const fn = List.read; return [List.read(), fn.call({ from() { return [83]; } })];',
    [4, 83],
    [],
  ],
  [
    'borrowed-static-held-via-descriptors',
    'class List extends Array { static read() { return this.from([4]); } } '
      + 'const read = Object.getOwnPropertyDescriptors(List).read.value; '
      + 'const other = { from() { return this === other ? 83 : -1; } }; '
      + 'return [List.read()[0], read.call(other)];',
    [4, 83],
    [],
  ],
  [
    'replaced-container-base-slot',
    'let n = 0; class Custom { static from() { n++; return "custom"; } } '
      + 'const ns = { Base: Array }; ns.Base = Custom; '
      + 'class C extends ns.Base { static go() { return super.from([1]); } } '
      + 'return [C.go(), C.from([1]), n];',
    ['custom', 'custom', 2],
    [],
  ],
  [
    'replaced-nested-container-base-slot',
    'class Custom { static from() { return "nested"; } } '
      + 'const ns = { inner: { Base: Array } }; ns.inner = { Base: Custom }; '
      + 'class C extends ns.inner.Base { static go() { return super.from([1]); } } '
      + 'return [C.go(), C.from([1])];',
    ['nested', 'nested'],
    [],
  ],
  [
    'hoisted-var-class-read-before-init',
    'function f(cond) { if (cond) return B.from([1]); var B = class extends Array {}; return B.from([2])[0]; } '
      + 'let err = ""; try { f(true); } catch (e) { err = e.name; } return [err, f(false)];',
    ['TypeError', 2],
    [],
  ],
  [
    'this-destructure-override-and-foreign',
    'class Base extends Array { static m() { const { from } = this; return from.call(this, [1]); } '
      + 'static a() { let from; ({ from } = this); return from.call(this, [2]); } '
      + 'static w() { const { from, ...rest } = this; return [from.call(this, [3]), Object.hasOwn(rest, "from")]; } } '
      + 'class Sub extends Base { static from() { return "sub"; } } '
      + 'const foreign = { from() { return this === foreign ? "foreign" : "bad"; } }; '
      + 'const fn = Base.m; return [Base.m()[0], Sub.m(), fn.call(foreign), Sub.a(), Sub.w()];',
    [1, 'sub', 'foreign', 'sub', ['sub', false]],
    [],
  ],
  [
    'this-static-external-slot-patch',
    'class Base extends Array { static m() { return this.from([1]); } } '
      + 'Base.from = () => "patched"; return Base.m();',
    'patched',
    [],
  ],
  [
    'inherited-conditional-object-keys',
    'class Sub extends Object {} '
      + 'function go(cond, fn) { if (cond) Object.keys = fn; return Sub.keys("ab"); } '
      + 'return go(false);',
    ['0', '1'],
    [],
  ],
  [
    'sibling-subclass-beside-override',
    'class List extends Array { static build() { return this.of(2); } } '
      + 'class Normal extends List {} '
      + 'class Custom extends List { static of() { return "child"; } } '
      + 'const list = List.build(); const normal = Normal.build(); '
      + 'return [list instanceof List, list[0], normal instanceof Normal, normal[0], Custom.build()];',
    [true, 2, true, 2, 'child'],
    [],
  ],
  [
    'borrowed-static-native-undefined-receiver-throws',
    'export const effects = []; '
      + 'class List extends Array { static read() { return this.of(1); } } '
      + 'export const read = List.read; '
      + 'class Sub extends List { static of = undefined; } '
      + 'function callErr(target) { try { return read.call(target); } catch (e) { return e.name; } } '
      + 'export const r = [callErr(function Fake() {}), callErr(class Plain {}), callErr(Object), callErr(Sub)];',
    ['TypeError', 'TypeError', 'TypeError', 'TypeError'],
    [],
    false,
  ],
  [
    'borrowed-static-mid-level-undefined-write',
    'class Base extends Array { static m() { return this.from([1]); } } '
      + 'class Mid extends Base {} class Sub extends Mid {} Mid.from = undefined; '
      + 'let err = ""; try { Sub.m(); } catch (e) { err = e.name; } '
      + 'return [Base.m()[0], err];',
    [1, 'TypeError'],
    [],
    true,
    [1, 'TypeError'],
    undefined,
    [1, ''],
  ],
  [
    'borrowed-static-wrapped-pure-constructor-map',
    'export const effects = []; '
      + 'class Renamed extends Map { static m() { const { groupBy: g } = this; return g([1, 2], x => x % 2).get(1); } } '
      + 'class Sub extends Renamed { static groupBy() { return new Map([[1, ["sub"]]]); } } '
      + 'const fn = Renamed.m; const foreign = { groupBy() { return new Map([[1, ["foreign"]]]); } }; '
      + 'export const r = [Renamed.m(), Sub.m(), fn.call(foreign)];',
    [[1], ['sub'], ['foreign']],
    [],
  ],
  [
    'borrowed-static-wrapped-pure-constructor-promise',
    'export const effects = []; '
      + 'const ns = { Promise }; '
      + 'class Sub extends ns.Promise { static m() { const { try: t } = this; return typeof t; } } '
      + 'export const r = Sub.m();',
    'function',
    [],
  ],
  [
    'observed-static-write/conditional-own-field',
    'const key = globalThis.ownFrom ? "from" : "other"; class K extends Array { static [key] = () => ["own"]; } '
      + 'const patch = globalThis.patchFrom ? (Array.from = () => ["patched"]) : null; return K.from([7])[0];',
    7,
    [],
  ],
  [
    'deferred-static-field-and-block-see-later-field',
    'class A extends Array { static getIt = () => A.from("x"); static from = () => 42; } '
      + 'class B { static a = Array; static { B.getIt = () => B.a.from("x"); } static a = { from: () => 43 }; } '
      + 'const mutate = target => { target.M = { sumPrecise: () => 44 }; }; '
      + 'let held; var C = class K { static M = Math; static { held = () => K.M.sumPrecise([1]); mutate(this); } }; '
      + 'let copy, again, name; class D { static A = Array; static { copy = () => D.A.from([3]); again = () => D.A.from([7]); name = D.name; } } '
      + 'class E { static A = Array; static copy = () => E.A.from([9]); static { E.registry = []; } } '
      + 'return [A.getIt(), B.getIt(), held(), typeof C, copy()[0], again()[0], name, E.copy()[0]];',
    [42, 43, 44, 'function', 3, 7, 'D', 9],
    [],
  ],
  [
    'exported-class-this-static-override',
    'export const effects = []; '
      + 'export class List extends Array { static other() { return this.of(2); } } '
      + 'class Child extends List { static of() { return "child"; } } '
      + 'export const r = [List.other()[0], Child.other()];',
    [2, 'child'],
    [],
  ],
  [
    'static-heritage-init-order',
    'class Custom { static from() { return "custom"; } } '
      + 'class Box { static Base = Custom; static Sub = class extends Box.Base { static go() { return super.from([1]); } }; static Base = Array; } '
      + 'return Box.Sub.go();',
    'custom',
    [],
  ],
  [
    'single-getter-optional-array-from',
    'let c = 0; function read(k) { '
      + 'Object.defineProperty(Array, k, { configurable: true, get() { const s = ++c; return function () { return this === Array ? s : -1; }; } }); '
      + 'return Array?.from([2]); } return [read("other"), read("from"), c];',
    [[2], 1, 1],
    [],
  ],
  [
    'single-getter-error-and-range-error-is-error',
    'let c1 = 0, c2 = 0; '
      + 'function readErr(k) { '
      + 'Object.defineProperty(Error, k, { configurable: true, get() { const s = ++c1; return function () { return this === Error ? s : -1; }; } }); '
      + 'return Error.isError(0); } '
      + 'const a = [readErr("other"), readErr("isError"), c1]; '
      + 'function readRange(k) { '
      + 'Object.defineProperty(Error, k, { configurable: true, get() { const s = ++c2; return function () { return this === RangeError ? s : -1; }; } }); '
      + 'return RangeError.isError(0); } '
      + 'return [...a, readRange("isError"), c2];',
    [false, 1, 1, 1, 1],
    [],
  ],
  [
    'single-getter-qualified-and-key-effect-and-own-static',
    'let c = 0; const log = []; '
      + 'function readQual(k) { '
      + 'Object.defineProperty(Array, k, { configurable: true, get() { const s = ++c; return function () { return this === Array ? s : -1; }; } }); '
      + 'return globalThis.Array.from([2]); } '
      + 'const q = [readQual("other"), readQual("from"), c]; '
      + 'Object.defineProperty(Array, "from", { configurable: true, get() { log.push("g"); return function () { return this === Array ? 71 : -1; }; } }); '
      + 'const kRes = Array[(log.push("k"), "from")]([2]); '
      + 'class Bag extends Array { static from() { return [9]; } } delete Bag.from; '
      + 'const bRes = Bag.from([2]); '
      + 'return [q, kRes, bRes, log];',
    [[[2], 1, 1], 71, -1, ['k', 'g', 'g']],
    [],
  ],
  [
    'single-getter-ctor-identity-narrow-dynamic-key',
    'let c = 0; '
      + 'function read(flag, k) { '
      + 'Object.defineProperty(Array, k, { configurable: true, get() { const s = ++c; return function () { return this === Array ? s : -1; }; } }); '
      + 'const C = flag ? Array : Object; const { from = 1 } = C; return [C.from([2]), C.from?.([2]), typeof from]; } '
      + 'const res = [read(true, "other"), read(true, "from"), c]; '
      + 'Object.defineProperty(Array, "from", { configurable: true, value: undefined }); '
      + 'const D = res.length ? Array : Object; const { from = () => 9 } = D; '
      + 'return [...res, from.name, from()];',
    [[[2], [2], 'function'], [2, 3, 'function'], 3, 'from', 9],
    [],
  ],
  [
    'inherited-error-union-dynamic-define-and-assign',
    'function readDef(flag) { const k = flag ? "isError" : "other"; '
      + 'Object.defineProperty(Error, k, { configurable: true, writable: true, value: () => 99 }); return RangeError.isError(0); } '
      + 'const a = [readDef(false), readDef(true)]; '
      + 'function readAssign(k) { Error[k] = () => 88; return RangeError.isError(0); } '
      + 'return [...a, readAssign("isError")];',
    [false, 99, 88],
    [],
  ],
  [
    'qualified-object-entries-dynamic-define-idempotent',
    'function read(k) { Object.defineProperty(Object, k, { configurable: true, value: () => 7 }); return globalThis.Object.entries({ a: 1 }); } '
      + 'return [read("other"), read("entries")];',
    [[['a', 1]], 7],
    [],
  ],
  [
    'static-block-deferred-read-guards-mutations',
    'let g1, g2, g3, g4, g5; '
      + 'function ext(x) { x.M = { sumPrecise: () => 4 }; } '
      + 'const C1 = class K1 { static M = Math; static mut() { this.M = { sumPrecise: () => 1 }; } static { this.mut(); g1 = () => K1.M.sumPrecise([9]); } }; '
      + 'const C2 = class K2 { static M = Math; static { const k = (0, "M"); this[k] = { sumPrecise: () => 2 }; g2 = () => K2.M.sumPrecise([9]); } }; '
      + 'const C3 = class K3 { static M = Math; static { Object.defineProperty(K3, "M", { value: { sumPrecise: () => 3 } }); g3 = () => K3.M.sumPrecise([9]); } }; '
      + 'const C4 = class K4 { static M = Math; static { ext(K4); g4 = () => K4.M.sumPrecise([9]); } }; '
      + 'const C5 = class K5 { static M = Math; static { g5 = () => K5.M.sumPrecise([9]); ([K5.M] = [{ sumPrecise: () => 5 }]); } }; '
      + 'void [C1, C2, C3, C4, C5]; return [g1(), g2(), g3(), g4(), g5()];',
    [1, 2, 3, 4, 5],
    [],
  ],
  [
    'ctor-narrow-single-get-with-instance-fallback',
    'let hits = 0; '
      + 'function read(flag, items, k) { '
      + 'Object.defineProperty(Object, k, { configurable: true, get() { const n = ++hits; return () => n; } }); '
      + 'const C = flag ? Object : items; return [C.values?.({}), C.values({}), hits]; } '
      + 'return read(true, [7], "values");',
    [1, 2, 2],
    [],
  ],
  [
    'deferred-reads-of-hoisted-var-class-expression',
    'function callFn() { return B.from([1])[0]; } '
      + 'const callArrow = () => B.from([2])[0]; '
      + 'const api = { make(x) { return B.from(x)[0]; } }; '
      + 'function callSuper() { class S extends B { static go() { return super.from([4])[0]; } } return S.go(); } '
      + 'var B = class extends Array {}; '
      + 'return [callFn(), callArrow(), api.make([3]), callSuper()];',
    [1, 2, 3, 4],
    [],
  ],
  [
    'open-map-subclass-foreign-function-receiver',
    'let hits = 0; '
      + 'class Open extends Map { static m() { const { groupBy: g } = this; return g; } } '
      + 'const read = Open.m; '
      + 'function Other() {} '
      + 'const custom = { get groupBy() { hits++; return 77; } }; '
      + 'const hasNative = typeof Map.groupBy === "function"; '
      + 'return [typeof read.call(Open), typeof (hasNative ? read.call(Other) : undefined), read.call(custom), hits];',
    ['function', 'undefined', 77, 1],
    [],
  ],
  [
    'open-map-subclass-before-later-and-dynamic-candidate',
    'class Open extends Map { static m() { const { groupBy: g } = this; return g; } } '
      + 'class Other {} '
      + 'const read = Open.m; '
      + 'const beforeLater = typeof read.call({}); '
      + 'class Later extends Open {} '
      + 'const hasNative = typeof Map.groupBy === "function"; '
      + 'function check(flag) { class Candidate extends (flag ? Open : Other) {} return typeof read.call(Candidate); } '
      + 'return [beforeLater, typeof Later.m(), hasNative ? check(false) : "undefined", check(true)];',
    ['undefined', 'function', 'undefined', 'function'],
    [],
  ],
  [
    'single-level-base-wild-defective-preexisting-own',
    'function read(k) { Error[k] = () => 22; return RangeError.isError(0); } '
      + 'return [read("other"), read("isError")];',
    [99, 99],
    [],
    true,
    [false, false],
    'delete Error.isError; RangeError.isError = () => 99;',
  ],
  [
    'dynamic-own-write-preserves-named-undefined-write-flag',
    'function one(k, clear) { let ticks = 0; RangeError[k] = () => 22; '
      + 'if (clear) RangeError.isError = undefined; const res = RangeError.isError?.(++ticks); return [res === undefined ? "undef" : res, ticks]; } '
      + 'const o1 = one("other", false); const o2 = one("other", true); '
      + 'return [o1, o2];',
    [[false, 1], ['undef', 0]],
    [],
  ],
  [
    'deferred-read-of-conditional-var-class-throws-when-untaken',
    'function make(on) { if (on) { var B = class extends Array {}; } return xs => B.from(xs); } '
      + 'function makeInside(on) { if (on) { var C = class extends Array {}; return xs => C.from(xs)[0]; } } '
      + 'let err = ""; try { make(false)([1]); } catch (e) { err = e.name; } '
      + 'return [err, make(true)([7])[0], makeInside(true)([5])];',
    ['TypeError', 7, 5],
    [],
  ],
  [
    'super-inherited-static-two-level-and-single-level-valid-syntax',
    'class E extends RangeError { '
      + 'static two(patch, k) { if (patch) Error.isError = patch; RangeError[k] = () => 11; return super.isError(0); } '
      + 'static one(patch) { if (patch) Error.isError = patch; return super.isError(0); } } '
      + 'return [E.one(null), E.two(null, "other"), E.two(() => 22, "other"), E.two(null, "isError")];',
    [false, false, 22, 11],
    [],
  ],
  [
    'single-level-named-base-write-clean-realm-control',
    'function read(patch) { if (patch) Error.isError = patch; return RangeError.isError(0); } '
      + 'return [read(null), read(() => 22)];',
    [false, 22],
    [],
  ],
  [
    'optional-range-error-null-short-circuits',
    'let hits = 0; '
      + 'function read(patch) { if (patch) Error.isError = patch; return [RangeError?.isError(++hits) === undefined ? "undef" : RangeError?.isError(0), hits]; } '
      + 'return [read(null), read(() => 22)];',
    [['undef', 0], ['undef', 0]],
    [],
    true,
    [['undef', 0], ['undef', 0]],
    'delete Error.isError; Function("return this")().RangeError = null;',
  ],
  [
    'pure-zero-arg-iife-arg-keeps-stripped-polyfill',
    'class Box { static Base = Array; '
      + 'static Sub = (() => class extends Box.Base { static go() { return super.from([1]); } })((() => 0)()); } '
      + 'return Box.Sub.go();',
    [1],
    [],
  ],
  [
    'dedup-32-delete-writes-plus-assign-stays-below-ceiling',
    `function run(drop, replacement) { const before = WeakSet; if (drop) { ${ Array.from({ length: 32 }, () => 'delete globalThis.WeakSet;').join(' ') } } `
      + 'globalThis.WeakSet = replacement; return before; } '
      + 'return [typeof run(false, undefined), run(false, undefined) === undefined ? "undef" : typeof run(false, undefined)];',
    ['function', 'undef'],
    [],
  ],
  [
    'dedup-single-split-before-ceiling-with-destructuring',
    'const local = {}; [local.x] = [0]; function run(rep) { const before = WeakSet; '
      + `${ Array.from({ length: 33 }, () => 'globalThis.WeakSet = rep;').join(' ') } return before; } `
      + 'return [typeof run(undefined), run(undefined) === undefined ? "undef" : typeof run(undefined)];',
    ['function', 'undef'],
    [],
  ],
];
let index = 0;
try {
  // A downstream Babel pass receives this AST before printing or reparsing it.
  const { ast } = await transformAsync('export function read(flag, x) { if (flag) Error.isError = x; return globalThis?.RangeError.isError(0); }', {
    ast: true,
    code: false,
    configFile: false,
    babelrc: false,
    plugins: [[babelPlugin, { ...OPTIONS, targets: { chrome: 130 } }]],
  });
  const read = ast.program.body.find(node => node.declaration?.id?.name === 'read').declaration.body.body.at(-1).argument;
  check(
    'required call continues the optional constructor chain',
    [read.type, read.optional, read.callee.type, read.callee.optional].join('/'),
    'OptionalCallExpression/false/OptionalMemberExpression/true',
  );
  for (const [dialect, receiver, parserOpts] of [
    ['Flow', '(RangeError: any)', { plugins: ['flow'] }],
    ['explicit parentheses', '(RangeError)', { createParenthesizedExpressions: true }],
  ]) {
    const source = `export function read(patch) { if (patch) Error.isError = patch; return ${ receiver }.isError(0); }`;
    const { code } = await transformAsync(source, { configFile: false, babelrc: false, parserOpts, plugins: [[babelPlugin, OPTIONS]] });
    check(`${ dialect }/inherited fallback import`, code.includes('@core-js/pure/actual/range-error/is-error'), true);
  }
  for (const [store, fallback] of [
    ['C.groupBy ??= patch;', false],
    ['if (!C.groupBy) C.groupBy = patch;', false],
    ['if (!other.groupBy) C.groupBy = patch;', true],
  ]) {
    const source = `function put(C, other) { ${ store } } put(Object, input); export const group = Object.groupBy;`;
    const { code } = await transformAsync(source, { configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] });
    const pre = createUnplugin(OPTIONS).transform(source, 'input.mjs')?.code ?? source;
    for (const [host, output] of [['babel', code], ['unplugin', pre]]) {
      check(`${ host }/${ store } missing slot`, output.includes('@core-js/pure/actual/object/group-by'), fallback);
    }
  }
  await fs.outputFile(path.join(DIR, 'change-iterator.mjs'), `const iterate = Array.prototype[Symbol.iterator];
    Array.prototype[Symbol.iterator] = function () {
      return iterate.call(this.length === 2 && this[0] === Object && this[1] === Array ? [] : this);
    };`);
  for (const dependency of ['import', 'export {} from']) {
    const source = `for (const C of [Object, Array]) C.groupBy = () => 81;
      export const r = Object.groupBy('a', String).a[0];
      export const effects = [];
      ${ dependency } './change-iterator.mjs';`;
    const { code } = await transformAsync(source, { configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] });
    const pre = createUnplugin(OPTIONS).transform(source, 'input.mjs')?.code ?? source;
    for (const [host, output] of [['babel', code], ['unplugin', pre]]) {
      if (repeatsDefaultPass(host)) continue;
      const file = path.join(DIR, `module-iterator-${ index++ }.mjs`);
      await fs.outputFile(file, output);
      check(`${ host }/iterator changed by later ${ dependency }`, await runInWorker(file, { strip: true }), 'OK|"a"|[]');
    }
  }
  // A loop head in a static method its constructor reaches through `new.target`, all inside a declaration that a
  // rewritten pattern splits: with the native `at` and without it, each host's output answers as the source.
  {
    const source = `const { parse } = JSON, go = () => {
        class C {
          constructor() { this.first = new.target.read(false); }
          static read(c) { for (const { at } of c ? [[1]] : ['xy']) return at; }
        }
        return [C.read(true).call([1], parse('0')), new C().first.call('xy', 0)];
      };
      export const r = go();
      export const effects = [];`;
    const { code } = await transformAsync(source, { configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] });
    const pre = createUnplugin(OPTIONS).transform(source, 'input.mjs')?.code ?? source;
    for (const [host, output] of [['babel', code], ['unplugin', pre]]) {
      if (repeatsDefaultPass(host)) continue;
      const file = path.join(DIR, `loop-head-new-target-${ index++ }.mjs`);
      await fs.outputFile(file, output);
      check(`${ host }/loop head in a static method reached through new.target`, await runInWorker(file, { strip: false }), 'OK|[1,"x"]|[]');
      check(`${ host }/the same without the native at`, await runInWorker(file, { strip: true }), 'OK|[1,"x"]|[]');
    }
  }
  for (const [title, local, changed, install] of [
    ['restore a deleted copy source', 'export const src = { groupBy: () => 0 }; delete src.groupBy;', 'src.groupBy = () => 81;', 'Object.assign(Object, src)'],
    ['append a copy source', 'export const src = [];', 'src.push({ groupBy: () => 81 });', 'Object.assign(Object, ...src)'],
    ['append through an exported alias', 'const items = [Object]; export const src = items;', 'src.push({ groupBy: () => 81 });', 'Object.assign(...items)'],
    ['replace an apply operand', "export const src = [Object, 'groupBy', () => 0];", 'src[2] = () => 81;', 'Reflect.set.apply(Reflect, src)'],
    ['extend a complete argument list', 'export const src = [Object];', 'src.push({ groupBy: () => 81 });', 'Object.assign(...src)'],
    ['replace a stored key', "export const src = ['a', () => 81]; src[0] = 'b';", "src[0] = 'groupBy';", 'Reflect.set(Object, ...src)'],
  ]) {
    for (const host of ['babel', 'unplugin']) {
      if (repeatsDefaultPass(host)) continue;
      const entry = `export-source-${ index++ }.mjs`;
      const helper = `restore-source-${ index++ }.mjs`;
      const source = `import { restore } from './${ helper }';
        ${ local }
        restore();
        ${ install };
        export const r = Object.groupBy('z', String);
        export const effects = [];`;
      const output = host === 'babel'
        ? (await transformAsync(source, { configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] })).code
        : createUnplugin(OPTIONS).transform(source, entry)?.code ?? source;
      await fs.outputFile(path.join(DIR, helper), `import { src } from './${ entry }'; export function restore() { ${ changed } }`);
      await fs.outputFile(path.join(DIR, entry), output);
      check(`${ host }/importer can ${ title }`, await runInWorker(path.join(DIR, entry), { strip: true }), 'OK|81|[]');
    }
  }
  // OC5-4: ESM cycle calls exported reader/swapper before module body initializes globalThis.Error capture.
  for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    const entry = `cycle-rebound-error-a-${ index++ }.mjs`;
    const helper = `cycle-rebound-error-b-${ index++ }.mjs`;
    const source = `import { result } from './${ helper }';
      export function read(swap, clear) {
        if (swap) globalThis.Error = class {};
        if (clear) Error.isError = undefined;
        return RangeError.isError?.(0);
      }
      export const r = result;
      export const effects = [];`;
    const output = host === 'babel'
      ? (await transformAsync(source, { configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] })).code
      : createUnplugin(OPTIONS).transform(source, entry)?.code ?? source;
    await fs.outputFile(path.join(DIR, helper), `import { read } from './${ entry }'; export const result = read(true, true);`);
    await fs.outputFile(path.join(DIR, entry), output);
    check(`${ host }/esm cycle rebound Error captures original before swap`, await runInWorker(path.join(DIR, entry), { strip: true }), 'OK|false|[]');
  }
  const producer = 'const Base = RangeError; class D extends Base {} const Alias = D; export { Alias };';
  const producerBabel = await transformAsync(producer, { configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] });
  const producerUnplugin = createUnplugin(OPTIONS).transform(producer, 'producer.mjs')?.code ?? producer;
  for (const [host, output] of [['babel', producerBabel.code], ['unplugin', producerUnplugin]]) {
    check(`${ host }/exported alias carries inherited statics`, /["']@core-js\/pure\/actual\/range-error["']/u.test(output), true);
  }
  const script = "function read() { return Object.groupBy('a', String); } if (flag) Object.groupBy = 81;";
  const scriptOptions = { ...OPTIONS, importStyle: 'require' };
  const scriptBabel = await transformAsync(script, { configFile: false, babelrc: false, sourceType: 'script', plugins: [[babelPlugin, scriptOptions]] });
  const scriptUnplugin = createUnplugin(scriptOptions).transform(script, 'input.cjs');
  for (const [host, output] of [['babel', scriptBabel.code], ['unplugin', scriptUnplugin.code]]) {
    check(`${ host }/static store in ES5 script`, /\b(?:const|let)\s/u.test(output), false);
    const context = createContext({ flag: true, require: requireBabel });
    check(`${ host }/script returns stored value`, runInContext(output, context), 81);
    check(`${ host }/script writes Object.groupBy`, runInContext('Object.groupBy', context), 81);
    const untouched = createContext({ flag: false, require: requireBabel });
    runInContext(output, untouched);
    check(`${ host }/script read works when untouched`, JSON.stringify(runInContext('read()', untouched)), '{"a":["a"]}');
  }
  function initDepsDeclaredAbove(init, selfName, declaredAbove) {
    const stack = [[init, null]];
    while (stack.length) {
      const [node, parent] = stack.pop();
      if (!node || typeof node !== 'object') continue;
      if (node.type === 'Identifier') {
        const isProp = parent?.type === 'MemberExpression' && !parent.computed && parent.property === node;
        if (!isProp && node.name !== selfName && node.name !== 'undefined' && !declaredAbove.has(node.name)) return false;
        continue;
      }
      for (const [key, val] of Object.entries(node)) {
        if (key === 'loc' || key === 'start' || key === 'end') continue;
        if (Array.isArray(val)) for (const item of val) stack.push([item, node]);
        else if (val && typeof val === 'object' && val.type) stack.push([val, node]);
      }
    }
    return true;
  }
  async function nativeCaptureDepsDeclaredAbove(code) {
    const parsed = await parseAsync(code, { configFile: false, babelrc: false, sourceType: 'unambiguous' });
    const declaredAbove = new Set();
    for (const stmt of parsed.program.body) {
      const decl = stmt.type === 'ExportNamedDeclaration' || stmt.type === 'ExportDefaultDeclaration'
        ? stmt.declaration : stmt;
      if (decl?.type === 'FunctionDeclaration' && decl.id?.name) declaredAbove.add(decl.id.name);
    }
    let captures = 0;
    for (const stmt of parsed.program.body) {
      if (stmt.type === 'ImportDeclaration') {
        for (const spec of stmt.specifiers) declaredAbove.add(spec.local.name);
        continue;
      }
      if (stmt.type !== 'VariableDeclaration') continue;
      const single = stmt.declarations.length === 1;
      for (const decl of stmt.declarations) {
        if (decl.id?.type !== 'Identifier') continue;
        if (single && decl.init?.type === 'CallExpression' && !decl.init.optional
          && decl.init.callee?.type === 'Identifier' && decl.init.callee.name === 'require') {
          declaredAbove.add(decl.id.name);
          continue;
        }
        if (decl.id.name.startsWith('_native') && decl.init) {
          captures++;
          if (!initDepsDeclaredAbove(decl.init, decl.id.name, declaredAbove)) return false;
        }
        if (decl.init) declaredAbove.add(decl.id.name);
      }
    }
    return captures > 0;
  }
  check(
    'nativeCaptureDepsDeclaredAbove/detects multi-declarator TDZ',
    await nativeCaptureDepsDeclaredAbove('var _nativeArray$from = (_globalThis.Array || {}).from, _method; var _globalThis = require("g");'),
    false,
  );
  for (const [label, cjsSource, runs] of [
    [
      'multi-declarator-pure-global-this-installs-array-from',
      'const realm = require("@core-js/pure/actual/global-this"), installed = (Array[realm.testKey] = () => 71); '
        + 'void realm; void installed; module.exports = Array.from("ab");',
      [
        ['installed', 'Function("return this")().testKey = "from";', false, 71],
        ['other-stripped', 'Function("return this")().testKey = "other";', true, ['a', 'b']],
      ],
    ],
  ]) {
    const cjsBabel = (await transformAsync(cjsSource, { configFile: false, babelrc: false, sourceType: 'script', plugins: [[babelPlugin, scriptOptions]] })).code;
    const cjsBabel2 = (await transformAsync(cjsBabel, { configFile: false, babelrc: false, sourceType: 'script', plugins: [[babelPlugin, scriptOptions]] })).code;
    const cjsUnplugin = createUnplugin(scriptOptions).transform(cjsSource, 'input.cjs')?.code ?? cjsSource;
    const cjsUnplugin2 = createUnplugin(scriptOptions).transform(cjsUnplugin, 'input.cjs')?.code ?? cjsUnplugin;
    for (const [host, out1, out2] of [['babel', cjsBabel, cjsBabel2], ['unplugin', cjsUnplugin, cjsUnplugin2]]) {
      check(`${ host }/${ label } second pass stable`, out2, out1);
      check(`${ host }/${ label } capture deps declared above`, await nativeCaptureDepsDeclaredAbove(out1), true);
      if (repeatsDefaultPass(host)) continue;
      const cjsName = `cjs-r11-${ index++ }.cjs`;
      await fs.outputFile(path.join(DIR, cjsName), out1);
      for (const [modeLabel, setup, strip, expected] of runs) {
        const entryFile = path.join(DIR, `cjs-r11-entry-${ index++ }.mjs`);
        await fs.outputFile(entryFile, `import { createRequire } from 'node:module';\n${ setup }\nexport const r = createRequire(import.meta.url)('./${ cjsName }');\nexport const effects = [];`);
        check(`${ host }/${ label }/${ modeLabel }`, await runInWorker(entryFile, { strip }), `OK|${ JSON.stringify(expected) }|[]`);
      }
    }
  }
  const localRequire = createRequire(import.meta.url);
  const { transformAsync: transformLocalBabel } = localRequire('@babel/core');
  const decoratorsPlugin = localRequire('@babel/plugin-proposal-decorators');
  const decParser2023 = { plugins: [['decorators', { version: '2023-11' }]] };
  for (const [label, src] of [
    [
      'instance field decorator keeps inherited static polyfill',
      'const dec = () => {}; class Sub extends Array { @dec x = 1; } export const r = Sub.from([1, 2]).length; export const effects = [];',
    ],
    [
      'instance method decorator keeps inherited static polyfill',
      'const dec = () => {}; class Sub extends Array { @dec m() {} } export const r = Sub.from([1, 2]).length; export const effects = [];',
    ],
    [
      'intermediate instance method decorator keeps inherited static polyfill',
      'const dec = () => {}; class Mid extends Array { @dec m() {} } class Sub extends Mid {} export const r = Sub.from([1, 2]).length; export const effects = [];',
    ],
    [
      'static field decorator keeps baseline inherited static polyfill',
      'const dec = () => {}; class Sub extends Array { @dec static x = 1; } export const r = Sub.from([1, 2]).length; export const effects = [];',
    ],
    [
      'static override super.from with member decorator keeps baseline polyfill',
      'const bound = fn => fn; class A extends Array { @bound static from(x) { return super.from(x); } } export const r = A.from([1, 2]).length; export const effects = [];',
    ],
  ]) {
    const outB = (await transformAsync(src, {
      filename: 'inst-dec.mjs',
      configFile: false,
      babelrc: false,
      parserOpts: decParser2023,
      plugins: [[babelPlugin, OPTIONS]],
    })).code;
    const outU = createUnplugin(OPTIONS).transform(src, 'inst-dec.mjs')?.code ?? src;
    for (const [host, out] of [['babel', outB], ['unplugin', outU]]) {
      check(`${ host }/${ label } imports array/from`, out.includes('array/from') && !out.includes('_nativeArray$from'), true);
      if (repeatsDefaultPass(host)) continue;
      const compiled = (await transformLocalBabel(out, {
        configFile: false,
        babelrc: false,
        plugins: [[decoratorsPlugin, { version: '2023-11' }]],
      })).code;
      const file = path.join(DIR, `inst-dec-${ host }-${ index++ }.mjs`);
      await fs.outputFile(file, compiled);
      check(`${ host }/${ label } stripped IE11`, await runInWorker(file, { strip: true }), 'OK|2|[]');
    }
  }
  // Open borrowed method on decorated class keeps baseline IE11 polyfill and avoids extra Proxy traps on foreign receivers.
  {
    const src = 'const noop = () => {};\n'
      + 'export class C extends Array { @noop static foo() {} static bar() { return this.of(2); } }\n'
      + 'let gets = 0; const foreign = new Proxy({}, { has() { throw new RangeError("h"); }, getPrototypeOf() { throw new RangeError("p"); }, '
      + 'getOwnPropertyDescriptor() { throw new RangeError("d"); }, get(_, k) { gets++; if (k === "of") return function () { return this === foreign && 83; }; } });\n'
      + 'export const r = [C.bar(), C.bar.call(foreign), gets]; export const effects = [];';
    const decBabelOpts = { filename: 'proxy-dec.mjs', configFile: false, babelrc: false, parserOpts: decParser2023, plugins: [[babelPlugin, OPTIONS]] };
    const outB = (await transformAsync(src, decBabelOpts)).code;
    const outB2 = (await transformAsync(outB, decBabelOpts)).code;
    const outU = createUnplugin(OPTIONS).transform(src, 'proxy-dec.mjs')?.code ?? src;
    const outU2 = createUnplugin(OPTIONS).transform(outU, 'proxy-dec.mjs')?.code ?? outU;
    for (const [host, out, out2] of [['babel', outB, outB2], ['unplugin', outU, outU2]]) {
      check(`${ host }/decorated open method foreign Proxy second pass stable`, out2, out);
      if (repeatsDefaultPass(host)) continue;
      const compiled = (await transformLocalBabel(out, {
        configFile: false,
        babelrc: false,
        plugins: [[decoratorsPlugin, { version: '2023-11' }]],
      })).code;
      const file = path.join(DIR, `proxy-dec-${ host }-${ index++ }.mjs`);
      await fs.outputFile(file, compiled);
      check(`${ host }/decorated open method foreign Proxy full realm`, await runInWorker(file, { strip: false }), 'OK|[[2],83,1]|[]');
      check(`${ host }/decorated open method foreign Proxy stripped realm`, await runInWorker(file, { strip: true }), 'OK|[[2],83,1]|[]');
    }
  }
  // Immutable `const receiver = this` alias on an exported class keeps borrowedStatic polyfill,
  // flat destructuring (including sequence prefix), global-named local aliases (`self`/`Map`),
  // conditional own-slot deletion, and single foreign-getter evaluation.
  {
    const src = 'let hits = 0;\n'
      + 'export class C extends Array {\n'
      + '  static direct() { return this.of(2); }\n'
      + '  static alias() { const receiver = this; return receiver.of(2); }\n'
      + '  static selfAlias() { const self = this; return self.of(2); }\n'
      + '  static mapAlias() { const Map = this; return Map.of(2); }\n'
      + '  static directDestructure() { const { of } = this; return typeof of; }\n'
      + '  static aliasDestructure() { const receiver = this; const { of } = receiver; return typeof of; }\n'
      + '  static prefixDestructure() { const receiver = this; const { of } = (++hits, receiver); return typeof of; }\n'
      + '}\n'
      + 'export class Del extends Array {\n'
      + '  static of() { return 17; }\n'
      + '  static alias() { const receiver = this; return receiver.of(2); }\n'
      + '}\n'
      + 'let gets = 0;\n'
      + 'const foreign = { get of() { gets++; return () => 99; } };\n'
      + 'const foreignDestr = { get of() { gets++; return 42; } };\n'
      + 'function runDel(drop) { if (drop) delete Del.of; return Del.alias(); }\n'
      + 'const beforeDel = runDel(false);\n'
      + 'const afterDel = runDel(true);\n'
      + 'export const r = [\n'
      + '  C.direct() instanceof C, C.direct()[0], C.alias() instanceof C, C.alias()[0],\n'
      + '  C.selfAlias() instanceof C, C.mapAlias() instanceof C,\n'
      + '  C.directDestructure(), C.aliasDestructure(), C.prefixDestructure(), hits,\n'
      + '  C.alias.call(foreign), C.aliasDestructure.call(foreignDestr), C.prefixDestructure.call(foreignDestr), gets, hits,\n'
      + '  beforeDel, afterDel instanceof Del, afterDel[0],\n'
      + '];\n'
      + 'export const effects = [];';
    const outB = (await transformAsync(src, { filename: 'alias-this.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] })).code;
    const outB2 = (await transformAsync(outB, { filename: 'alias-this.mjs', configFile: false, babelrc: false, plugins: [[babelPlugin, OPTIONS]] })).code;
    const outU = createUnplugin(OPTIONS).transform(src, 'alias-this.mjs')?.code ?? src;
    const outU2 = createUnplugin(OPTIONS).transform(outU, 'alias-this.mjs')?.code ?? outU;
    for (const [host, out, out2] of [['babel', outB, outB2], ['unplugin', outU, outU2]]) {
      check(`${ host }/exported immutable this alias second pass stable`, out2, out);
      if (repeatsDefaultPass(host)) continue;
      const file = path.join(DIR, `alias-this-${ host }-${ index++ }.mjs`);
      await fs.outputFile(file, out);
      const expected = 'OK|[true,2,true,2,true,true,"function","function","function",1,99,"number","number",3,2,17,true,2]|[]';
      check(`${ host }/exported immutable this alias stripped IE11`, await runInWorker(file, { strip: true }), expected);
      check(`${ host }/exported immutable this alias full realm`, await runInWorker(file, { strip: false }), expected);
    }
  }
  const cycleSource = `import './borrower.mjs';
    export function make() { class C extends Array { static read() { return this.of(2); } } return [C, C.read]; }
    export function borrowTry() { class P extends Promise { static run(fn) { return this.try(fn); } } return P.run; }
    export function borrowEntries() { class C extends Object { static read(x) { return this.entries(x); } } const read = C.read; return read; }`;
  for (const [host, transform] of [
    ['babel', async (code, options = OPTIONS) => (await transformAsync(code, { configFile: false, babelrc: false, plugins: [[babelPlugin, options]] })).code],
    ['unplugin', (code, options = OPTIONS) => createUnplugin(options).transform(code, 'input.mjs')?.code ?? code],
  ]) {
    if (repeatsDefaultPass(host)) continue;
    for (const specifier of [false, true]) {
      const file = path.join(DIR, 'key-producer.mjs');
      const name = specifier ? 'selected' : 'read';
      await fs.outputFile(file, await transform(`import { early } from './key-reader.mjs'; let key;
        ${ specifier ? '' : 'export ' }function read() {
          const owners = { NaN: Map, 3: Object };
          const groups = owners[key + 2].groupBy([7], Boolean);
          return groups instanceof Map ? groups.get(true)[0] : groups.true[0];
        }
        ${ specifier ? 'export { read as selected };' : '' }
        export const r = [early, read()]; export const effects = [];`));
      await fs.outputFile(path.join(DIR, 'key-reader.mjs'), `import { ${ name } as read } from './key-producer.mjs';
        export let early; try { early = read(); } catch (error) { early = error.name; }`);
      check(`${ host }/cyclic key read via ${ name }`, await runInWorker(file, { missing: ['Map.groupBy'] }), 'OK|["ReferenceError",7]|[]');
    }
    const privateRead = await transform(`import './key-reader.mjs'; function read() {} export { read }; let key;
      function run() {
        function read() { const owners = { NaN: Map, 3: Object }; return owners[key + 2].groupBy([7], Boolean).get(true)[0]; }
        return read();
      }
      export const r = run();`);
    check(`${ host }/an unrelated export keeps the private read narrow`, privateRead.includes('@core-js/pure/actual/map/constructor'), true);
    const output = await transform(cycleSource);
    check(`${ host }/borrowed static during module initialization second pass`, await transform(output), output);
    const requires = { ...OPTIONS, importStyle: 'require' };
    const iterated = `const args = [{}]; const key = Symbol.iterator; args[key] = function * () {};
      Object.defineProperty(args, key, { value: function * () { yield { groupBy: () => 81 }; } });
      Object.assign(Object, ...args); module.exports = Object.groupBy('a', String);`;
    const iteratedCjs = await transform(iterated, requires);
    check(`${ host }/iterator installed with a require keeps the copied static on pass two`, await transform(iteratedCjs, requires), iteratedCjs);
    const cjs = await transform(cycleSource, requires);
    check(`${ host }/borrowed static with hoisted require second pass`, await transform(cjs, requires), cjs);
    const hoistedGuard = [
      'function _loadglobalThis() { var v = require("@core-js/pure/actual/global-this"); _loadglobalThis = function () { return v; }; return v; }',
      'function _loadself() { var v = require("@core-js/pure/actual/self"); _loadself = function () { return v; }; return v; }',
      'function _loadMap() { var v = require("@core-js/pure/actual/map/constructor"); _loadMap = function () { return v; }; return v; }',
      'var _globalThis = _loadglobalThis(); var _self = _loadself(); var _Map = _loadMap(); var k4, m = 1;',
      'module.exports = function () { var _ref; return _ref = k4 = _self.window, m = _ref === _globalThis ? _Map : _ref.Map, _ref; };',
    ].join('\n');
    const hoistedGuardSecond = await transform(hoistedGuard, requires);
    check(`${ host }/realm guard with hoisted require keeps raw alternate`, hoistedGuardSecond.includes(': _ref.Map'), true);
    const directHoistedGuard = hoistedGuard.replace('_ref === _globalThis ? _Map', '_ref === _loadglobalThis() ? _loadMap()');
    const directHoistedGuardSecond = await transform(directHoistedGuard, requires);
    check(`${ host }/realm guard calling hoisted require directly keeps raw alternate`, directHoistedGuardSecond.includes(': _ref.Map'), true);
    const closedPromise = await transform(`class AppPromise extends Promise {
      static wrap(x) { return this.resolve(x); }
      static every(l) { return this.all(l); }
    } export function load() { return AppPromise.wrap(1); }`);
    check(`${ host }/closed Promise subclass stays without native static capture`, closedPromise.includes('_nativePromise$'), false);
    const closedFamily = await transform(`function make() {
      class Sub extends Base { static make() { return super.from([1]); } }
      return Sub.make();
    }
    class Base extends Array {
      static copy() { return super.from([2]); }
      static pair() { const { of } = this; return of(2); }
    } export const r = [make(), Base.pair()];`);
    check(`${ host }/closed family keeps destructured of after an earlier super call`, closedFamily.includes('array/of') && !closedFamily.includes('_nativeArray$of'), true);
    const closedIterator = await transform(`class AppIter extends Iterator {
      static wrap(x) { return this.from(x); }
    } export const r = AppIter.wrap([1]);`);
    check(`${ host }/closed Iterator subclass stays without native static capture`, closedIterator.includes('_nativeIterator$'), false);
    const cyclicMap = await transform(`import './borrower.mjs';
      export function getM() { class Open extends Map { static m() { const { groupBy } = this; return groupBy; } } return Open.m; }`, requires);
    check(`${ host }/cyclic hoisted require preload second pass`, await transform(cyclicMap, requires), cyclicMap);
    const zeroSpaceUsing = await transform(
      'let c = "ab"; async function f() { if (typeof c !== "string") return; { await using r = null; }return c.at(0); } '
      + 'const pending = f(); c = [1]; export const result = await pending;',
    );
    check(
      `${ host }/zero-space await using block exit invalidates string narrow`,
      zeroSpaceUsing.includes('@core-js/pure/actual/instance/at') && !zeroSpaceUsing.includes('string/instance/at'),
      true,
    );
    const forOfUsing = await transform(
      'let c = "ab"; async function f(xs) { if (typeof c !== "string") return; const out = []; '
      + 'for (await using r of xs) { out.push(c.at(0)); } return out; } '
      + 'const pending = f([null, null]); c = [1]; export const result = await pending;',
    );
    check(
      `${ host }/for-of await using invalidates string narrow`,
      forOfUsing.includes('@core-js/pure/actual/instance/at') && !forOfUsing.includes('string/instance/at'),
      true,
    );
    const traceDispatch = await transform(`export function callDirect(target, trace, getArg) {
      return target[(trace.push('key'), 'at')](getArg());
    }`);
    check(`${ host }/unified trace computed at call uses instance dispatch`, traceDispatch.includes('@core-js/pure/actual/instance/at'), true);
    const directBatch = Array.from({ length: 32 }, (_, idx) => `class L${ idx } extends Array { static read() { return this.of(1); } } L${ idx }.read();`).join('\n');
    const directBatchOut = await transform(directBatch);
    check(`${ host }/direct class calls stay closed without native capture`, directBatchOut.includes('_nativeArray$of'), false);
    const heldViaSuper = await transform(`class Base extends Array { static read() { return this.of(1); } }
      class Sub extends Base { static grab() { return super.read; } }
      export const r = Sub.grab().call(Base);`);
    check(`${ host }/held static method via super keeps native capture`, heldViaSuper.includes('_nativeArray$of'), true);
    const heldViaParamBigInt = await transform(`class Base extends Array { static 2n() { return this.of(1); } }
      class Sub extends Base {}
      export const r = (n => n['2'])(Sub);`);
    check(`${ host }/held static bigint method via param keeps native capture`, heldViaParamBigInt.includes('_nativeArray$of'), true);
    const heldViaThisAliasParam = await transform(`class Base extends Array {
      static read() { return this.of(1); }
      static grab() { const self = this; return (n => n.read)(self); }
    } export const r = Base.grab();`);
    check(`${ host }/held static method via this-alias param keeps native capture`, heldViaThisAliasParam.includes('_nativeArray$of'), true);
    const heldViaBaseThisSubMethod = await transform(`class Base extends Array { static grab() { return this.subRead; } }
      class Sub extends Base { static subRead() { return this.of(1); } }
      export const r = Sub.grab();`);
    check(`${ host }/held subclass static method via base this keeps native capture`, heldViaBaseThisSubMethod.includes('_nativeArray$of'), true);
    const heldViaSubRestEnumField = await transform(`class Base extends Array { static grab() { const { ...r } = this; return r.read; } }
      class Sub extends Base { static read = function () { return this.of(1); }; }
      export const r = Sub.grab();`);
    check(`${ host }/held subclass static function field via base rest destructure keeps native capture`, heldViaSubRestEnumField.includes('_nativeArray$of'), true);
    const heldViaSubComputedShadowField = await transform(`const k = 'K';
      class Base extends Array { static K = 'k'; static [k]() { return this.of(1); } }
      class Sub extends Base { static [k]() { return this.of(1); } }
      export const r = Sub.K;`);
    check(`${ host }/subclass computed static shadowing base field keeps native capture`, heldViaSubComputedShadowField.includes('_nativeArray$of'), true);
    const closedDiscardThis = await transform(`class Base extends Array {
      static read() { return this.of(1); }
      static run() { this?.read; return this.read(); }
    } export const r = Base.run();`);
    check(`${ host }/discarded optional this static read stays closed`, closedDiscardThis.includes('_nativeArray$of'), false);
    const closedBigIntOther = await transform(`class Base extends Array { static 2n() { return this.of(1); } static other = 42; }
      class Sub extends Base {}
      export const r = [(n => n.other)(Sub), Base['2']()];`);
    check(`${ host }/other key read beside bigint static stays closed`, closedBigIntOther.includes('_nativeArray$of'), false);
    const closedGetterDirect = await transform(`class Base extends Array { static get read() { return this.of(1); } }
      export const r = Base.read;`);
    check(`${ host }/direct static getter read stays closed`, closedGetterDirect.includes('_nativeArray$of'), false);
    const heldBeforeLaterField = await transform(`const k = 'read';
      class L extends Array {
        static [k]() { return this.of(1); }
        static saved = this.read;
        static read = 0;
      } export const r = L.saved;`);
    check(`${ host }/computed static read before later same-named field keeps native capture`, heldBeforeLaterField.includes('_nativeArray$of'), true);
    const heldAfterSubDelete = await transform(`const k = 'read';
      class L extends Array { static [k]() { return this.of(1); } }
      class D extends L { static read = 1; static data() {} }
      delete D.read;
      export const r = D.read;`);
    check(`${ host }/computed static exposed by deleting subclass field keeps native capture`, heldAfterSubDelete.includes('_nativeArray$of'), true);
    const heldDeferredComputedKey = await transform(`let stash;
      class C extends Array {
        static [(() => { stash = () => C.read; return 'read'; })()]() { return this.of(1); }
      } export const r = stash();`);
    check(`${ host }/deferred callback inside computed key keeps native capture`, heldDeferredComputedKey.includes('_nativeArray$of'), true);
    const dynamicNestedThisAliasWrite = await transform(`class L extends Array {
      static table = {};
      static setup(key) { const self = this; self[key].enabled = true; }
    } L.setup('table'); export const r = L.from([1])[0];`);
    check(`${ host }/nested dynamic-key write on this alias keeps unrelated Array.from polyfill`, dynamicNestedThisAliasWrite.includes('@core-js/pure/actual/array/from'), true);
    const knownKeyThisAliasWrite = await transform(`class L extends Array {
      static setup() { const self = this, key = 'enabled'; self[key] = true; self[Symbol.iterator] = function () {}; }
    } L.setup(); export const r = L.from([1])[0];`);
    check(`${ host }/known-key and Symbol.iterator write on this alias keep Array.from polyfill`, knownKeyThisAliasWrite.includes('@core-js/pure/actual/array/from'), true);
    const separateConfigObjWrite = await transform(`class L extends Array {
      static config = {};
      static setup() { const cfg = this.config; cfg.from = 7; }
    } L.setup(); export const r = L.from([1])[0];`);
    check(`${ host }/write to separate object from this.config keeps Array.from polyfill`, separateConfigObjWrite.includes('@core-js/pure/actual/array/from'), true);
    const unrelatedClassFromAfterSelfWrite = await transform(`class A extends Array {
      static install() { const self = this; self.from = () => 77; }
    } class B extends Array {} A.install(); export const r = B.from([1])[0];`);
    check(`${ host }/unrelated class keeps Array.from polyfill after sibling static this-alias write`, unrelatedClassFromAfterSelfWrite.includes('@core-js/pure/actual/array/from'), true);
    const uncalledSelfInstallKeepsNamedOfPolyfill = await transform(`class L extends Array {
      static install() { const self = this; self.of = () => 77; }
    } export const r = L.of(1)[0];`);
    check(`${ host }/uncalled static this-alias install keeps L.of polyfill`, uncalledSelfInstallKeepsNamedOfPolyfill.includes('@core-js/pure/actual/array/of'), true);
    const newCtorNameNoCapture = await transform(`class L extends Array {
      static read() { return this.of(1); }
    } export const r = new L().constructor.name;`);
    check(`${ host }/new L().constructor.name skips native capture`, newCtorNameNoCapture.includes('_nativeArray$of'), false);
    const definePropOnProtoNoCapture = await transform(`class L extends Array {
      static read() { return this.of(1); }
    } Object.defineProperty(L.prototype, 'x', { value: 1 }); export const r = L.read();`);
    check(`${ host }/Object.defineProperty on L.prototype skips native capture`, definePropOnProtoNoCapture.includes('_nativeArray$of'), false);
    const typeofProtoDynamicKeyNoCapture = await transform(`class L extends Array {
      static read() { return this.of(1); }
    } export function f(k) { return [typeof L.prototype[k], L.read()]; }`);
    check(`${ host }/typeof L.prototype[k] skips native capture`, typeofProtoDynamicKeyNoCapture.includes('_nativeArray$of'), false);
    const valueOfNameNoCapture = await transform(`class L extends Array {
      static read() { return this.of(1); }
    } const C = L.valueOf(); export const r = [C.name, L.read()];`);
    check(`${ host }/L.valueOf() skips native capture`, valueOfNameNoCapture.includes('_nativeArray$of'), false);
    await fs.outputFile(path.join(DIR, 'producer.mjs'), output);
    await fs.outputFile(path.join(DIR, 'borrower.mjs'), `import { borrowTry, make } from './producer.mjs';
      const [C, read] = make();
      const Other = globalThis.otherList;
      globalThis.early = [read.call(C) instanceof C, read.call(Other) instanceof Other];
      globalThis.earlyTry = borrowTry().call(Promise, () => 42);
      Array.of = () => 101;`);
    const main = path.join(DIR, 'start-borrow.mjs');
    await fs.outputFile(main, `Array.of = (...values) => values; globalThis.otherList = class extends Array {};
      Promise.try = () => -8;
      const { borrowTry, make } = await import('./producer.mjs');
      const late = make()[1].call(globalThis.otherList);
      export const r = [...globalThis.early, late, await globalThis.earlyTry, await borrowTry().call(Promise, () => 43)];
      export const effects = [];`);
    check(`${ host }/borrowed statics during module initialization`, await runInWorker(main, { strip: false }), 'OK|[true,true,101,42,43]|[]');
    const earlyWriter = `import './caller.mjs'; export function read(install) {
      function append(items) { items.push(Array); }
      const args = [Map, 'from', () => [71]];
      if (install) append((args)); Reflect.set(...args); return Array.from([1])[0];
    }`;
    await fs.outputFile(path.join(DIR, 'producer.mjs'), await transform(earlyWriter));
    await fs.outputFile(path.join(DIR, 'caller.mjs'), 'import { read } from "./producer.mjs"; globalThis.early = read(globalThis.install);');
    for (const install of [true, false]) {
      await fs.outputFile(main, `Array.from = () => [99]; globalThis.install = ${ install };
        await import('./producer.mjs'); export const r = globalThis.early; export const effects = [];`);
      check(`${ host }/early spread writer/${ install }`, await runInWorker(main, { strip: false }), `OK|${ install ? 71 : 1 }|[]`);
    }
  }
  for (const name of [
    'inherited-static-key-before-lookup',
    'inherited-static-skips-logical-install',
    'inherited-static-wrapped-receiver',
    'static-writer-calls/later-rebinding',
    'static-writer-calls/conditional-imported-method',
  ]) {
    const directory = path.join(import.meta.dirname, '../transpiler-fixtures/usage-pure', name);
    const source = await fs.readFile(path.join(directory, 'input.mjs'), 'utf8');
    const { plugins, parserOpts } = await loadBabelOptions(directory);
    const [[, options]] = plugins;
    const filename = parserOpts?.plugins?.includes('typescript') ? 'case.ts' : 'case.mjs';
    const babelOptions = { filename, configFile: false, babelrc: false, parserOpts, plugins: [[babelPlugin, options]] };
    for (const [host, transform] of [
      ['babel', async code => (await transformAsync(code, babelOptions)).code],
      ['unplugin', code => createUnplugin(options).transform(code, filename)?.code ?? code],
    ]) {
      const first = await transform(source);
      const second = await transform(first);
      check(`${ name }/${ host } second pass`, second, first);
      check(`${ name }/${ host } third pass`, await transform(second), first);
    }
  }
  // the cases are independent - each writes its own files and reports its own checks - so a few run
  // at once: in sequence this one suite outlasts every other suite of the unit run
  let next = 0;
  async function takeCases() {
    while (next < cases.length) {
      const [name, body, expected, events, stripped = true, transformed = expected, setup, strippedTransformed = transformed] = cases[next++];
      const source = scenarioSource(/^(?:export|import) /u.test(body) ? body : `export const effects = []; export const r = (() => { ${ body } })();`);
      // These targets already supply Promise and globalThis but still need the requested static.
      const modernSuper = name === 'inherited-native-base-super' || name === 'inherited-native-base-super-receiver';
      const chrome100 = name === 'promise' || name === 'borrowed-static-native-promise' || modernSuper;
      const options = chrome100 ? { ...OPTIONS, targets: { chrome: 100 } } : OPTIONS;
      const typed = name === 'wrapped-class' || name === 'borrowed-static-wrapped-this' || name === 'inherited-captured-check-as'
        || name === 'spread-installer-wrapped-operand' || name === 'wrapped-static-function-typed' || name.startsWith('wrapped-static-store/');
      const filename = typed ? 'input.ts' : 'input.mjs';
      const babelOptions = {
        filename,
        configFile: false,
        babelrc: false,
        parserOpts: { plugins: typed ? ['typescript'] : [], createParenthesizedExpressions: typed },
        plugins: [[babelPlugin, options]],
      };
      const babel = (await transformAsync(source, babelOptions)).code;
      const single = createUnplugin(options).transform(source, filename)?.code ?? source;
      const plugin = createUnplugin(options);
      const pre = plugin.transform(source, filename, 'pre')?.code ?? source;
      const post = plugin.transform(pre, filename, 'post')?.code ?? pre;
      if (name === 'loop-install-wrapped-first-owner') {
        for (const [host, output] of [['babel', babel], ['unplugin', single]]) {
          check(`${ name }/${ host } guaranteed install`, output.includes('@core-js/pure/actual/array/from'), false);
        }
      }
      if (modernSuper || name.startsWith('inherited-conditional-') || name.startsWith('observed-static-write/')) {
        check(`${ name }/Babel second pass`, (await transformAsync(babel, babelOptions)).code, babel);
        check(`${ name }/unplugin second pass`, createUnplugin(options).transform(single, filename)?.code ?? single, single);
        for (const [host, output] of [['babel', babel], ['unplugin', single]]) {
          if (modernSuper) check(`${ name }/${ host } uses its native base`, output.includes('@core-js/pure/actual/global-this'), false);
          switch (name) {
            case 'observed-static-write/dynamic-method-identity':
              check(
                `${ name }/${ host } compares method values directly`,
                /get-own-property-descriptor|["']from["']\s+in\s+Array/u.test(output),
                false,
              );
              break;
            case 'inherited-conditional-overridden-static-other-write':
            case 'inherited-conditional-local-receiver-alias':
            case 'inherited-conditional-local-receiver-alias-computed':
            case 'inherited-conditional-deleted-computed-override':
            case 'inherited-conditional-mixed-computed-static':
            case 'inherited-conditional-mixed-receiver-alias': {
              const entries = output.match(/@core-js\/pure\/actual\/range-error[^"']*/gu) ?? [];
              const narrow = name.startsWith('inherited-conditional-local-') || name.endsWith('-other-write');
              const suffix = narrow ? '/is-error' : '';
              check(`${ name }/${ host } inherited entry`, entries.join(','), `@core-js/pure/actual/range-error${ suffix }`);
              break;
            }
            case 'inherited-conditional-selected-field-early-class':
            case 'inherited-conditional-selected-field-early-method':
            case 'inherited-conditional-selected-field-early-write':
            case 'inherited-conditional-selected-field-late-write':
            case 'inherited-conditional-selected-field-early-parent':
            case 'inherited-conditional-selected-field-foreign-parent':
            case 'inherited-conditional-selected-field-early-block-write':
            case 'inherited-conditional-selected-field-late-block-write':
            case 'inherited-conditional-selected-field-early-get':
            case 'inherited-conditional-selected-field-early-super':
            case 'inherited-conditional-selected-field-late-alias':
            case 'inherited-conditional-selected-field-dormant':
            case 'inherited-conditional-selected-field-early-this':
            case 'inherited-conditional-selected-field-late-this':
            case 'inherited-conditional-selected-field-getter':
            case 'inherited-conditional-selected-field-dead':
              check(
                `${ name }/${ host } observes the inherited implementation`,
                /["']@core-js\/pure\/actual\/range-error["']/u.test(output),
                name.includes('-early-'),
              );
              break;
            case 'inherited-conditional-selected-base':
            case 'inherited-conditional-selected-base-overridden':
            case 'inherited-conditional-selected-delete-before':
            case 'inherited-conditional-selected-delete-after':
              check(
                `${ name }/${ host } carries the selected method`,
                /["']@core-js\/pure\/actual\/range-error["']/u.test(output),
                name.endsWith('-base') || name.endsWith('-before'),
              );
              break;
            case 'inherited-conditional-private-name':
              check(`${ name }/${ host } needs no public static`, output.includes('@core-js/pure/actual/range-error'), false);
              break;
            case 'inherited-conditional-exported-range-error':
              check(`${ name }/${ host } namespace`, output.match(/@core-js\/pure\/actual\/range-error[^"']*/gu)?.join(','), '@core-js/pure/actual/range-error');
              check(`${ name }/${ host } reads its receiver`, output.includes('return this.isError(x);'), true);
              break;
            case 'inherited-conditional-cross-frame-required':
              check(`${ name }/${ host } guaranteed install`, output.includes('@core-js/pure/actual/object/group-by'), false);
              break;
            case 'inherited-conditional-parameter-namespace':
              check(`${ name }/${ host } selected Map entry`, output.match(/@core-js\/pure\/actual\/map[^"']*/gu)?.join(','), '@core-js/pure/actual/map');
              break;
          }
        }
      }
      for (const [host, output] of [['native', source], ['babel', babel], ['unplugin', single], ['pre+post', post]]) {
        if (repeatsDefaultPass(host)) continue;
        // SWC's ES2015 lowering reads this before a derived constructor that never calls super,
        // re-reads a getter-reassigned binding in raw `C.from?.()`, and drops `this` on `(x?.y.m)()`.
        const stages = name === 'spread-installer-derived-return-skips-field'
          || name === 'observed-static-write/sealed-optional-nested-method-call'
          || host === 'native' && (name === 'borrowed-optional-static-call' || name === 'observed-static-write/sealed-optional-tail-method-call'
            || name === 'observed-static-write/optional-call-getter-rebinds-receiver')
          ? [false] : host === 'native' ? [true] : [false, true];
        for (const lowered of stages) {
          const code = lowered || typed ? (await lower(output, {
            filename,
            jsc: { parser: { syntax: typed ? 'typescript' : 'ecmascript' }, target: lowered ? 'es2015' : 'es2022' },
            module: { type: 'es6' },
          })).code : output;
          const id = index++;
          let file = path.join(DIR, `case-${ id }.mjs`);
          const needsBrand = host === 'native' && body.includes('isError');
          await fs.outputFile(file, needsBrand ? nativeErrorBrandImport + code : code);
          if (setup) {
            // The dispatcher captures the original native at import time in each fresh worker.
            const moduleURL = JSON.stringify(pathToFileURL(file).href);
            file = path.join(DIR, `setup-${ id }.mjs`);
            await fs.outputFile(file, `${ setup }\nexport const { r, effects } = await import(${ moduleURL });`);
          }
          for (const strip of host === 'native' || !stripped ? [false] : [false, true]) {
            check(
              `${ name }/${ host }/${ lowered }/${ strip }`,
              await runInWorker(file, { strip, nativeAlias: needsBrand || (name.startsWith('inherited-optional-self') ? false : undefined) }),
              `OK|${ JSON.stringify(host === 'native' ? expected : strip ? strippedTransformed : transformed) }|${ JSON.stringify(events) }`,
            );
          }
        }
      }
    }
  }
  // a throw stops the other lanes from taking new cases, as the plain loop stopped at it, and fails the
  // suite once the cases already started have finished with the directory in place
  const lanes = await Promise.allSettled(Array.from({ length: CONCURRENT_CASES }, async () => {
    try {
      await takeCases();
    } catch (error) {
      next = cases.length;
      throw error;
    }
  }));
  const failed = lanes.find(lane => lane.status === 'rejected');
  if (failed) throw failed.reason;
} finally {
  await fs.remove(DIR);
}
finish();
