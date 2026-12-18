// A prior pass owns its emitted declarations. Snapshot state carries import facts,
// while a user write poisons deduplication even when its name looks generated.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { parseSync } from 'oxc-parser';
import unplugin from '../../packages/core-js-unplugin/index.js';
import { selectTransformStages } from './phase-imports.mjs';
import createPlugin from '../../packages/core-js-unplugin/internals/plugin.js';
import ImportInjector from '../../packages/core-js-unplugin/internals/import-injector.js';
import SnapshotCache from '../../packages/core-js-unplugin/internals/snapshot-cache.js';
import { bindingNamesReducer } from '../../packages/core-js-unplugin/internals/plugin-helpers.js';
import { mergeMutatedStatics, snapshotMutatedStatics } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createChecker } from '../polyfill-provider/harness.mjs';

const { check, checkTruthy, finish } = createChecker('unplugin-import-handoff');
const options = { method: 'usage-pure', targets: { ie: '11' } };
const moduleSources = new Map();
const { transformAsync } = createRequire(import.meta.url)('@babel/core');
const typescript = createRequire(import.meta.url).resolve('@babel/plugin-transform-typescript');

async function evaluate(code, stripped = false, ts = false, sourceType = 'script') {
  if (ts) ({ code } = await transformAsync(code, {
    filename: 'source.cts',
    sourceType,
    configFile: false,
    babelrc: false,
    plugins: [typescript],
  }));
  const module = { exports: null };
  const context = createContext({ module });
  const modules = new Map();
  // The dispatcher and the source must share an Array prototype. Loading a helper
  // in the outer Node realm would mistake the inner array for a foreign receiver.
  function localRequire(source, parent = import.meta.url) {
    const filename = createRequire(parent).resolve(source);
    if (modules.has(filename)) return modules.get(filename).exports;
    // eslint-disable-next-line node/no-sync -- CommonJS requires execute synchronously in the tested realm
    if (!moduleSources.has(filename)) moduleSources.set(filename, readFileSync(filename, 'utf8'));
    const child = { exports: {} };
    modules.set(filename, child);
    runInContext(`(function (require, module, exports) { ${ moduleSources.get(filename) }\n})`, context)(
      next => localRequire(next, filename),
      child,
      child.exports,
    );
    return child.exports;
  }
  context.require = localRequire;
  if (stripped) runInContext('delete Array.prototype.at;', context);
  try {
    runInContext(code, context);
    return JSON.stringify(module.exports);
  } catch (error) {
    return `ERR:${ error.name }`;
  }
}

for (const name of ['_ref', '_ref2', 'userAt']) for (const [shape, write, ts = false] of [
  ['argument', 'use(NAME = replacement());'],
  ['member', '(NAME = replacement()).tag;'],
  ['test', '(NAME = replacement()) === null;'],
  ['statement', 'NAME = replacement();'],
  ['pattern', '({ value: NAME } = { value: replacement() });'],
  ['for-of', 'for (NAME of [replacement()]) use(NAME);'],
  ['for-in', 'for (NAME in { replaced: 1 }) use(NAME);'],
  ['cast', 'use((NAME as any) = replacement());', true],
  ['nonnull', 'use(NAME! = replacement());', true],
  ['satisfies', 'use((NAME satisfies any) = replacement());', true],
]) {
  const source = `var ${ name } = require('@core-js/pure/actual/array/instance/at');
    var effects = [];
    function replacement() { effects.push('write'); return function () { return function () { return 99; }; }; }
    function use(value) { effects.push('use'); return value; }
    ${ write.replaceAll('NAME', name) }
    module.exports = [[7].at(0), ${ shape === 'for-in' ? name : `${ name }()()` }, effects];`;
  const expectedEffects = shape === 'for-in' ? ['use'] : write.includes('use(') ? ['write', 'use'] : ['write'];
  const expected = JSON.stringify([7, shape === 'for-in' ? 'replaced' : 99, expectedEffects]);
  const label = `${ name }/${ shape }`;
  check(`${ label }/native`, await evaluate(source, false, ts), expected);
  check(`${ label }/stripped control`, await evaluate(source, true, ts), 'ERR:TypeError');
  const filename = ts ? '/import-handoff.cts' : '/import-handoff.cjs';
  // eslint-disable-next-line node/no-sync -- inspect the same synchronous parser used by the plugin
  const { program } = parseSync(filename, source, { sourceType: 'commonjs' });
  const census = collectFileCensus(program, [bindingNamesReducer()]);
  check(`${ label }/written import`, census.assignedNames.has(name), true);
  check(`${ label }/reserved name`, census.names.has(name), true);
  for (const phase of ['single', 'pre', 'post', 'pre+post', 'orphan-post']) {
    const plugin = createPlugin(options);
    let code = source;
    for (const pass of phase === 'pre+post' || phase === 'orphan-post' ? ['pre', 'post'] : [phase]) {
      const host = pass === 'post' && phase === 'orphan-post' ? createPlugin(options) : plugin;
      code = host.transform(code, filename, pass)?.code ?? code;
    }
    check(`${ label }/${ phase }/full`, await evaluate(code, false, ts), expected);
    check(`${ label }/${ phase }/stripped`, await evaluate(code, true, ts), expected);
  }
}

// Pre can defer a global import, but every phase must emit its own memo declaration.
// Losing the snapshot is a supported standalone post, not permission to adopt free writes.
for (const method of ['usage-pure', 'usage-global']) for (const source of [
  'function run(xs) { return xs?.at(0); } module.exports = [run(null), run([7])];',
  'var _ref, _ref2 = 19; function run(xs) { return xs.at(0); } module.exports = [run([7]), _ref2];',
  "require('@core-js/pure/actual/array/instance/at'); use(_ref2 = foreign()); module.exports = [_ref2, [7].at(0)];",
]) {
  const input = `function use(x) { return x; } function foreign() { return 23; } ${ source }`;
  const expected = await evaluate(input);
  checkTruthy(`${ method }/native control`, !expected.startsWith('ERR:'));
  for (const inherit of [false, true]) {
    const plugin = createPlugin({ ...options, method });
    const pre = plugin.transform(input, '/handoff.cjs', 'pre')?.code ?? input;
    const post = (inherit ? plugin : createPlugin({ ...options, method })).transform(pre, '/handoff.cjs', 'post')?.code ?? pre;
    check(`${ method }/${ inherit }/pre declares its own refs`, await evaluate(pre), expected);
    check(`${ method }/${ inherit }/post`, await evaluate(post), expected);
    const again = createPlugin({ ...options, method }).transform(post, '/handoff.cjs', 'post')?.code ?? post;
    check(`${ method }/${ inherit }/repeated post`, await evaluate(again), expected);
  }
}

// A wrapper may take the old import name locally while free uses survive in a sibling.
{
  const plugin = createPlugin(options);
  const id = '/wrapped.cjs';
  const pre = plugin.transform('module.exports = Array.from([1]);', id, 'pre').code;
  const { name } = /var (?<name>[\w$]+) = require/u.exec(pre).groups;
  const wrapped = [
    `function wrapped(${ name }) { return [${ name }(), Array.from([2])]; }`,
    `const saved = { ${ name } };`,
    `module.exports = [wrapped(() => 7), saved.${ name }([1])];`,
  ].join('\n');
  const post = plugin.transform(wrapped, id, 'post').code;
  check('partly wrapped import preserves local and free references', await evaluate(post), '[[7,[2]],[1]]');
}

// A block var and a runtime TypeScript declaration own reads the host scope may report as free.
for (const [label, input, ts] of [
  ['hoisted var', 'function wrapped(arg) { if (arg) { var NAME = () => 7; } return NAME(); } module.exports = wrapped(true);', false],
  ['enum', 'enum NAME { value = 7 } module.exports = NAME.value;', true],
  ['namespace', 'namespace NAME { export const value = 7; } module.exports = NAME.value;', true],
]) {
  const plugin = createPlugin({ ...options, importStyle: 'require' });
  const id = ts ? '/wrapped.cts' : '/wrapped.cjs';
  const pre = plugin.transform('module.exports = Array.from([1]);', id, 'pre').code;
  const { name } = /var (?<name>[\w$]+) = require/u.exec(pre).groups;
  const source = input.replaceAll('NAME', name);
  const post = plugin.transform(source, id, 'post')?.code ?? source;
  check(`wrapped import/${ label } stays local`, await evaluate(post, true, ts, 'module'), '7');
  check(`wrapped import/${ label } needs no import`, post.includes('@core-js/pure/'), false);
}

// A re-export names the dependency's binding even when a sibling wrapper uses the same local name.
{
  const plugin = createPlugin(options);
  const id = '/reexport.mjs';
  const pre = plugin.transform('export const xs = Array.from([1]);', id, 'pre').code;
  const { name } = /import (?<name>[\w$]+) from/u.exec(pre).groups;
  const dependency = `data:text/javascript,${ encodeURIComponent(`export const ${ name } = 7;`) }`;
  const source = `function wrapped(${ name }) { return ${ name }; } export { ${ name } } from ${ JSON.stringify(dependency) };`;
  const post = plugin.transform(source, id, 'post')?.code ?? source;
  const url = `data:text/javascript,${ encodeURIComponent(post) }`;
  const linked = await import(url);
  check('a re-export links to the original name', linked[name], 7);
}

{
  const plugin = createPlugin(options);
  const id = '/type-export.ts';
  const pre = plugin.transform('export const xs = Array.from([1]);', id, 'pre').code;
  const { name } = /import (?<name>[\w$]+) from/u.exec(pre).groups;
  const source = `type ${ name } = number; function f(${ name }) { return ${ name }; } export type { ${ name } };`;
  const post = plugin.transform(source, id, 'post')?.code ?? source;
  check('a type export keeps its type binding', post.includes(`export type { ${ name } }`), true);
  check('a type export needs no runtime import', post.includes('@core-js/pure/'), false);
}

// No AST-declaration ledger is needed to reserve slots from the preceding source.
// The suffix and imported-binding facts still survive a snapshot independently.
{
  const first = new ImportInjector({ pkg: '@core-js/pure', mode: 'actual' });
  first.seedReservedNames(['_ref', '_ref2']);
  check('snapshot/first free slot', first.generateDeclaredRef(), '_ref3');
  const inherited = new ImportInjector({ pkg: '@core-js/pure', mode: 'actual', inherit: first.snapshot() });
  check('snapshot/next free slot', inherited.generateLocalRef(), '_ref4');
  check('snapshot/independent allocation', first.generateLocalRef(), '_ref4');
  const standalone = new ImportInjector({ pkg: '@core-js/pure', mode: 'actual' });
  standalone.seedReservedNames(['_ref', '_ref2', '_ref3']);
  check('snapshot/fresh post reserves printed names', standalone.generateLocalRef(), '_ref4');
}

// A sibling introduces a read that pre could not see. Post must recognize the imported
// Array.from as the source of xs and emit only the array-specific helper for the new call.
{
  const id = '/alias.mjs';
  const fixture = new URL('../transpiler-fixtures/usage-pure/audit-cross-pass-alias-narrowing-dedup/input.mjs', import.meta.url);
  const source = await readFile(fixture, 'utf8');
  const [pre, post] = unplugin.raw({ ...options, phase: 'pre+post' }, { framework: 'vite' });
  const first = pre.transform(source, id).code;
  check('alias/pre has no late at', first.includes('/instance/at"'), false);
  const { code } = post.transform(`${ first }\nexport const late = xs.at(1);`, id);
  check('alias/post adds typed at once', code.split('/actual/array/instance/at"').length - 1, 1);
  check('alias/post omits generic at', code.includes('/actual/instance/at"'), false);
  check('alias/post retains one Array.from', code.split('/actual/array/from"').length - 1, 1);
}

// The benchmark uses the very same admitted stages for ordinary and lowered inputs.
{
  const id = '/measured.mjs';
  const [pre, post] = unplugin.raw({ ...options, phase: 'pre+post' }, { framework: 'vite' });
  for (const stages of [[pre], [post], [post, pre], [pre, { ...post, transformInclude: () => false }]]) {
    let message;
    try {
      selectTransformStages(stages, id, 'pre+post');
    } catch (error) {
      ({ message } = error);
    }
    checkTruthy('measured pre+post rejects a missing or reordered phase', message?.includes('Expected pre+post'));
  }
  check('measured pre+post admits both stages', selectTransformStages([pre, post], id, 'pre+post').length, 2);
  const single = unplugin.raw(options, { framework: 'vite' });
  check('measured JS pre skips the component companion', selectTransformStages(single, id, 'pre')[0], single[0]);
}

for (const [firstId, otherId, equivalent] of [
  ['/a.js?k=1&k=2', '/a.js?k=2&k=1', '/a.js?t=42&k=1&k=2'],
  ['file:///src/a%20b.js', '/src/a%20b.js', '/src/a b.js'],
  ['file://server/share/a.js', '/server/share/a.js', '//server/share/a.js'],
]) {
  for (const method of ['usage-pure', 'usage-global']) {
    const plugin = createPlugin({ ...options, method });
    const pure = method === 'usage-pure';
    const after = pure ? 'export const r = Array.from([]);' : 'export default 0;';
    plugin.transform(pure ? 'Array.from = () => [23];' : '[3].at(-1);', firstId, 'pre');
    plugin.transform('export default 1;', otherId, 'pre');
    const first = plugin.transform(after, equivalent, 'post')?.code ?? after;
    const other = plugin.transform(after, otherId, 'post')?.code ?? after;
    const marker = pure ? '/array/from' : 'es.array.at';
    check(`id handoff/${ method }/${ firstId }`, first.includes(marker), !pure);
    check(`neighbor handoff/${ method }/${ otherId }`, other.includes(marker), pure);
  }
}

// An abandoned pre must also be replaced when the next pre returns before detection.
{
  const plugin = createPlugin({ ...options, method: 'usage-global' });
  const id = '/changed.js';
  plugin.transform('[2].at(0);', id, 'pre');
  plugin.transform('// core-js-disable-file\nexport default 0;', id, 'pre');
  check('disabled pre supersedes an orphan', plugin.transform('export default 0;', id, 'post'), null);
}

// Pre+post handoff preserves write-site metadata for independent keys added in post and for
// inherited keys when pre's output arrives unchanged; when a sibling alters source between phases,
// inherited keys fall back conservatively to unplaced (`[null]`) without carrying AST nodes.
{
  const sameSrc = 'export const before = Array.from([1]); Array.from = () => [99]; export const after = Array.from([2]);';
  const samePlugin = createPlugin(options);
  const preEmitted = samePlugin.transform(sameSrc, '/write-sites-same.mjs', 'pre')?.code ?? sameSrc;
  const postSameOut = samePlugin.transform(preEmitted, '/write-sites-same.mjs', 'post')?.code ?? preEmitted;
  const singleOut = createPlugin(options).transform(sameSrc, '/write-sites-single.mjs')?.code ?? sameSrc;
  check('pre+post retains write-site table when pre output arrives unchanged', postSameOut, singleOut);

  const alteredPlugin = createPlugin(options);
  alteredPlugin.transform('Array.from = () => [99];', '/write-sites-altered.mjs', 'pre');
  const alteredOut = alteredPlugin.transform(sameSrc, '/write-sites-altered.mjs', 'post')?.code ?? sameSrc;
  check('pre+post marks inherited key unplaced when sibling alters code between phases', alteredOut.includes('/array/from'), false);

  const twoWrites = createPlugin(options);
  twoWrites.transform('Array.from = () => [1]; Array.from = () => [2];', '/dropped-write.mjs', 'pre');
  const droppedOut = twoWrites.transform(sameSrc, '/dropped-write.mjs', 'post')?.code ?? sameSrc;
  check('pre+post marks key unplaced when post has fewer writes than pre', droppedOut.includes('/array/from'), false);

  const replaced = createPlugin(options);
  replaced.transform('Array.from = () => [11];', '/replaced-write.mjs', 'pre');
  const replacedPost = "import { install } from './lifted.mjs';\ninstall();\nexport const r = Array.from([1])[0];\nArray.from = () => [22];";
  const replacedOut = replaced.transform(replacedPost, '/replaced-write.mjs', 'post')?.code ?? replacedPost;
  check('pre+post marks key unplaced when post replaces pre write 1-to-1', replacedOut.includes('/array/from'), false);

  const trailingImport = createPlugin(options);
  trailingImport.transform('Array.from = () => [11];', '/trailing-import.mjs', 'pre');
  const trailingImportPost = "export const r = Array.from([1])[0];\nArray.from = () => [11];\nimport './lifted.mjs';";
  const trailingImportOut = trailingImport.transform(trailingImportPost, '/trailing-import.mjs', 'post')?.code ?? trailingImportPost;
  check('pre+post marks inherited key unplaced when trailing import is added', trailingImportOut.includes('/array/from'), false);

  const independent = createPlugin(options);
  independent.transform('Array.from = patch;', '/independent-key.mjs', 'pre');
  const independentPost = 'Array.from = patch;\nexport const r = Object.groupBy([1], String);\nObject.groupBy = patch;';
  const independentOut = independent.transform(independentPost, '/independent-key.mjs', 'post')?.code ?? independentPost;
  const independentSingle = createPlugin(options).transform(independentPost, '/independent-key-single.mjs')?.code ?? independentPost;
  check('pre+post keeps write-site table for independent key introduced in post', independentOut, independentSingle);

  // Lowering a parameter between passes can hide a write through it.
  // Keep the write without treating every global as replaced.
  const wrapper = createPlugin({ ...options, importStyle: 'require' });
  const wrapperId = '/computed-write.cjs';
  const wrapperSource = `function read(key) {
    function install({ root }) { root[key] = { values() { return [99]; } }; }
    install({ root: globalThis });
    let O;
    try { ({ Object: O } = globalThis); } finally {}
    return O.values({ x: 7 });
  }
  module.exports = [read('Object'), typeof Promise];`;
  const before = wrapper.transform(wrapperSource, wrapperId, 'pre')?.code ?? wrapperSource;
  const { code: lowered } = await transformAsync(before, {
    configFile: false,
    babelrc: false,
    plugins: [createRequire(import.meta.url).resolve('@babel/plugin-transform-parameters')],
  });
  const after = wrapper.transform(lowered, wrapperId, 'post')?.code ?? lowered;
  check('pre+post keeps the replacement after lowering a parameter', await evaluate(after), '[[99],"function"]');
  checkTruthy('the inherited write does not disable unrelated globals', after.includes('/promise'));

  const liftedGuard = createPlugin(options);
  liftedGuard.transform('Array.isArray = () => true;', '/lifted-guard.mjs', 'pre');
  const liftedGuardPost = "import { install } from './lifted.mjs';\ninstall();\nexport function f(x) { return Array.isArray(x) ? x.at(-1) : null; }";
  const liftedGuardOut = liftedGuard.transform(liftedGuardPost, '/lifted-guard.mjs', 'post')?.code ?? liftedGuardPost;
  checkTruthy('pre+post keeps lifted Array.isArray mutation on type guard', liftedGuardOut.includes('/actual/instance/at') && !liftedGuardOut.includes('/array/instance/at'));

  const liftedWildcard = createPlugin(options);
  liftedWildcard.transform('Array[dyn] = fn;', '/lifted-wildcard-guard.mjs', 'pre');
  const liftedWildcardOut = liftedWildcard.transform(liftedGuardPost, '/lifted-wildcard-guard.mjs', 'post')?.code ?? liftedGuardPost;
  checkTruthy(
    'pre+post keeps lifted wildcard Array mutation on type guard',
    liftedWildcardOut.includes('/actual/instance/at') && !liftedWildcardOut.includes('/array/instance/at'),
  );

  // Snapshots carry only primitive counts (never the AST-backed Set) and preserve raw host text incl. BOM.
  const captured = [];
  const originalStore = SnapshotCache.prototype.store;
  SnapshotCache.prototype.store = function store(id, entry, environment, request) {
    captured.push({ id, entry });
    return originalStore.call(this, id, entry, environment, request);
  };
  try {
    // Post may have no writes of its own. Only the named write belongs in its mutation set.
    const mixed = createPlugin(options);
    mixed.transform('globalThis[key] = replacement; Array.from = patch;', '/mixed.mjs', 'pre');
    const mixedSummary = captured.at(-1).entry.mutatedStatics;
    const merged = mergeMutatedStatics(mixedSummary, null);
    check('the inherited write still names Array.from', merged.has('Array.from'), true);
    check('an unknown global write does not disable every import', merged.has('globalThis.*'), false);
    check('the next snapshot retains the unknown write', snapshotMutatedStatics(merged).has('globalThis.*'), true);

    const onlyUnknown = mergeMutatedStatics(new Map([['globalThis.*', -1]]), null);
    const inherited = mergeMutatedStatics(onlyUnknown, null);
    check('a set with no named writes retains the unknown write', snapshotMutatedStatics(inherited)?.get('globalThis.*'), -1);

    const plainPlugin = createPlugin(options);
    const bomPatch = '\uFEFFArray.from = () => [99];';
    check('BOM-only mutation pre returns null', plainPlugin.transform(bomPatch, '/bom-null.mjs', 'pre'), null);
    const bomEntry = captured.at(-1).entry;
    check('snapshot mutatedStatics is a plain Map', bomEntry.mutatedStatics instanceof Map, true);
    check('snapshot mutatedStatics stores placed count as number', bomEntry.mutatedStatics.get('Array.from'), 1);
    check('snapshot mutatedOutCode keeps raw BOM when pre returns null', bomEntry.mutatedOutCode, bomPatch);

    const emittedPlugin = createPlugin(options);
    const bomEmitted = emittedPlugin.transform(`\uFEFF${ sameSrc }`, '/bom-emit.mjs', 'pre');
    const emittedEntry = captured.at(-1).entry;
    check('snapshot mutatedOutCode stores emitted BOM-less code when pre emits', emittedEntry.mutatedOutCode, bomEmitted?.code);
    check('post with unchanged emitted BOM-less code matches single-pass', emittedPlugin.transform(bomEmitted.code, '/bom-emit.mjs', 'post')?.code, singleOut);

    // Verify post compares `mutatedOutCode` against raw `originalSource`, not BOM-stripped `code`.
    for (const [label, recorded, postInput, expectsPolyfill] of [
      ['exact match without BOM', sameSrc, sameSrc, true],
      ['BOM added before post', sameSrc, `\uFEFF${ sameSrc }`, false],
      ['exact match with BOM', `\uFEFF${ sameSrc }`, `\uFEFF${ sameSrc }`, true],
      ['BOM stripped before post', `\uFEFF${ sameSrc }`, sameSrc, false],
    ]) {
      const bomCheckPlugin = createPlugin(options);
      const id = `/bom-check-${ label.replaceAll(' ', '-') }.mjs`;
      bomCheckPlugin.transform('Array.from = () => [99];', id, 'pre');
      captured.at(-1).entry.mutatedOutCode = recorded;
      const out = bomCheckPlugin.transform(postInput, id, 'post')?.code ?? postInput;
      check(`pre+post BOM gate: ${ label }`, out.includes('/array/from'), expectsPolyfill);
    }

    // Isolate `curList.length < preCount` while keeping `sameOutput === true`.
    for (const [preCount, expectsPolyfill] of [[1, true], [2, false]]) {
      const countPlugin = createPlugin(options);
      const id = `/count-check-${ preCount }.mjs`;
      countPlugin.transform('Array.from = () => [99];', id, 'pre');
      const snapEntry = captured.at(-1).entry;
      snapEntry.mutatedStatics.set('Array.from', preCount);
      snapEntry.mutatedOutCode = sameSrc;
      const out = countPlugin.transform(sameSrc, id, 'post')?.code ?? sameSrc;
      check(`pre+post write-count gate (sameOutput=true, preCount=${ preCount })`, out.includes('/array/from'), expectsPolyfill);
    }
  } finally {
    SnapshotCache.prototype.store = originalStore;
  }

  check('snapshotMutatedStatics returns null for empty set', snapshotMutatedStatics(new Set()), null);
  const plainSummary = snapshotMutatedStatics(new Set(['Array.from']));
  check('snapshotMutatedStatics records 0 when no write-site table exists', plainSummary?.get('Array.from'), 0);
  const mergedWithoutCurrent = mergeMutatedStatics(plainSummary, null, { sameOutput: true });
  check('mergeMutatedStatics materializes Set from summary Map when current is null', mergedWithoutCurrent.has('Array.from'), true);
}

// A nested shadowing reassignment must not block reusing a top-level manual pure import.
{
  const shadowed = "import f from '@core-js/pure/actual/array/from';\nexport function g(f) { f = 1; return f; }\nexport const out = Array.from([1]);";
  const shadowedOut = createPlugin(options).transform(shadowed, '/reuse-shadow.mjs')?.code ?? shadowed;
  check('nested param write still reuses manual pure import', shadowedOut.match(/array\/from/gu)?.length, 1);
  checkTruthy('nested param write calls reused binding', shadowedOut.includes('export const out = f([1])'));

  const written = "import f from '@core-js/pure/actual/array/from';\n(f as any) = 1;\nexport const out = Array.from([1]);";
  const writtenOut = createPlugin(options).transform(written, '/reuse-written.mts')?.code ?? written;
  check('top-level cast write still poisons manual pure import reuse', writtenOut.match(/array\/from/gu)?.length, 2);
}

finish();
