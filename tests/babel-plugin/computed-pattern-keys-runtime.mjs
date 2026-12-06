// Folded pattern keys and literal defaults keep their values, scopes and read order.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { transform } from '@swc/core';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('computed-pattern-keys-runtime', {
  tsc: 'Runtime keys, deliberate TDZ reads and custom methods exercise dynamic destructuring.',
});
const OPTIONS = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
const cases = [
  [
    'module/imported-dependency-constant-keys',
    "import './key-dependency.mjs'; const group = 'groupBy'; const last = 'at';"
      + ' export function read(values) { return Map[group](values, Boolean).get(true)[last](-1); }',
    'read([7])',
    7,
  ],
  [
    'container/conditionally-replaced-static-owner',
    `function group(replace) {
      const key = 1;
      const owners = { 3: Map, 4: Set };
      if (replace) owners[3] = { groupBy() { return 'own'; } };
      const groups = owners[key + 2].groupBy([7], Boolean);
      return typeof groups === 'string' ? groups : groups.get(true)[0];
    }`,
    '[group(false), group(true)]',
    [7, 'own'],
  ],
  ...[
    ['undefined alias', 'const key = undefined;', 'key + 2', 'NaN', 0],
    ['void with effect', '', '(void ++calls) + 2', 'NaN', 1],
    ['null and string', 'const key = null;', 'key + "2"', 'null2', 0],
    ['boolean and number', 'const key = true;', 'key + 0', '1', 0],
  ].map(([label, setup, expression, slot, calls]) => [
    `container/primitive addition/${ label }`,
    `${ setup } let calls = 0; const owners = { ${ slot }: Map, 4: Set };
      const group = owners[${ expression }].groupBy([7], Boolean);`,
    '[group.get(true)[0], calls]',
    [7, calls],
  ]),
  ...[
    ['instance', 'owners[key + 2].hasOwnProperty(name)'],
    ['static', 'Object.hasOwn(owners[3], name)'],
    ['computed method', 'owners[3]["hasOwn" + "Property"](name)'],
    ['computed realm', 'Object.hasOwn(globalThis["M" + "ap"], name)'],
    ['aliased receiver', '(() => { const C = owners[3]; return name in C; })()'],
    ['descriptor', '!!Object.getOwnPropertyDescriptor(owners[3], name)'],
    ['enumeration', 'Reflect.ownKeys(owners[3]).includes(name)'],
    ['selection', 'Reflect.has(name ? owners[3] : owners[4], name)'],
  ].map(([label, probe]) => [
    `container/own-property-probe/${ label }`,
    `function has(name) { const key = 1; const owners = { 3: Map, 4: Set }; return ${ probe }; }`,
    "[has('groupBy'), has('missing')]",
    [true, false],
  ]),
  ...[
    ['instance', 'owners[3].hasOwnProperty("groupBy")'],
    ['static', 'Object.hasOwn(owners[3], "groupBy")'],
    ['presence', '"groupBy" in owners[3]'],
  ].map(([label, probe]) => [
    `container/disabled property check/${ label }`,
    `${ label === 'static' ? 'import "core-js/modules/es.object.has-own";' : '' }
      const owners = { 3: Map };
      // core-js-disable-next-line
      const present = ${ probe };`,
    'present',
    true,
  ]),
  [
    'container/own-property-probe/namespace',
    'import realm from "@core-js/pure/actual/global-this"; const scope = realm; function has(k) { return Object.hasOwn(scope.Reflect, k); }',
    "[has('ownKeys'), has('other')]",
    [true, false],
  ],
  [
    'container/presence-on-computed-owner',
    `function has(name) {
      const key = 'a';
      const owners = { ab: Map, cd: Set };
      return name in owners[key + 'b'];
    }`,
    "[has('groupBy'), has('missing')]",
    [true, false],
  ],
  ...[
    ['map-key', "const key = 'groupBy';", 'Map[key]([7], Boolean).get(true)[0]'],
    ['numeric-key', 'let key;', 'owners[key + 2].groupBy([7], Boolean).get(true)[0]'],
    ['string-key', 'const key = 3;', 'owners[key + "2"].groupBy([7], Boolean).get(true)[0]'],
    ['pattern-key', "const key = 'groupBy';", '(() => { const { [key]: group } = Map; return group([7], Boolean).get(true)[0]; })()'],
    ['class-in', 'class C {}', '"from" in (C, Array) ? 7 : 0'],
    ['class-receiver', 'class C {}', '(() => { const { from } = { a: C, b: Array }.b; return from([7])[0]; })()'],
    ['class-key', 'class C {}', '(() => { const { [(C, "from")]: f } = Array; return f([7])[0]; })()'],
    ['hoisted-reader', 'let key; function group() { return owners[key + 2].groupBy([7], Boolean).get(true)[0]; }', 'group()'],
  ].map(([label, declaration, read]) => [
    `switch/${ label }`,
    `function read(entry) { const owners = { NaN: Map, 32: Map };
      try { switch (entry) { case 0: ${ declaration } case 1: return ${ read }; } }
      catch (error) { return error instanceof ReferenceError ? 'TDZ' : String(error); } }`,
    '[read(1), read(0)]',
    ['TDZ', 7],
  ]),
  [
    'container/accessor-installed-through-computed-key',
    'function read(suffix) { const owners = { a: Map };'
      + " owners['__define' + suffix]('a', () => ({ groupBy() { return 7; } })); return owners.a.groupBy(); }",
    "read('Getter__')",
    7,
  ],
  [
    'container/static read on a selected constructor',
    'const key = "ma"; const owners = { map: Map };'
      + ' function group(flag) { return (flag ? owners[key + "p"] : Object).groupBy([7], Boolean); }',
    '[group(true).get(true)[0], group(false).true[0]]',
    [7, 7],
  ],
  [
    'container/constructor selected into a nested pattern',
    'let key; const owners = { NaN: Map, 3: Object }; const [{ groupBy }] = [owners[key + 2]];',
    'groupBy([7], Boolean).get(true)[0]',
    7,
  ],
  [
    'container/iteration-key',
    'function read() { const owners = { 3: { groupBy() { return 7; } }, 12: { groupBy() { return 9; } }, NaN: Map };'
      + " const out = []; for (const key of [1, '1']) out.push(owners[key + 2].groupBy()); return out; }",
    'read()',
    [7, 9],
  ],
  [
    'container/bigint-key',
    'const owners = [Array]; function read(key) { owners[key + 2n]; return owners[0].from([7])[0]; }',
    "read('slot')",
    7,
  ],
  [
    'container/hoisted-function-key',
    'function read() { var key; function key() {} key.toString = () => "local";'
      + ' const owners = { NaN: Map, local2: Object }; return owners[key + 2].groupBy([7], Boolean).true[0]; }',
    'read()',
    7,
  ],
  [
    'container/eval-written-key',
    'function read() { let key; function set() { eval(\'key = "local"\'); } set();'
      + ' const owners = { NaN: Map, local2: { groupBy() { return 7; } } }; return owners[key + 2].groupBy([1], Boolean); }',
    'read()',
    7,
  ],
  [
    'parameter/prototype-slot-default',
    'export const g = (function ({ __proto__: p, at, missing = 0 } = [1, 2]) { return [p, at, missing]; })();',
    '[g[0] === Array.prototype, g[1].call([1, 2], -1), g[2]]',
    [true, 2, 0],
  ],
  [
    'parameter/prototype-slot-mirror',
    'function fallback() { effects.push("default"); return 0; } export const g = (function ({ __proto__: p, at, missing = fallback() } = [1, 2]) { return [p, at, missing]; })();',
    '[g[0] === Array.prototype, g[1].call([1, 2], -1), g[2]]',
    [true, 2, 0],
    ['default'],
  ],
  ['parameter/array-leaf-default-mirror', '', '(([{ at = null }]) => at.call([3, 7], -1))([[3, 7]])', 7],
  [
    'parameter/symbol',
    'const K = Symbol.iterator; export function f({ [K]: it, at }) { return [it(), at()]; }',
    'f({ [Symbol.iterator]: () => 7, at: () => 9 })',
    [7, 9],
  ],
  [
    'parameter/symbol-hop',
    'const K = Symbol.iterator; export function f({ [K]: { at } }) { return at(); }',
    'f({ [Symbol.iterator]: { at: () => 9 } })',
    9,
  ],
  [
    'parameter/symbol-string',
    "const K = 'Symbol.iterator'; export function f({ [K]: { at } }) { return at.call([3, 7], -1); }",
    "f({ 'Symbol.iterator': [3, 7] })",
    7,
  ],
  ['parameter/punctuation', "const K = 'x-y'; export function f({ [K]: { at } }) { return at.call([3, 7], -1); }", "f({ 'x-y': [3, 7] })", 7],
  ['parameter/literal', "export function f({ ['at']: at }) { return at.call([3, 7], -1); }", 'f([3, 7])', 7],
  ['parameter/shadow', "const K = 'at'; export function f({ [K]: at }) { const K = 'length'; return at.call([3, 7], -1); }", 'f([3, 7])', 7],
  ['parameter/hop', "const K = 'row'; export function f([{ [K]: { at } }]) { let K; return at.call([3, 7], -1); }", 'f([{ row: [3, 7] }])', 7],
  ['parameter/number', 'const K = 0; export function f({ [K]: { at } }) { return at.call([3, 7], -1); }', 'f([[3, 7]])', 7],
  ['parameter/default', 'export function f({ at = null }) { return at === null ? "default" : at.call([3, 7], -1); }', '[f([3, 7]), f({})]', [7, 'default']],
  ['parameter/default-key', "const K = 'at'; export function f({ [K]: at = null }) { return at; }", 'f({})', null],
  ['parameter/default-getter', 'export function f({ at = null }) { return at; }', 'f({ get at() { effects.push("get"); return undefined; } })', null, ['get']],
  ['parameter/default-null', 'export function f({ at = 9 }) { return at; }', 'f({ get at() { effects.push("get"); return null; } })', null, ['get']],
  [
    'parameter/default-user',
    'export function f({ at = null }) { return at.call([3, 7], -1); }',
    'f({ get at() { effects.push("get"); return function () { return this[0]; }; } })',
    3,
    ['get'],
  ],
  [
    'parameter/default-supplied-receiver',
    'const K = "at"; export function f({ [K]: at } = [3, 7]) { return at; }',
    '[f().call([3, 7], -1), f("abc").call("abc", -1), f({ at: () => 9 })()]',
    [7, 'c', 9],
  ],
  [
    'parameter/default-retained-read',
    'const K = "length"; export function f({ at, [K]: length } = [7]) { return [at, length]; }',
    '(() => { const [at, length] = f({ get at() { effects.push("at"); return () => 9; }, get length() { effects.push("length"); return 2; } }); return [at(), length]; })()',
    [9, 2],
    ['at', 'length'],
  ],
  ['nested/numeric-after-mutation', '', '(() => { const rows = [Object]; rows.splice(0, 1, Map); const { 0: { entries } } = rows; return typeof entries; })()', 'undefined'],
  ['nested/punctuated-null', '', '(() => { try { const { ["A.b"]: { at } } = null; return at; } catch (error) { return error.name; } })()', 'TypeError'],
  ['parameter/default-nested', 'export function f({ row: { at = 9 }, marker }) { return [at, marker]; }', 'f({ row: {}, marker: 7 })', [9, 7]],
  [
    'parameter/key-effect',
    'export function f({ [(effects.push("key"), "at")]: at }) { return at(); }',
    'f({ get at() { effects.push("get"); return () => 9; } })',
    9,
    ['key', 'get'],
  ],
  [
    'parameter/key-coercion',
    'const K = { toString() { effects.push("key"); return "at"; } }; export function f({ [K]: at }) { return at(); }',
    'f({ get at() { effects.push("get"); return () => 9; } })',
    9,
    ['key', 'get'],
  ],
  [
    'parameter/key-mutation',
    'let K = "at"; export function f({ first, [K]: method }) { return [first, method]; }',
    'f({ get first() { effects.push("first"); K = "length"; return 9; }, length: 2 })',
    [9, 2],
    ['first'],
  ],
  [
    'parameter/key-tdz',
    'export function f({ [K]: at }, K = "at") { return at; }',
    '(() => { try { return f({ at: 9 }); } catch (error) { return error.name; } })()',
    'ReferenceError',
  ],
  [
    'parameter/early-key-array',
    `let value; try { value = f([3, 7]); } catch (error) { value = error.name; }
     const K = 'at'; function f({ [K]: at }) { return at.call([3, 7], -1); }`,
    'value',
    'ReferenceError',
  ],
  [
    'member/early-key-after-lowering',
    `const receiver = { at: () => 7, undefined: () => 11 }; const early = read(receiver);
     var key = 'at'; function read(value) { return value[key](); }`,
    '[early, read(receiver)]',
    [11, 7],
  ],
  [
    'member/early-key-call',
    `const receiver = { at: () => 7, undefined: () => 11 }; const early = read(receiver);
     var key = 'at'; function read(value) { return value[(() => key)()](); }`,
    '[early, read(receiver)]',
    [11, 7],
  ],
  [
    'member/early-key-effectful-call',
    `const receiver = { at: () => 7, undefined: () => 11 }; const early = read(receiver);
     var key = 'at'; function read(value) { return value[(() => { effects.push('key'); return key; })()](); }`,
    '[early, read(receiver)]',
    [11, 7],
    ['key', 'key'],
  ],
  ['member/export-deferred-key', 'export function read(value) { return value[key](-1); } const key = "at";', 'read([3, 7])', 7],
  [
    'member/default-export-deferred-key',
    'export default function read(value) { return value[key](-1); } const key = "at";',
    'read([3, 7])',
    7,
  ],
  ['member/combined-bound-call', 'const hop = "map";', '[[3, 7]].flat?.()[hop](value => value)?.at(-1)', 7],
  ['member/combined-bound-read', 'const arr = [[[3, 7]]]; const hop = "flat";', 'arr.at?.(0)[hop].name', 'flat'],
  [
    'member/combined-early-key',
    `let early; try { early = read(); } catch (error) { early = error.name; }
     var hop = 'map'; function read() { return [[3, 7]].flat?.()[hop](value => value)?.at(-1); }`,
    '[early, read()]',
    ['TypeError', 7],
  ],
  [
    'parameter/getter-throws',
    "const K = 'at'; export function f({ [K]: at }, tail) { effects.push('body'); return at; }",
    '(() => { try { return f({ get at() { effects.push("get"); throw new RangeError(); } }); } catch (error) { return error.name; } })()',
    'RangeError',
    ['get'],
  ],
  [
    'parameter/nullable',
    "const K = 'at'; export function f({ [K]: at }) { effects.push('body'); return at; }",
    '(() => { try { return f(null); } catch (error) { return error.name; } })()',
    'TypeError',
  ],
  ['parameter/arguments', "const K = 'at'; export function f({ [K]: at }) { return [at.call([3, 7], -1), arguments[0].length]; }", 'f([3, 7])', [7, 2]],
  ['parameter/arrow', "const K = 'at'; export const f = ({ [K]: at }) => at.call([3, 7], -1);", 'f([3, 7])', 7],
  [
    'parameter/clone',
    "const K = 'at'; export function f({ [K]: at }) { const K = 'length'; return at.call([3, 7], -1); }",
    '(() => { const out = []; out.push(f([3, 7])); return out; })()',
    [7],
  ],
  [
    'capture/inner',
    "const K = 'row'; export function f(source) { const [{ [K]: { at }, marker }] = source; return [at.call([3, 7], -1), marker]; }",
    'f([{ row: [3, 7], marker: 9 }])',
    [7, 9],
  ],
  [
    'capture/outer',
    "const K = 'rows'; export function f(source) { const { [K]: [{ at }], marker } = source; return [at.call([3, 7], -1), marker]; }",
    'f({ rows: [[3, 7]], marker: 9 })',
    [7, 9],
  ],
  ['capture/assignment', "const K = 'row'; const source = [{ row: [3, 7] }]; let at; [{ [K]: { at } }] = source;", 'at.call([3, 7], -1)', 7],
  [
    'capture/paired-sibling',
    "const K = 'row'; const [{ [K]: { at } }, { includes }] = [{ row: [3, 7] }, [3, 7]];",
    '[at.call([3, 7], -1), includes.call([3, 7], 7)]',
    [7, true],
  ],
  [
    'nested/iterator',
    'export function f(source) { const { row: { [Symbol.iterator]: it } } = source; return it.call([3, 7]).next().value; }',
    'f({ row: [3, 7] })',
    3,
  ],
];
for (const kind of ['const', 'let', 'var']) for (const wrapped of [false, true]) {
  const call = wrapped ? 'invoke()' : 'f(source)';
  cases.push([
    `parameter/early-${ kind }/${ wrapped }`,
    `const source = { at: () => 7, undefined: () => 11 }; let value;
     try { value = ${ call }; } catch (error) { value = error.name; }
     ${ kind } K = 'at';
     function f({ [K]: at }) { return at(); }
     function invoke() { return f(source); }`,
    'value',
    kind === 'var' ? 11 : 'ReferenceError',
  ]);
}
cases.push([
  'parameter/late-call-alias',
  `function f({ [K]: at }) { return at.call([3, 7], -1); }
   const A = 'at', K = A; const invoke = f;`,
  'invoke([3, 7])',
  7,
]);
for (const [host, key, call, body] of [
  ['parameter-hop', 'row', 'read({ row: [3, 7] })', 'function read({ [K]: { at } }) { return at.call([3, 7], -1); }'],
  ['positional', 'at', 'read()', 'function read() { const [{ [K]: at }] = gen(); return at.call([3, 7], -1); }'],
  ['positional-sibling', 'at', 'read()', 'function read() { const [{ [K]: at, length }] = gen(); return at.call([3, 7], length - 3); }'],
  ['capture', 'row', 'read([{ row: [3, 7], marker: 1 }])', 'function read(source) { const [{ [K]: { at }, marker }] = source; return at.call([3, 7], -marker); }'],
]) cases.push([
  `early-key/${ host }`,
  `let value; try { value = ${ call }; } catch (error) { value = error.name; }
   const K = '${ key }'; function* gen() { yield [3, 7]; } ${ body }`,
  'value',
  'ReferenceError',
]);
for (const sibling of [false, true]) for (const host of ['const', 'let', 'assignment', 'for-init', 'bodyless']) {
  const pattern = `{ [K]: at${ sibling ? ', length' : '' } }`;
  const read = `[${ pattern }] = gen([3, 7])`;
  const result = sibling ? '[at.call([3, 7], -1), length]' : 'at.call([3, 7], -1)';
  const statement = host === 'assignment' ? `let at, length; (${ read }); return ${ result };`
    : host === 'for-init' ? `for (const ${ read };;) return ${ result };`
      : host === 'bodyless' ? `if (true) var ${ read }; return ${ result };` : `${ host } ${ read }; return ${ result };`;
  cases.push([
    `positional/${ host }/${ sibling }`,
    "const K = 'at'; function* gen(value) { try { effects.push('next'); yield value; } finally { effects.push('close'); } }",
    `(() => { ${ statement } })()`,
    sibling ? [7, 2] : 7,
    ['next', 'close'],
  ]);
}
async function transformForHost(source, host, options = OPTIONS, filename = 'input.mjs', sourceType = 'module') {
  if (host === 'native') return source;
  if (host === 'babel') return (await transformAsync(source, {
    configFile: false,
    babelrc: false,
    filename,
    sourceType,
    parserOpts: { plugins: filename.endsWith('.cts') ? ['typescript'] : [] },
    plugins: [[babelPlugin, options]],
  })).code;
  const plugin = createUnplugin(options);
  let code = source;
  for (const stage of host === 'pre+post' ? ['pre', 'post'] : ['single']) code = plugin.transform(code, filename, stage)?.code ?? code;
  return code;
}

const tmp = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(tmp);
const directory = await fs.mkdtemp(path.join(tmp, 'computed-keys-'));
let serial = 0;
try {
  await fs.writeFile(path.join(directory, 'key-dependency.mjs'), 'export {};');
  for (const [name, setup, expression, want, effects = []] of cases) {
    const source = scenarioSource(`export const effects = []; ${ setup } export const r = ${ expression };`);
    for (const host of ['native', 'babel', 'unplugin', 'pre+post']) {
      const code = await transformForHost(source, host);
      for (const lower of host === 'native' ? [false] : [false, true]) {
        if (!lower && repeatsDefaultPass(host)) continue;
        const output = lower ? (await transformAsync(code, {
          configFile: false,
          babelrc: false,
          plugins: ['transform-object-rest-spread', 'transform-destructuring', 'transform-parameters'].map(pluginName => requireBabel.resolve(`@babel/plugin-${ pluginName }`)),
        })).code : code;
        const file = path.join(directory, `case-${ serial++ }.mjs`);
        await fs.writeFile(file, output);
        for (const strip of host === 'native' ? [false] : [false, true]) {
          check(
            `${ name }/${ host }/${ lower }/${ strip }`,
            await runInWorker(file, { strip }),
            `OK|${ JSON.stringify(want) }|${ JSON.stringify(effects) }`,
          );
        }
      }
    }
  }
  // A CommonJS dependency can call a hoisted export while the exporting module is loading.
  for (const [filename, load] of [
    ['cycle.js', 'const dep = require("./dep.cjs");'],
    ['module-require.js', 'const dep = module.require("./dep.cjs");'],
    ['aliased-require.js', 'const load = require; const dep = load("./dep.cjs");'],
    ['cycle.cts', 'import dep = require("./dep.cjs");'],
  ]) for (const early of [true, false]) {
    const source = `export function read() {
      const owners = { NaN: Map, 3: Object };
      return owners[key + 2].groupBy([7], Boolean).get(true)[0];
    }
    ${ early ? load : '' }
    let key;
    ${ early ? '' : load }
    export const r = [dep.result, read()];
    export const effects = [];`;
    const file = path.join(directory, 'cycle.cjs');
    await fs.writeFile(path.join(directory, 'dep.cjs'), `const owner = require("./cycle.cjs");
      try { exports.result = owner.read(); } catch (error) { exports.result = error.name; }`);
    for (const host of ['native', 'babel', 'unplugin', 'pre+post']) {
      const output = await transformForHost(source, host, { ...OPTIONS, importStyle: 'require' }, filename);
      const { code } = await transform(output, {
        filename,
        jsc: { parser: { syntax: filename.endsWith('.cts') ? 'typescript' : 'ecmascript' }, target: 'es2022' },
        module: { type: 'commonjs' },
      });
      await fs.writeFile(file, code);
      for (const strip of host === 'native' ? [false] : [false, true]) {
        const actual = await runInWorker(file, { sourceType: 'script', strip, missing: ['Map.groupBy'] });
        check(`CommonJS cycle/${ filename }/${ host }/${ early }/${ strip }`, actual, early ? 'OK|["ReferenceError",7]|[]' : 'OK|[7,7]|[]');
      }
    }
  }
  // Run a bare script in the stripped worker's own realm. A module wrapper would hide
  // its top-level function from the external caller and its global lexical bindings.
  const owners = 'const owners = { undefined: Array };';
  const readFrom = 'owners[key].from([7])[0]';
  const select = `const owners = { NaN: Map, local2: Object };
    const result = owners[key + 2].groupBy([7], Boolean);
    return result instanceof Map ? 'map:' + result.get(true)[0] : 'object:' + result.true[0];`;
  for (const [label, method, source, result, nextScript] of [
    ['direct eval', 'usage-global', `let key; eval(''); ${ owners } ${ readFrom };`, 7],
    ['with', 'usage-global', `function read(o) { var key; with (o) { ${ owners } return ${ readFrom }; } } read({});`, 7],
    ['Annex B', 'usage-global', `function read() { var key; if (false) { function key() {} } ${ owners } return ${ readFrom }; } read();`, 7],
    ['global var', 'usage-global', `var key; ${ owners } ${ readFrom };`, 7],
    ...[["'set' + key", 'setA'], ['key + 2n', 'A2'], ['key + 2', 'A2']].map(([key, name]) => [
      `own method selected by ${ key }`,
      'usage-global',
      `function read(key) { const owners = { a: Map, ${ name }(v) { this.a = v; } };
        owners[${ key }](Object); return owners.a.groupBy([7], Boolean).true[0]; } read('A');`,
      7,
    ]),
    ...[
      ['parenthesized optional lookup', '(owners?.[key + 2])(Object)'],
      ['detached method', 'const set = owners[key + 2]; set.call(owners, Object)'],
      ['immediately invoked bound method', 'owners[key + 2].bind(owners)(Object)'],
      // eslint-disable-next-line no-template-curly-in-string -- evaluate the substitution in the generated test program
      ['tagged method', 'owners[key + 2]`${Object}`'],
    ].map(([syntax, invoke]) => [
      syntax,
      'usage-global',
      `function read(key) { const owners = { a: Map, A2(first, second) { this.a = second || first; } };
        ${ invoke }; return owners.a.groupBy([7], Boolean).true[0]; } read('A');`,
      7,
    ]),
    ...['require', 'exports', 'module', '__filename', '__dirname'].map(name => [
      `classic script block function ${ name } can read a lexical binding before initialization`,
      'usage-pure',
      `{ { function ${ name }() { const owners = { NaN: Array }; return owners[key + 2].from([7])[0]; } }
        let first; try { first = ${ name }(); } catch (error) { first = error instanceof ReferenceError; }
        let key; [first, ${ name }()]; }`,
      [true, 7],
    ]),
    ...['usage-global', 'usage-pure'].flatMap(mode => [
      ...[
        ['member assignment', 'const source = [...tail, Map]; const slot = {}; [, slot.C] = source;'],
        ['repacked selection', 'const [, Owner] = [...tail, Map]; const slot = { C: Owner };'],
      ].map(([shape, setup]) => [
        `extracted spread static from ${ shape }`,
        mode,
        `function group(tail) { ${ setup } const { groupBy } = slot.C; const groups = groupBy([7], Boolean);
          return groups.get ? ['map', groups.get(true)[0]] : ['object', groups.true[0]]; }
         [group([Object, Object]), group([Object])];`,
        [['object', 7], ['map', 7]],
      ]),
      [
        'later script writes a global lexical key',
        mode,
        `let key; function read() { ${ select } }`,
        ['map:7', 'object:7'],
        "const before = read(); key = 'local'; [before, read()];",
      ],
      ...[false, true].map(strict => [
        `block function initializes var in a markerless script, strict ${ strict }`,
        mode,
        `function read() { ${ strict ? '"use strict";' : '' } var key; { function key() {} }
          if (key) key.toString = () => 'local'; ${ select } } read();`,
        strict ? 'map:7' : 'object:7',
      ]),
      ...['read', 'require'].map(name => [
        `sloppy block function ${ name } reads a key before and after initialization`,
        mode,
        `function outer() { { function ${ name }() { ${ select } } }
          let first; try { first = ${ name }(); } catch (error) { first = error instanceof ReferenceError; }
          let key; return [first, ${ name }()]; } outer();`,
        [true, 'map:7'],
      ]),
      [
        'sloppy block function captures a shadowed lexical key',
        mode,
        `let key = 'local'; { let key; function read() { ${ select } } globalThis.testRead = read; }`,
        'map:7',
        'testRead();',
      ],
      ['eval chooses owner', mode, `function read(local) { let key; if (local) eval('key = "local"'); ${ select } } [read(false), read(true)];`, ['map:7', 'object:7']],
      ['with chooses owner', mode, `function read(o) { var key; with (o) { ${ select } } } [read({}), read({ key: 'local' })];`, ['map:7', 'object:7']],
    ]),
    ...[false, true].map(local => {
      const table = 'const owners = { NaN: Map };';
      const script = `
        ${ local ? '' : table }
        function read() { ${ local ? table : '' } return owners[key + 2].groupBy([7], Boolean).get(true)[0]; }
        let before; try { before = trigger(); } catch (error) { before = error.name; }
        let key; [before, this.read()];`;
      return [`external script call, table ${ local ? 'inside' : 'outside' } the function`, 'usage-pure', script, ['ReferenceError', 7]];
    }),
  ]) {
    const options = { ...OPTIONS, method, importStyle: 'require' };
    for (const host of ['native', 'babel', 'unplugin', 'pre+post']) {
      const output = await transformForHost(source, host, options, 'classic.js', 'script');
      const file = path.join(directory, `case-${ serial++ }.cjs`);
      const execution = [output, nextScript].filter(Boolean)
        .map(script => `require('node:vm').runInThisContext(${ JSON.stringify(script) })`).join(', ');
      await fs.writeFile(file, `global.require = require; global.trigger = () => global.read();
        module.exports = { r: (${ execution }), effects: [] };`);
      check(`script/${ method }/${ label }/${ host }`, await runInWorker(file, {
        sourceType: 'script',
        strip: host !== 'native',
        stripGlobals: [],
        missing: ['Map.groupBy', 'Object.groupBy', 'Array.from'],
      }), `OK|${ JSON.stringify(result) }|[]`);
    }
  }
} finally {
  await fs.rm(directory, { recursive: true, force: true });
}
finish();
