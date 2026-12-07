// A consumed navigation reads its live source once; later writes cannot widen an earlier read.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { transform as lower } from '@swc/core';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { importSet } from '../transpiler-differential/harness.mjs';
import { transformPrePost } from '../unplugin/phase-imports.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('mutated-receiver-reads-runtime');
const TMP = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(TMP);
const DIR = await fs.mkdtemp(path.join(TMP, 'mutated-receiver-reads-'));
let count = 0;

const foreign = `const flag = false; const other = {}; const runtimeRealm = Function('return this')();
  const foreign = { get Array() { effects.push('Array'); return {
    get prototype() { effects.push('prototype'); return Array.prototype; }
  }; } };
  const custom = { get Array() { effects.push('Array'); return { get prototype() { effects.push('prototype'); return {
    get at() { effects.push('at'); runtimeRealm.self = {}; return function () { return 17; }; },
    get includes() { effects.push('includes'); return function () { return 23; }; },
    get extra() { effects.push('extra'); return 31; }
  }; } }; } };`;
async function babelOutput(source, options) {
  return (await transformAsync(source, {
    filename: 'input.mjs',
    configFile: false,
    babelrc: false,
    plugins: [[babelPlugin, options]],
  })).code;
}

const cases = [
  ['computed and named global stores', 'function install() { globalThis.Promise = { marker: "named" }; } '
    + 'function read() { return Promise.marker; } const key = ["Pro", "mise"].join(""); '
    + 'globalThis[key] = { marker: "computed" }; r = [read(), (install(), read())];', ['computed', 'named'], []],
  ['declaration', 'globalThis.self = foreign; const { prototype: { at } } = self.Array; r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['assignment', 'globalThis.self = foreign; let at; ({ prototype: { at } } = self.Array); r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['identifier-root', 'globalThis.self = foreign; const { Array: { prototype: { at } } } = self; '
    + 'r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['rewritten-rhs', 'globalThis.self = foreign; let at; ({ prototype: { at } } = (effects.push("prefix"), globalThis.self.Array)); '
    + 'r = at.call([3, 4], -1);', 4, ['prefix', 'Array', 'prototype']],
  ['bodyless', 'globalThis.self = foreign; let at; if (!flag) ({ prototype: { at } } = self.Array); r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['sequence', 'globalThis.self = foreign; let at; (({ prototype: { at } } = self.Array), effects.push("after")); '
    + 'r = at.call([3, 4], -1);', 4, ['Array', 'prototype', 'after']],
  ['default', 'globalThis.self = foreign; const { prototype: { at = () => 17 } } = self.Array; r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['for-init', 'globalThis.self = foreign; for (const { prototype: { at } } = self.Array; !r;) r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['cloned-body', 'globalThis.self = foreign; const out = []; for (const value of [3]) { const { prototype: { at } } = self.Array; '
    + 'out.push(at.call([value], 0)); } r = out;', [3], ['Array', 'prototype']],
  ['null-receiver', 'globalThis.self = null; try { const { prototype: { at } } = self.Array; r = at; } catch (error) { r = error.name; }', 'TypeError', []],
  ['assignment-null', 'globalThis.self = null; let at; try { ({ prototype: { at } } = self.Array); } catch (error) { r = error.name; }', 'TypeError', []],
  ['iterator-null', 'globalThis.self = { inner: null }; try { const { inner: { [Symbol.iterator]: method } } = self; r = method; } '
    + 'catch (error) { r = error.name; }', 'TypeError', []],
  ['iterator-assignment-null', 'globalThis.self = { inner: null }; let method; try { ({ inner: { [Symbol.iterator]: method } } = self); } '
    + 'catch (error) { r = error.name; }', 'TypeError', []],
  [
    'sibling-getter',
    'globalThis.self = custom; const { prototype: { at, includes, extra } } = self.Array; r = [at(), includes(), extra];',
    [17, 23, 31],
    ['Array', 'prototype', 'at', 'includes', 'extra'],
  ],
  ['sibling-assignment', 'globalThis.self = custom; let at, includes, extra; ({ prototype: { at, includes, extra } } = self.Array); '
    + 'r = [at(), includes(), extra];', [17, 23, 31], ['Array', 'prototype', 'at', 'includes', 'extra']],
  [
    'computed-hop',
    'globalThis.self = custom; const { [(effects.push("key"), "prototype")]: { at } } = self.Array; r = at();',
    17,
    ['Array', 'key', 'prototype', 'at'],
  ],
  ['prefix-assignment', 'globalThis.self = foreign; let at; ({ prototype: { at } } = (effects.push("prefix"), self.Array)); '
    + 'r = at.call([3, 4], -1);', 4, ['prefix', 'Array', 'prototype']],
  [
    'reassigned user capture',
    'import values from "@core-js/pure/actual/object/values"; import realm from "@core-js/pure/actual/global-this"; '
      + 'let _nativeglobalThis$Object = (function (object, key) { return object[key]; })(realm, "Object"); '
      + '_nativeglobalThis$Object = {}; export function use(target) { '
      + 'return (target != null && target === _nativeglobalThis$Object ? { values } : target).values(); } r = use([3]).next().value;',
    3,
    [],
    'instance/values',
  ],
  [
    'local function in a heritage guard',
    'import values from "@core-js/pure/actual/object/values"; import realm from "@core-js/pure/actual/global-this"; '
      + 'const _nativeglobalThis$Object = (function (object, key) { return object[key]; })(realm, "Object"); '
      + 'function getPrototypeOf() { return null; } export function use(target) { '
      + 'return (target != null && getPrototypeOf(target) === _nativeglobalThis$Object ? { values } : target).values().next().value; } r = use([3]);',
    3,
    [],
    'instance/values',
  ],
  ['early-keys', 'r = Object.keys({ a: 1 }).at(0); if (flag) globalThis.Object = other;', 'a', [], 'array/instance/at'],
  ['early-inert', 'const box = { read() { return [3]; } }; Object.keys(box); r = box.read().at(0); '
    + 'if (flag) globalThis.Object = other;', 3, [], 'array/instance/at'],
  ['early-atob', 'r = atob("YWI=").at(-1); if (flag) globalThis.atob = other;', 'b', [], 'string/instance/at'],
  ['early-alias', 'const from = Array.from; r = from([3]).at(0); if (flag) globalThis.Array = other;', 3, [], 'array/instance/at'],
  ['early-pattern-alias', 'const { from } = Array; r = from([3]).at(0); if (flag) globalThis.Array = other;', 3, [], 'array/instance/at'],
  ['early-property', 'r = Number.MAX_SAFE_INTEGER.toString().at(0); if (flag) globalThis.Number = other;', '9', [], 'string/instance/at'],
  ['early-prototype', 'const proto = { at: 13 }; r = Object.create(proto).at; if (flag) globalThis.Object = other;', 13, []],
  ['deferred', 'function read() { return Object.keys({ a: 1 }).at(0); } globalThis.Object = { keys() { return "bc"; } }; '
    + 'r = read();', 'b', [], 'instance/at'],
  ['shadow', 'const self = foreign; const { prototype: { at } } = self.Array; r = at.call([3, 4], -1);', 4, ['Array', 'prototype']],
  ['rebound-local', 'let list = [3]; Object.defineProperty(list, "at", { get() { effects.push("at"); list = []; return () => 17; } }); '
    + 'Object.defineProperty(list, "flat", { get() { effects.push("flat"); return () => 23; } }); '
    + 'const { at, flat } = list; r = [at(), flat()];', [17, 23], ['at', 'flat']],
];

try {
  for (const [name, body, result, effects, typedEntry] of cases) {
    const source = scenarioSource(`export let r; export const effects = []; ${ body }`);
    for (const method of ['usage-global', 'usage-pure']) {
      const options = { method, version: '4.0', targets: { ie: 11 } };
      const babel = await babelOutput(source, options);
      const plugin = createUnplugin(options);
      const single = createUnplugin(options).transform(source, 'input.mjs')?.code ?? source;
      const pre = plugin.transform(source, 'input.mjs', 'pre')?.code ?? source;
      const post = plugin.transform(pre, 'input.mjs', 'post')?.code ?? pre;
      check(`${ name }/${ method }/phase imports`, JSON.stringify([...importSet(post)].sort()), JSON.stringify([...importSet(single)].sort()));
      for (const [host, output] of [['native', source], ['babel', babel], ['unplugin', single], ['pre+post', post]]) {
        if (host === 'native' && method === 'usage-pure' || repeatsDefaultPass(host)) continue;
        if (host !== 'native' && method === 'usage-pure' && typedEntry) {
          check(`${ name }/${ host }/receiver type`, [...importSet(output)].some(entry => entry.endsWith(`/${ typedEntry }`)), true);
        }
        if (name === 'early-prototype') {
          check(`${ host }/${ method }/known own value`, [...importSet(output)].some(entry => entry.endsWith('/instance/at')), false);
        }
        const file = path.join(DIR, `case-${ count++ }.mjs`);
        await fs.outputFile(file, `${ foreign }\n${ output }`);
        const expected = `OK|${ JSON.stringify(result) }|${ JSON.stringify(effects) }`;
        check(`${ name }/${ method }/${ host }/full`, await runInWorker(file, { strip: false }), expected);
        if (host !== 'native') check(`${ name }/${ method }/${ host }/stripped`, await runInWorker(file), expected);
      }
    }
  }

  // A constructor and a newly standardized static have different target floors.
  const staticRead = 'const value = Promise.withResolvers(); if (patch) globalThis.Promise = Shim; return typeof value.resolve;';
  const qualifiedRead = 'const value = globalThis.Promise.withResolvers(); if (patch) Object.assign(globalThis, { Promise: Shim, extra: 1 }); '
    + 'return typeof value.resolve;';
  const tag = 'return value === Shim ? "shim" : typeof value;';
  const restore = 'const saved = Object.getOwnPropertyDescriptor(globalThis, "Promise")?.value; const seen = Promise; '
    + 'let method; try { method = typeof Promise.withResolvers().resolve; } catch (error) { method = error.name; } '
    + 'if (patch) { try { globalThis.Promise = Shim; } finally { globalThis.Promise = saved; } } return [typeof seen, method];';
  const restored = [['function', 'function'], ['function', 'function']];
  const nested = 'const { Promise: { withResolvers } } = globalThis; const value = withResolvers.call(Promise); '
    + 'if (patch) globalThis.Promise = Shim; return typeof value.resolve;';
  // A fresh pass must keep the array's missing instance method visible after the constructor is replaced.
  function arrayShim(expression) {
    return `let value; try { ${ expression } } catch (error) { value = error.name; }
      if (patch) globalThis.Object = []; return value;`;
  }
  const repeats = [
    [
      'constructor argument is evaluated once and reads replaced statics in order',
      'function make() { effects.push("make"); return Array; } const pair = (({ from, of }) => [from([4])[0], of(5)[0]])(make()); '
        + 'if (patch) globalThis.Array = { get from() { effects.push("from"); return () => [23]; }, '
        + 'get of() { effects.push("of"); return () => [29]; } }; return pair;',
      [[4, 5], [23, 29]],
      'Array.from',
      true,
      { ie: 11 },
      '',
      ['make', 'make', 'from', 'of'],
    ],
    [
      'nested constructor and iterator from the same realm',
      'const { Set: { name }, [Symbol.iterator]: iterator } = globalThis.Set ? globalThis : globalThis; '
        + 'if (patch) globalThis.Set = { name: "installed" }; return [name, typeof iterator];',
      [['Set', 'undefined'], ['installed', 'undefined']],
      'Set',
      true,
    ],
    [
      'loop element returned by a replaced invoker',
      'function make() { effects.push("make"); return Array; } let result; '
        + 'for (const { from: { name } } of [Reflect.apply(make, null, [])]) { const Array = 23; result = [name, Array]; } '
        + 'globalThis.Reflect = patch ? { apply() { effects.push("custom"); return { from: { name: "installed" } }; } } : original; return result;',
      [['from', 23], ['installed', 23]],
      'Array.from',
      true,
      { ie: 11 },
      'const original = Reflect;',
      ['make', 'custom'],
    ],
    [
      'nested instance and static share a captured constructor',
      'const { Array: { prototype: { flat }, of } } = self; const result = [typeof flat, typeof of]; '
        + 'if (patch) globalThis.self = { Array: { prototype: { flat: 17 }, of: null } }; return result;',
      [['function', 'function'], ['number', 'object']],
      'Array.of',
      true,
      { ie: 11 },
    ],
    [
      'optional static call inside another method call',
      'let held; const value = (effects.push("owner"), held = globalThis)?.Array.from([7]).at(0); '
        + 'if (patch) globalThis.Array = { from() { return [23]; } }; return [value, held === globalThis];',
      [[7, true], [23, true]],
      'Array.from',
      true,
      { ie: 11 },
      '',
      ['owner', 'owner'],
    ],
    [
      'nested static through an assigned realm object',
      'let held; const { Array: { from } } = (held = globalThis.self); const result = [typeof from, held === globalThis]; '
        + 'if (patch) globalThis.self = { Array: { from: 17 } }; return result;',
      [['function', true], ['number', false]],
      'Array.from',
      true,
      { ie: 11 },
    ],
    [
      'optional factory assigned before the read',
      'let factory; if (true) factory = () => (effects.push("factory"), globalThis); '
        + 'const value = factory?.().Array.from([7])[0]; if (patch) globalThis.Array = { from() { return [23]; } }; return value;',
      [7, 23],
      'Array.from',
      true,
      { ie: 11 },
      '',
      ['factory', 'factory'],
    ],
    [
      'static and rest follow the stored constructor',
      'const { Array: { from, ...rest } } = globalThis; const value = typeof from; '
        + 'if (patch) globalThis.Array = { from: 17 }; return [value, "from" in rest];',
      [['function', false], ['number', false]],
      'Array.from',
      true,
      { ie: 11 },
    ],
    [
      'getter before rest runs once across a constructor write',
      'const obj = { get ctor() { effects.push("get"); return Array; }, keep: 3 }; let from, rest; '
        + 'const rhs = ({ ctor: { from }, ...rest } = obj); const value = [typeof from, rhs === obj, rest.keep]; '
        + 'if (patch) globalThis.Array = { from: 17 }; return value;',
      [['function', true, 3], ['number', true, 3]],
      'Array.from',
      true,
      { ie: 11 },
      '',
      ['get', 'get'],
    ],
    [
      'destructured static through assigned realm',
      'let held; const { from } = (held = globalThis.self).Array; '
        + 'const value = [typeof from, held === globalThis]; if (patch) globalThis.self = { Array: { from: 17 } }; return value;',
      [['function', true], ['number', false]],
      'Array.from',
      true,
      { ie: 11 },
    ],
    [
      'unconsumed constructor patterns keep native properties',
      'const { Set: { union }, Map: { custom } } = globalThis; if (patch) globalThis.Map = { custom: 17 }; '
        + 'return [typeof union, typeof custom];',
      [['undefined', 'undefined'], ['undefined', 'number']],
      [],
      true,
      { ie: 11 },
    ],
    ['native constructor', staticRead, ['function', 'string'], 'Promise.withResolvers'],
    [
      'static returned before the realm factory changes',
      'let getRealm = () => globalThis; const C = getRealm().Array; getRealm = () => ({}); const value = C.of(7)[0]; '
        + 'globalThis.Array = patch ? { of() { return [23]; } } : originalArray; return value;',
      [7, 23],
      'Array.of',
      true,
      { ie: 11 },
      'const originalArray = Array;',
    ],
    [
      'constructor saved through a sequence',
      'if (effects.length >= 0) { var realm = globalThis; } const C = (effects.push("read"), realm).Array; '
        + 'const value = C.of(7)[0]; globalThis.Array = patch ? { of() { return [23]; } } : originalArray; return value;',
      [7, 23],
      'Array.of',
      true,
      { ie: 11 },
      'const originalArray = Array;',
      ['read', 'read'],
    ],
    [
      'method name behind a realm alias',
      'const { name } = globalThis.self.Array.of; globalThis.self = patch ? { Array: { of: function custom() {} } } : originalSelf; return name;',
      ['of', 'custom'],
      'Array.of',
      true,
      { ie: 11 },
      'const originalSelf = globalThis.self = globalThis;',
    ],
    [
      'property replaced before destructuring',
      'const store = { value: Math }; store.value = Array; const { value: C } = store; const value = C.of(7)[0]; '
        + 'globalThis.Math = patch ? {} : originalMath; return value;',
      [7, 7],
      'Array.of',
      true,
      { ie: 11 },
      'const originalMath = Math;',
    ],
    [
      'computed realm alias preserves the installed constructor',
      'const k = "self"; const { [k]: g } = globalThis; const type = typeof g.Map.groupBy; '
        + 'if (patch) globalThis.self = { Map: { groupBy: 17 } }; return type;',
      ['function', 'number'],
      'Map.groupBy',
      true,
      { ie: 11 },
    ],
    ...['globalThis && self', 'self || globalThis', 'self ?? globalThis'].map(source => [
      `nested static from ${ source }`,
      `const { Array: { of } } = ${ source }; const value = of(7)[0]; `
        + 'if (patch) globalThis.self = { Array: { of() { return [23]; } } }; return value;',
      [7, 23],
      'Array.of',
      true,
      { ie: 11 },
    ]),
    [
      'loop header evaluates its receiver before either binding',
      'let result; for (var before = effects.push("before"), { Map, Set } = (effects.push(typeof Map, typeof Set), globalThis), '
        + 'after = effects.push("after"); !result;) result = [typeof Map, typeof Set]; if (patch) globalThis.Set = 17; return result;',
      [['function', 'function'], ['function', 'number']],
      'Map.groupBy',
      true,
      { ie: 11 },
      '',
      ['before', 'undefined', 'undefined', 'after', 'before', 'undefined', 'undefined', 'after'],
    ],
    [
      'array-wrapped realm constructor with a default',
      'const fallback = {}; const [{ Map: C } = fallback] = [globalThis]; const result = typeof C.groupBy; '
        + 'if (patch) globalThis.Map = { groupBy: 17 }; return result;',
      ['function', 'number'],
      'Map.groupBy',
      true,
      { ie: 11 },
    ],
    [
      'realm constructor assignments around an iterator read',
      'const sink = { set left(value) { effects.push("left"); }, set middle(value) { effects.push("middle"); }, '
        + 'set right(value) { effects.push(typeof value === "function" ? "initial" : value); } }; '
        + '({ Set: { custom: sink.left }, [Symbol.iterator]: sink.middle, Map: { groupBy: sink.right } } = globalThis); '
        + 'if (patch) globalThis.Map = { groupBy: 17 }; return effects.length;',
      [3, 6],
      'Map.groupBy',
      true,
      { ie: 11 },
      '',
      ['left', 'middle', 'initial', 'left', 'middle', 17],
    ],
    [
      'presence before deletion',
      'const present = (effects.push("key"), "Promise") in (effects.push("realm"), globalThis); '
        + 'if (patch) delete globalThis.Promise; return present;',
      [true, false],
      'Promise',
      true,
      { ie: 11 },
      '',
      ['key', 'realm', 'key', 'realm'],
    ],
    [
      'present property written undefined',
      'const present = "Promise" in globalThis; const value = typeof Promise; if (patch) globalThis.Promise = undefined; return [present, value];',
      [[true, 'function'], [true, 'undefined']],
      'Promise',
      true,
    ],
    [
      'own static before a constructor store',
      'Promise.withResolvers = () => "own"; const value = Promise.withResolvers(); if (patch) globalThis.Promise = Shim; return value;',
      ['own', 'own'],
      'Promise',
      true,
    ],
    [
      'guarded install with a second store',
      'if (typeof Promise === "undefined") globalThis.Promise = Shim; const value = Promise.withResolvers(); '
        + 'if (patch) globalThis.Promise = Shim; return typeof value.resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
      true,
    ],
    [
      'constructor name',
      'const first = Promise.name; const { name: second } = Promise; const { Promise: { name: third } } = globalThis; '
        + 'if (patch) globalThis.Promise = Shim; return [first, second, third].map(value => value === "Shim" ? "stored" : typeof value);',
      [['string', 'string', 'string'], ['stored', 'stored', 'stored']],
      'Promise',
      true,
    ],
    [
      'selected host constructor',
      'const root = typeof window !== "undefined" ? window : global; const Old = root.URL; const path = new Old("http://a.b/c").pathname; '
        + 'if (patch) root.URL = class { pathname = "stored"; }; return path;',
      ['/c', 'stored'],
      'URL',
      true,
    ],
    [
      'selected host written undefined',
      'const root = typeof window !== "undefined" ? window : global; const value = root.Promise; if (patch) root.Promise = undefined; return typeof value;',
      ['function', 'undefined'],
      'Promise',
      true,
    ],
    [
      'optional constructor with computed key',
      'const value = globalThis?.[(effects.push("key"), "Promise")]?.withResolvers(); if (patch) globalThis.Promise = Shim; return typeof value?.resolve;',
      ['function', 'string'],
      'Promise',
      true,
      { ie: 11 },
      '',
      ['key', 'key'],
    ],
    [
      'closed getter called before and after the store',
      'const get = () => Promise; const first = get(); if (patch) globalThis.Promise = Shim; const last = get(); '
        + 'return [first === Shim ? "stored" : typeof first, last === Shim ? "stored" : typeof last];',
      [['function', 'stored'], ['stored', 'stored']],
      'Promise',
      true,
    ],
    [
      'selected destructuring fallback',
      'const { withResolvers } = Promise || Shim; const value = withResolvers.call(Promise || Shim); '
        + 'if (patch) globalThis.Promise = undefined; return typeof value.resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
      true,
    ],
    [
      'static extraction before the outer rest',
      'const { Promise: { withResolvers }, ...rest } = globalThis; const value = withResolvers.call(Promise); '
        + 'if (patch) globalThis.Promise = Shim; return [typeof value.resolve, rest[16], "Promise" in rest];',
      [['function', 42, false], ['string', 42, false]],
      'Promise.withResolvers',
      true,
    ],
    [
      'constructor saved through a container or returned by a function',
      'const env = { C: window.Promise }; const get = () => window.Promise; '
        + 'const values = [typeof env.C.withResolvers().resolve, typeof get().withResolvers().resolve]; '
        + 'if (patch) globalThis.window = { Promise: Shim }; return values;',
      [['function', 'function'], ['string', 'string']],
      'Promise',
      true,
      { ie: 11 },
      'globalThis.window = globalThis;',
    ],
    [
      'assigned constructor alias',
      'let P; P = Promise; const value = P.withResolvers(); if (patch) globalThis.Promise = Shim; return typeof value.resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
      true,
    ],
    [
      'nullish captured constructor',
      'if (!patch) globalThis.Promise = null; const P = globalThis.Promise; const optional = typeof P?.withResolvers; '
        + 'try { return [optional, typeof P.withResolvers]; } catch (error) { return [optional, error.name]; }',
      [['undefined', 'TypeError'], ['undefined', 'TypeError']],
      'Promise.withResolvers',
      true,
      { chrome: 100 },
      'globalThis.Promise = null;',
    ],
    ...[
      ['alias', 'const P = globalThis.Promise;'],
      ['default', 'const { Promise: P = Shim } = globalThis;'],
      ['local subclass', 'class P extends globalThis.Promise {}'],
    ].map(([label, capture]) => [
      `restored constructor/${ label }`,
      `const saved = Object.getOwnPropertyDescriptor(globalThis, "Promise").value; ${ capture }
      if (patch) { try { globalThis.Promise = Shim; } finally { globalThis.Promise = saved; } }
      return typeof P.withResolvers().resolve;`,
      ['function', 'function'],
      'Promise.withResolvers',
      true,
      { ie: 11 },
    ]),
    [
      'computed key after nullish store',
      'let value; try { const { [(effects.push("key"), "withResolvers")]: fn, ...rest } = Promise; value = [typeof fn, "withResolvers" in rest]; } '
        + 'catch (error) { value = error.name; } if (patch) globalThis.Promise = undefined; return value;',
      [['function', false], 'TypeError'],
      'Promise.withResolvers',
      true,
      { chrome: 100 },
      '',
      ['key'],
    ],
    ...[
      ['iteration', 'let value; for (const { Array: { from } } of [self]) value = from([7])[0];'],
      ['default', 'function get({ Array: { from } } = self) { return from([7])[0]; } const value = get();'],
    ].map(([label, read]) => [
      `replaced realm/${ label }`,
      `${ read } if (patch) globalThis.self = { Array: { from: () => [9] } }; return value;`,
      [7, 9],
      'Array.from',
      true,
      { ie: 11 },
    ]),
    [
      'constructor alias from replaced realm',
      'const P = self.Promise; const value = P.withResolvers(); if (patch) globalThis.self = { Promise: Shim }; return typeof value.resolve;',
      ['function', 'string'],
      'Promise',
      true,
    ],
    [
      'independent method and realm stores',
      'const P = self.Promise; const first = P.withResolvers(); if (patch) Promise.withResolvers = () => ({ resolve: 17 }); '
        + 'const second = P.withResolvers(); if (patch) globalThis.self = { Promise: Shim }; return [typeof first.resolve, typeof second.resolve];',
      [['function', 'number'], ['string', 'string']],
      'Promise.withResolvers',
      true,
    ],
    ...['self', 'window'].map(realm => [
      `replaced ${ realm } with modern target`,
      `const { Promise: { withResolvers } } = ${ realm }; const first = withResolvers.call(${ realm }.Promise);
      const second = ${ realm }.Promise.withResolvers(); if (patch) globalThis.${ realm } = { Promise: Shim };
      return [typeof first.resolve, typeof second.resolve];`,
      [['function', 'function'], ['string', 'string']],
      'Promise.withResolvers',
      true,
      { chrome: 100 },
      'globalThis.window = globalThis;',
    ]),
    [
      'native slots on missing window',
      'let value; try { const { Promise: P, Object: { keys } } = window; value = [typeof P, typeof keys]; } catch (error) { value = error.name; } '
        + 'if (patch) globalThis.window = { Promise: 17, Object: { keys: 42 } }; return value;',
      ['ReferenceError', ['number', 'number']],
      'window',
      true,
      { chrome: 100 },
    ],
    [
      'store through missing window',
      'let value = "ok"; try { window.Promise = Shim; } catch (error) { value = error.name; } '
        + 'if (patch) globalThis.window = {}; return [value, globalThis.Promise === Shim];',
      [['ReferenceError', false], ['ok', false]],
      'window',
      true,
    ],
    ...[
      ['missing', 'class extends raw {}', 'TypeError'],
      ['own', 'class extends raw { static withResolvers() { return this; } }', 'receiver'],
      ['inherited', 'class extends Parent {}', 'receiver'],
      ['shadowed', 'class extends Parent { static withResolvers = undefined; }', 'TypeError'],
    ].map(([label, replacement, expected]) => [
      `replacement subclass/${ label }`,
      'const raw = Object.getOwnPropertyDescriptor(globalThis, "Promise").value; const same = Promise === raw; '
        + 'let result; try { const cap = Promise.withResolvers(); result = cap === raw ? "receiver" : cap.promise.constructor === raw; } '
        + 'catch (error) { result = error.name; } if (patch) { class Parent extends raw { static withResolvers() { return this; } } '
        + `window.Promise = ${ replacement }; } return [same, result];`,
      [[true, true], [true, expected]],
      'Promise.withResolvers',
      false,
      { chrome: 100 },
      'globalThis.window = globalThis;',
    ]),
    [
      'outside constructor before the first local store',
      'if (patch) replaceExternally(); const raw = Object.getOwnPropertyDescriptor(globalThis, "Promise").value; '
        + 'const value = Promise.withResolvers(); if (patch) globalThis.Promise = Shim; return value.promise?.constructor === raw || value.resolve;',
      [true, 'shim'],
      'Promise.withResolvers',
      false,
      { chrome: 100 },
      'function replaceExternally() { globalThis.Promise = class extends Promise {}; }',
    ],
    ['captured constructor', qualifiedRead, ['function', 'string'], 'Promise.withResolvers'],
    ['captured missing constructor', qualifiedRead, ['function', 'string'], 'Promise', true],
    ['installed static', `Promise.withResolvers = () => ({ resolve: 7 }); ${ staticRead }`, ['number', 'number'], 'Promise.withResolvers'],
    ['restored missing global', restore, [['function', 'function'], ['undefined', 'TypeError']]],
    ['restored native constructor', restore, restored, 'Promise.withResolvers'],
    ['restored native on older target', restore, restored, 'Promise.withResolvers', false, { ie: 11 }],
    [
      'restored native getter',
      'const seen = Promise.withResolvers(); if (patch) { const saved = Object.getOwnPropertyDescriptor(globalThis, "Promise").value; '
        + 'Object.defineProperty(globalThis, "Promise", { configurable: true, get() { effects.push("get"); return saved; } }); } '
        + 'return typeof seen.resolve;',
      ['function', 'function'],
      'Promise.withResolvers',
    ],
    [
      'constructor alias',
      'const Native = self.Promise; if (patch) globalThis.Promise = Shim; return typeof Native.withResolvers().resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
    ],
    [
      'bare constructor alias',
      'const Native = Promise; if (patch) globalThis.Promise = Shim; return typeof Native.withResolvers().resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
    ],
    [
      'sibling statics',
      'const { withResolvers, try: attempt } = Promise; if (patch) globalThis.Promise = Shim; return [typeof withResolvers, typeof attempt];',
      [['function', 'function'], ['function', 'undefined']],
      ['Promise.withResolvers', 'Promise.try'],
    ],
    [
      'rest of constructor',
      'const { withResolvers, ...rest } = Promise; const value = withResolvers.call(Promise); if (patch) globalThis.Promise = Shim; '
        + 'return [typeof value.resolve, "withResolvers" in rest];',
      [['function', false], ['string', false]],
      'Promise.withResolvers',
    ],
    ...[
      ['pattern', 'const { Promise: P } = globalThis;'],
      ['default', 'const { Promise: P = Shim } = globalThis;'],
      ['selection', 'const P = globalThis.Promise || Shim;'],
      ['local subclass', 'class P extends globalThis.Promise {}'],
    ].map(([label, capture]) => [
      `captured static/${ label }`,
      `${ capture } const value = P.withResolvers(); if (patch) globalThis.Promise = Shim; return typeof value.resolve;`,
      ['function', 'string'],
      'Promise.withResolvers',
      true,
    ]),
    [
      'local heritage after a partial store',
      'class Local extends globalThis.Promise {} const value = Local.withResolvers(); '
        + 'if (patch) { try { Object.assign(globalThis, { Promise: Shim, later: 1 }); } catch (error) { effects.push(error.message); } } '
        + 'return value.promise?.constructor === Local || value.resolve;',
      [true, 'shim'],
      'Promise.withResolvers',
      true,
      { chrome: 100 },
      'Object.defineProperty(globalThis, "later", { set() { throw Error("later"); } });',
      ['later'],
    ],
    [
      'selected local fallback after undefined',
      'const P = globalThis.Promise || Shim; const value = P.withResolvers(); if (patch) globalThis.Promise = undefined; return typeof value.resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
    ],
    ...[
      ['alias', 'const realm = self; const result = realm.Map.groupBy([7], key);'],
      ['extraction', 'const M = self.Map; const { groupBy } = M; const result = groupBy.call(M, [7], key);'],
      ['destructured alias', 'const realm = self; const { Map: C } = realm; const result = C.groupBy([7], key);'],
      ['loop', 'let result; for (const realm of [self]) result = realm.Map.groupBy([7], key);'],
      ['default', 'function readMap(realm = self) { return realm.Map.groupBy([7], key); } const result = readMap();'],
    ].map(([label, read]) => [
      `static through a realm capture/${ label }`,
      `const key = value => value; ${ read } if (patch) globalThis.self = { Map: { groupBy() { return this; } } };
      return result === self.Map ? "stored" : result.get(7)[0];`,
      [7, 'stored'],
      'Map.groupBy',
      true,
      { ie: 11 },
    ]),
    ...[
      ['declaration', 'const { Promise: { withResolvers: fn }, extra, ...rest } = globalThis;'],
      ['assignment', 'let fn, extra, rest; ({ extra, Promise: { withResolvers: fn }, ...rest } = globalThis);'],
    ].map(([label, read]) => [
      `nested static with outer siblings and rest/${ label }`,
      `${ read } const result = fn.call(Promise); if (patch) globalThis.Promise = Shim;
      return [typeof result.resolve, extra, rest[16], "Promise" in rest, "extra" in rest];`,
      [['function', 13, 42, false, false], ['string', 13, 42, false, false]],
      'Promise.withResolvers',
      true,
      { chrome: 100 },
      'globalThis.extra = 13;',
    ]),
    [
      'rest bound to a replaced realm',
      'const { Promise: P, ...rest } = self; if (patch) globalThis.self = { Promise: Shim, next: 17 }; '
        + 'return [P === Shim ? "stored" : typeof P, rest.next ?? 0, "Promise" in rest];',
      [['function', 0, false], ['stored', 17, false]],
      'Promise',
      true,
    ],
    ...['self', 'realm'].map(source => [
      `nested rest on a restored realm after writing undefined/${ source }`,
      `const realm = self; const ctor = typeof realm.Promise; let result; try {
        const { Promise: { withResolvers }, ...rest } = ${ source }; result = [typeof withResolvers, rest[16]];
      } catch (error) { result = error.name; }
      if (patch) { globalThis.Promise = undefined; globalThis.self = globalThis; } return [ctor, result];`,
      [['function', ['function', 42]], ['undefined', 'TypeError']],
      'Promise',
      true,
    ]),
    [
      'passthrough nested property on a restored window',
      'const { Promise: { withResolvers }, Math: { floor } } = window; const result = withResolvers.call(window.Promise); '
        + 'if (patch) { globalThis.window = { Promise: Shim, Math: {} }; globalThis.window = globalThis; } return [typeof result.resolve, floor(1.7)];',
      [['function', 1], ['function', 1]],
      'Promise.withResolvers',
      true,
      { ie: 11 },
      'globalThis.window = globalThis;',
    ],
    ['nested static', nested, ['function', 'string'], 'Promise.withResolvers'],
    ['nested missing constructor', nested, ['function', 'string'], 'Promise', true],
    [
      'nested constructor rest',
      'const { Promise: { withResolvers, ...rest } } = globalThis; const value = withResolvers.call(Promise); '
        + 'if (patch) globalThis.Promise = Shim; return [typeof value.resolve, "withResolvers" in rest];',
      [['function', false], ['string', false]],
      'Promise',
      true,
    ],
    [
      'restored native nested rest',
      'const { Promise: { withResolvers, ...rest } } = globalThis; '
        + 'if (patch) { const saved = Object.getOwnPropertyDescriptor(globalThis, "Promise").value; '
        + 'try { globalThis.Promise = Shim; } finally { globalThis.Promise = saved; } } return [typeof withResolvers, rest.marker ?? 0];',
      [['function', 0], ['function', 17]],
      'Promise.withResolvers',
      true,
      { ie: 11 },
    ],
    ...['default', 'argument'].map(kind => [
      `nested parameter ${ kind }`,
      `function get({ Promise: { withResolvers: value } }${ kind === 'default' ? ' = globalThis' : '' }) { return value; }
      const method = get(${ kind === 'default' ? '' : 'globalThis' }); const value = method.call(Promise);
      const supplied = get({ Promise: { withResolvers: 17 } }); if (patch) globalThis.Promise = Shim; return [typeof value.resolve, supplied];`,
      [['function', 17], ['string', 17]],
      'Promise',
      true,
    ]),
    ['static and instance name', arrayShim('value = Object.values({ a: 17 })[0];'), [17, 'TypeError'], 'Object.values', true, { ie: 11 }],
    [
      'nested static and instance name',
      arrayShim('const { Object: { values } } = globalThis; value = values.call(Object, { a: 17 })[0];'),
      [17, 'TypeError'],
      'Object.values',
      true,
      { ie: 11 },
    ],
    [
      'static in iteration head',
      'let value; for (const { withResolvers } of [Promise]) value = withResolvers.call(Promise); '
        + 'if (patch) globalThis.Promise = Shim; return typeof value.resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
    ],
    [
      'parameter default and supplied values',
      'function use({ Promise: value } = globalThis) { if (patch) globalThis.Promise = Shim; '
        + `${ tag } } return [use(), use({ Promise: 17 }), use({ Promise: undefined })];`,
      [['function', 'number', 'undefined'], ['shim', 'number', 'undefined']],
    ],
    [
      'extracted static',
      'const { withResolvers } = globalThis.Promise; const value = withResolvers.call(Promise); '
        + 'if (patch) globalThis.Promise = Shim; return typeof value.resolve;',
      ['function', 'string'],
      'Promise.withResolvers',
    ],
    ['cloned store', `const value = Promise; [].push(globalThis.Promise = Shim); ${ tag }`, ['function', 'shim']],
    ['cloned callback', `let value; [1].find(() => { value = Promise; if (patch) globalThis.Promise = Shim; return true; }); ${ tag }`, ['function', 'shim']],
    [
      'cloned qualified read',
      `let value; [1].find(() => { value = globalThis.Promise; if (patch) globalThis.Promise = Shim; return true; }); ${ tag }`,
      ['function', 'shim'],
    ],
    [
      'cloned destructured read',
      `let value; [1].find(() => { ({ Promise: value } = globalThis); if (patch) globalThis.Promise = Shim; return true; }); ${ tag }`,
      ['function', 'shim'],
    ],
    [
      'missing window',
      'let value; try { value = window.document; } catch (error) { value = error.name; } '
        + 'if (patch) globalThis.window = { document: 17 }; return value;',
      ['ReferenceError', 17],
      'window',
    ],
    [
      'destructured realm constructor',
      'const { allSettled } = self.Promise; if (patch) globalThis.self = { Promise: { allSettled: 7 } }; return typeof allSettled;',
      ['function', 'number'],
    ],
    // eslint-disable-next-line no-template-curly-in-string -- the input evaluates both substitutions
    ['template value', 'const value = Promise; return [typeof value, `${globalThis.Promise = "shim"}/${1}`];', [['function', 'shim/1'], ['string', 'shim/1']]],
    ['fresh pass', `const value = globalThis?.Promise; Object.assign(globalThis, { Promise: Shim, extra: 1 }); ${ tag }`, ['function', 'shim'], 'Promise', true],
    [
      'rest with bigint key',
      'const { 0x10n: index, Promise: value, ...rest } = globalThis; if (patch) globalThis.Promise = Shim; '
        + 'return [index, 16 in rest, value === Shim ? "shim" : typeof value];',
      [[42, false, 'function'], [42, false, 'shim']],
    ],
    ['realm alias', `const realm = self; const value = realm.Promise; if (patch) globalThis.self = { Promise: Shim }; ${ tag }`, ['function', 'shim']],
    ['sequenced source', `const { Promise: value } = (effects.push("prefix"), globalThis); if (patch) globalThis.Promise = Shim; ${ tag }`, ['function', 'shim']],
    ['iteration head', `for (const { Promise: value } of [globalThis]) { if (patch) globalThis.Promise = Shim; ${ tag } }`, ['function', 'shim']],
    [
      'recomputed escape census',
      'function Custom() {} const C = typeof Map === "function" ? Map : Custom; const held = {}; held.C = C; '
        + 'const fn = self.Promise.allSettled; if (patch) globalThis.self = { Promise: { allSettled: 7 } }; return [typeof held.C, typeof fn];',
      [['function', 'function'], ['function', 'number']],
    ],
  ];
  const crossScope = [
    [
      'separate exported reader and installer',
      'const root = typeof window !== "undefined" ? window : globalThis; export function get() { const { Promise: P } = globalThis; return P === Shim ? "shim" : typeof P; } '
        + 'export function install() { root.Promise = Shim; } export const r = [get(), (install(), get())];',
      ['function', 'shim'],
    ],
    [
      'module capture before an exported installer',
      'const original = Promise; export function install() { globalThis.Promise = Shim; } export const r = [typeof original, (install(), Promise === Shim)];',
      ['function', true],
    ],
    [
      'assigned realm receiver reads the original and replaced Array',
      'Shim.of = () => [23]; export function get(change) { let realm; const value = (realm = globalThis.globalThis).Array.of(7)[0]; '
        + 'if (change) globalThis.Array = Shim; return value; } export const r = [get(true), get(false)];',
      [7, 23],
      ['Array.of'],
    ],
  ];
  // A local writer invoked from a loop can reach the same program-level read again.
  for (const [label, writer, call] of [
    ['declaration', 'function install() { globalThis.Promise = Shim; }', 'install()'],
    ['stored arrow', 'const install = () => { globalThis.Promise = Shim; }; const writers = [install];', 'writers[0]()'],
  ]) {
    crossScope.push([
      `loop writer/${ label }`,
      `${ writer } export const r = []; for (let i = 0; i < 2; i++, ${ call }) { r.push(Promise === Shim ? "stored" : typeof Promise); }`,
      ['function', 'stored'],
    ]);
  }
  for (const [label, body, expected, missing = ['Promise']] of crossScope) {
    const source = `function Shim() {} export const effects = []; ${ body }`;
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    const outputs = [['babel', await babelOutput(source, options)]];
    if (!repeatsDefaultPass('unplugin')) outputs.push(
      ['unplugin', createUnplugin(options).transform(source, 'input.mjs').code],
      ['pre+post', transformPrePost(createUnplugin(options), source, 'input.mjs').code],
    );
    for (const [host, output] of outputs) {
      const file = path.join(DIR, `case-${ count++ }.mjs`);
      // The worker serializes the exported result using the host's Array.
      await fs.outputFile(file, `const nativeArray = Array;\n${ output }\nglobalThis.Array = nativeArray;`);
      check(`${ label }/${ host }`, await runInWorker(file, { stripGlobals: [], missing }), `OK|${ JSON.stringify(expected) }|[]`);
    }
  }
  const construction = 'export function read(scope) { const box = { C: window.Map }; const get = () => window.Map; '
    + 'const size = new box.C().size + new (get())().size; globalThis.window = scope; return size; }';
  const narrowOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  for (const [label, source] of [
    ['stored construction', construction],
    ['independent static extraction', `${ construction } const { groupBy } = Map; export { groupBy };`],
  ]) {
    const outputs = [['babel', await babelOutput(source, narrowOptions)]];
    if (!repeatsDefaultPass('unplugin')) outputs.push(['unplugin', createUnplugin(narrowOptions).transform(source, 'input.mjs').code]);
    for (const [host, code] of outputs) {
      const imports = [...importSet(code)].filter(entry => /\/map(?:\/constructor)?$/u.test(entry));
      check(`${ label } uses the narrow entry/${ host }`, imports.length === 1 && imports[0].endsWith('/map/constructor'), true);
    }
  }
  // Lowering a local class preserves its captured heritage and the static call on it.
  const subclass = 'export function read(patch) { class P extends globalThis.Object {} const out = P.values({ a: 17 }); '
    + 'if (patch) globalThis.Object = []; return out; }';
  for (const host of ['babel', 'unplugin', 'pre+post']) {
    if (repeatsDefaultPass(host)) continue;
    const plugin = createUnplugin(narrowOptions);
    const input = host === 'babel' ? await babelOutput(subclass, narrowOptions) : plugin.transform(subclass, 'input.mjs', 'pre').code;
    const lowered = (await lower(input, { jsc: { target: 'es5' }, module: { type: 'es6' } })).code;
    const output = host === 'babel' ? await babelOutput(lowered, narrowOptions)
      : host === 'pre+post' ? plugin.transform(lowered, 'input.mjs', 'post')?.code ?? lowered
        : createUnplugin(narrowOptions).transform(lowered, 'input.mjs')?.code ?? lowered;
    check(`lowered subclass/${ host }/native slot`, [...importSet(output)].some(entry => entry.endsWith('/instance/values')), false);
    const file = path.join(DIR, `case-${ count++ }.mjs`);
    await fs.outputFile(file, `${ output }\nexport const r = read(false); export const effects = [];`);
    check(`lowered subclass/${ host }/result`, await runInWorker(file, { stripGlobals: [], missing: ['Object.values'] }), 'OK|[17]|[]');
  }
  // The host changes the actual builtin before the transformed module and its pure dependency load.
  for (const [name, setup, read, targets, expected] of [
    ['Map', 'globalThis.Map = class extends Map { constructor() { super(); } };', 'new Map([[1, 2]]).size', { ie: 11 }, 1],
    ['Set', 'delete Set.prototype.union;', 'new Set([1]).union(new Set([2])).size', { chrome: 100 }, 2],
  ]) {
    const source = `const saved = window.${ name }; function read() {
      const result = ${ read }; window.${ name } = class {}; try {} finally { window.${ name } = saved; } return result;
    } export const r = [read(), read()]; export const effects = [];`;
    const options = { method: 'usage-pure', version: '4.0', targets };
    const outputs = [['babel', await babelOutput(source, options)]];
    if (!repeatsDefaultPass('unplugin')) outputs.push(['unplugin', createUnplugin(options).transform(source, 'input.mjs').code]);
    for (const [host, output] of outputs) {
      const entry = `case-${ count++ }.mjs`;
      const wrapper = path.join(DIR, `case-${ count++ }.mjs`);
      await fs.outputFile(path.join(DIR, entry), output);
      await fs.outputFile(wrapper, `globalThis.window = globalThis; ${ setup } export const { r, effects } = await import('./${ entry }');`);
      check(`restored ${ name }/${ host }`, await runInWorker(wrapper, { strip: false }), `OK|[${ expected },${ expected }]|[]`);
    }
  }
  for (const [name, body, result, missing = 'Promise', fresh, targets, prepare = '', effects = []] of repeats) {
    const source = `export const effects = []; function Shim() {} Shim.withResolvers = () => ({ resolve: "shim" });
      export function read(patch) { ${ body } } export const r = [read(true), read(false)];`;
    const features = Array.isArray(missing) ? missing : [missing];
    const options = { method: 'usage-pure', version: '4.0', targets: targets ?? (features.some(feature => feature.includes('.')) ? { chrome: 100 } : { ie: 11 }) };
    const hosts = [
      ['babel', input => babelOutput(input, options)],
      ['unplugin', input => createUnplugin(options).transform(input, 'input.mjs')?.code ?? input],
    ];
    if (fresh) hosts.push(['pre+post', input => transformPrePost(createUnplugin(options), input, 'input.mjs')?.code ?? input]);
    for (const [host, transform] of hosts) {
      if (repeatsDefaultPass(host)) continue;
      const output = await transform(source);
      if (fresh && host !== 'pre+post') check(`${ name }/${ host }/stable output`, await transform(output), output);
      const replaceObject = missing === 'Object.values';
      if (replaceObject) check(`${ name }/${ host }/native slot`, [...importSet(output)].some(entry => entry.endsWith('/instance/values')), false);
      const setup = replaceObject ? 'const savedObject = Object; delete Array.prototype.values;'
        : name === 'restored native nested rest' ? 'Promise.marker = 17;' : prepare;
      const restoreObject = replaceObject ? 'globalThis.Object = savedObject;' : '';
      const file = path.join(DIR, `case-${ count++ }.mjs`);
      await fs.outputFile(file, `globalThis[16] = 42;\n${ setup }\n${ output }\n${ restoreObject }`);
      const expectedEffects = name === 'sequenced source' ? ['prefix', 'prefix'] : name === 'restored native getter' ? ['get'] : effects;
      const actual = await runInWorker(file, { stripGlobals: [], missing: features });
      check(`${ name }/${ host }`, actual, `OK|${ JSON.stringify(result) }|${ JSON.stringify(expectedEffects) }`);
    }
  }
} finally {
  await fs.remove(DIR);
}

finish();
