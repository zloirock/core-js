// An instance dispatcher added for a prototype write still obeys targets and exclusions.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { runtimeKey } from '../transpiler-differential/serialize.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, checkDeep, finish } = createChecker('primitive-lookup-helpers');
const at = 'string/instance/at';
const excluded = ['es.reflect.get', 'object/create', 'global-this'];
const shadow = 'const Object = null, Reflect = null, globalThis = null;';
const sources = {
  __proto__: null,
  getter: `const receivers = [];
function replacement() { return this === 'xy' ? 'replacement' : 'wrong receiver'; }
function read(write) {
  if (write) Object.defineProperty(String.prototype, 'at', {
    configurable: true, get() { receivers.push(this); return replacement; }
  });
  const method = 'xy'.at;
  return write && (method !== replacement || receivers.length !== 1 || receivers[0] !== 'xy')
    ? 'wrong lookup' : method.call('xy', -1);
}
export const r = [read(false), read(true)];
export const effects = [];`,
  programObject: `const Object = null;
const saved = globalThis.Object.prototype.constructor;
globalThis.Object.prototype.constructor = null;
const Saved = String;
function read(Object, globalThis, write, String) {
  if (write) Saved.prototype.at = () => 'replacement';
  return 'xy'.at(-1);
}
export const r = [read(), read(null, null, true)];
export const effects = [];
globalThis.Object.prototype.constructor = saved;`,
  aliases: `import value from '@core-js/pure/actual/string/instance/at';
const before = 'xy'.at(-1);
String.prototype.at = () => 'replacement';
export const r = [before, 'ab'.at(0)];
export const effects = [];`,
  cycle: `import { early } from './early.mjs';
const saved = Object.prototype.constructor;
Object.prototype.constructor = null;
export function read(Object, globalThis, write, _getObject) {
  if (write) String.prototype.at = () => 'replacement';
  return 'xy'.at(-1);
}
export const r = [early, read(null, null, true)];
export const effects = [];
Object.prototype.constructor = saved;`,
  objectSuper: `const saved = Object.prototype.constructor;
Object.prototype.constructor = null;
function put(C, write) { if (write) C.groupBy = () => 81; }
class Sub extends Object {
  static run(Object, globalThis) {
    const groups = super.groupBy('a', String);
    return typeof groups === 'number' ? groups : groups.a[0];
  }
}
function read(write) { put(Object, write); return Sub.run(null, null); }
export const r = [read(false), read(true)];
export const effects = [];
Object.prototype.constructor = saved;`,
  super: `function put(C) { C.isError = () => 81; }
class Sub extends Error {
  static run(Error, globalThis) { return super.isError(0); }
}
function read(flag) { if (flag) put(Error); return Sub.run(null, null); }
export const r = [read(false), read(true)];
export const effects = [];`,
  regexp: `const Saved = String;
function read(String, Object, write = false) {
  if (write) Saved.prototype.replaceAll = () => 'replacement';
  return 'xy'.replaceAll(/x/g, '');
}
export const r = [read(null, null), read(null, null, true)];
export const effects = [];`,
};
for (const [name, property, damaged] of [
  ['create', 'create'],
  ['getPrototypeOf', 'getPrototypeOf'],
  ['damagedPrimitiveConstructor', 'getPrototypeOf', true],
]) {
  sources[name] = `const Saved = String;
const previous = Object.${ property };
${ damaged ? 'Saved.prototype.constructor = null;' : '' }
Object.${ property } = () => { throw new Error('synthetic operation ran source code'); };
function read(String, write) {
  if (write) Saved.prototype.at = () => 'replacement';
  const receiver = ${ damaged ? "write ? Saved.prototype : 'xy'" : "'xy'" };
  return receiver.at.call('xy', -1);
}
export const r = [read(null, false), read(null, true)];
export const effects = [];
Object.${ property } = previous;
${ damaged ? 'Saved.prototype.constructor = Saved;' : '' }`;
}
const TMP = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(TMP);
const dir = await fs.mkdtemp(path.join(TMP, 'primitive-lookup-'));

try {
  const manyOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
  const calls = Array.from({ length: 50 }, (_, i) => `export const v${ i } = s${ i }.at(0);`).join('\n');
  const repeated = `if (!String.prototype.at) String.prototype.at = function (i) { return this.charAt(i); };\n${ calls }`;
  const manyBabel = (await transformAsync(repeated, { configFile: false, babelrc: false, plugins: [[babelPlugin, manyOptions]] })).code;
  const manyBundled = createUnplugin(manyOptions).transform(repeated, 'calls.mjs').code;
  for (const [host, code] of [['babel', manyBabel], ['unplugin', manyBundled]]) {
    check(`${ host }/shared primitive dispatch`, code.match(/function(?:\s+[\w$]+)?\s*\(value, method, proto\)/gu)?.length, 2);
  }
  // A dependency can invoke a hoisted export before this module's first statement runs.
  await fs.writeFile(path.join(dir, 'early.mjs'), `import { read } from './case.mjs';
const saved = Object.prototype.constructor;
Object.prototype.constructor = null;
export const early = read();
Object.prototype.constructor = saved;`);
  const phases = createUnplugin({ method: 'usage-pure', version: '4.0', targets: { chrome: 90 }, exclude: excluded });
  const id = 'primitive-handoff.mjs';
  const original = sources.cycle;
  const sibling = "export function later(Object, globalThis) { return 'ab'.at(0); }";
  for (const shadowed of [false, true]) {
    const pre = phases.transform(original, id, 'pre')?.code ?? original;
    const prior = /function (?<name>_getObject\d*)\(\)/u.exec(pre)?.groups.name;
    check(`handoff/${ shadowed }/pre accessor`, typeof prior, 'string');
    const input = pre + (shadowed ? sibling.replace('Object, globalThis', `Object, globalThis, ${ prior }`) : sibling);
    const post = phases.transform(input, id, 'post')?.code ?? input;
    check(`handoff/${ shadowed }/visible accessors`, post.match(/function _getObject\d*\(\)/gu)?.length ?? 0, shadowed ? 2 : 1);
  }
  // A restricted global blocks a global function declaration before the script can execute.
  const classic = { method: 'usage-pure', version: '4.0', targets: { chrome: 90 }, importStyle: 'require', exclude: excluded };
  const protoSetter = "globalThis.Object.defineProperty(globalThis.Object.prototype, '__proto__', { set() { throw Error('setter'); } });";
  for (const [form, before] of [
    ['programObject', ''],
    ['programObject', protoSetter],
    ['objectSuper', ''],
    ['objectSuper', 'Object.getPrototypeOf = null;'],
  ]) {
    const input = `'use strict';\n${ before }\n${ sources[form].replaceAll('export const', 'var') }`;
    const babel = (await transformAsync(input, {
      sourceType: 'script',
      filename: 'classic.js',
      babelrc: false,
      configFile: false,
      plugins: [[babelPlugin, classic]],
    })).code;
    const bundled = createUnplugin(classic).transform(input, 'classic.js')?.code ?? input;
    for (const [host, code] of [['babel', babel], ['unplugin', bundled]]) {
      if (before === protoSetter) {
        check(`classic/old-webkit-private-getter/${ host }`, code.includes('__defineGetter__'), true);
        const withoutGetter = createContext({ require: requireBabel });
        runInContext('delete Object.prototype.__defineGetter__;', withoutGetter);
        runInContext(code, withoutGetter);
        checkDeep(`classic/missing-legacy-getter/${ host }`, Array.from(withoutGetter.r), ['y', 'replacement']);
      }
      const realm = createContext({ require: requireBabel });
      runInContext("Object.defineProperty(this, '_getObject', { value: 19 }); delete Object.groupBy;", realm);
      runInContext(code, realm);
      checkDeep(
        `classic/${ form }/${ !!before }/${ host }`,
        [Array.from(realm.r), Object.getOwnPropertyDescriptor(realm, '_getObject').value],
        [form === 'objectSuper' ? ['a', 81] : ['y', 'replacement'], 19],
      );
    }
  }
  function keep(name, needed) {
    return needed && name !== 'es.global-this' && name !== 'es.object.get-prototype-of';
  }
  for (const [name, targets, filter, bindings, expected, replaceObject, form = name] of [
    ['legacy', { ie: 11 }, [], '', ['object/create', at]],
    ['modern', { chrome: 90 }, [], '', [at]],
    ['create', { chrome: 90 }, [], '', [at]],
    ['getPrototypeOf', { ie: 11 }, [...excluded, 'object/get-prototype-of'], '', [at]],
    ['damagedPrimitiveConstructor', { ie: 11 }, [...excluded, 'object/get-prototype-of'], '', [at]],
    ['shadow', { chrome: 90 }, [], shadow, [at]],
    ['exclude', { ie: 11 }, excluded, shadow, [at]],
    ['replaced', { chrome: 90 }, excluded, '', [at], 'global'],
    ['replaced-native', { chrome: 90 }, [], '', [at], 'global'],
    ['replaced-callback', { chrome: 90 }, keep, '', [at], 'global'],
    ['realm-module', { ie: 11 }, ['object/create', 'es.global-this'], 'const Object = null;', [at]],
    ['program-object', { chrome: 90 }, [], '', [at], null, 'programObject'],
    ['program-object-excluded', { ie: 11 }, [...excluded, 'object/get-prototype-of'], '', [at], null, 'programObject'],
    ['constructor', { chrome: 90 }, [], '', [at], 'constructor'],
    ['constructor-missing-realm', { ie: 11 }, excluded, '', [at], 'constructor'],
    ['constructor-shadow', { chrome: 90 }, [], 'const globalThis = null;', [at], 'constructor'],
    ['constructor-exclude-cycle', { ie: 11 }, excluded, '', [at], null, 'cycle'],
    ['super-object-modern', { chrome: 90 }, [], '', ['object/group-by'], null, 'objectSuper'],
    ['super-object-exclude', { ie: 11 }, excluded, '', ['object/group-by'], null, 'objectSuper'],
    ['getter', { ie: 11 }, [], '', ['array/instance/push', 'object/create', at]],
    ['aliases', { ie: 11 }, [], '', ['object/create', at]],
    ['regexp', { ie: 11 }, [], '', ['object/create', 'object/get-prototype-of', 'string/instance/replace-all']],
    ['regexp-module', { ie: 11 }, ['es.object.get-prototype-of'], '', ['object/create', 'string/instance/replace-all'], null, 'regexp'],
    ['regexp-callback', { ie: 11 }, keep, '', ['object/create', 'string/instance/replace-all'], null, 'regexp'],
    ['super-module', { ie: 11 }, ['es.global-this'], '', ['error/is-error'], null, 'super'],
    ['super-entry', { ie: 11 }, ['global-this'], '', ['error/is-error'], null, 'super'],
    ['super-callback', { chrome: 100 }, keep, '', ['error/is-error'], null, 'super'],
    ['super-native', { chrome: 100 }, [], '', ['error/is-error'], null, 'super'],
  ]) {
    const constructor = replaceObject === 'constructor';
    const reassigned = constructor ? 'Object.prototype.constructor' : 'globalThis.Object';
    const replacement = constructor ? 'null' : 'Object.create(null)';
    const source = scenarioSource(sources[form] ?? `${ replaceObject ? `const saved = ${ reassigned }; ${ reassigned } = ${ replacement };` : '' }
function read(write = false${ constructor ? ', Object = null' : '' }) {
  ${ bindings }
  if (write) String.prototype.at = () => 'replacement';
  return 'xy'.at(-1);
}
export const r = [read(false), read(true)];
export const effects = [];
${ replaceObject ? `${ reassigned } = saved;` : '' }`);
    const policy = typeof filter === 'function' ? { shouldInjectPolyfill: filter } : { exclude: filter };
    const options = { method: 'usage-pure', version: '4.0', targets, ...policy };
    const unplugin = createUnplugin(options);
    for (const [host, transform] of [
      [
        'babel',
        async input => (await transformAsync(
          input,
          { configFile: false, babelrc: false, filename: 'input.js', plugins: [[babelPlugin, options]] },
        )).code,
      ],
      ['unplugin', input => unplugin.transform(input, 'input.js')?.code ?? input],
    ]) {
      if (repeatsDefaultPass(host)) continue;
      const label = `${ name }/${ host }`;
      const code = await transform(source);
      const entries = Array.from(code.matchAll(/from ["']@core-js\/pure\/actual\/(?<entry>[^"']+)["']/gu), match => match.groups.entry);
      checkDeep(`${ label }/entries`, entries, expected);
      check(`${ label }/second pass`, await transform(code), code);
      const file = path.join(dir, 'case.mjs');
      await fs.writeFile(file, code);
      const boot = path.join(dir, 'boot.mjs');
      // Seed the detectable broken implementation before the pure entry snapshots the realm.
      const setup = form === 'regexp' ? `const native = Object.getPrototypeOf;
Object.getPrototypeOf = value => {
  if (Object(value) !== value) throw new TypeError('ES5 requires an object');
  return native(value);
};` : form === 'super' ? 'delete Error.isError;' : form === 'objectSuper' ? 'delete Object.groupBy;'
        : name === 'realm-module' || name === 'constructor-missing-realm' ? "delete globalThis.globalThis; String.prototype.at = () => 'broken';"
        : "String.prototype.at = () => 'broken';";
      await fs.writeFile(boot, `${ setup }\nexport const { r, effects } = await import('./case.mjs');`);
      check(
        `${ label }/broken native and replacement`,
        await runInWorker(boot, { strip: false }),
        runtimeKey({ ok: true, r: form === 'super' ? [false, 81] : form === 'objectSuper' ? ['a', 81] : ['y', 'replacement'], effects: [] }),
      );
    }
  }
} finally {
  await fs.remove(dir);
}
finish();
