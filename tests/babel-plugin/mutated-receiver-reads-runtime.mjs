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
  [
    'a class name captured in a computed key can escape to a renderer',
    `let source, make;
    const { parse } = JSON, Component = class View {
      items = (source = [7]);
      clone() { return View; }
      [(make = () => createElement(View), 'key')]() {}
    };
    function createElement(type) { return { type }; }
    source = 'abc';
    const Rendered = make().type;
    r = [new Rendered().items[0], source.at(0), parse('1')];
    void Component;`,
    [7, 7, 1],
    [],
    'instance/at',
  ],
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
      + 'let _nativeglobalThis$Object = realm.Object; '
      + '_nativeglobalThis$Object = {}; export function use(target) { '
      + 'return (target != null && target === _nativeglobalThis$Object ? { values } : target).values(); } r = use([3]).next().value;',
    3,
    [],
    'instance/values',
  ],
  [
    'local function in a heritage guard',
    'import values from "@core-js/pure/actual/object/values"; import realm from "@core-js/pure/actual/global-this"; '
      + 'const _nativeglobalThis$Object = realm.Object; '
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
          check(`${ name }/${ host }/receiver type`, [...importSet(output)].some(entry => entry.endsWith(`/actual/${ typedEntry }`)), true);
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
      'computed loop key before a body declaration with a replaced invoker',
      'const key = "from"; function make() { effects.push("make"); return Array; } let result; '
        + 'for (const { [key]: { name } } of [Reflect.apply(make, null, [])]) { const key = "x"; result = [name, key]; } '
        + 'globalThis.Reflect = patch ? { apply() { effects.push("custom"); return { from: { name: "installed" } }; } } : original; return result;',
      [['from', 'x'], ['installed', 'x']],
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
      'a static field replaces the global after the class captures its base',
      'Shim.from = () => [9]; export function read(x) { const { parse } = JSON, '
        + 'S = class extends Array { static installed = (globalThis.Array = Shim); }; '
        + 'const result = S.from(x, parse); return [result[0], result instanceof S, S.installed === Shim]; } '
        + 'export const r = [read(["3"]), read(["4"])];',
      [[3, true, true], [9, false, true]],
      ['Array.from'],
    ],
    [
      'a conditional store beside a rewritten pattern reaches later calls',
      'Shim.from = () => [9]; export function read(change) { if (change) { const { parse } = JSON, set = (globalThis.Array = Shim); } '
        + 'return Array.from([3])[0]; } export const r = [read(false), read(true), read(false)];',
      [3, 9, 9],
      ['Array.from'],
    ],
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
  // A rewritten pattern splits its declaration and moves the constructor captured beside it. The capture still
  // holds what the slot held where it runs, whatever an exported writer stores between two calls of the reader.
  for (const [label, capture, expected] of [
    ['alias of the module', 'const { parse } = JSON, C = Map; function read() { return C.groupBy([3], parse).get(3)[0]; }', 3],
    ['alias read by a constant key', 'const { parse } = JSON, C = Map, k = "groupBy"; function read() { return C[k]([3], parse).get(3)[0]; }', 3],
    ['alias of each call', 'function read() { const { parse } = JSON, C = Map; return C.groupBy([3], parse).get(3)[0]; }', 'stored'],
    ['heritage ahead of the pattern', 'function read() { const C = class extends Map {}, { parse } = JSON; return C.groupBy([3], parse).get(3)[0]; }', 'stored'],
    ['heritage ahead of its reader', 'const { parse } = JSON, C = class extends Map {}, read = () => C.groupBy([3], parse).get(3)[0];', 3],
    [
      'heritage storing in its own body',
      'const { parse } = JSON, C = class extends Map { static put(value) { globalThis.Map = value; } }; '
        + 'function read() { return C.groupBy([3], parse).get(3)[0]; }',
      3,
    ],
    [
      'alias ahead of a store beside the pattern',
      'const C = Map; function read() { const { parse } = JSON, held = globalThis.Map = globalThis.Map; '
        + 'return held && C.groupBy([3], parse).get(3)[0]; }',
      3,
    ],
  ]) {
    crossScope.push([
      `captured constructor beside a rewritten pattern/${ label }`,
      'Shim.groupBy = () => ({ get: () => ["stored"] }); const saved = Object.getOwnPropertyDescriptor(globalThis, "Map").value; '
        + `${ capture } export function install(value) { globalThis.Map = value; } `
        + 'export const r = [read(), (install(Shim), read()), (install(saved), read())];',
      [3, expected, 3],
      ['Map.groupBy'],
    ]);
  }
  // The base of a class is read ahead of its body, so a method that puts the class into the global slot stores later.
  for (const [label, declaration] of [
    ['declaration', 'class C extends Array { static install() { globalThis.Array = this; } }'],
    ['expression', 'const C = class extends Array { static install() { globalThis.Array = this; } };'],
    ['expression beside a rewritten pattern', 'const { parse } = JSON, C = class extends Array { static install() { globalThis.Array = this; } };'],
  ]) {
    crossScope.push([
      `subclass that replaces its own base/${ label }`,
      `${ declaration } export function read() { const list = C.from([3]); return [list[0], list instanceof C]; } `
        + 'export const r = [read(), (C.install(), read())];',
      [[3, true], [3, true]],
      ['Array.from'],
    ]);
  }
  // A constructor captured ahead of every store stays the original one, so it still needs its missing static. A method
  // the file puts on it afterwards wins, although the global slot names another constructor by then and even where
  // nothing ties the store to the alias.
  for (const [label, capture, read = 'C.from([3])[0]'] of [
    ['alias', 'const C = Array;'],
    ['optional alias', 'const C = Array;', 'C?.from([3])[0]'],
    ['heritage', 'const C = class extends Array {};'],
    ['alias beside a rewritten pattern', 'const { parse } = JSON, C = Array;'],
    ['pattern beside a rewritten pattern', 'const { parse } = JSON, { Array: C } = globalThis;'],
  ]) for (const [change, store, expected] of [
    ['nothing', '', 3],
    ...label === 'heritage' ? [] : [['no method', 'if (!C) C.from = () => [9];', 3]],
    ['a method', 'if (C) C.from = () => [9];', 9],
    ['a method in a call', 'function put(target) { target.from = () => [9]; } put(C);', 9],
    ['two methods in a call', 'Object.assign(C, { from: () => [9], of: () => [8] });', 9],
    ['a method through a wrapper', '({ C }).C.from = () => [9];', 9],
    ['a method in a callback', '[C].forEach(target => { target.from = () => [9]; });', 9],
    ['a method in a direct eval', 'eval("C.from = () => [9]");', 9],
    ['a method on this', 'function put() { this.from = () => [9]; } put.call(C);', 9],
    ['a method on an argument', 'function put() { arguments[0].from = () => [9]; } put(C);', 9],
    ['a method on a collection entry', 'new Map([[0, C]]).get(0).from = () => [9];', 9],
    ['a method on a global property', 'globalThis.saved = C; globalThis.saved.from = () => [9];', 9],
    ['a method on this beside a visible one', 'if (!C) C.from = () => [8]; function put() { this.from = () => [9]; } put.call(C);', 9],
    ...label === 'optional alias' ? [] : [[
      'a method that watches its reads',
      'function put() { this.from = new Proxy(() => [9], { get() { throw C; } }); } put.call(C);',
      9,
    ]],
    [
      'a lazy getter',
      'if (!Reflect.defineProperty(C, "from", { configurable: true, get() { const value = () => [9]; '
        + 'Object.defineProperty(this, "from", { value }); return value; } })) throw C;',
      9,
    ],
    ['a removal', 'delete C.from;', label === 'heritage' ? 3 : 'TypeError'],
  ]) {
    crossScope.push([
      `constructor captured ahead of every store/${ label }/${ change }`,
      `${ capture } globalThis.Array = Shim; ${ store } export function read() { try { return ${ read }; } catch (error) { return error.name; } } `
        + 'export const r = read();',
      expected,
      ['Array.from'],
    ]);
  }
  // Another function reads the constructor it gets without a polyfill. The test in front of it agrees with that read,
  // and so does an optional call which chooses the fallback.
  for (const [capture, use] of [
    ['const C = Array;', 'C.from ? copy(C, x) : x.slice()'],
    ['const C = Array;', 'typeof C.from === "function" ? copy(C, x) : x.slice()'],
    ['const C = Array;', 'C.from?.(x, item => copy(C, [item])[0]) ?? x.slice()'],
    ['const C = Array;', 'C.from?.(x, item => C.from?.call(C, [item])[0]) ?? x.slice()'],
    ['class C extends Array {}', '(() => { if (C.from) { const { from } = C; return from.call(C, x); } return x.slice(); })()'],
  ]) crossScope.push([
    `constructor captured ahead of every store/a test ahead of another reader/${ capture }/${ use }`,
    `${ capture } globalThis.Array = Shim; function copy(T, x) { return T.from(x); } const x = [3]; export const r = [...${ use }];`,
    [3],
    ['Array.from'],
  ]);
  crossScope.push([
    'constructor captured in a function/a method stored by a computed key',
    'function read(key) { const { parse } = JSON, C = Array; [C].forEach(target => { target[key] = () => [9]; }); return C.from([3])[0]; } '
      + 'export function install(value) { globalThis.Array = value; } export const r = read("from");',
    9,
    ['Array.from'],
  ], [
    'constructor captured in a function/visible and unseen stores with an optional call',
    'function read() { const { parse } = JSON, C = Array; if (!C) C.from = parse; [C].forEach(target => { target.from = () => [9]; }); '
      + 'return C.from?.([3])[0]; } export function install(value) { globalThis.Array = value; } install(Array); export const r = read();',
    9,
    ['Array.from'],
  ], [
    'constructor captured beside a later store/an unseen method behind an optional receiver',
    'const C = Array; [C].forEach(target => { target.from = () => [9]; }); export function install(value) { globalThis.Array = value; } '
      + 'install(Shim); export const r = C?.from([3])[0];',
    9,
    ['Array.from'],
  ], [
    'heritage beside a later store/a store to the base method',
    'const { parse } = JSON, C = class extends Array {}; export function put(value) { Array.from = value; } '
      + 'export function install(value) { globalThis.Array = value; } install(Shim); export const r = [parse(C.from("3")[0]), C.from([3]) instanceof C];',
    [3, true],
    ['Array.from'],
  ], [
    'heritage beside a later store/a removal of the base method and an optional receiver',
    'class C extends Array {} export function remove() { delete Array.from; } export function install(value) { globalThis.Array = value; } '
      + 'install(Shim); export const r = C?.from([3])[0];',
    3,
    ['Array.from'],
  ], [
    'a source branch around a guard from an earlier build',
    'import _Array$from from "@core-js/pure/actual/array/from"; import _globalThis from "@core-js/pure/actual/global-this"; '
      + 'var _nativeglobalThis$Array = _globalThis.Array; const C = Array; function read(flag) { return (flag == null ? Array '
      + ': C != null && C === _nativeglobalThis$Array ? { from: _Array$from.bind(C) } : C).from([3])[0]; } export const r = read();',
    3,
    ['Array.from'],
  ], [
    'bare constructor replaced while its method is read',
    'export function install(value) { globalThis.Array = value; } function from(list) { return this.isArray(list); } '
      + 'if (!Reflect.defineProperty(Array, "from", { configurable: true, get() { '
      + 'Object.defineProperty(this, "from", { value: from }); install(Shim); return from; } })) throw Array; '
      + 'export function read(list) { return Array.from(list); } export const r = read([3]);',
    true,
    ['Array.from'],
  ], [
    'constructor captured ahead of every store/statics that are not functions',
    'const C = Number, called = []; globalThis.Number = Shim; try { C.EPSILON(called.push("argument")); } catch { /* not callable */ } '
      + 'export const r = [typeof C.EPSILON, typeof C.MAX_SAFE_INTEGER, typeof C.MIN_SAFE_INTEGER, ...called];',
    ['number', 'number', 'number', 'argument'],
    [],
  ]);
  // A later pass over an optional read keeps the method that nothing ties to the alias.
  // `values` is an instance method too, and it must not look like a second candidate.
  for (const [owner, key, reads, argument] of [
    ['Array', 'from', ['C?.from', 'C?.["fr" + "om"]', 'C["fr" + "om"]'], '[3]'],
    ['Object', 'values', ['C?.values', 'C?.["value" + "s"]', 'C["value" + "s"]'], '{ a: 3 }'],
  ]) for (const read of reads) crossScope.push([
    `optional read beside a later store/a method in a callback/${ read }`,
    `const C = ${ owner }; [C].forEach(target => { target.${ key } = () => [9]; }); export function install(value) { globalThis.${ owner } = value; } `
      + `install(Shim); export function read() { return ${ read }(${ argument })[0]; } export const r = read();`,
    9,
    [`${ owner }.${ key }`],
  ]);
  crossScope.push([
    'selection saved ahead of a called store/a constructor beside a rewritten pattern',
    'function install(value) { globalThis.Array = value; } function select(flag) { return flag; } '
      + 'const { parse } = JSON, g = select(true) ? globalThis : { Array: null }, C = g.Array; install(Shim); '
      + 'export function read() { return C.from([3])[0]; } export const r = parse(read());',
    3,
    ['Array.from'],
  ]);
  // A saved constructor still needs the method its file installs, so the test of such an install reads the actual
  // slot. Answered by the polyfill, it would skip the install, and every reader outside the served calls would
  // miss the method.
  const installs = [
    'if (!C.from) C.from = own;',
    'C.from || (C.from = own);',
    'if (typeof C["fr" + "om"] !== "function") C.from = own;',
  ];
  const all = [
    ...installs,
    '(() => { if (C.from) return; C.from = own; })();',
    '(() => { const { from } = C; if (from) return; C.from = own; })();',
    '(() => { const { from } = C; if (!from) C.from = own; })();',
    'switch (typeof C.from) { case "undefined": C.from = own; }',
  ];
  const later = 'export function install(value) { globalThis.Array = value; } install(Shim);';
  for (const [label, capture, order, store, forms] of [
    ['alias', 'const C = Array;', 'without a store', '', installs],
    ['alias', 'const C = Array;', 'ahead of a store', 'globalThis.Array = Shim;', all],
    ['alias', 'const C = Array;', 'beside a later store', later, installs],
    ['alias', 'const { parse } = JSON, C = Array;', 'beside a rewritten pattern and a later store', later, installs],
    ['heritage', 'class C extends Array {}', 'ahead of a store', 'globalThis.Array = Shim;', all],
    ['heritage', 'class C extends Array {}', 'beside a later store', later, installs],
    ['heritage', 'const { parse } = JSON, { Array: B } = globalThis; class C extends B {}', 'beside a rewritten pattern', later, installs],
  ]) for (const form of forms) crossScope.push([
    `install of a missing method/${ label } ${ order }/${ form }`,
    `const own = () => [9]; ${ capture } ${ store } ${ form } export function read() { return C.from([3])[0]; } export const r = [read(), "from" in C];`,
    [9, true],
    ['Array.from'],
  ]);
  for (const capture of ['const C = Array;', 'const { parse } = JSON, C = Array;']) for (const form of installs) crossScope.push([
    `install of a missing method in a function/${ capture }/${ form }`,
    `const own = () => [9]; export function install(value) { globalThis.Array = value; } function setup() { ${ capture } ${ form } `
      + 'return [C.from([3])[0], "from" in C]; } export const r = setup();',
    [9, true],
    ['Array.from'],
  ]);
  // Both constructors of the alias can carry the method, so the test is read ahead of its own visit. The pure `Map`
  // already has the method, and then the install does not run.
  for (const capture of ['const C = Map || Object;', 'const C = globalThis.Object || Map;']) for (const form of [
    'if (!C.groupBy) C.groupBy = own;',
    'if (typeof C.groupBy !== "function") C.groupBy = own;',
  ]) crossScope.push([
    `install of a missing method on a choice of constructors/${ capture }/${ form }`,
    `const own = () => []; ${ capture } ${ form } export const r = typeof C.groupBy([3], value => value);`,
    'object',
    ['Map.groupBy', 'Object.groupBy'],
  ]);
  // Beside a store that can run at any time, the same test can also guard a wrapper of the existing method.
  for (const form of [
    'if (C.from) { const { from } = C; C.from = (...args) => ["own", ...from.apply(C, args)]; } else throw C;',
    'if (!C.from) throw C; const { from } = C; C.from = (...args) => ["own", ...from.apply(C, args)];',
    'C.from && (C.from = (from => (...args) => ["own", ...from.apply(C, args)])(C.from));',
  ]) crossScope.push([
    `wrapper of an existing method/${ form }`,
    `const C = Array; ${ form } export function install(value) { globalThis.Array = value; } install(Shim); export const r = C.from([3]);`,
    ['own', 3],
    ['Array.from'],
  ]);
  // A read which does not decide the store after it keeps the polyfill.
  for (const [label, source, expected, missing = 'Array.from'] of [
    ['a call in the test of a container store', 'const box = { C: Array }; export let r = 0; if (box.C.from([3])[0]) { box.C = null; r = 3; }', 3],
    [
      'a type test of a nested container store',
      'const box = { held: { C: Array } }; export let r = 0; if (typeof box.held.C.from === "function") { box.held = null; r = 3; }',
      3,
    ],
    ['a call in the test of a subclass store', 'class C extends Array {} export let r = 0; if (C.from([3])[0]) { C.from = () => [9]; r = 3; }', 3],
    ...['const C = Array;', ''].map(capture => [
      `a method removed by a computed key/${ capture || 'bare constructor' }`,
      `${ capture } export function install(value) { globalThis.Array = value; } export function remove(key) { delete ${ capture ? 'C' : 'Array' }[key]; } `
        + `remove("from"); export const r = ${ capture ? 'C' : 'Array' }.from?.([3]) ?? false;`,
      false,
    ]),
    // `isError` is inherited, so its file can change it on either constructor.
    ...[
      ['a method removed by a computed key', 'function remove(key) { delete Error[key]; delete C.isError; } remove("isError");'],
      ['a method removed from both constructors', 'delete Error.isError; delete C.isError;'],
      ['a method cleared on the saved constructor', 'C.isError = undefined;'],
      ['a method cleared on the global', 'function clear() { TypeError.isError = undefined; } clear();'],
      ['a method cleared by its descriptor', 'Object.defineProperty(C, "isError", { value: undefined, configurable: true, writable: true });'],
    ].map(([change, statement]) => [
      change,
      `const C = TypeError; export function install(value) { globalThis.TypeError = value; } ${ statement } `
        + 'export const r = C.isError?.(new SyntaxError()) ?? false;',
      false,
      'Error.isError',
    ]),
    // Only a test which runs the store without the method reads the actual slot. A wrapper needs the polyfill.
    [
      'a method of a subclass ahead of an unrelated exit',
      'class C extends Array {} export let r; (() => { const { length } = C, from = C.from; if (length > 9) return; '
        + 'C.from = () => [9]; r = from.call(C, [3])[0]; })();',
      3,
    ],
    ...[
      'if (C.from) { const original = C.from; C.from = (...args) => ["own", ...original(...args)]; } else throw new Error("missing");',
      'if (!C.from) throw new Error("missing"); const original = C.from; C.from = (...args) => ["own", ...original(...args)];',
    ].map(wrapper => [
      `a wrapper of a subclass method/${ wrapper }`,
      `class C extends Array {} ${ wrapper } export const r = C.from([3]);`,
      ['own', 3],
    ]),
    ...['case "function": wrap(); break; default: throw Shim;', 'case "undefined": throw Shim; default: wrap();'].map(clauses => [
      `a wrapper in a switch/${ clauses }`,
      'function wrap() { const { from } = Array; Array.from = (...args) => ["own", ...from.apply(Array, args)]; } '
        + `switch (typeof Array.from) { ${ clauses } } export const r = Array.from([3]);`,
      ['own', 3],
    ]),
  ]) crossScope.push([`read that does not decide a store/${ label }`, source, expected, [missing]]);
  // `isError` lives on `Error`, so removing it from `TypeError` leaves the inherited method in place.
  // A single pass of unplugin still takes the removal for a store and reads the missing method.
  for (const [label, capture] of [
    ['alias', 'const C = TypeError;'],
    ['alias beside a rewritten pattern', 'const { parse } = JSON, C = TypeError;'],
  ]) for (const removal of ['delete C.isError;', 'Reflect.deleteProperty(C, "isError");']) crossScope.push([
    `removal of an inherited static/${ label }/${ removal }`,
    `export function install(value) { globalThis.TypeError = value; } export function read() { ${ capture } ${ removal } `
      + 'return (({ isError }) => isError.call(C, new RangeError()))(C); } export const r = read();',
    true,
    ['Error.isError'],
    ['babel', 'pre+post'],
  ]);
  // A saved `this` can name any caller, so a pattern reads the method that caller has.
  for (const [label, store, reads, expected] of [
    ['alone', '', 'read()', [3, 9, null, 7]],
    [
      'beside a visible method store',
      'export function put(value) { Array.from = value; } ',
      '[read(), (install(Shim), read())]',
      [[3, 9, null, 7], [3, 9, null, 7]],
    ],
  ]) crossScope.push([
    `pattern over a saved this/a replaceable global ${ label }`,
    'class C extends Array { static read(list) { const self = this; const { from } = self; return from?.call(self, list)[0]; } } '
      + `class Own extends C { static from() { return [9]; } } class Disabled extends C { static from = null; } ${ store }`
      + 'export function install(value) { globalThis.Array = value; } const read = () => [C, Own, Disabled, { from: () => [7] }]'
      + `.map(caller => C.read.call(caller, [3]) ?? null); export const r = ${ reads };`,
    expected,
    ['Array.from'],
  ]);
  // A template tag passes its receiver too, although no argument list follows the read.
  for (const [label, store] of [
    ['ahead of every store', 'globalThis.String = Shim;'],
    ['beside a later store', 'export function install(value) { globalThis.String = value; } install(Shim);'],
  ]) crossScope.push([
    `static used as a template tag/constructor captured ${ label }`,
    `const C = String; ${ store } Object.assign(C, { prefix: "!", raw(parts) { return this.prefix + parts[0]; } }); `
      + 'export const r = [C.raw`a`, (C.raw)`b`, C["raw"]`c`];',
    ['!a', '!b', '!c'],
    ['String.raw'],
  ]);
  for (const [label, body, expected, missing = ['Promise'], hosts = ['babel', 'unplugin', 'pre+post']] of crossScope) {
    const source = `function Shim() {} export const effects = []; ${ body }`;
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    const outputs = [['babel', await babelOutput(source, options)]];
    if (!repeatsDefaultPass('unplugin')) outputs.push(
      ['unplugin', createUnplugin(options).transform(source, 'input.mjs')?.code ?? source],
      ['pre+post', transformPrePost(createUnplugin(options), source, 'input.mjs')?.code ?? source],
    );
    for (const [host, output] of outputs) {
      if (!hosts.includes(host)) continue;
      const file = path.join(DIR, `case-${ count++ }.mjs`);
      // The worker serializes the exported result using the host's Array.
      await fs.outputFile(file, `const nativeArray = Array;\n${ output }\nglobalThis.Array = nativeArray;`);
      check(`${ label }/${ host }`, await runInWorker(file, { stripGlobals: [], missing }), `OK|${ JSON.stringify(expected) }|[]`);
    }
  }
  // A later build phase meets this output again. The guarded read already covers the replaced global.
  for (const read of ['C?.from(list)', 'C.from?.(list)', 'C?.from?.(list)', 'C?.["fr" + "om"](list)']) for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    async function transform(code) {
      return host === 'babel' ? babelOutput(code, options) : createUnplugin(options).transform(code, 'input.mjs')?.code ?? code;
    }
    const once = await transform(`const C = Array; if (!C) C.from = null; export function read(list) { return ${ read }; }
      export function install(value) { globalThis.Array = value; }`);
    check(`captured constructor in a repeated pass/${ read }/${ host }`, await transform(once), once);
  }
  // An alias that can hold another value needs the method of that value too, and a later pass supplies it.
  // The constructor that an earlier pass serves keeps its own method.
  for (const [absent, source, expected = 3, label = absent] of [
    [
      'Object.groupBy',
      'export function install(value) { Object.assign(globalThis, { Object: value }); } const C = globalThis.Object || Map; '
        + 'if (!C.groupBy) C.groupBy = () => []; export const r = typeof C.groupBy([3], value => value);',
      'object',
      'an install on a choice',
    ],
    [
      'Object.groupBy',
      'export function install(value) { globalThis.Map = value; } function read(list) { const C = Map ?? Object; '
        + 'return C?.groupBy(list, value => value)[3][0]; } install(null); export const r = read([3]);',
    ],
    [
      'Array.prototype.values',
      'export function install(value) { globalThis.Object = value; } function read(list) { const C = Object ?? list; '
        + 'return [...C?.values(list)][0]; } install(null); export const r = read([3]);',
    ],
    [
      'Error.isError',
      'export function install(first, second) { globalThis.TypeError = first; globalThis.Error = second; } function read(value) { '
        + 'const C = TypeError ?? Error; if (C === TypeError) [C].forEach(target => { target.isError = () => false; }); return C?.isError(value); } '
        + 'const error = new SyntaxError(); export const r = [read(error), (install(null, Error), read(error))];',
      [false, true],
    ],
    [
      'Array.prototype.entries',
      'function select(flag) { return flag; } const g = select(false) ? globalThis : { Object: [3] }, C = g.Object; '
        + 'const { entries } = C, { entries: direct } = g.Object; let assigned; ({ entries: assigned } = C); globalThis.Object = class {}; '
        + 'export const r = [entries, direct, assigned].map(method => [...method.call(C)][0][1]);',
      [3, 3, 3],
    ],
    [
      'Array.prototype.keys',
      'function select(flag) { return flag; } const g = select(false) ? globalThis : { Object: [3] }, C = g.Object; '
        + 'if (!C.keys) C.keys = () => [9]; globalThis.Object = class {}; export const r = C.keys({ a: 3 })[0];',
      9,
    ],
    [
      'Array.prototype.entries',
      'export function install(value) { globalThis.Object = value; } function select(flag) { return flag; } '
        + 'const { parse } = JSON, g = select(false) ? globalThis : { Object: [parse("3")] }, C = g.Object; '
        + 'export function read() { const { entries } = C; return [...entries.call(C)][0][1]; } '
        + 'export const r = [read(), (install(null), read())];',
      [3, 3],
      'a selection below a declared writer',
    ],
    // The borrowed method stays that of the saved constructor, so its receiver is not replaced.
    ...[
      'const { isError } = C; export const r = isError.call(C, 1);',
      'const isError = C.isError; export const r = isError.call(C, 1);',
      'let isError; ({ isError } = C); export const r = isError.apply(C, [1]);',
    ].map(read => [
      'Error.isError',
      `const C = TypeError; globalThis.TypeError = class {}; function change() { Error.isError = () => "own"; } change(); ${ read }`,
      'own',
      `a borrowed method/${ read }`,
    ]),
    // The method compares the constructor its caller passed, so a later pass keeps that value as well.
    ...['C.isError(C)', 'isError.call(C, C)'].map(call => [
      'Error.isError',
      'const C = TypeError; globalThis.TypeError = class {}; function change() { Error.isError = value => value === C; } change(); '
        + `const { isError } = C; export const r = [${ call }, typeof isError];`,
      [true, 'function'],
      `a method that compares its argument/${ call }`,
    ]),
    [
      'Error.isError',
      'const C = TypeError; export function install(value) { globalThis.TypeError = value; } '
        + 'const { isError } = C; export const r = [isError.call(C, 1), "isError" in C];',
      [false, true],
      'a borrowed method without a store',
    ],
  ]) for (const host of ['babel', 'unplugin', 'pre+post']) {
    if (repeatsDefaultPass(host)) continue;
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    async function transform(code) {
      return host === 'babel' ? babelOutput(code, options) : createUnplugin(options).transform(code, 'input.mjs')?.code ?? code;
    }
    const output = host === 'pre+post' ? transformPrePost(createUnplugin(options), source, 'input.mjs').code : await transform(await transform(source));
    const file = path.join(DIR, `case-${ count++ }.mjs`);
    await fs.outputFile(file, `const native = [Map, Object, TypeError];\ndelete ${ absent };\n${ output }
      [globalThis.Map, globalThis.Object, globalThis.TypeError] = native;\nexport const effects = [];`);
    check(
      `alias that can hold another value in a repeated pass/${ label }/${ host }`,
      await runInWorker(file, { stripGlobals: [], missing: [] }),
      `OK|${ JSON.stringify(expected) }|[]`,
    );
  }
  // An importer in a cycle calls an exported function before this module body saves the original constructor and its method.
  function installer(method) {
    return 'export function install() { const saved = Array; let reads = 0; '
      + `globalThis.Array = class { ${ method } }; return () => { globalThis.Array = saved; return reads; }; } `
      + 'export function read(list) { const C = Array; return C.from(list)[0]; } ';
  }
  for (const [label, importer, source, expected, after = ''] of [
    [
      'a method',
      'import { put } from ENTRY; put(Array); export const undo = null;',
      'const C = Array; globalThis.Array = class {}; export function put(target) { target.from = () => [9]; } '
        + 'export const again = () => put(C); export const r = C.from([3])[0];',
      9,
      'globalThis.Array = nativeArray;',
    ],
    [
      'a constructor',
      'import { install } from ENTRY; export const undo = install();',
      `${ installer('static from() { return [9]; }') } export const r = [read([3]), undo(), read([3])];`,
      [9, 0, 3],
    ],
    [
      'a constructor whose method is not read',
      'import { install } from ENTRY; export const undo = install();',
      `${ installer('static get from() { ++reads; return () => [9]; }') } export const r = [undo(), read([3])];`,
      [0, 3],
    ],
  ]) for (const host of ['babel', 'unplugin', 'pre+post']) {
    if (repeatsDefaultPass(host)) continue;
    const entry = `case-${ count++ }.mjs`;
    const helper = `case-${ count++ }.mjs`;
    const input = `import { undo } from './${ helper }'; export const effects = []; ${ source }`;
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    const output = host === 'babel' ? await babelOutput(input, options)
      : host === 'unplugin' ? createUnplugin(options).transform(input, 'input.mjs').code
        : transformPrePost(createUnplugin(options), input, 'input.mjs').code;
    await fs.outputFile(path.join(DIR, helper), importer.replace('ENTRY', `'./${ entry }'`));
    await fs.outputFile(path.join(DIR, entry), `const nativeArray = Array;\n${ output }\n${ after }`);
    const actual = await runInWorker(path.join(DIR, entry), { stripGlobals: [], missing: ['Array.from'] });
    check(`${ label } stored in a module cycle/${ host }`, actual, `OK|${ JSON.stringify(expected) }|[]`);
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
  // Scoped alias/guard tables, constructor-replacement own-slot reads, logical/wrapped writes,
  // container chains/rest, shadowed lookup scopes, and mutated Reflect.set argument lists.
  const runtimeChecks = [
    [
      'scoped guarded alias direct selection',
      'function other() { let C = 1; C = 2; } '
        + 'function run(cond) { const C = cond ? Map : Object; return C.groupBy([1, 2], x => x > 1).get(true); } '
        + 'export const r = run(true); export const effects = [];',
      [2],
      ['Map.groupBy'],
    ],
    [
      'scoped guarded alias member pair',
      'function other() { let C = 1; C = 2; } '
        + 'function run(cond) { const pair = cond ? { C: Map } : { C: { groupBy: () => "custom" } }; '
        + 'const C = pair.C; return C.groupBy([1, 2], x => x > 1).get(true); } '
        + 'export const r = run(true); export const effects = [];',
      [2],
      ['Map.groupBy'],
    ],
    [
      'whole-constructor replacement preserves customExt',
      'function ShimMap() {} ShimMap.customExt = () => "shim"; '
        + 'globalThis.Map = ShimMap; Map.customExt = Map.customExt || (() => "fallback"); '
        + 'export const r = Map.customExt(); export const effects = [];',
      'shim',
      [],
    ],
    [
      'spread before target blocks clear kill proof',
      'function clear(a, b, c) { b.C = {}; } '
        + 'const box = {}, other = {}; Reflect.set(box, "C", Array); clear(...[other, other], box); '
        + 'box.C.from = () => 73; export const r = Array.from([]); export const effects = [];',
      73,
      [],
    ],
    [
      'logical-and prototype write on invoked function',
      'function noop(C) {} '
        + 'const custom = { call(C) { return typeof C.groupBy; } }; noop.__proto__ &&= custom; '
        + 'export const r = noop.call(Map); export const effects = [];',
      'function',
      [],
    ],
    [
      'logical-and own call write on invoked function',
      'function noop(C) {} '
        + 'function custom(_, C) { C.from = () => 99; } noop.call &&= custom; noop.call(null, Array); '
        + 'export const r = Array.from([1]); export const effects = [];',
      99,
      [],
    ],
    [
      'chained assignment links literal writes',
      'let leaked; '
        + 'const a = (leaked = { flag: false, other: 1, run(C) { if (this.flag) C.from = () => 99; } }); '
        + 'a.other = 1; leaked.flag = true; a.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      [],
    ],
    [
      'chained member assignment calls live method',
      'const ns = {}; '
        + 'const a = (ns.api = { run(C) { return C; } }); ns.api.run = C => C.groupBy([1, 2], x => x > 1).get(true); '
        + 'export const r = a.run(Map); export const effects = [];',
      [2],
      ['Map.groupBy'],
    ],
    [
      'rest destructure alias factory keeps Map statics',
      'const box = { inner: {} }; '
        + 'const { inner: v, ...rest } = box; v.get = () => Map; '
        + 'export const r = [typeof box.inner.get().groupBy, Object.keys(rest).length]; export const effects = [];',
      ['function', 0],
      [],
    ],
    [
      'for-of RHS ignores body and closure shadows',
      'const x = { Array: { from: () => "custom" } }; '
        + 'const out = []; for (const e of [x]) { const x = globalThis; out.push(e.Array.from([1])); '
        + 'const fn = () => { const x = globalThis; return e.Array.from([1]); }; out.push(fn()); } '
        + 'for (const { Array: A } of [x]) { const x = globalThis; out.push(A.from([1])); } '
        + 'export const r = out; export const effects = [];',
      ['custom', 'custom', 'custom'],
      [],
    ],
    [
      'shadowed local require stays native',
      'let M = { groupBy: () => "init" }; '
        + 'function fakeReq() { return M; } '
        + 'const out = (() => { const require = fakeReq; const L = require("@core-js/pure/actual/map/constructor"); '
        + 'return L.groupBy([1], x => x); })(); '
        + 'export const r = out; export const effects = [];',
      'init',
      [],
    ],
    [
      'holder rebound keeps Object.groupBy polyfill',
      'let h = {}; Reflect.set(h, "C", Object); h = { C: {} }; '
        + 'h.C.groupBy = () => 81; export const r = Object.groupBy("z", String).z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'second Reflect.set overrides earlier writer',
      'const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function forward() { Reflect.set(box, "go", install); } forward(); Reflect.set(box, "go", () => {}); '
        + 'box.go(Object); export const r = Object.groupBy("z", String).z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'early read before bound Reflect.set.apply',
      'const set = Reflect.set.bind(null); '
        + 'const args = [Object, "groupBy", () => 81]; const before = Object.groupBy("a", String).a[0]; '
        + 'set.apply(null, args); export const r = [before, Object.groupBy("a", String)]; export const effects = [];',
      ['a', 81],
      ['Object.groupBy'],
    ],
    [
      'conditional Reflect.set argument list mutation',
      'function run(flag) { const box = {}; '
        + 'const install = C => { C.groupBy = () => 81; }; const a = [box, "go", install]; '
        + 'if (flag) a[2] = () => {}; Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'shift and unshift on Reflect.set argument list',
      'const box = {}; '
        + 'const install = C => { C.groupBy = () => 81; }; const a = [{}, "go", install]; '
        + 'a.shift(); a.unshift(box); Reflect.set(...a); box.go(Object); '
        + 'export const r = Object.groupBy("z", String); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'helper writes Reflect.set argument list element',
      'const box = {}; '
        + 'const install = C => { C.groupBy = () => 81; }; const list = [box, "go", () => {}]; '
        + 'function arm(xs) { xs[2] = install; } arm(list); Reflect.set(...list); box.go(Object); '
        + 'export const r = Object.groupBy("z", String); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'conditional var realm before later global slot write preserves TypeError',
      'const flags = [false, true]; '
        + 'if (flags[0]) { var realmOff = globalThis; } '
        + 'if (flags[1]) { var realmOn = globalThis; } '
        + 'let first; '
        + 'try { first = realmOff.Map.groupBy([1, 2], x => x > 1).get(true); } catch (error) { first = error.name; } '
        + 'const second = realmOn.Map.groupBy([1, 2], x => x > 1).get(true); '
        + 'globalThis.Map = function () {}; '
        + 'export const r = [first, second]; export const effects = [];',
      ['TypeError', [2]],
      ['Map.groupBy'],
    ],
    [
      'chained assignment holder rebind preserves literal method write',
      'let leaked; const a = (leaked = { run(C) { C.from = () => 99; } }); '
        + 'leaked = { run() {} }; a.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      [],
    ],
    [
      'chained assignment member rebind preserves literal method write',
      'const ns = {}; const a = (ns.api = { run(C) { C.from = () => 99; } }); '
        + 'ns.api = {}; a.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      [],
    ],
    [
      'chained assignment method call on alias updates this guard',
      'let leaked; const a = (leaked = { flag: false, set() { this.flag = true; }, '
        + 'run(C) { if (this.flag) C.from = () => 99; } }); '
        + 'leaked.set(); a.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      [],
    ],
    [
      'switch discriminant inside catch reads catch binding before case shadow',
      'function read() { try { throw [7]; } catch ({ at }) { '
        + 'switch (at.call([7], 0)) { case 7: return 7; default: let at; return -1; } } } '
        + 'export const r = [Object.getOwnPropertyDescriptor(Array.prototype, "a" + "t") === undefined, read()]; '
        + 'export const effects = [];',
      [true, 7],
      [],
    ],
    [
      'chained array write via mirror read only through args',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function noop() {} let mirror; const args = (mirror = [box, "go", noop]); '
        + 'if (flag) mirror[2] = install; Reflect.set(...args); box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(false), run(true)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'chained array write via mirror with args spread cached before mirror',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function noop() {} let mirror; const args = (mirror = [box, "go", noop]); '
        + 'if (flag) mirror[2] = install; if (false) Reflect.set(...args); Reflect.set(...mirror); box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(false), run(true)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'rebound co-owner Reflect.set does not kill api install',
      'let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.from = () => 99; } '
        + 'Reflect.set(api, "run", install); other = {}; Reflect.set(other, "run", () => {}); '
        + 'api.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      ['Array.from'],
    ],
    [
      'rebound co-owner Reflect.set does not kill earlier co-owner install',
      'let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.from = () => 99; } '
        + 'Reflect.set(other, "run", install); other = {}; Reflect.set(other, "run", () => {}); '
        + 'api.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      ['Array.from'],
    ],
    [
      'same-object co-owner Reflect.set demotes definite api install',
      'let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(api, "run", install); Reflect.set(other, "run", () => {}); api.run(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'same-object co-owner external Reflect.set demotes definite api install',
      'let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(api, "run", install); Reflect.set(other, "run", parseInt); api.run(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'same-object co-owner property write demotes definite api install',
      'let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(api, "run", install); other.run = () => {}; api.run(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'same-object api overwrite demotes definite co-owner install on reverse call',
      'let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(other, "run", install); Reflect.set(api, "run", () => {}); other.run(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'initial literal slot survives later Reflect.set of same constant installer',
      'function install(C) { C.groupBy = () => 81; } '
        + 'const a = { go: install }; a.go(Object); Reflect.set(a, "go", install); '
        + 'export const r = Object.groupBy("z", String); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'property write survives later Reflect.set of same constant installer',
      'function install(C) { C.groupBy = () => 81; } '
        + 'const a = { go() {} }; a.go = install; a.go(Object); Reflect.set(a, "go", install); '
        + 'export const r = Object.groupBy("z", String); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'reassigned callable name stays distinct across Reflect.set sites',
      'function run(early) { let other; const api = (other = { run() {} }); '
        + 'function install(C) { C.groupBy = () => 81; } '
        + 'let f = null; Reflect.set(other, "run", f); if (early) { try { api.run(Object); } catch {} } '
        + 'f = install; Reflect.set(other, "run", f); if (!early) api.run(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'plain alias keeps early Reflect.set on source despite later Reflect.set of same installer on alias',
      'const a = { go() {} }; const b = a; function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(a, "go", install); b.go(Object); Reflect.set(b, "go", install); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'plain alias source Reflect.set overwrite demotes definite alias install',
      'const a = { go() {} }; const b = a; function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(b, "go", install); Reflect.set(a, "go", () => {}); b.go(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'for-of bare reassignment prevents definite callable install while keeping early call',
      'function run(replace) { const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'let f = install; Reflect.set(api, "go", f); if (replace) for (f of [() => {}]) {} '
        + 'Reflect.set(api, "go", f); api.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'destructuring reassignment prevents definite callable install',
      'const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'let f = install; Reflect.set(api, "go", f); [f] = [() => {}]; Reflect.set(api, "go", f); api.go(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'shadowed block property write does not kill outer Reflect.set install',
      'const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(api, "go", install); { const api = {}; api.go = () => {}; } api.go(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'parameter default property write with body var shadow demotes definite outer install',
      'function run(skip) { const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(api, "go", install); '
        + 'function clear(x = (api.go = () => {})) { var api; void x; } '
        + 'if (skip) clear(0); else clear(); api.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(false), run(true)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'parameter default callable reassignment with body var shadow demotes definite install',
      'function run(skip) { const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'var f = install; function clear(x = (f = () => {})) { var f; void x; } '
        + 'if (skip) clear(0); else clear(); Reflect.set(api, "go", f); api.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(false), run(true)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'same-name helper parameter Reflect.set keeps installed method on outer object',
      'function run(passBox) { const box = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'function wire(box) { Reflect.set(box, "go", install); } '
        + 'wire(passBox ? box : {}); box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(false), run(true)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'same-name helper parameter Reflect.set survives later outer Reflect.set of same installer',
      'const box = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'function wire(box) { Reflect.set(box, "go", install); } '
        + 'wire(box); box.go(Object); Reflect.set(box, "go", install); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'inner function call forwarder inside parameter default with namesake outer param',
      'function install(C) { C.groupBy = () => 81; } '
        + 'function run(f, exec = () => { function f() {} f.call = install; f.call(Object); }) { exec(); } '
        + 'run(); const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'parameter default Reflect.set with body var literal keeps outer object install',
      'const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function wire(x = Reflect.set(box, "go", install)) { var box = {}; } '
        + 'wire(); box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'parameter Reflect.set before trailing var redeclaration with literal keeps outer install',
      'const box = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'function wire(box) { Reflect.set(box, "go", install); var box = {}; } '
        + 'wire(box); box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'computed object method key write with namesake destructured param overrides outer install',
      'const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(api, "go", install); '
        + 'const methods = { [(api.go = () => {}, "key")]({ p: api }) {} }; '
        + 'void methods; api.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'catch binding array Reflect.set with sibling direct throw keeps outer install',
      'function run(separate) { const box = [() => {}]; function install(C) { C.groupBy = () => 81; } '
        + 'function fail() { throw box; } try { if (separate) throw []; fail(); } '
        + 'catch (box) { Reflect.set(box, "0", install); } box[0](Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'catch binding object Reflect.set with sibling direct throw keeps outer install',
      'function run(separate) { const box = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'function fail() { throw box; } try { if (separate) throw {}; fail(); } '
        + 'catch (box) { Reflect.set(box, "go", install); } box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'parameter default read of outer box with body var literal keeps outer install',
      'const box = {}; function install(C) { C.groupBy = () => 81; } Reflect.set(box, "go", install); '
        + 'function run(y = box.go(Object)) { var box = {}; void y; } run(); '
        + 'const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'parameter read before trailing var literal keeps outer install',
      'const box = {}; function install(C) { C.groupBy = () => 81; } Reflect.set(box, "go", install); '
        + 'function run(box) { box.go(Object); var box = {}; } run(box); '
        + 'const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'catch binding read with sibling direct throw keeps outer install',
      'function run(separate) { const box = []; function install(C) { C.groupBy = () => 81; } '
        + 'Reflect.set(box, "0", install); function fail() { throw box; } '
        + 'try { if (separate) throw [() => {}]; fail(); } catch (box) { box[0](Object); } '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'parameter pattern computed key Reflect.set does not make body var literal install definite',
      'function install(C) { C.groupBy = () => 81; } '
        + 'export function run({ p: box }, { [Reflect.set(box, "go", install)]: unused }) { '
        + 'void unused; var box = { go() {} }; box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = run({ p: {} }, {}); export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'named function expression computed param key Reflect.set does not make body var literal install definite',
      'function install(C) { C.groupBy = () => 81; } '
        + 'const run = function box({ [Reflect.set(box, "go", install)]: unused }) { '
        + 'void unused; var box = { go() {} }; box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; }; '
        + 'export const r = run({}); export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'parameter default Reflect.set constructor install stays visible to body static write',
      'export function run(holder, done = Reflect.set(holder, "ctor", Object)) { '
        + 'void done; holder.ctor.groupBy = () => 81; '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run({ ctor: {} }, true), run({})]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'repeated parameter default Reflect.set constructor installs past ceiling stay guarded',
      `export function run(holder, done = (${ Array.from({ length: 70 }, () => 'Reflect.set(holder, "ctor", Object)').join(', ') })) { `
        + 'void done; holder.ctor.groupBy = () => 81; '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run({ ctor: {} }, true), run({})]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'mixed possible and definite constructor installs keep runtime guard',
      'export function run(key) { const h = {}; function seed() { Reflect.set(h, "ctor", Object); } '
        + 'seed(); Reflect.set(h, "ctor", Object); h[key] = {}; h.ctor.groupBy = () => 81; '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run("ctor"), run("other")]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'definite before possible constructor install keeps runtime guard',
      'export function run(key) { const h = {}; '
        + 'return ((init = () => Reflect.set(h, "ctor", Object)) => { init(); '
        + 'Reflect.set(h, "ctor", Object); h[key] = {}; h.ctor.groupBy = () => 81; '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; })(); } '
        + 'export const r = [run("ctor"), run("other")]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'switch default Reflect.set observes single later case test list mutation',
      'function install(C) { C.groupBy = () => 81; } function arm(xs) { xs[2] = install; } '
        + 'const box = {}; const a = [box, "go", () => {}]; '
        + 'switch (0) { default: Reflect.set(...a); break; case (arm(a), 1): break; } '
        + 'box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch default Reflect.set observes past-ceiling later case test list mutation',
      'function install(C) { C.groupBy = () => 81; } function arm(xs) { xs[2] = install; } '
        + 'const box = {}; const a = [box, "go", () => {}]; '
        + `switch (0) { default: Reflect.set(...a); break; case (${ Array.from({ length: 70 }, () => 'arm(a)').join(', ') }, 1): break; } `
        + 'box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch default Reflect.set constructor install observes single later case test mutation',
      'function setCtor(xs) { xs[2] = Object; } const t = {}; const a = [t, "ctor", {}]; '
        + 'switch (0) { default: Reflect.set(...a); break; case (setCtor(a), 1): break; } '
        + 't.ctor.groupBy = () => 81; const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch default Reflect.set constructor install observes past-ceiling later case test mutation',
      'function setCtor(xs) { xs[2] = Object; } const t = {}; const a = [t, "ctor", {}]; '
        + `switch (0) { default: Reflect.set(...a); break; case (${ Array.from({ length: 70 }, () => 'setCtor(a)').join(', ') }, 1): break; } `
        + 't.ctor.groupBy = () => 81; const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch case test calling hoisted function declared in case body observes list mutation',
      'function install(C) { C.groupBy = () => 81; } const box = {}; const a = [box, "go", () => {}]; '
        + 'switch (0) { case (prime(), Reflect.set(...a), 0): function prime() { a[2] = install; } break; } '
        + 'box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch case test calling hoisted function declared in earlier default observes list mutation',
      'function install(C) { C.groupBy = () => 81; } const box = {}; const a = [box, "go", () => {}]; '
        + 'switch (0) { default: function prime() { a[2] = install; } break; case (prime(), Reflect.set(...a), 0): break; } '
        + 'box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch case test calling hoisted function declared in case body observes global alias write',
      'let M = Object; let out; '
        + 'switch (0) { case (prime(), out = M.groupBy("z", String), 0): function prime() { M = { groupBy: () => 81 }; } break; } '
        + 'export const r = typeof out === "number" ? out : out.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'switch case body class static block list push does not pollute earlier case test Reflect.set',
      'function install(C) { C.groupBy = () => 81; } const box = {}; const a = [box, "go", () => {}]; '
        + 'a[2] = install; '
        + 'switch (0) { case (Reflect.set(...a), 0): class Late { static { a.push("a", "b", "c", "d", "e", "f", "g", "h"); } } void Late; break; } '
        + 'box.go(Object); const v = Object.groupBy("z", String); '
        + 'export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'param default ending with constructor install before body installs preserves guard on reinvocation',
      `((h, early = (h.ctor.groupBy = 0, Reflect.set(h, "ctor", Object))) => (${ Array.from({ length: 69 }, () => 'Reflect.set(h, "ctor", Object)').join(', ') }))({ ctor: {} }); `
        + `const later = (h, early = (h.ctor.groupBy = () => 81, Reflect.set(h, "ctor", Object))) => (void early, ${ Array.from({ length: 69 }, () => 'Reflect.set(h, "ctor", Object)').join(', ') }); `
        + 'const box = { ctor: {} }; later(box); const first = Object.groupBy("z", String).z[0]; '
        + 'later(box); const second = Object.groupBy("z", String); export const r = [first, second]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'concise arrow IIFE param default before past-ceiling installs skips guard while reinvoked arrow stays guarded',
      `((h, early = (h.ctor.groupBy = 0)) => (${ Array.from({ length: 70 }, () => 'Reflect.set(h, "ctor", Object)').join(', ') }))({ ctor: {} }); `
        + `const later = (h, early = (h.ctor.groupBy = () => 81)) => (void early, ${ Array.from({ length: 70 }, () => 'Reflect.set(h, "ctor", Object)').join(', ') }); `
        + 'const box = { ctor: {} }; later(box); const first = Object.groupBy("z", String).z[0]; '
        + 'later(box); const second = Object.groupBy("z", String); export const r = [first, second]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'logical chain constructor installs past ceiling before late write stay guarded',
      `const h = {}; ${ Array.from({ length: 70 }, () => 'Reflect.set(h, "ctor", Object)').join(' && ') }; `
        + 'h.ctor.groupBy = () => 81; export const r = Object.groupBy("z", String); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'var destructuring redeclaration demotes definite callable install',
      'const api = { go() {} }; function install(C) { C.groupBy = () => 81; } '
        + 'var f = install; var [f] = [() => {}]; Reflect.set(api, "go", f); api.go(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; export const effects = [];',
      'z',
      ['Object.groupBy'],
    ],
    [
      'collapsed hoisted 65-site installer stays in main set when unrelated helper exceeds ceiling',
      'const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function arm(xs) { xs[2] = install; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", () => {}]; prime(); Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); export const r = typeof v === "number" ? v : v.z[0]; '
        + 'export const effects = []; grow(a); '
        + `function prime() { ${ 'arm(a); '.repeat(65) }} `
        + `function never() { ${ 'grow(a); '.repeat(64) }}`,
      81,
      ['Object.groupBy'],
    ],
    [
      '65 later helper pushes inside nested block do not drop earlier Reflect.set install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; '
        + `{ Reflect.set(...a); box.go(Object); const v = Object.groupBy("z", String); ${ 'grow(a); '.repeat(65) }`
        + 'return typeof v === "number" ? v : v.z[0]; } } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      '65 later helper pushes split across block boundary do not drop earlier Reflect.set install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; let v; '
        + `{ Reflect.set(...a); box.go(Object); v = Object.groupBy("z", String); grow(a); } ${ 'grow(a); '.repeat(64) }`
        + 'return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'helper param alias receives earlier caller site across longer alias chain',
      'const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'const a = [box, "go", () => {}], p = a, q = p; '
        + 'function arm(xs) { const t = xs; t[2] = install; } '
        + 'arm(q); Reflect.set(...a); box.go(Object); '
        + 'export const r = Object.groupBy("z", String); arm(a); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'for-of chained literal head tracked independently per literal',
      'let left, right; '
        + 'for (const h of [(left = { run() {} }), (right = { run() {} })]) { h.run = C => { C.from = () => 99; }; } '
        + 'void left; right.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      ['Array.from'],
    ],
    [
      'nine later helper pushes do not drop earlier Reflect.set install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); '
        + 'grow(a); grow(a); grow(a); grow(a); grow(a); grow(a); grow(a); grow(a); grow(a); '
        + 'return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      '65 later helper pushes do not drop earlier Reflect.set install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); '
        + `${ 'grow(a); '.repeat(65) }`
        + 'return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      '65 later helper pushes in separate functions do not drop earlier Reflect.set install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); '
        + `${ Array.from({ length: 65 }, (_, i) => `function h${ i }() { grow(a); } `).join('') }`
        + 'return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'hoisted helper with 65 writes called before Reflect.set keeps installed writer',
      'const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs[2] = install; } '
        + 'const a = [box, "go", () => {}]; f(); Reflect.set(...a); box.go(Object); '
        + 'export const r = Object.groupBy("z", String); export const effects = []; '
        + `function f() { ${ 'grow(a); '.repeat(65) }}`,
      81,
      ['Object.groupBy'],
    ],
    [
      'chained object method replaced via alias runs writer on outer call',
      'let other; const api = (other = { run() {} }); '
        + 'other.run = C => { C.from = () => 99; }; '
        + 'api.run(Array); export const r = Array.from([1]); export const effects = [];',
      99,
      ['Array.from'],
    ],
    [
      'uncalled exported setProto spread does not freeze empty caller map',
      'const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'const set = Reflect.set.bind(null); '
        + 'export function setProto(xs) { Object.setPrototypeOf(...xs); } '
        + 'export function put(xs) { set.apply(null, xs); } '
        + 'put([box, "go", install]); box.go(Object); '
        + 'export const r = Object.groupBy("z", String); export const effects = [];',
      81,
      ['Object.groupBy'],
    ],
    [
      'later helper push after Reflect.set spread does not drop earlier install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'function grow(xs) { xs.push("a", "b", "c", "d", "e", "f", "g", "h"); } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); grow(a); '
        + 'return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'later push after Reflect.set spread does not drop earlier install',
      'function run(flag) { const box = {}; function install(C) { C.groupBy = () => 81; } '
        + 'const a = [box, "go", install]; if (flag) a[2] = () => {}; Reflect.set(...a); box.go(Object); '
        + 'const v = Object.groupBy("z", String); a.push("a", "b", "c", "d", "e", "f", "g", "h"); '
        + 'return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
    [
      'helper replays Reflect.set.apply after list rewrite',
      'function run(flag) { const box = {}; '
        + 'const install = C => { C.groupBy = () => 81; }; const set = Reflect.set.bind(null); '
        + 'const list = [box, "go", install]; function put(xs) { set.apply(null, xs); } '
        + 'put(list); list[2] = () => {}; if (flag) put(list); box.go(Object); '
        + 'const v = Object.groupBy("z", String); return typeof v === "number" ? v : v.z[0]; } '
        + 'export const r = [run(true), run(false)]; export const effects = [];',
      ['z', 81],
      ['Object.groupBy'],
    ],
  ];
  for (const [name, source, expected, missing] of runtimeChecks) {
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    const hosts = [['babel', await babelOutput(source, options)]];
    if (!repeatsDefaultPass('unplugin')) {
      hosts.push(
        ['unplugin', createUnplugin(options).transform(source, 'input.mjs')?.code ?? source],
        ['pre+post', transformPrePost(createUnplugin(options), source, 'input.mjs')?.code ?? source],
      );
    }
    for (const [host, output] of hosts) {
      const file = path.join(DIR, `case-${ count++ }.mjs`);
      await fs.outputFile(file, output);
      check(`mutation regression/${ name }/${ host }`, await runInWorker(file, { stripGlobals: [], missing }), `OK|${ JSON.stringify(expected) }|[]`);
    }
  }
  const setter = 'static set go(value) { new this(); }';
  const base = `class Base { ${ setter } }`;
  const importChecks = [
    ...[
      ['deleted field', 'go', 'delete K.go; K.go = 1;', true],
      ['field lowered to an assignment', 'go', 'K.go = 1;', true],
      ['different key', 'label', 'K.label = 1;', false],
    ].map(([label, key, write, canInvoke]) => [
      `a static field may leave an inherited setter visible: ${ label }`,
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; ${ base } const { parse } = JSON, K = class extends Base { x = (s = [7]); static ${ key } = 0; }; `
        + `s = 'abc'; ${ write } export const r = s.at(0);`,
      [canInvoke ? '@core-js/pure/actual/instance/at' : '@core-js/pure/actual/string/instance/at'],
      [canInvoke ? '@core-js/pure/actual/string/instance/at' : '@core-js/pure/actual/instance/at'],
    ]),
    ...['Base', 'Base.View'].flatMap(component => [
      ['outer', `<${ component } />;`, false],
      ['parameter', `function render(Base) { return <${ component } />; }`, true],
      ['body declaration', `function render(v = <${ component } />) { var Base; } render();`, false],
      ['earlier parameter', `function render(Base, v = <${ component } />) {} render(class { static View = () => null; });`, true],
    ].map(([label, setup, shadowed]) => [
      `a JSX tag can expose a base class: ${ component } / ${ label }`,
      'a.jsx',
      'usage-pure',
      {},
      "let s = ''; class Base { static get View() { Object.defineProperty(this, 'label', { set() { new this(); } }); return () => null; } } "
        + `${ setup } const { parse } = JSON, K = class extends Base { x = (s = [7]); }; s = 'abc'; K.label = 1; export const r = s.at(0);`,
      [shadowed ? '@core-js/pure/actual/string/instance/at' : '@core-js/pure/actual/instance/at'],
      [shadowed ? '@core-js/pure/actual/instance/at' : '@core-js/pure/actual/string/instance/at'],
    ])),
    [
      'a type assertion in a default argument still writes to the outer base',
      'a.ts',
      'usage-pure',
      {},
      "let s = ''; class Base { static set init(v) { Object.defineProperty(this, 'go', { set() { new this(); } }); } } "
        + 'function setup(x = ((Base as any).init = 1)) { var Base; } setup(); '
        + "const { parse } = JSON, K = class extends Base { x = (s = [7]); }; s = 'abc'; K.go = 1; export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'a type assertion on a parameter cannot expose an outer base',
      'a.ts',
      'usage-pure',
      {},
      `let s = ''; ${ base } function setup(Base: any) { (Base as any).go = 1; } setup({}); `
        + "const { parse } = JSON, K = class extends Base { x = (s = [7]); }; s = 'abc'; K.label = 1; export const r = s.at(0);",
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    ...[
      ['deleted base field', `class Grand { ${ setter } } class Base extends Grand { static go = 0; } delete Base.go;`, 'Base', 'K.go = 1;'],
      [
        'replaced base field',
        "class Base { static go = 0; static set init(v) { Object.defineProperty(this, 'go', { set() { new this(); } }); } } Base.init = 1;",
        'Base',
        'K.go = 1;',
      ],
      ['static getter', 'class Base { static get go() { new this(); return 2; } }', 'Base', 'K.go ||= 1;'],
      ['defined setter', "class Base {} Object.defineProperty(Base, 'go', { set() { new this(); } });", 'Base', 'K.go = 1;'],
      ['inherited setter', `${ base } class P {} Object.setPrototypeOf(P, Base);`, 'P', 'K.go = 1;'],
      ['aliased parent', "class Base {} const P = Base; Reflect.defineProperty(P, 'go', { set() { new this(); } });", 'P', 'K.go = 1;'],
      ['assigned parent', `${ base } let P = class {}; P = Base;`, 'P', 'K.go = 1;'],
    ].map(([label, setup, parent, write]) => [
      `an inherited accessor can invoke the constructor: ${ label }`,
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; ${ setup } const { parse } = JSON, K = class extends ${ parent } { x = (s = [7]); }; `
        + `s = 'abc'; ${ write } export const r = s.at(0);`,
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ]),
    ...[128, 129].map(limit => [
      `the accessor search charges the class and its members to a common limit of 128: ${ limit }`,
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; class K { x = (s = [7]); ${ 'static get name() { return 1; } '.repeat(limit - 2) } } `
        + "s = 'abc'; K.label = 1; export const r = s.at(0);",
      [limit === 128 ? '@core-js/pure/actual/string/instance/at' : '@core-js/pure/actual/instance/at'],
      [limit === 128 ? '@core-js/pure/actual/instance/at' : '@core-js/pure/actual/string/instance/at'],
    ]),
    [
      'a dormant write to the same key does not hide a later call to the setter',
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; const { parse } = JSON, K = class { x = (s = [7]); ${ setter } static idle() { K.go = 1; } }; `
        + "s = 'abc'; K.go = 2; export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'an erased type declaration cannot shadow a setter',
      'a.ts',
      'usage-pure',
      {},
      `let s = ''; ${ base } const { parse } = JSON, K = class extends Base { x = (s = [7]); declare static go: number; }; `
        + "s = 'abc'; K.go = 1; export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    ...[
      ['own', '', '', setter],
      ['second subclass', `${ base } class Other extends Base {} new Other();`, 'Base', ''],
      ['parameter', `${ base } function isolated(Base) { Base.go = 1; }`, 'Base', ''],
      ['inherited', base, 'Base', ''],
      ['inline base', '', `(class { ${ setter } })`, ''],
      ['conditional base', base, '(true ? Base : Array)', ''],
      ['factory', `${ base } function getBase() { return Base; }`, 'getBase()', ''],
      ['alias', `${ base } const P = Base;`, 'P', ''],
      ['long chain', base + Array.from({ length: 65 }, (_, i) => `class B${ i } extends ${ i ? `B${ i - 1 }` : 'Base' } {}`).join(' '), 'B64', ''],
      ['wide base', `class Base { ${ Array.from({ length: 65 }, (_, i) => `static get p${ i }() { return 1; }`).join(' ') } ${ setter } }`, 'Base', ''],
      ['computed key', "const key = 'go';", '', 'static set [key](value) { new this(); }'],
    ].flatMap(([label, setup, parent, body]) => ['label', 'go'].map(key => [
      `a static write can construct the receiver through a setter: ${ label } / ${ key }`,
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; ${ setup } const { parse } = JSON, K = class ${ parent && `extends ${ parent }` } { x = (s = [7]); ${ body } }; `
        + `s = 'abc'; K.${ key } = 1; export const r = s.at(0);`,
      [key === 'go' ? '@core-js/pure/actual/instance/at' : '@core-js/pure/actual/string/instance/at'],
      [key === 'go' ? '@core-js/pure/actual/string/instance/at' : '@core-js/pure/actual/instance/at'],
    ])),
    ...[
      ['unrelated Object call', '', 'Object.keys({}); K.label = 1;'],
      ['private setter', 'static set #label(v) { new this(); }', 'K.label = 1;'],
      ['dormant method', 'static idle() { K.go = 1; }', 'K.label = 1;'],
      ['shadowed receiver', '', 'function idle(K) { K.go = 1; }'],
      ['different getter', 'static get other() { new this(); return 1; }', 'K.label = 1;'],
    ].map(([label, body, write]) => [
      `a static setter cannot run: ${ label }`,
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; const { parse } = JSON, K = class { x = (s = [7]); ${ setter } ${ body } }; s = 'abc'; ${ write } export const r = s.at(0);`,
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ]),
    [
      'a setter supplied by an external base can run the instance field',
      'a.mjs',
      'usage-pure',
      {},
      "let s = ''; const { parse } = JSON, K = class extends Base { x = (s = [7]); }; s = 'abc'; K.label = 1; export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    ...[
      ['static property', 'class K { x = (s = [7]); static n = 1; read() { return K.n; } }'],
      ['outer name', 'const K = class Q { x = (s = [7]); read() { return K; } };'],
      ['anonymous class', 'const K = class { x = (s = [7]); clone() { return new K(); } };'],
      ['nested key', 'class K { x = (s = [7]); read() { class T { [K]() {} } return T; } }'],
      ['nested heritage', 'class K { x = (s = [7]); read() { return class extends K {}; } }'],
    ].map(([label, declaration]) => [
      `a reference in a dormant method cannot run an instance field: ${ label }`,
      'a.mjs',
      'usage-pure',
      {},
      `let s = ''; ${ declaration } s = 'abc'; export const r = s.at(0);`,
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ]),
    [
      'a JSX tag does not hide a constructor returned by an object method',
      'a.jsx',
      'usage-pure',
      {},
      'const Box = { list() { return Array; }, render() { return null; } }; render(<Box />); out(Box.list().of(1)[0]);',
      ['@core-js/pure/actual/array/of'],
      [],
    ],
    ...[64, 65].map(size => [
      `ordinary and JSX references share the class reference limit at ${ size }`,
      'a.jsx',
      'usage-pure',
      {},
      `let s = ''; const K = class Q { x = (s = [7]); clone() { return [${ 'K,'.repeat(size - 2) }Q.n, <K />]; } }; `
        + "s = 'abc'; export const r = s.at(0);",
      [size === 64 ? '@core-js/pure/actual/string/instance/at' : '@core-js/pure/actual/instance/at'],
      [size === 64 ? '@core-js/pure/actual/instance/at' : '@core-js/pure/actual/string/instance/at'],
    ]),
    [
      'a static consumer can construct a class through its own name',
      'a.mjs',
      'usage-pure',
      {},
      "let s = ''; class K { x = (s = [7]); static clone() { return new K(); } } s = 'abc'; K.clone(); export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'a method returning the inner class name cannot run before construction',
      'a.mjs',
      'usage-pure',
      {},
      "let s = ''; const K = class Q { x = (s = [7]); m() { return Q; } }; s = 'abc'; export const r = s.at(0);",
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'a computed key can expose the inner class name before construction',
      'a.mjs',
      'usage-pure',
      {},
      "let s = '', make; const { parse } = JSON, K = class Q { x = (s = [7]); [((make = () => new Q()), 'k')]() {} }; "
        + "s = 'abc'; make(); export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'a local class expression without references leaves the receiver a string',
      'a.mjs',
      'usage-pure',
      {},
      "export function read() { let s = ''; const K = class { x = (s = [7]); }; s = 'abc'; return s.at(0); }",
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'a nested call can run in a pattern after the right hand side',
      'a.mjs',
      'usage-pure',
      {},
      "let s = [1]; (() => { let a; [a = (() => { if (flag) return; s = [7]; })()] = (s = 'xyz', []); })(); export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'a write in an argument cannot outlast a later string assignment',
      'a.mjs',
      'usage-pure',
      {},
      'let s = [1], n = 0; (function (c) { if (c) return; const { parse } = JSON, v = (s = [7]); return parse(v[0]); })(n++); '
        + "s = 'xyz'; export const r = s.at(0);",
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'an array assignment after an early return determines the receiver',
      'a.mjs',
      'usage-pure',
      {},
      "let s = ''; (function (c) { if (c) return; const { parse } = JSON, v = (s = '1'); return parse(v); })(flag); "
        + 's = [7]; export const r = s.at(0);',
      ['@core-js/pure/actual/array/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'a conditional write can replace the argument of a nested call',
      'a.mjs',
      'usage-pure',
      {},
      "let s = ''; (() => { (function (c) { if (c) return; s = [7]; })((s = 'xyz', flag)); })(); export const r = s.at(0);",
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'unused instance fields leave the moved string assignment intact',
      'a.mjs',
      'usage-pure',
      {},
      "let s = ''; class K { x = (s = [7]); y = 2; static n = 1; } const { parse } = JSON, v = (s = '1'); "
        + 'export const r = [parse(v), s.at(0)];',
      ['@core-js/pure/actual/string/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'a static block can expose the class without a reference to its name',
      'a.mjs',
      'usage-pure',
      {},
      "let s = '', C; class K { static { C = this; } x = (s = [7]); } const { parse } = JSON, v = (s = '1'); "
        + 'new C(); export const r = [parse(v), s.at(0)];',
      ['@core-js/pure/actual/instance/at'],
      ['@core-js/pure/actual/string/instance/at'],
    ],
    [
      'param Map shadowed by inner const keeps narrow pure Map',
      'a.mjs',
      'usage-pure',
      {},
      'export function f(Map) { { const Map = { a: 1 }; return Map; } } export const m = new Map();',
      ['@core-js/pure/actual/map/constructor'],
      ['@core-js/pure/actual/map'],
    ],
    [
      'param Map shadowed by inner const omits global groupBy',
      'a.mjs',
      'usage-global',
      {},
      'export function f(Map) { { const Map = { a: 1 }; return Map; } } export const m = new Map();',
      ['core-js/modules/es.map.constructor'],
      ['core-js/modules/es.map.group-by'],
    ],
    [
      'catch Map shadowed by inner const keeps narrow pure Map',
      'a.mjs',
      'usage-pure',
      {},
      'export function f() { try { g(); } catch (Map) { { const Map = 1; return Map; } } } export const m = new Map();',
      ['@core-js/pure/actual/map/constructor'],
      ['@core-js/pure/actual/map'],
    ],
    [
      'stable mode whole-constructor replacement keeps unserved static raw',
      'a.mjs',
      'usage-pure',
      { mode: 'stable' },
      'globalThis.Promise = Shim; Promise.allKeyed = Promise.allKeyed || fallback;',
      ['@core-js/pure/stable/global-this'],
      ['@core-js/pure/stable/promise'],
    ],
    [
      'wrapped null prototype omits instance at',
      'a.mjs',
      'usage-global',
      {},
      'export const r = [({ __proto__: (null) }).at?.(0), Object.create((null)).at?.(0), ({ __proto__: (0) }).at?.(0)];',
      [],
      ['core-js/modules/es.array.at', 'core-js/modules/es.string.at'],
    ],
    [
      'ts wrapped null prototype omits instance at',
      'a.ts',
      'usage-global',
      {},
      'export const r = ({ __proto__: null as any }).at?.(0);',
      [],
      ['core-js/modules/es.array.at', 'core-js/modules/es.string.at'],
    ],
    [
      'ts wrapped update marks param rebound',
      'a.ts',
      'usage-pure',
      {},
      'function fn(x: any) { (x as any)++; return x; } export const r = fn(Array).from([1]);',
      [],
      ['@core-js/pure/actual/array/from'],
    ],
    [
      'ts non-null update marks param rebound',
      'a.ts',
      'usage-pure',
      {},
      'function fn(x: any) { (x!)++; return x; } export const r = fn(Array).from([1]);',
      [],
      ['@core-js/pure/actual/array/from'],
    ],
    [
      'ts wrapped setter logical assign keeps effect',
      'a.ts',
      'usage-global',
      {},
      'const box = { init() { Map.groupBy([1], x => x); } }; ({ set x(v: any) { box.init(); } }.x as any) ||= 1;',
      ['core-js/modules/es.map.group-by'],
      [],
    ],
    [
      'nested unknown key write keeps inner prefix global',
      'a.mjs',
      'usage-global',
      {},
      'const box = { inner: {} }; box.inner[getKey()] = Map; export const out = box.inner;',
      ['core-js/modules/es.map.group-by'],
      [],
    ],
    [
      'nested unknown key write keeps inner prefix pure',
      'a.mjs',
      'usage-pure',
      {},
      'const box = { inner: {} }; box.inner[getKey()] = Array; export const out = box.inner[otherKey()].fromAsync([1]);',
      ['@core-js/pure/actual/array/from-async'],
      [],
    ],
    [
      'chained member assign method replacement keeps global Map statics',
      'a.mjs',
      'usage-global',
      {},
      'const ns = {}; const a = (ns.api = { run(C) {} }); ns.api.run = C => C.groupBy([1, 2], x => x > 1); export const out = a.run(Map);',
      ['core-js/modules/es.map.group-by'],
      [],
    ],
    [
      'chained assign method replacement keeps global Map statics',
      'a.mjs',
      'usage-global',
      {},
      'let leaked; const a = (leaked = { run(C) {} }); leaked.run = C => C.groupBy([1, 2], x => x > 1); export const out = a.run(Map);',
      ['core-js/modules/es.map.group-by'],
      [],
    ],
    [
      'shadowed local require ignores top-level pure import hint',
      'a.mjs',
      'usage-pure',
      {},
      "import _Map from '@core-js/pure/actual/map/constructor'; export function run() { const _Map = require('./custom'); return _Map.groupBy([1], x => x); }",
      ['@core-js/pure/actual/map/constructor'],
      ['@core-js/pure/actual/map/group-by'],
    ],
    [
      'reassigned pure require drops pure import hint',
      'a.mjs',
      'usage-pure',
      {},
      "let M = require('@core-js/pure/actual/map/constructor'); M = { groupBy: () => 1 }; export const out = M.groupBy([1], x => x);",
      [],
      ['@core-js/pure/actual/map/group-by'],
    ],
    [
      'catch destructure ignores inner param shadow',
      'a.mjs',
      'usage-pure',
      {},
      'try { run(); } catch ({ at }) { function id(at) { return at; } id(1); }',
      [],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'catch destructure keeps computed key and param default reads',
      'a.mjs',
      'usage-pure',
      {},
      'try { run(); } catch ({ at }) { const o = { [at](at) { return at; } }; const f = (a = at) => { var at = 1; return [a, at]; }; use(o, f); }',
      ['@core-js/pure/actual/instance/at'],
      [],
    ],
    [
      'for-of lexical self-reference is not treated as realm',
      'a.mjs',
      'usage-pure',
      {},
      'for (const e of [e]) { use(e.Array.from([1])); }',
      [],
      ['@core-js/pure/actual/array/from'],
    ],
    [
      'closed computed-key write keeps Array.isArray narrowing pure',
      'a.ts',
      'usage-pure',
      {},
      "declare const flag: boolean; declare const f: any; declare const x: any; (Array as any)[flag ? 'from' : 'of'] = f; export const r = Array.isArray(x) ? x.at(0) : 0;",
      ['@core-js/pure/actual/array/instance/at'],
      ['@core-js/pure/actual/instance/at'],
    ],
    [
      'closed computed-key write keeps Array.isArray narrowing global',
      'a.ts',
      'usage-global',
      {},
      "declare const flag: boolean; declare const f: any; declare const x: any; (Array as any)[flag ? 'from' : 'of'] = f; export const r = Array.isArray(x) ? x.at(0) : 0;",
      ['core-js/modules/es.array.at'],
      ['core-js/modules/es.string.at'],
    ],
    [
      'unrelated helper key write keeps Array.from return type global',
      'a.mjs',
      'usage-global',
      {},
      'export function copy(t) { t.foo = 1; } export function g(x) { for (var r = 1; r < arguments.length; r++) { var t = arguments[r]; void t; } return Array.from(x).at(-1); }',
      ['core-js/modules/es.array.at'],
      ['core-js/modules/es.string.at'],
    ],
    [
      'ts parameter decorator inside catch reads catch binding before param shadow',
      'a.ts',
      'usage-pure',
      {},
      'try { throw [7]; } catch ({ at }) { class C { m(@dec(at.call([7], 0)) at: number) {} } use(C); }',
      ['@core-js/pure/actual/instance/at'],
      [],
    ],
    [
      'reassigned cjs require does not resolve pure constructor hint',
      'a.cjs',
      'usage-pure',
      {},
      "require = () => ({ groupBy: () => 73 }); const M = require('@core-js/pure/actual/map/constructor'); module.exports = M.groupBy([1], Boolean);",
      [],
      ['@core-js/pure/actual/map/group-by'],
    ],
    [
      'cjs chained exports.api rebind keeps Map.groupBy live',
      'a.cjs',
      'usage-pure',
      {},
      'var api = exports.api = { install(C) { C.groupBy = () => 99; } }; exports.api = {}; api.install(Map); module.exports = Map.groupBy([1], Boolean);',
      [],
      ['@core-js/pure/actual/map/group-by'],
    ],
    [
      'chained assign rebind keeps usage-global return-type fallback',
      'a.mjs',
      'usage-global',
      {},
      'let leaked; const a = (leaked = { run(C) { C.from = () => "x"; } }); leaked = { run() {} }; a.run(Array); export const r = Array.from([1]).at(0);',
      ['core-js/modules/es.string.at'],
      [],
    ],
    [
      'chained wrapper object alias keeps narrow Promise static global',
      'a.mjs',
      'usage-global',
      {},
      'let wrap = { P: Object }, w2; wrap = w2 = { P: Promise }; const { P: { allSettled } } = wrap; export const x = allSettled.call(Promise, []);',
      ['core-js/modules/es.promise.all-settled'],
      ['core-js/modules/es.promise.any'],
    ],
    [
      'multi-declarator intervening unshift widens Map statics global',
      'a.mjs',
      'usage-global',
      {},
      "import replacement from './replacement.mjs'; let wrap = [Object]; const list = [Array]; "
        + 'const changed = list.unshift(replacement), alias = list; wrap = alias; const [{ from }] = wrap; export const r = from(Map);',
      ['core-js/modules/es.map.group-by'],
      [],
    ],
    [
      'intervening array mutator before alias write widens Promise global',
      'a.mjs',
      'usage-global',
      {},
      'let wrap = [Object], w2; w2 = [Promise]; w2.unshift(evil); wrap = w2; const [{ allSettled }] = wrap; export const x = allSettled.call(Promise, []);',
      ['core-js/modules/es.promise.any'],
      [],
    ],
    [
      'intervening call before alias write widens Promise global',
      'a.mjs',
      'usage-global',
      {},
      'let wrap = [Object], w2; w2 = [Promise]; evil(w2); wrap = w2; const [{ allSettled }] = wrap; export const x = allSettled.call(Promise, []);',
      ['core-js/modules/es.promise.any'],
      [],
    ],
    [
      'chained member target setter risk widens Promise global',
      'a.mjs',
      'usage-global',
      {},
      'let wrap = [Object]; wrap = ns.api = [Promise]; const [{ allSettled }] = wrap; export const x = allSettled.call(Promise, []);',
      ['core-js/modules/es.promise.any'],
      [],
    ],
    [
      'loop reuse of outer wrapper alias widens Promise global',
      'a.mjs',
      'usage-global',
      {},
      'let wrap = [Object]; const w2 = [Promise]; for (let i = 0; i < 2; i++) { wrap = w2; const [{ allSettled }] = wrap; allSettled.call(Promise, []); evil(wrap); }',
      ['core-js/modules/es.promise.any'],
      [],
    ],
    [
      'with statement enclosing chained wrapper alias widens Promise global',
      'a.cjs',
      'usage-global',
      {},
      'function f(env) { var wrap = [Object], w2; with (env) { wrap = w2 = [Promise]; var [{ allSettled }] = wrap; allSettled.call(Promise, []); } } f(ext);',
      ['core-js/modules/es.promise.any'],
      [],
    ],
    [
      'typed defaulted parameter decorator write with namesake param keeps Object.groupBy polyfill',
      'a.ts',
      'usage-pure',
      {},
      'function dec(_: unknown) { return () => {}; } const api = { go() {} }; '
        + 'function install(C: any) { C.groupBy = () => 81; } let f = install; '
        + 'class Example { m(@dec(0) f: unknown, @dec(f = () => {}) x: number = 0) {} } '
        + 'void Example; Reflect.set(api, "go", f); api.go(Object); '
        + 'export const r = Object.groupBy("z", String).z[0];',
      ['@core-js/pure/actual/object/group-by'],
      [],
    ],
    [
      'static this.name uses function/instance/name in pure',
      'a.mjs',
      'usage-pure',
      {},
      'class C { static m() { return this.name; } } export const r = C.m();',
      ['@core-js/pure/actual/function/instance/name'],
      [],
    ],
    [
      'static this.name uses es.function.name in global',
      'a.mjs',
      'usage-global',
      {},
      'class C { static m() { return this.name; } } export const r = C.m();',
      ['core-js/modules/es.function.name'],
      [],
    ],
    [
      'class union key with name uses es.function.name in global',
      'a.mjs',
      'usage-global',
      {},
      'class C { static m(cond) { let k = "from"; if (cond) k = "name"; return C[k]; } } export const r = C.m(true);',
      ['core-js/modules/es.function.name'],
      [],
    ],
    [
      'ts declare static field does not shadow inherited Array.from',
      'a.ts',
      'usage-pure',
      {},
      'class L extends Array { declare static from: typeof Array.from; static go() { return this.from([1]); } } export const r = [L.go(), L.from([1])];',
      ['@core-js/pure/actual/array/from'],
      [],
    ],
    [
      'ts declare instance field does not shadow inherited Array.prototype.at',
      'a.ts',
      'usage-pure',
      {},
      'class L extends Array<number> { declare at: (n: number) => number | undefined; getLast() { return this.at(-1); } } export const r = L;',
      ['@core-js/pure/actual/instance/at'],
      [],
    ],
    [
      'ts later static accessor is not folded during earlier static field init',
      'a.ts',
      'usage-pure',
      {},
      'class C { static a = C.x.from([1]); static accessor x = Array; } export const r = C;',
      [],
      ['@core-js/pure/actual/array/from'],
    ],
    [
      'static heritage init order skips later Array field in global',
      'a.mjs',
      'usage-global',
      {},
      'class Custom { static from() { return "custom"; } } '
        + 'class Box { static Base = Custom; static Sub = class extends Box.Base { static go() { return super.from([1]); } }; static Base = Array; } '
        + 'export const r = Box.Sub.go();',
      [],
      ['core-js/modules/es.array.from'],
    ],
  ];
  for (const [name, filename, method, extra, source, mustHave, mustLack] of importChecks) {
    const options = { method, version: '4.0', targets: { ie: 11 }, ...extra };
    const syntax = filename.endsWith('.jsx') ? ['jsx'] : [];
    const script = filename.endsWith('.cjs');
    const babelCode = (await transformAsync(source, {
      filename,
      sourceType: script ? 'script' : 'module',
      configFile: false,
      babelrc: false,
      parserOpts: { plugins: filename.endsWith('.ts') ? ['typescript', 'decorators-legacy', 'decoratorAutoAccessors'] : syntax },
      plugins: [[babelPlugin, options]],
    })).code;
    const hosts = [['babel', babelCode]];
    if (!repeatsDefaultPass('unplugin')) {
      hosts.push(['unplugin', createUnplugin(options).transform(source, `/${ filename }`)?.code ?? source]);
    }
    for (const [host, code] of hosts) {
      const imports = importSet(code);
      for (const expected of mustHave) check(`import check/${ name }/${ host } has ${ expected }`, imports.has(expected), true);
      for (const forbidden of mustLack) check(`import check/${ name }/${ host } lacks ${ forbidden }`, imports.has(forbidden), false);
    }
  }
  const tsRuntimeChecks = [
    [
      'ts wrapped patch slot logical assign tracked',
      'const patch: any = {}; ((patch.from as any)!) ||= () => 99; Object.assign(Array, patch); export const r = Array.from([1]); export const effects = [];',
      99,
      ['Array.from'],
    ],
    [
      'ts wrapped push onto Reflect.set list tracks Array receiver',
      "const items: any = [Map, 'from', () => 77]; (items.push as any)(Array); "
        + 'Reflect.set(...(items as [any, any, any, any])); export const r = Array.from([1]); export const effects = [];',
      77,
      ['Array.from'],
    ],
  ];
  for (const [name, source, expected, missing] of tsRuntimeChecks) {
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    const babelCode = (await transformAsync(source, {
      filename: 'a.ts',
      sourceType: 'module',
      configFile: false,
      babelrc: false,
      parserOpts: { plugins: ['typescript'] },
      plugins: [[babelPlugin, options]],
    })).code;
    const hosts = [['babel', babelCode]];
    if (!repeatsDefaultPass('unplugin')) {
      hosts.push(
        ['unplugin', createUnplugin(options).transform(source, '/a.ts')?.code ?? source],
        ['pre+post', transformPrePost(createUnplugin(options), source, '/a.ts')?.code ?? source],
      );
    }
    for (const [host, code] of hosts) {
      const stripped = (await lower(code, {
        filename: 'a.ts',
        jsc: { parser: { syntax: 'typescript' }, target: 'es2022' },
      })).code;
      const file = path.join(DIR, `ts-case-${ count++ }.mjs`);
      await fs.outputFile(file, stripped);
      check(`ts runtime/${ name }/${ host }`, await runInWorker(file, { stripGlobals: [], missing }), `OK|${ JSON.stringify(expected) }|[]`);
    }
  }
  const scriptRuntimeChecks = [
    [
      'a moved class expression in a classic script keeps its enclosing declaration visible',
      "let s = ''; const { parse } = JSON, K = class { x = (s = [7]); }; s = 'abc'; globalThis.__p05 = s.at(0);",
      'a',
      true,
    ],
    [
      'sloppy mapped arguments mutation in computed destructure key',
      'function f(source) { var { [(arguments[0] = { at: function () { return 2; } }, "at")]: fn } = source; return fn(); } '
        + 'globalThis.__p05 = f({ at: function () { return 1; } });',
      1,
      true,
    ],
    [
      'classic script top-level var tag receiver mutated by raw getter',
      'var rep = { mark: "rep" }; '
        + 'var custom = { mark: "custom", get raw() { globalThis.S = rep; return function () { return this.mark; }; } }; '
        + 'var S = String; function go(flag) { if (flag) S = custom; return S.raw`x`; } '
        + 'globalThis.__p05 = go(true);',
      'custom',
      true,
    ],
    [
      'classic script top-level var without lexical writes mutated via globalThis',
      'var a = [1, 2]; globalThis.__p05 = a[(globalThis.a = [9], "at")](0);',
      1,
      false,
    ],
    [
      'reassigned setTimeout runs callback synchronously before method key read',
      'function go(make) { var run; setTimeout = function (fn) { run = fn; }; var obj = make(); '
        + 'setTimeout(function () { obj = { at: function () { return 2; } }; }); return obj[(run(), "at")](0); } '
        + 'globalThis.__p05 = go(function () { return { at: function () { return 1; } }; });',
      1,
      true,
    ],
  ];
  for (const [name, source, expected, checkUnplugin] of scriptRuntimeChecks) {
    const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
    const babelCode = (await transformAsync(source, {
      filename: 'script.js',
      sourceType: 'script',
      configFile: false,
      babelrc: false,
      plugins: [[babelPlugin, options]],
    })).code;
    const hosts = [['babel', babelCode]];
    if (checkUnplugin && !repeatsDefaultPass('unplugin')) {
      hosts.push(
        ['unplugin', createUnplugin(options).transform(source, '/script.cjs')?.code ?? source],
        ['pre+post', transformPrePost(createUnplugin(options), source, '/script.cjs')?.code ?? source],
      );
    }
    for (const [host, code] of hosts) {
      const scriptFile = path.join(DIR, `script-case-${ count++ }.cjs`);
      await fs.outputFile(scriptFile, code);
      const runnerFile = path.join(DIR, `script-runner-${ count++ }.mjs`);
      await fs.outputFile(runnerFile, `
        import vm from 'node:vm';
        import fs from 'node:fs';
        import { createRequire } from 'node:module';
        globalThis.require = createRequire(${ JSON.stringify(scriptFile) });
        delete globalThis.__p05;
        vm.runInThisContext(fs.readFileSync(${ JSON.stringify(scriptFile) }, 'utf8'), { filename: ${ JSON.stringify(scriptFile) } });
        export const r = globalThis.__p05;
        export const effects = [];
      `);
      check(`script runtime/${ name }/${ host }`, await runInWorker(runnerFile, { stripGlobals: [], missing: [] }), `OK|${ JSON.stringify(expected) }|[]`);
    }
  }
} finally {
  await fs.remove(DIR);
}

finish();
