// A memo of realm evaluations for one process: a suite that runs the same module graph with the
// same realm options again gets the first result instead of another worker. Every evaluation is a
// fresh realm, so a result is a function of the graph, the options and what the graph reads from
// its host - and only a graph of ES modules that names nothing of the host is admitted; CommonJS
// stays live, its loader and wrapper being values a module can pass around. The admission reads
// the names a module spells, it is not a sandbox: a computed key on the realm object is beyond it,
// which is what the `verify` mode is for
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';
import { wrapRealmRuns } from './realm-runner.mjs';

// `@babel/traverse` is a CJS module re-exported as default under ESM consumption
const traverse = traverseModule.default ?? traverseModule;

const ROOT = join(import.meta.dirname, '../..');
const TEMPORARY = join(import.meta.dirname, 'tmp') + sep;
// what a module may import besides its own temporary files: nothing rewrites these during a run
const STABLE_TREES = ['packages/core-js', 'packages/core-js-pure'].map(directory => join(ROOT, directory) + sep);
const STABLE_FILES = new Set(['native-error-brand.mjs', 'rig-aliases.mjs'].map(name => join(import.meta.dirname, name)));
const STABLE_PACKAGE = /^(?:core-js|@core-js\/pure)(?:\/|$)/;
const DATA_MODULE = 'data:text/javascript,';
const FILE_SPECIFIER = /^(?:file:|\.{0,2}\/)/;
const OPTIONS = new Set(['nativeAlias', 'sourceType', 'strip', 'stripGlobals']);
// the globals of a realm whose value does not depend on the host, the moment or chance
const PURE = new Set([
  'AggregateError',
  'Array',
  'ArrayBuffer',
  'AsyncDisposableStack',
  'AsyncIterator',
  'Atomics',
  'BigInt',
  'BigInt64Array',
  'BigUint64Array',
  'Boolean',
  'DataView',
  'DisposableStack',
  'Error',
  'EvalError',
  'Float16Array',
  'Float32Array',
  'Float64Array',
  'Function',
  'Infinity',
  'Int16Array',
  'Int32Array',
  'Int8Array',
  'Iterator',
  'JSON',
  'Map',
  'Math',
  'NaN',
  'Number',
  'Object',
  'Promise',
  'Proxy',
  'RangeError',
  'ReferenceError',
  'Reflect',
  'RegExp',
  'Set',
  'SharedArrayBuffer',
  'String',
  'SuppressedError',
  'Symbol',
  'SyntaxError',
  'TypeError',
  'URIError',
  'Uint16Array',
  'Uint32Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'WeakMap',
  'WeakSet',
  'console',
  'decodeURI',
  'decodeURIComponent',
  'encodeURI',
  'encodeURIComponent',
  'escape',
  'global',
  'globalThis',
  'isFinite',
  'isNaN',
  'parseFloat',
  'parseInt',
  'queueMicrotask',
  'self',
  'structuredClone',
  'undefined',
  'unescape',
]);
// spelled by a module, each of these keeps it out of the memo whatever it is read from
const UNSEEN = new Set(['Function', 'random']);
const INERT = new Set(['length', 'name', 'prototype']);

function digest(text) {
  return createHash('sha256').update(text).digest('hex');
}

function staticString(node) {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'TemplateLiteral' && !node.expressions.length) return node.quasis[0].value.cooked;
  return null;
}

// A name the realm does not have is either installed by the fixture itself or throws, so it reads
// nothing of the host. `require` is not a loader in a module: whatever a fixture installs under
// that name sees the specifier as written
function readsHost(name, host) {
  return name === 'eval' || name === 'require' || host.has(name) && !PURE.has(name);
}

// a verdict depends on the realm it was reached for
const verdicts = new WeakMap();

// what one module spells: the reason it stays live, or the literals of its module specifiers
function inspect(text, host) {
  if (!verdicts.has(host)) verdicts.set(host, new Map());
  const inspected = verdicts.get(host);
  const id = digest(text);
  if (inspected.has(id)) return inspected.get(id);
  const edges = [];
  let reason = null;
  function refuse(why) {
    reason ??= why;
  }
  function edge(node) {
    const value = staticString(node);
    if (value === null) return false;
    edges.push({ start: node.start, end: node.end, value });
    return true;
  }
  function property(key, computed) {
    const name = computed ? staticString(key) : key.name ?? staticString(key);
    return typeof name === 'string' ? name : null;
  }
  // by the property alone: the realm object has more spellings than a pass over names can follow
  function slot(name) {
    if (name !== null && (UNSEEN.has(name) || readsHost(name, host))) refuse(name);
  }
  let ast;
  try {
    ast = parse(text, { sourceType: 'module', createImportExpressions: true });
  } catch {
    refuse('unparsed');
  }
  if (ast) traverse(ast, {
    'ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration'(path) {
      if (path.node.source) edge(path.node.source);
    },
    ImportExpression(path) {
      if (!edge(path.node.source)) refuse('computed import');
    },
    MetaProperty(path) {
      if (path.node.meta.name === 'import') refuse('import.meta');
    },
    'MemberExpression|OptionalMemberExpression'(path) {
      const { object, computed } = path.node;
      const name = property(path.node.property, computed);
      if (name === null && object.type === 'Identifier' && object.name === 'Math' && !path.scope.getBinding('Math')) refuse('Math');
      slot(name);
    },
    ObjectProperty(path) {
      if (path.parentPath.isObjectPattern()) slot(property(path.node.key, path.node.computed));
    },
    Identifier(path) {
      const { name } = path.node;
      if (!path.isReferencedIdentifier() || path.scope.getBinding(name)) return;
      const { parent } = path;
      if (name === 'Function') {
        const realm = (parent.type === 'CallExpression' || parent.type === 'NewExpression') && parent.callee === path.node
          && parent.arguments.length === 1 && staticString(parent.arguments[0]) === 'return this';
        const inert = parent.type === 'MemberExpression' && parent.object === path.node && INERT.has(property(parent.property, parent.computed))
          || parent.type === 'BinaryExpression' && parent.operator === 'instanceof'
          || parent.type === 'UnaryExpression' && parent.operator === 'typeof';
        if (!realm && !inert) refuse('Function');
      } else if (readsHost(name, host)) refuse(name);
    },
  });
  const facts = reason ? { reason } : { edges };
  inspected.set(id, facts);
  return facts;
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

// a package manifest or a `node_modules` among the temporary files changes what a specifier means
async function shadowsPackages(directory) {
  for (let current = directory + sep; current.startsWith(TEMPORARY); current = dirname(current) + sep) {
    if (await exists(join(current, 'node_modules')) || await exists(join(current, 'package.json'))) return true;
  }
  return false;
}

// the file a specifier names, by the loader's own reading of it and only in the one spelling that
// reading has: a doubled slash or an escape names another module instance, or none at all.
// The loader gives a base to a path alone, a `file:` specifier has to be complete
async function targetOf(value, importer) {
  try {
    const url = value.startsWith('file:') ? new URL(value) : new URL(value, pathToFileURL(importer));
    if (url.protocol !== 'file:' || url.host || url.search || url.hash) return null;
    const target = await realpath(fileURLToPath(url));
    return pathToFileURL(target).href === url.href ? target : null;
  } catch {
    return null;
  }
}

// The identity of one evaluation: `{ key }`, or `{ reason }` when it has to stay live. The key is
// a canonical fold of the entry and every temporary module it reaches, each specifier of such a
// module replaced by the place of its target in the walk - two wrappers that differ only in the
// name of the file they import fold alike, a rewritten file of the same name does not
export async function admitRealmRun(file, options, host) {
  for (const option of Object.keys(options)) if (!OPTIONS.has(option)) return { reason: `option ${ option }` };
  if (options.sourceType === 'script') return { reason: 'script' };
  const places = new Map();
  const modules = [];
  async function fold(path) {
    if (extname(path) !== '.mjs') return `module format of ${ path }`;
    const place = places.size;
    places.set(path, place);
    const text = await readFile(path, 'utf8');
    const facts = inspect(text, host);
    if (facts.reason) return facts.reason;
    const replacements = [];
    for (const { start, end, value } of facts.edges) {
      if (STABLE_PACKAGE.test(value)) {
        if (await shadowsPackages(dirname(path))) return 'temporary package';
      } else if (value.startsWith(DATA_MODULE) && !value.includes('#')) {
        let body = null;
        try {
          body = inspect(decodeURIComponent(value.slice(DATA_MODULE.length)), host);
        } catch { /* empty */ }
        if (!body || body.reason || body.edges.length) return body?.reason ?? 'data module';
      } else {
        const target = FILE_SPECIFIER.test(value) ? await targetOf(value, path) : null;
        if (target === null) return `specifier ${ value }`;
        if (target.startsWith(TEMPORARY)) {
          if (!places.has(target)) {
            const failure = await fold(target);
            if (failure) return failure;
          }
          replacements.push({ start, end, text: `"@${ places.get(target) }"` });
        } else if (STABLE_FILES.has(target) || STABLE_TREES.some(directory => target.startsWith(directory))) {
          replacements.push({ start, end, text: JSON.stringify(target) });
        } else return `foreign file ${ value }`;
      }
    }
    let folded = text;
    for (const replacement of replacements.reverse()) folded = folded.slice(0, replacement.start) + replacement.text + folded.slice(replacement.end);
    modules[place] = folded;
    return null;
  }
  let entry = null;
  try {
    entry = await realpath(file);
  } catch { /* empty */ }
  if (entry === null) return { reason: 'missing entry' };
  if (!entry.startsWith(TEMPORARY)) return { reason: 'entry outside the temporary files' };
  let reason = 'unreadable';
  try {
    reason = await fold(entry);
  } catch { /* a directory in place of a module, a file gone meanwhile: the worker reports it */ }
  if (reason) return { reason };
  // the worker reads `strip` as this boolean and the rest as written
  const strip = options.strip !== false;
  return { key: digest(JSON.stringify([modules, strip, strip ? options.stripGlobals ?? null : null, options.nativeAlias ?? null])) };
}

// `run` is a wrapper for `wrapRealmRuns`. Only a result its worker posted before ending on its
// own is kept: a crash or a forced teardown says nothing about the next evaluation
export function createRealmMemo({ host, verify = false }) {
  const results = new Map();
  const stats = { reused: 0, evaluated: 0, live: 0 };
  async function run(file, options, launch) {
    // what a worker is given at the call, whatever becomes of the caller's object afterwards
    const realm = structuredClone({ ...options });
    const { key } = await admitRealmRun(file, realm, await host);
    if (!key) {
      stats.live++;
      return launch(file, realm);
    }
    // nothing awaits between the last read of the map and the launch, so an evaluation in flight is found
    for (let known = results.get(key); known; known = results.get(key)) {
      let first = null;
      try {
        first = await known;
      } catch { /* reported by the run that launched it */ }
      if (first?.natural) {
        stats.reused++;
        if (verify) {
          const again = await launch(file, realm);
          if (again.result !== first.result) throw new Error(`realm memo: ${ file } evaluated to ${ again.result }, remembered as ${ first.result }`);
        }
        return first;
      }
      if (results.get(key) === known) results.delete(key);
    }
    stats.evaluated++;
    const pending = launch(file, realm);
    results.set(key, pending);
    let outcome = null;
    try {
      outcome = await pending;
      return outcome;
    } finally {
      if (!outcome?.natural && results.get(key) === pending) results.delete(key);
    }
  }
  return { run, stats };
}

async function realmGlobals() {
  const worker = new Worker('require("node:worker_threads").parentPort.postMessage(Object.getOwnPropertyNames(globalThis))', { eval: true, execArgv: [] });
  const [names] = await once(worker, 'message');
  return new Set(names);
}

// Routes every realm run of this process through one memo and returns its counters, or null with
// `REALM_MEMO=off`. `REALM_MEMO=verify` evaluates every reused result again and throws on a difference
export function enableRealmMemo() {
  const mode = process.env.REALM_MEMO;
  if (mode && mode !== 'off' && mode !== 'verify') throw new Error(`REALM_MEMO is "off" or "verify", not "${ mode }"`);
  if (mode === 'off') return null;
  const { run, stats } = createRealmMemo({ host: realmGlobals(), verify: mode === 'verify' });
  wrapRealmRuns(run);
  return stats;
}
