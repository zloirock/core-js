// Reparsed guards preserve native reads, iterator order and dead-value import liveness.
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { transformPrePost } from '../unplugin/phase-imports.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('own-output-guards-runtime');
const OPTIONS = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
const config = { configFile: false, babelrc: false, filename: 'input.mjs', plugins: [[babelPlugin, OPTIONS]] };
const parameterSources = `function read(Array, C = Array) { return C.from([1]); }
  function group(g) { return g?.Map.groupBy([1], String); }
  read({ from(xs) { return xs; } }); group(globalThis);`;
const shadowedErrors = `const events = [];
  function read(C = Error) {
    const Error = 1;
    const RangeError = 1;
    return C[(events.push(Error), 'isError')]?.(0).toString();
  }
  read(); read(RangeError);`;
for (const [host, transform] of [
  ['babel', async source => (await transformAsync(source, config)).code],
  ['unplugin', source => createUnplugin(OPTIONS).transform(source, 'input.mjs')?.code ?? source],
]) {
  // Only the first traversal exhausts the alias budget. The short path still sees the patch.
  for (const size of [64, 65, 66]) {
    const chain = Array.from({ length: size }, (unused, i) => `const g${ i + 1 } = g${ i };`).join('\n');
    for (const calls of [
      `patch(g${ size }.Object); patch(g1.Object);`,
      `patch(g1.Object); patch(g${ size }.Object);`,
      `patch((flag ? g${ size } : g1).Object);`,
    ]) {
      const result = await transform(`const g0 = globalThis;
        ${ chain }
        function patch(x) { x.values = () => [99]; }
        ${ calls }
        export const r = Object.values({ x: 7 });`);
      check(`deep alias/${ host }/${ calls }`, result.includes('/actual/object/values'), false);
    }
  }
  const untouched = await transform(`const rows = [['abc']];
    for (const [value] of rows) use(value.at(0));`);
  check(`unchanged row/${ host }/keeps string type`, untouched.includes('/string/instance/at'), true);
  const lateField = await transform(`let item = null;
    item = { row: ['abc'] };
    for (const { row: [value] } of [item]) use(value.at(0));
    item.row[Symbol.iterator] = function * () { yield [7]; };`);
  check(`late field iterator/${ host }/keeps string type`, lateField.includes('/string/instance/at'), true);
  const late = await transform(`let row = null;
    row = ['abc'];
    const [value] = row;
    Object.defineProperty(row, Symbol.iterator, { value: function * () { yield [7]; } });
    export const r = value.at(0);`);
  check(`late iterator/${ host }/keeps string type`, late.includes('/string/instance/at'), true);
  const writers = await transform(`import './dep.mjs';
    function put(root, key, v) { root[key] = v; }
    function setProp(o, k, v) { o[k] = v; return o; }
    export function build(k) { return setProp({}, k, 1); }
    export function read(key) {
      put(globalThis, key, { values: () => [99] });
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }`);
  check(`early writer/${ host }/capture`, writers.includes('_nativeglobalThis$Object'), true);
  check(`early writer/${ host }/no Reflect.get`, writers.includes('/actual/reflect/get'), false);
  const saved = await transform(`export function read(replacement) {
    const C = Promise;
    if (replacement) globalThis.Promise = replacement;
    return C.withResolvers();
  }`);
  check(`saved constructor/${ host }/native read`, saved.includes('_globalThis.Promise;'), true);
  check(`saved constructor/${ host }/no Reflect.get`, saved.includes('/actual/reflect/get'), false);
  check(`saved constructor/${ host }/second pass`, await transform(saved), saved);
  const body = writers.match(/function setProp\([^)]*\)\s*\{(?<body>[^}]*)\}/u)?.groups.body.trim().replaceAll(/\s+/gu, ' ');
  check(`early writer/${ host }/no snapshot in local helper`, body, 'o[k] = v; return o;');
  for (const options of ['{}', '{ onUpdate() {} }', '{ onUpdate: () => {}, limit: -1 }']) {
    const cache = await transform(`import './dep.mjs';
      export function update({ cache }, key, value) { cache[key] = value; }
      update({ cache: ${ options } }, 'a', 1);
      export function read(pick, other) {
        const O = pick ? Object : other;
        return O.values({ x: 7 });
      }`);
    check(`local cache/${ host }/${ options }/no global snapshot`, cache.includes('_nativeglobalThis$'), false);
  }
  for (const op of ['', '?.']) {
    const inherited = await transform(`export function put(target, key, value) { target[key] = value; }
      export function read(key, value) {
        put(globalThis, key, value);
        let E;
        try { ({ TypeError: E } = globalThis); } finally {}
        return E.isError${ op }(new Error());
      }`);
    check(`inherited static/${ host }/isError${ op }()/second pass`, await transform(inherited), inherited);
  }
  const unrelated = await transform(`export function remove(key) { Reflect.deleteProperty(Array, key); }
    export function read(pick, other) {
      const O = pick ? Object : other;
      return O.values({ x: 7 });
    }`);
  check(`constructor write/${ host }/no global snapshot`, unrelated.includes('_nativeglobalThis$'), false);
  const local = await transform(`export let P;
    export function write(k) { globalThis[k] = 1; }
    export function read(key, pick) {
      if (pick) P = Promise; else P = key;
      return P.resolve({ marker: 1 });
    }`);
  check(`local guarded call/${ host }/one argument`, local.match(/marker/gu)?.length, 1);
  const guards = await transform(shadowedErrors);
  check(`shadowed errors/${ host }/one comparison per constructor`, guards.match(/===/gu)?.length, 2);
  check(`shadowed errors/${ host }/second pass`, await transform(guards), guards);
  const call = await transform(shadowedErrors.replace('?.(0).toString()', '(0)'));
  check(`shadowed errors/${ host }/ordinary call keeps method imports`, /\/actual\/range-error["']/u.test(call), false);
  check(`shadowed errors/${ host }/ordinary call second pass`, await transform(call), call);
  const direct = await transform(parameterSources);
  check(`known realm/${ host }/direct static call`, /_Map(?:\.groupBy|\$groupBy)\(/u.test(direct), true);
  const nullable = await transform(`${ parameterSources } group(null);`);
  check(`earlier parameter/${ host }/no global Array.from`, nullable.includes('/actual/array/from'), false);
  check(`nullable realm/${ host }/no unused Map imports`, /\/actual\/map["'/]/u.test(nullable), false);
}
const cases = [
  [
    'shadowed constructor comparator',
    `export const effects = [];
    function read(C = Array) {
      const Array = 1;
      return C[(effects.push(Array), 'from')]?.([8])[0];
    }
    export const r = [read(), read({ from() { return [this.n]; }, n: 29 })];`,
    [8, 29],
    [1, 1],
    false,
    false,
  ],
  [
    'user constructor comparator',
    `export const effects = [];
    const other = { Array: { from: () => [29] } };
    function read(C = Array) { return C === other.Array ? 23 : C.from([8])[0]; }
    export const r = [read(), read(other.Array)];`,
    [8, 23],
    [],
    false,
    false,
  ],
  [
    'constructor passed from the global object',
    `(function (target) { target.values = () => [99]; })(globalThis.Object);
    let o;
    try { ({ Object: o } = globalThis); } finally {}
    export const r = o.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'constructor reached through a window parameter',
    `(function (root) { root.Object.values = () => [99]; })(globalThis.window);
    let o;
    try { ({ Object: o } = globalThis); } finally {}
    export const r = o.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'conditional global object saved in a local',
    `(function (fallback, root) {
      const g = fallback || root;
      g.Object.values = () => [99];
    })(null, globalThis.window);
    let o;
    try { ({ Object: o } = globalThis); } finally {}
    export const r = o.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'constructor extracted from a conditional global object',
    `(function (fallback, root) {
      const { Object: C } = fallback || root;
      C.values = () => [99];
    })(null, globalThis);
    let o;
    try { ({ Object: o } = globalThis); } finally {}
    export const r = o.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'forwarded constructor on a conditional global object',
    `function outer(root) { inner((root || {}).Array); }
    function inner(C) { C.from = () => [99]; }
    outer(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'forwarded constructor through a global proxy',
    `function outer(root) { inner((root || {}).self.Array); }
    function inner(C) { C.from = () => [99]; }
    outer(globalThis.window);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'computed constructor in a parameter write',
    `function install(root, key) { root[key].from = () => [99]; }
    install(globalThis, 'Array');
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'exported constructor installer',
    `export function install(C) { (C || {}).from = () => [99]; }
    install(Array);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'exported installer with a global object alias',
    `export const install = root => { root.Array.from = () => [99]; };
    const g = globalThis.window;
    install(g);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'installed static on a conditional argument',
    `const g = typeof customRoot !== 'undefined' ? customRoot : globalThis;
    export function install(C) { C.values = () => [99]; }
    install(g.Object);
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'forwarded constructor on a conditional window',
    `const g = typeof customRoot !== 'undefined' ? customRoot : globalThis;
    function outer(root) { inner((root || {}).Object); }
    function inner(C) { C.values = () => [99]; }
    outer(g.window);
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'local selection of a forwarded window',
    `const g = typeof customRoot !== 'undefined' ? customRoot : globalThis;
    (function (root) {
      const target = root || {};
      target.Object.values = () => [99];
    })(g.window);
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'computed global slot through a stored receiver',
    `function read(key) {
      const box = { root: globalThis };
      (function (root) { root[key] = { n: 99, values() { return [this.n]; } }; })(box.root);
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    export const r = [read('unused'), read('Object')];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'selected constructor after a computed global write',
    `export function read(key, pick) {
      globalThis[key] = { groupBy() { return 'user'; } };
      return (pick ? Object : Map).groupBy([1], () => 'k');
    }
    export const r = [read('unused', false).get('k'), read('unused', true).k, read('Object', true)];
    export const effects = [];`,
    [[1], [1], 'user'],
    [],
    false,
    false,
  ],
  [
    'continued calls and tags on a replaced constructor',
    `export function put(target, key, value) { target[key] = value; }
    export function read(key, value) {
      put(globalThis, key, value);
      let E;
      try { ({ TypeError: E } = globalThis); } finally {}
      return [
        E.isError?.(new Error()).toString(),
        delete E.isError?.(new Error()).x,
        (E.isError?.(new Error()).toString)(),
        E.isError\`x\`,
        E.isError\`x\${1}\`,
      ];
    }
    export const r = read('TypeError', { isError: () => 'user' });
    export const effects = [];`,
    ['user', true, 'user', 'user', 'user'],
    [],
    false,
    false,
  ],
  [
    'index after an optional call on a captured constructor',
    `export function read(key, f) {
      globalThis[key] = { from: () => [99] };
      let A;
      try { ({ Array: A } = globalThis); } finally {}
      return A.from?.(f())[0];
    }
    export const r = [read('unused', () => [7]), read('Array', () => [7])];
    export const effects = [];`,
    [7, 99],
    [],
    false,
    false,
  ],
  [
    'spread arguments to an exported installer with a pattern',
    `export function update({ cache }, key, value) { cache[key] = value; }
    export function read(key) {
      const args = [{ cache: globalThis }, key, { values: () => [99] }];
      update(...args);
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    export const r = [read('unused'), read('Object')];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'omitted pattern argument to an exported installer',
    `export function update(load, { cache } = load(), key = 'unused') { cache[key] = 1; }
    update(() => ({ cache: globalThis }));
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ x: 7 });
    export const effects = [];`,
    [7],
    [],
    false,
    false,
    ['Object.values'],
  ],
  ...['deleteProperty', 'set'].flatMap(method => ["'Array'", 'name'].map(key => [
    `skipped Reflect.${ method } on ${ key } before a direct read`,
    `const name = 'Array';
    function drop(root) { Reflect.${ method }(root, ${ key }); }
    export function run(flag) { if (flag) drop(globalThis); }
    export function direct() { return Array.from([1]); }
    run(false);
    export const r = direct();
    export const effects = [];`,
    [1],
    [],
    false,
    false,
  ])),
  ...['deleteProperty', 'set'].map(method => [
    `Reflect.${ method } on a stored constructor before an unrelated static read`,
    `function drop(target, key) { Reflect.${ method }(target, key); }
    export function run(flag, key) {
      const box = { target: Promise };
      if (flag) drop(box.target, key);
    }
    run(false, 'unused');
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ x: 7 });
    export const effects = [];`,
    [7],
    [],
    false,
    false,
    ['Object.values'],
  ]),
  [
    'Reflect deletion on a member of a stored global before a nested static read',
    `function drop(root, key) { Reflect.deleteProperty(root.Object, key); }
    export function read(pick, key) {
      const box = { root: globalThis };
      drop(box.root, key);
      let g = {};
      try { if (pick) g = globalThis; } finally {}
      const { Array: { from } } = g;
      return from([7]);
    }
    export const r = read(true, 'unused');
    export const effects = [];`,
    [7],
    [],
    false,
    false,
    ['Array.from'],
  ],
  ...['deleteProperty', 'set'].map(method => [
    `exported two-argument Reflect.${ method } installer`,
    `export function clear(root, key) { Reflect.${ method }(root, key); }
    export function read(key) {
      clear(globalThis, key);
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      try { return O.values({ x: 7 }); } catch (error) { return error.name; }
    }
    export const r = [read('unused'), read('Object')];
    export const effects = [];`,
    [[7], 'TypeError'],
    [],
    false,
    false,
    ['Object.values'],
  ]),
  [
    'local options beside a static read',
    `export function update({ cache }, key, value) { cache[key] = value; }
    export function read(key) {
      update({ cache: {}, onUpdate() {} }, key, 1);
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    export const r = read('Object');
    export const effects = [];`,
    [7],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'parameter write before the installer body',
    `import './early.mjs';
    export function patch(root, key, result = (root[key] = { values: () => [99] })) {}
    export function install(key) { patch(globalThis, key); }
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ x: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'optional receiver with an observed argument after a computed write',
    `export const effects = [];
    function input() { effects.push('input'); return [7]; }
    export function read(key) {
      (Object.assign || copy)(globalThis, { [key]: { from: () => [99] } });
      let A;
      try { ({ Array: A } = globalThis); } finally {}
      return A?.from(input());
    }
    export const r = [read('unused'), read('Array')];`,
    [[7], [99]],
    ['input', 'input'],
    false,
    false,
  ],
  [
    'restored constructor beside an open installer',
    `export function put(target, key, value) { target[key] = value; }
    export function write(key) { put(globalThis, key, 1); }
    function swap() {
      const prev = globalThis.Object;
      globalThis.Object = {};
      globalThis.Object = prev;
    }
    export function read(pick, other) {
      const O = pick ? Object : other;
      return O.values({ x: 7 });
    }
    swap();
    export const r = read(true, {});
    export const effects = [];`,
    [7],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'cleared method beside a constructor replacement',
    `export function write(key) { (Object.assign || copy)(globalThis, { [key]: 1 }); }
    export function replace(value) { globalThis.Object = value; }
    function clear() { Object.values = undefined; }
    export function read(pick, other) {
      const O = pick ? Object : other;
      try { return O.values({ x: 7 }); } catch (error) { return error.name; }
    }
    clear();
    export const r = read(true, {});
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'named installer called by a cyclic dependency',
    `import './early.mjs';
    export function install(key, value = { values: () => [88] }) { globalThis.Object = value; }
    export function read(pick, other) {
      const O = pick ? Object : other;
      return O.values({ x: 7 });
    }
    export function direct() { return Object.values({ x: 1 }); }
    export function write(key) { (Object.assign || copy)(globalThis, { [key]: 1 }); }
    export const r = [direct(), read(true, {})];
    export const effects = [];`,
    [[88], [88]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'default parameter called by a cyclic dependency',
    `import './early.mjs';
    export function install(key, result = (Object.assign || copy)(globalThis, { [key]: { values: () => [99] } })) {}
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ x: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'selected installer called by a cyclic dependency',
    `import './early.mjs';
    export function install(key) {
      (Object.assign || copy)(globalThis, { [key]: { values: () => [99] } });
    }
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ x: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'selected installer with an external source',
    `export function read(lib) {
      (Object.assign || copy)(globalThis, lib);
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    export const r = [read({ unused: 1 }), read({ Object: { values: () => [99] } })];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'computed write in an exported installer',
    `export const install = (target, key, value) => { Reflect.set(target, key, value); };
    export function read(key) {
      install(globalThis, key, { values: () => [99] });
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    export const r = [read('unused'), read('Object')];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'computed setter after a named installer branch',
    `export function read(key, copy) {
      const put = copy ? Object.assign : Reflect.set;
      put(globalThis, key, { values: () => [99] });
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    export const r = [read('unused', false), read('Object', false)];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'computed global slot before a nested static',
    `function read(key, pick) {
      globalThis[key] = { values: () => [99] };
      let g = { Object: { values: () => [42] } };
      try { if (pick) g = globalThis; } catch {}
      const { Object: { values } } = g;
      return values({ x: 7 });
    }
    export const r = [read('unused', true), read('Object', true), read('unused', false)];
    export const effects = [];`,
    [[7], [99], [42]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'computed assign beside a conditional method patch',
    `function patch(target) { (target || {}).from = () => [88]; }
    function read(key) {
      Object.assign(globalThis, { [key]: { values: () => [99] } });
      let O;
      try { ({ Object: O } = globalThis); } finally {}
      return O.values({ x: 7 });
    }
    patch(Array);
    export const r = [read('unused'), read('Object')];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
    ['Object.values'],
  ],
  [
    'unrelated array read beside a selected installer',
    `function install(key) {
      (Object.assign || copy)(globalThis, { [key]: { from: () => [99] } });
    }
    function read() {
      let A;
      try { ({ Array: A } = globalThis); } finally {}
      return A.from([7]);
    }
    install('unused');
    const before = read();
    install('Array');
    export const r = [before, read()];
    export const effects = [];`,
    [[7], [99]],
    [],
    false,
    false,
  ],
  [
    'global slot written through a forwarded window',
    `function outer(root) { inner(root.window); }
    function inner(t) { t.Object = { values: () => [99] }; }
    outer(globalThis);
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'global slot reached through a computed proxy',
    `function patch(t) { t.Object = { values: () => [99] }; }
    function install(k) { patch(globalThis[k]); }
    install('self');
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ a: 7 });
    export const effects = [];`,
    [99],
    [],
    false,
    false,
  ],
  [
    'guarded assign on a constructor',
    `Object.assign(Object, globalThis.lib || {});
    Object.assign(globalThis.Array, { from: () => 'user' });
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'guarded assign after a forwarded patch',
    `function patch(C, methods) { Object.assign(C, methods); }
    patch(Object, globalThis.lib || {});
    Object.assign(Array, { from: () => 'user' });
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'store through an imported Reflect',
    `import R from '@core-js/pure/actual/reflect';
    function patch(C, methods) { Object.assign(C, methods); }
    patch(R, globalThis.lib || {});
    function install(root) { R.set(root || {}, 'Array', { from: () => 'user' }); }
    install(globalThis);
    let C;
    try {
      ({ Array: C } = globalThis);
    } finally { /* empty */ }
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'retained reflect writer',
    `import R from '@core-js/pure/actual/reflect';
    function patch(methods) { R.set(methods, 'set', methods.set); }
    patch(R);
    function install(root) { (0, R.set)(root || {}, 'Array', { from: () => 'user' }); }
    install(globalThis);
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'delete through a patched method',
    `if (!Reflect.deleteProperty) Reflect.deleteProperty = globalThis.legacy;
    function install(root) { Reflect.deleteProperty(root || {}, 'Array'); }
    install(globalThis);
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = (() => {
      try { return C.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'set through a patched method',
    `if (!Reflect.set) Reflect.set = globalThis.alternate;
    function install(root, lib) { Reflect.set(root || {}, 'Array', lib); }
    install(globalThis, { from: () => 'user' });
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'fallback from the imported Reflect namespace',
    `import R from '@core-js/pure/actual/reflect';
    const set = R.set || fallback;
    function install(root, lib) { set(root || {}, 'Array', lib); }
    function fallback(t, k, v) { t[k] = v; return true; }
    install(globalThis, { from: () => 'user' });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'explicit receiver of an imported setter',
    `import R from '@core-js/pure/actual/reflect';
    function install(root, lib) { R.set({}, 'Array', lib, root || {}); }
    install(globalThis, { from: () => 'user' });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'inline choice of setter',
    `function install(root, lib) { (Reflect.set || fallback)(root || {}, 'Array', lib); }
    function fallback(t, k, v) { t[k] = v; return true; }
    install(globalThis, { from: () => 'user' });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'fallback through an imported global object',
    `import g from '@core-js/pure/actual/global-this';
    const set = g.Reflect.set || fallback;
    function install(root, lib) { set(root, 'Array', lib); }
    function fallback(t, k, v) { t[k] = v; return true; }
    install(globalThis, { from: () => 'user' });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'inline setter before a nested static read',
    `function fallback(t, k, v) { t[k] = v; return true; }
    function install(root, lib) { (Reflect.set || fallback)(root || {}, 'Object', lib); }
    install(globalThis, { values: () => 'user' });
    let g;
    try { g = globalThis; } catch {}
    const { Object: { values } } = g;
    export const r = values({ a: 7 });
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'fallback setter without a value',
    `function fallback(target, key, value) { target[key] = value; return true; }
    function clear(root) { (Reflect.set || fallback)(root || {}, 'Array'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'delete through a retained namespace',
    `import R from '@core-js/pure/actual/reflect';
    function clear(root) { R.deleteProperty(root || {}, 'Array'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'deletion of an unrelated property',
    `function fallback(target, key) { return delete target[key]; }
    function clear(root) { (Reflect.deleteProperty || fallback)(root || {}, 'unused'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [7],
    [],
    false,
    false,
  ],
  [
    'lazy deletion through a parameter',
    `let drop;
    function clear(root) { (drop ??= Reflect.deleteProperty)(root || {}, 'Array'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'lazy deletion of an unrelated property',
    `let drop;
    function clear(root) { (drop ??= Reflect.deleteProperty)(root || {}, 'unused'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [7],
    [],
    false,
    false,
  ],
  [
    'awaited target after installer selection',
    `function copy(t, s) { for (const k in s) t[k] = s[k]; return t; }
    async function put(root, lib) { (Object.assign || copy)(await root, lib); }
    await put(globalThis, { Array: { from: () => 'user' } });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'awaited reflect namespace',
    `async function clear(root) { (await Reflect).deleteProperty(root || {}, 'Array'); }
    await clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'selected deletion via call array',
    `function drop(t, k) { return delete t[k]; }
    function clear(root) { (Reflect.deleteProperty || drop).call(Reflect, root || {}, 'Array'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'selected deletion via call unused',
    `function drop(t, k) { return delete t[k]; }
    function clear(root) { (Reflect.deleteProperty || drop).call(Reflect, root || {}, 'unused'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    [7],
    [],
    false,
    false,
  ],
  [
    'installer on a selected global alias',
    `const g = globalThis.customRoot || globalThis;
    const O = g.Object;
    function put(root, lib) { O.assign(root || {}, lib); }
    put(globalThis, { Array: { from: () => 'user' } });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'deletion on an awaited global',
    `async function clear(root) { (await globalThis).Reflect.deleteProperty(root || {}, 'Array'); }
    await clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'bound deletion with a fallback',
    `function drop(t, k) { return delete t[k]; }
    function clear(root) { (Reflect.deleteProperty || drop).bind(null, root || {})('Array'); }
    clear(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = (() => {
      try { return A.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'selected installer on an awaited member',
    `function copy(t, s) { for (const k in s) t[k] = s[k]; return t; }
    async function put(root) { (Object.assign || copy)((await root).Array, { from: () => 'user' }); }
    await put(globalThis);
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  ...[
    ['one hop', 'const root = globalThis;', 'Reflect.set(root, key, {});'],
    ['two hops', 'const g = globalThis, root = g;', 'Object.assign(root, { [key]: {} });'],
    ['stored patch', 'const root = globalThis, patch = { other: 1 };', 'Object.assign(root, patch);'],
    ['descriptor', 'const root = globalThis;', 'Object.defineProperty(root, key, { value: {} });'],
    ['descriptors', 'const root = globalThis;', 'Object.defineProperties(root, { [key]: { value: {} } });'],
    ['constructor', 'const a = Array, root = a;', 'Reflect.set(root, key, {});'],
    ['repeated target', 'let root = Promise; root = Promise;', 'Reflect.set(root, key, {});'],
    ['shared target', 'const a = Map, b = a; let root = b; if (globalThis.extra) root = a;', 'Reflect.set(root, key, {});'],
    ['replacement', 'const g = globalThis, root = g;', "Reflect.set(root, 'Object', { values: () => [99] });", 99],
  ].map(([label, setup, write, expected = 7]) => [
    `store through an alias/${ label }`,
    `${ setup }
    const key = 'other';
    ${ write }
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    export const r = O.values({ x: 7 });
    export const effects = [];`,
    [expected],
    [],
    false,
    false,
  ]),
  [
    'setter through an awaited alias',
    `async function put(root, lib) { const g = await root; Reflect.set(g, 'Array', lib); }
    await put(globalThis, { from: () => 'user' });
    let A;
    try { ({ Array: A } = globalThis); } finally {}
    export const r = A.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'short deletion beside a deep alias',
    `const g0 = globalThis;
    ${ Array.from({ length: 65 }, (unused, i) => `const g${ i + 1 } = await g${ i };`).join('\n') }
    Reflect.deleteProperty(g1, 'Array');
    if (globalThis.extra) Reflect.deleteProperty(g65, 'Array');
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = (() => {
      try { return C.from([7]); } catch (error) { return error.name; }
    })();
    export const effects = [];`,
    'TypeError',
    [],
    false,
    false,
  ],
  [
    'short writer beside a deep alias',
    `const set0 = Reflect.set;
    ${ Array.from({ length: 65 }, (unused, i) => `const set${ i + 1 } = set${ i };`).join('\n') }
    (set1 || fallback)(globalThis, 'Array', { from: () => 'user' });
    if (globalThis.extra) (set65 || fallback)(globalThis, 'Array', {});
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  [
    'writer taken from a repeatedly replaced source',
    `let api;
    ${ 'api = { write: Reflect.set };\n'.repeat(65) }
    const { write } = api;
    (write || fallback)({}, 'Array', { from: () => 'user' }, globalThis);
    let C;
    try { ({ Array: C } = globalThis); } finally {}
    export const r = C.from([7]);
    export const effects = [];`,
    'user',
    [],
    false,
    false,
  ],
  ['guarded native receiver', `const { Map: { customY: r } } = (globalThis.window?.self);
    globalThis.Map = function PatchedMap() {}; export { r }; export const effects = [];`, 'native'],
  ['nested selection', `const { Array: { of } } = globalThis.setTimeout ? globalThis.window : globalThis.window;
    export const r = of(7)[0]; export const effects = [];`, 7],
  ['sequence prefix', 'const w = globalThis.window; export const r = (w.globalThis, 1); export const effects = [];', 1],
  ['sealed prefix', `export const effects = []; const prefix = () => effects.push('prefix');
    export const r = typeof ((prefix(), globalThis.window)?.Array).from;`, 'function', ['prefix']],
  ['discarded read', 'const w = globalThis.window; w.self; export const r = 1; export const effects = [];', 1, [], true],
  ['void read', 'const w = globalThis.window; void w.self; export const r = 1; export const effects = [];', 1, [], true],
  ['void sequence', 'const w = globalThis.window; void (0, w.self); export const r = 1; export const effects = [];', 1, [], true],
  ['discarded sequence', 'const w = globalThis.window; (0, w.self); export const r = 1; export const effects = [];', 1, [], true],
  ['consumed read', 'const w = globalThis.window; export const r = (0, w.self) === w; export const effects = [];', true],
  ['discarded backed run', 'const w = globalThis.window; w.self.self; export const r = 1; export const effects = [];', 1],
  ['discarded static', 'const w = globalThis.window; w.Map.groupBy; export const r = 1; export const effects = [];', 1],
  ['iterator method', `const { [Symbol.iterator]: { name, bind } } = globalThis;
    export const r = [name, typeof bind]; export const effects = [];`, ['realmIter', 'function'], [], false, false],
  ['mapped iterator', `export const effects = []; const row = [[], 0];
    Object.defineProperty(row, 1, { get() { effects.push(typeof method); return 9; } });
    const { w: [{ at: method }, tail] } = { w: row };
    export const r = [method.call([3, 7], -1), tail];`, [7, 9], ['function'], false, false],
  ['guarded native payload', `import root from '@core-js/pure/actual/global-this';
    const { at } = (null == root.window ? void 0 : root).items;
    export const r = at.call(root.items, -1); export const effects = [];`, 7],
];
const directory = await createTestDirectory('own-guards-');
let serial = 0;
try {
  // A library can target a native constructor that is absent in the consuming app.
  const sourceClass = 'export class Sub extends Promise { static run() { return this.try(() => 7); } }';
  const modern = { ...OPTIONS, targets: { chrome: 100 } };
  for (const host of ['babel', 'unplugin']) {
    if (repeatsDefaultPass(host)) continue;
    const library = host === 'babel'
      ? (await transformAsync(sourceClass, { ...config, plugins: [[babelPlugin, modern]] })).code
      : createUnplugin(modern).transform(sourceClass, 'lib.mjs').code;
    check(`borrowed static/${ host }/library capture`, library.includes('(_globalThis.Promise || {}).try'), true);
    const app = host === 'babel'
      ? (await transformAsync(library, config)).code
      : createUnplugin(OPTIONS).transform(library, 'lib.mjs').code;
    const file = path.join(directory, `subclass-${ host }.mjs`);
    await fs.writeFile(file, `${ app }\nexport const r = await Sub.run(); export const effects = [];`);
    check(`borrowed static/${ host }/missing Promise`, await runInWorker(file, { missing: ['Promise'] }), 'OK|7|[]');
  }
  const optedOut = sourceClass.replace('extends Promise', 'extends Base');
  const optedSource = `const Base =\n// core-js-disable-next-line\nPromise;\n${ optedOut }`;
  const optedPost = transformPrePost(createUnplugin(OPTIONS), optedSource, 'lib.mjs').code;
  check('borrowed static/opted out base/capture', optedPost.includes('(_globalThis.Promise || {}).try'), true);
  check('borrowed static/opted out base/second pass', createUnplugin(OPTIONS).transform(optedPost, 'lib.mjs')?.code ?? optedPost, optedPost);

  for (const [name, source, value, effects = [], discarded = false, windowSensitive = true, missing] of cases) {
    scenarioSource(source);
    const outputs = [['native', source]];
    for (const host of ['babel', 'unplugin']) {
      async function transform(code) {
        return host === 'babel' ? (await transformAsync(code, config)).code
          : createUnplugin(OPTIONS).transform(code, 'input.mjs')?.code ?? code;
      }
      const first = await transform(source);
      const second = await transform(first);
      const third = await transform(second);
      check(`${ name }/${ host }/second pass`, second, first);
      check(`${ name }/${ host }/third pass`, third, second);
      if (discarded) check(`${ name }/${ host }/no dead self import`, /["']@core-js\/pure\/actual\/self["']/u.test(first), false);
      if (name === 'consumed read') check(`${ name }/${ host }/keeps self import`, first.includes('/actual/self'), true);
      outputs.push([`${ host }/first`, first], [`${ host }/second`, second]);
      if (host === 'unplugin') {
        const post = transformPrePost(createUnplugin(OPTIONS), source, 'input.mjs')?.code ?? source;
        check(`${ name }/pre+post`, post, first);
        outputs.push(['pre+post', post]);
      }
      const lowered = (await transformAsync(second, {
        configFile: false,
        babelrc: false,
        plugins: [
          requireBabel.resolve('@babel/plugin-transform-object-rest-spread'),
          requireBabel.resolve('@babel/plugin-transform-destructuring'),
          requireBabel.resolve('@babel/plugin-transform-optional-chaining'),
        ],
      })).code;
      outputs.push([`${ host }/lowered`, lowered]);
    }
    for (const [host, output] of outputs) {
      if (!host.endsWith('/lowered') && repeatsDefaultPass(host)) continue;
      const file = path.join(directory, `source-${ serial++ }.mjs`);
      if (source.includes("import './early.mjs'")) {
        await fs.writeFile(path.join(directory, 'early.mjs'), `import { install } from './${ path.basename(file) }';
          install('Object');`);
      }
      await fs.writeFile(file, output);
      for (const present of windowSensitive ? [false, true] : [true]) {
        const wrapper = path.join(directory, `wrapper-${ serial++ }.mjs`);
        await fs.writeFile(wrapper, `import realm from '@core-js/pure/actual/global-this';
          realm.window = ${ present ? 'realm' : 'undefined' }; realm.self = realm;
          realm.items = [3, 7]; realm.Map.customY = 'native';
          realm[Symbol.iterator] = function realmIter() {};
          ${ host !== 'native' && name === 'discarded backed run' ? 'delete realm.self;' : '' }
          const mod = await import(${ JSON.stringify(pathToFileURL(file).href) });
          export const r = mod.r; export const effects = mod.effects;`);
        for (const strip of host === 'native' ? [false] : [false, true]) {
          const expected = present ? `OK|${ JSON.stringify(value) }|${ JSON.stringify(effects) }` : 'ERR|TypeError';
          check(`${ name }/${ host }/window ${ present }/strip ${ strip }`, await runInWorker(wrapper, { strip, missing }), expected);
        }
      }
    }
  }
} finally {
  await fs.remove(directory);
}
finish();
