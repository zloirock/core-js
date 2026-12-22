import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { deepEqual, equal, ok } from 'node:assert/strict';
import { TraceMap, traceSegment } from '@jridgewell/trace-mapping';
import { parseAsync, traverse } from '@babel/core';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';

const { mkdtemp, outputFile, remove, writeFile } = fs;
const { join, resolve } = path;
const { tmpdir } = os;

const LAZY_VALUE = 'core-js dynamic fixture';
const REPO_ROOT = resolve(import.meta.dirname, '../..');

export const WORKSPACE_ALIASES = {
  'core-js': join(REPO_ROOT, 'packages/core-js'),
  '@core-js/pure': join(REPO_ROOT, 'packages/core-js-pure'),
};

// Both positions are zero-based. A nearby mapping or text in another source slot is insufficient.
export function assertMappedMarker(code, map, source, filename, mapUrl) {
  equal(map?.version, 3);
  ok(Array.isArray(map.sources));
  equal(typeof map.mappings, 'string');
  const trace = new TraceMap(map, mapUrl);
  const positions = [code, source].map(text => {
    const index = text.indexOf('mapMarker');
    ok(index !== -1, 'missing mapMarker');
    const lines = text.slice(0, index).split(/\r\n|[\n\r\u2028\u2029]/);
    return [lines.length - 1, lines.at(-1).length];
  });
  const [[line, column], original] = positions;
  const segment = traceSegment(trace, line, column);
  ok(segment?.length >= 4, 'unmapped mapMarker');
  equal(segment[0], column);
  equal(trace.resolvedSources[segment[1]], filename);
  equal(trace.sourcesContent?.[segment[1]], source);
  deepEqual(segment.slice(2, 4), original);
}

export function standaloneOptions(method, extra) {
  return { method, version: '4.0', mode: 'full', targets: { ie: 11 }, ...extra };
}

export async function compileWebpack(compiler) {
  try {
    const stats = await promisify(compiler.run.bind(compiler))();
    if (stats.hasErrors()) {
      throw Object.assign(new Error(stats.toString({ all: false, errors: true })), {
        errors: stats.toJson({ all: false, errors: true }).errors,
      });
    }
    return stats;
  } finally {
    await promisify(compiler.close.bind(compiler))();
  }
}

export async function withTmpDir(fn, prefix = 'transpiler-test-') {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  try {
    return await fn(dir);
  } finally {
    try {
      await remove(dir);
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
// The worker reports only the error name. Node 22.22.0's AssertionError itself needs Array#includes,
// which the stripped realm deliberately removes.
async function verifyResult(code, label, expression, expected, ext = '.mjs', {
  strip = false,
  keepStatics = [],
  chunks = [],
  beforeLoad = '',
} = {}) {
  const sourceType = ext === '.cjs' ? 'commonjs' : 'module';
  await assertRefsDeclared(code, label, sourceType);
  for (const chunk of chunks) await assertRefsDeclared(chunk.code, `${ label }/${ chunk.fileName }`, sourceType);
  await withTmpDir(async dir => {
    const file = join(dir, `bundle${ ext }`);
    // Farm emits CommonJS chunks with .js extensions. Give them their own package scope.
    if (ext === '.cjs' && chunks.length) await writeFile(join(dir, 'package.json'), '{"type":"commonjs"}');
    await writeFile(file, code);
    for (const chunk of chunks) {
      await outputFile(join(dir, chunk.fileName), chunk.code);
    }
    const probe = join(dir, 'probe.mjs');
    await writeFile(probe, `import { isDeepStrictEqual } from 'node:util';
      ${ beforeLoad }
      const mod = await import(${ JSON.stringify(pathToFileURL(file).href) });
      const results = mod.results ?? mod.default?.results ?? mod.default ?? mod;
      export const r = ${ expression };
      if (!isDeepStrictEqual(r, ${ JSON.stringify(expected) })) {
        throw Object.assign(new Error('Unexpected bundle result'), { name: 'AssertionError' });
      }
      export const effects = [];`);
    deepEqual(
      await runInWorker(probe, { strip, ...strip && keepStatics.length && { keepStatics }, stripGlobals: [], nativeAlias: false }),
      `OK|${ JSON.stringify(expected) }|[]`,
      `${ label }: fresh realm`,
    );
  });
}

export function verifyInNode(code, label, ext, method) {
  if (method === 'usage-pure') {
    return verifyResult(code, label, '[results.clamp, results.cooked, "clamp" in Number.prototype, "cooked" in String]', [4, 'hello', false, false], ext, {
      beforeLoad: 'delete Number.prototype.clamp; delete String.cooked;',
    });
  }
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
  return verifyResult(code, label, `[${ expression }, "clamp" in Number.prototype, "at" in Array.prototype]`, [expected, false, false], ext, {
    strip: true,
    beforeLoad: 'delete Number.prototype.clamp;',
  });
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
