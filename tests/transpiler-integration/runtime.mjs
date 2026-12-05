import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { deepEqual } from 'node:assert/strict';
import { parseAsync, traverse } from '@babel/core';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { STRIP_PROTO, STRIP_STATIC } from '../transpiler-differential/strip-manifest.mjs';

const LAZY_VALUE = 'core-js dynamic fixture';

export async function withTmpDir(fn, prefix = 'transpiler-test-') {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  try {
    return await fn(dir);
  } finally {
    try {
      await rm(dir, { recursive: true, force: true });
    } catch (error) {
      console.warn(`could not remove ${ dir }: ${ error.message }`);
    }
  }
}

// every plugin-minted temp the output USES must also be declared: a pass that emits a memo
// without contributing its `var` produces a bundle that dies with `X is not defined` at
// runtime - and only on the code paths that reach it, which a value assertion can miss
async function assertRefsDeclared(code, label, sourceType) {
  if (!/\b_ref\d*\b/u.test(code)) return;
  const ast = await parseAsync(code, { babelrc: false, configFile: false, sourceType });
  traverse(ast, {
    Program(path) {
      const undeclared = Object.keys(path.scope.globals).filter(name => /^_ref\d*$/u.test(name));
      if (undeclared.length) throw new Error(`${ label }: undeclared plugin temps ${ undeclared.join(', ') }`);
      path.stop();
    },
  });
}

// Every bundle owns its globals and module cache. Even a previous global cell must not
// supply a missing polyfill to the next cell; the worker exits before the directory is removed.
// Compare before serialization: JSON alone hides boxed primitives and custom toJSON methods.
// Use a fixed assertion message because Node's value diff can need stripped built-ins.
async function verifyResult(code, label, expression, expected, ext = '.mjs', {
  strip = false,
  keepStatics = [],
  chunks = [],
  beforeLoad = '',
} = {}) {
  const sourceType = ext === '.cjs' ? 'commonjs' : 'module';
  await assertRefsDeclared(code, label, sourceType);
  for (const chunk of chunks) await assertRefsDeclared(chunk.code, `${ label }/${ chunk.fileName }`, sourceType);
  const customStrip = strip && keepStatics.length > 0;
  const prelude = customStrip ? stripFeaturesExcept(keepStatics) : '';
  await withTmpDir(async dir => {
    const file = join(dir, `bundle${ ext }`);
    // Farm emits CommonJS chunks with .js extensions. Give them their own package scope.
    if (ext === '.cjs' && chunks.length) await writeFile(join(dir, 'package.json'), '{"type":"commonjs"}');
    await writeFile(file, code);
    for (const chunk of chunks) {
      const target = join(dir, chunk.fileName);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, chunk.code);
    }
    const probe = join(dir, 'probe.mjs');
    await writeFile(probe, `import { AssertionError } from 'node:assert/strict';
      import { isDeepStrictEqual } from 'node:util';
      ${ prelude }
      ${ beforeLoad }
      const mod = await import(${ JSON.stringify(pathToFileURL(file).href) });
      const results = mod.results ?? mod.default?.results ?? mod.default ?? mod;
      export const r = ${ expression };
      if (!isDeepStrictEqual(r, ${ JSON.stringify(expected) })) {
        throw new AssertionError({ message: 'Unexpected bundle result' });
      }
      export const effects = [];`);
    deepEqual(
      await runInWorker(probe, { strip: strip && !customStrip, stripGlobals: [], nativeAlias: false }),
      `OK|${ JSON.stringify(expected) }|[]`,
      `${ label }: fresh realm`,
    );
  });
}

export function verifyInNode(code, label, ext, method) {
  if (method === 'entry-global') {
    return verifyResult(code, label, '[results.clamp, results.cooked, typeof JSON.isRawJSON]', [4, 'hello', 'undefined'], ext, {
      beforeLoad: 'delete JSON.isRawJSON;',
    });
  }
  return verifyResult(code, label, '[results.clamp, results.cooked]', [4, 'hello'], ext);
}

// The sibling adds Array#at between the two passes. Execute its result without the native method.
export async function verifyPhases(code, label, ext = '.mjs') {
  // Farm 2 guards CJS Object.defineProperty exports inside conditionals, so Node 22's
  // static cjs-module-lexer only exposes them on mod.default rather than as named exports.
  const expression = '[results.patched, results.control, mod.injected ?? mod.default?.injected ?? results.injected]';
  const expected = ['patched', 4, 'sib'];
  await verifyResult(code, label, expression, expected, ext);
  return verifyResult(code, label, expression, expected, ext, { strip: true });
}

function stripFeaturesExcept(keepStatics) {
  const keep = new Set(keepStatics);
  const statics = Object.fromEntries(Object.entries(STRIP_STATIC)
    .map(([owner, keys]) => [owner, keys.filter(key => !keep.has(`${ owner }.${ key }`))]));
  return `
    const CTORS = { Array, String, Set, Object, Map, Number, Error, RegExp, Math };
    const PROTO = ${ JSON.stringify(STRIP_PROTO) };
    const STATIC = ${ JSON.stringify(statics) };
    for (const [owner, keys] of Object.entries(PROTO)) {
      for (const key of keys) delete CTORS[owner].prototype[key];
    }
    for (const [owner, keys] of Object.entries(STATIC)) {
      for (const key of keys) delete CTORS[owner][key];
    }
    const leftovers = [];
    for (const [owner, keys] of Object.entries(PROTO)) {
      for (const key of keys) if (key in CTORS[owner].prototype) leftovers.push(owner + '.prototype.' + key);
    }
    for (const [owner, keys] of Object.entries(STATIC)) {
      for (const key of keys) if (key in CTORS[owner]) leftovers.push(owner + '.' + key);
    }
    if (leftovers.length) throw new Error('verifySplitDynamic: strip did not apply: ' + leftovers.join(', '));
  `;
}

// The lazy body must run through the bundler's loader and own its polyfills without natives.
export async function verifyDynamic(code, label, ext = '.mjs') {
  const expression = '[await results.lazy, results.control]';
  const expected = [LAZY_VALUE, 4];
  await verifyResult(code, label, expression, expected, ext);
  return verifyResult(code, label, expression, expected, ext, { strip: true });
}

// The lazy body has to sit in a chunk of its own, found by the value only `lazy-chunk.js` spells.
// A chunk loader that needs `Promise.all` gets it from the plugin, so the stripped realm removes the
// native one; Rollup keeps `import()` native and asks for nothing.
export async function verifySplitDynamic({ code, ext, chunks }, label, { keepStatics = [], nativeImport = false } = {}) {
  const lazy = chunks.filter(chunk => chunk.code.includes(LAZY_VALUE));
  if (lazy.length !== 1 || code.includes(LAZY_VALUE)) throw new Error(`${ label }: expected the lazy body in one separate chunk`);
  const expression = nativeImport ? '[await results.lazy, results.control]' : '[await results.lazy, results.control, typeof Promise.all]';
  const expected = nativeImport ? [LAZY_VALUE, 4] : [LAZY_VALUE, 4, 'function'];
  await verifyResult(code, `${ label }/native`, expression, expected, ext, { chunks });
  await verifyResult(code, `${ label }/stripped`, expression, expected, ext, {
    strip: true,
    keepStatics,
    chunks,
    beforeLoad: nativeImport ? '' : 'delete Promise.all;',
  });
}
