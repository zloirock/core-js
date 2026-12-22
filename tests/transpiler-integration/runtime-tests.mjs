import { fileURLToPath, pathToFileURL } from 'node:url';
import { deepEqual, rejects, throws } from 'node:assert/strict';
import { bundlers } from './bundlers.mjs';
import { assertMappedMarker, withTmpDir, verifyInNode, verifyPhases, verifyDynamic, verifySplitDynamic } from './runtime.mjs';

const { access, writeFile } = fs;
const { join } = path;

// An earlier global bundle must never supply natives to a later cell, even when
// the latter returns an awaited result or a CommonJS default export.
const install = 'Number.prototype.clamp = function () { return 4; }; String.cooked = function () { return "hello"; };';
const read = '{ clamp: (2).clamp(4, 6), cooked: String.cooked`hello` }';
const lazyValue = '"core-js dynamic fixture"';
const before = [Object.getOwnPropertyDescriptor(Number.prototype, 'clamp'), Object.getOwnPropertyDescriptor(String, 'cooked')];
let checks = 0;
const original = 'const mapMarker = 1;';
const mapped = { version: 3, names: [], sources: ['input.js', 'other.js'], sourcesContent: [original, ''], mappings: 'MAAM' };
assertMappedMarker(original, mapped, original, 'input.js');
checks++;
for (const change of [
  { mappings: '' },
  { mappings: 'M' },
  { mappings: 'KAAM' },
  { mappings: 'MAAK' },
  { mappings: 'MACM' },
  { sources: ['other.js', 'input.js'] },
  { sourcesContent: ['', original] },
]) {
  throws(() => assertMappedMarker(original, { ...mapped, ...change }, original, 'input.js'), { name: 'AssertionError' });
  checks++;
}
for (const [ext, exportResults] of [
  ['.mjs', value => `export const results = ${ value };`],
  ['.cjs', value => `module.exports = { results: ${ value } };`],
  ['.mjs', value => `export default ${ value };`],
  ['.cjs', value => `module.exports = ${ value };`],
]) {
  await verifyInNode(install + exportResults(read), `installed/${ ext }`, ext);
  deepEqual([Object.getOwnPropertyDescriptor(Number.prototype, 'clamp'), Object.getOwnPropertyDescriptor(String, 'cooked')], before);
  await rejects(verifyInNode(install + exportResults(read), 'global instead of pure', ext, 'usage-pure'), { actual: 'ERR|AssertionError' });
  await verifyInNode(exportResults('{ clamp: 4, cooked: "hello" }'), 'pure', ext, 'usage-pure');
  checks += 4;
  for (const [verify, result] of [
    [verifyInNode, read],
    [verifyPhases, '{ patched: "patched", control: (2).clamp(4, 6), injected: "sib" }'],
    [verifyDynamic, '{ lazy: Promise.resolve().then(() => [1, 2].at(-1)), control: (2).clamp(4, 6) }'],
  ]) {
    await rejects(verify(exportResults(result), `missing/${ ext }`, ext), { actual: 'ERR|TypeError' });
    checks++;
  }
  await rejects(verifyInNode(`Number.prototype.clamp = function () { return 4; };${ exportResults(read) }`, 'missing cooked', ext), { actual: 'ERR|TypeError' });
  checks++;
  const phases = exportResults('{ patched: "patched", control: 4, injected: "sib" }');
  await verifyPhases(phases, `phases/${ ext }`, ext);
  await rejects(verifyPhases(install + phases, 'global in phases', ext), { actual: 'ERR|AssertionError' });
  checks++;
  await verifyDynamic(exportResults(`{ lazy: Promise.resolve(${ lazyValue }), control: 4 }`), `dynamic/${ ext }`, ext);
  await rejects(verifyDynamic(exportResults('{ lazy: Promise.reject(new RangeError()), control: 4 }'), 'rejected lazy', ext), { actual: 'ERR|RangeError' });
  await rejects(verifyDynamic(exportResults(`{ lazy: Promise.resolve().then(() => [1, ${ lazyValue }].at(-1)), control: 4 }`), 'missing lazy polyfill', ext), { actual: 'ERR|TypeError' });
  await rejects(verifyInNode(exportResults('{ clamp: 3, cooked: "hello" }'), 'wrong value', ext), { actual: 'ERR|AssertionError' });
  await rejects(verifyDynamic(exportResults(`{ lazy: Promise.resolve(Array.prototype.at ? ${ lazyValue } : "wrong"), control: 4 }`), 'wrong stripped value', ext), { actual: 'ERR|AssertionError' });
  await rejects(verifyInNode('throw new SyntaxError();', 'bundle throw', ext), { actual: 'ERR|SyntaxError' });
  await rejects(verifyInNode(exportResults('{ clamp: _ref, cooked: "hello" }'), 'undeclared temp', ext), /undeclared plugin temps _ref/u);
  const deadRead = 'function f() { var _ref; } if (false) consume(_ref);';
  await rejects(
    verifyInNode(deadRead + exportResults('{ clamp: 4, cooked: "hello" }'), 'sibling scope', ext),
    /undeclared plugin temps _ref/u,
  );
  await verifyInNode(
    `function f() { if (false) consume(_ref); var _ref; }${ exportResults('{ clamp: 4, cooked: "hello" }') }`,
    'hoisted local',
    ext,
  );
  for (const receiver of ['["before", "sib"]', 'values']) {
    const results = exportResults(`{ patched: "patched", control: 4, injected: ${ receiver }.at(-1) }`);
    const raw = `const values = ["before", "sib"];${ results }`;
    await rejects(verifyPhases(raw, 'missed post', ext), { actual: 'ERR|TypeError' });
  }
  for (const [verify, result] of [
    [verifyInNode, '{ clamp: new Number(4), cooked: "hello" }'],
    [verifyInNode, '{ clamp: 4, cooked: new String("hello") }'],
    [verifyInNode, '{ clamp: { toJSON() { return 4; } }, cooked: "hello" }'],
    [verifyPhases, '{ patched: new String("patched"), control: 4, injected: "sib" }'],
    [verifyDynamic, `{ lazy: Promise.resolve(new String(${ lazyValue })), control: 4 }`],
  ]) {
    await rejects(verify(exportResults(result), 'boxed result', ext), { actual: 'ERR|AssertionError' });
    checks++;
  }
  checks += 12;
}
let temporary;
await rejects(withTmpDir(async dir => {
  temporary = dir;
  await access(dir);
  throw new RangeError('cleanup control');
}, "transpiler runtime's control-"), /cleanup control/u);
await rejects(access(temporary), { code: 'ENOENT' });
checks += 2;
const defineExport = 'function exportValue(name, value) { Object.defineProperty(module.exports, name, { enumerable: true, value }); }';
await withTmpDir(async dir => {
  const file = join(dir, 'dynamic.cjs');
  await writeFile(file, `${ defineExport }\nexportValue('results', {}); exportValue('injected', 'sib');`);
  const mod = await import(pathToFileURL(file).href);
  deepEqual([Object.hasOwn(mod, 'results'), Object.hasOwn(mod, 'injected'), mod.default?.injected], [false, false, 'sib']);
});
const dynamicCjsPhases = `
  ${ defineExport }
  exportValue('results', { patched: 'patched', control: 4 });
  exportValue('injected', 'sib');`;
await verifyPhases(dynamicCjsPhases, 'dynamic cjs exports', '.cjs');
checks += 2;

const uncontrolledEntry = await bundlers.esbuild(fileURLToPath(new URL('./input-entry-global.js', import.meta.url)));
await rejects(verifyInNode(uncontrolledEntry.code, 'entry without a provider', uncontrolledEntry.ext, 'entry-global'), { actual: 'ERR|AssertionError' });
checks++;
// The split verifier: the lazy body in a chunk of its own, run with and without the natives.
const flatPolyfill = 'Array.prototype.flat ??= function () { return [].concat(...this); };';
const atPolyfill = 'Array.prototype.at ??= function (index) { return this[index < 0 ? this.length + index : index]; };';
const lazyComputation = `[1, [${ lazyValue }]].flat().at(-1)`;
const split = {
  code: 'export const results = { lazy: import("./lazy.mjs").then(mod => mod.value), control: 4 };',
  chunks: [{ fileName: 'lazy.mjs', code: `${ flatPolyfill }${ atPolyfill } export const value = ${ lazyComputation };` }],
};
function withLazy(code) {
  return { ...split, chunks: [{ fileName: 'lazy.mjs', code }] };
}
await verifySplitDynamic(split, 'split', { nativeImport: true });
for (const value of [`new String(${ lazyValue })`, `{ toJSON() { return ${ lazyValue }; } }`]) {
  await rejects(verifySplitDynamic(withLazy(`export const value = ${ value };`), 'spoofed lazy result', { nativeImport: true }), { actual: 'ERR|AssertionError' });
  checks++;
}
await rejects(verifySplitDynamic({ ...split, code: split.code.replace('control: 4', 'control: new Number(4)') }, 'boxed control', {
  nativeImport: true,
}), { actual: 'ERR|AssertionError' });
checks++;
await rejects(verifySplitDynamic(withLazy(`export const value = ${ lazyComputation };`), 'missing lazy polyfill', { nativeImport: true }), { actual: 'ERR|TypeError' });
await rejects(
  verifySplitDynamic(withLazy(`export const value = typeof window === "object" ? _ref : ${ lazyComputation };`), 'split', { nativeImport: true }),
  /split\/native\/lazy\.mjs: undeclared plugin temps _ref/u,
);
// a chunk loader takes `Promise.all` from the plugin, so the entry has to bring it
await rejects(verifySplitDynamic(split, 'missing loader polyfill'), { actual: 'ERR|AssertionError' });
await rejects(verifySplitDynamic({
  code: `export const results = { lazy: Promise.resolve(${ lazyValue }), control: 4 };`,
  chunks: [{ fileName: 'other.mjs', code: 'export const n = 2;' }],
}, 'inlined lazy body'), /inlined lazy body: expected the lazy body in one separate chunk/u);
const farmBootstrap = {
  code: `Object.fromEntries([["k", 1]]); if (typeof Request !== "function") throw new Error("missing Request"); Promise.all ??= () => {};
    module.exports = { results: { lazy: import("./lazy.js").then(mod => mod.default), control: 4 } };`,
  ext: '.cjs',
  chunks: [{ fileName: 'lazy.js', code: `${ flatPolyfill }${ atPolyfill } module.exports = ${ lazyComputation };` }],
};
await verifySplitDynamic(farmBootstrap, 'bootstrap static exception', { keepStatics: ['Object.fromEntries'] });
await rejects(verifySplitDynamic(farmBootstrap, 'bootstrap static stripped'), { actual: 'ERR|TypeError' });
await rejects(verifySplitDynamic({
  ...farmBootstrap,
  code: `Object.hasOwn({}, "k"); ${ farmBootstrap.code }`,
}, 'sibling static stripped with keepStatics', { keepStatics: ['Object.fromEntries'] }), { actual: 'ERR|TypeError' });
await rejects(verifySplitDynamic({
  ...farmBootstrap,
  chunks: [{ fileName: 'lazy.js', code: `module.exports = ${ lazyComputation };` }],
}, 'missing lazy polyfill with keepStatics', { keepStatics: ['Object.fromEntries'] }), { actual: 'ERR|TypeError' });
checks += 9;
const { cyan, green } = chalk;
echo(`${ cyan('integration-runtime') }: ${ green(checks) } passed, ${ green(0) } failed`);
