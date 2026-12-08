// One bundle: the chain that turns a library into a polyfilled ES5 one, and the gates it must pass.
import commonjs from '@rollup/plugin-commonjs';
import nodeResolve from '@rollup/plugin-node-resolve';
import unplugin from '@core-js/unplugin';
import { rollup } from 'rollup';
import { assertES5 } from '../../scripts/assert-es5.mjs';
import { closeRollupBundle, strictWarn } from '../transpiler-integration/warning-policy.mjs';
import { makeBabelPlugin } from './babel.mjs';
import { pluginOpts } from './cells.mjs';
import { HERE, isExerciseChecker, toPosix } from './paths.mjs';
import { assertWorkspacePayload } from './payload.mjs';
import { tsSources } from './ts-sources.mjs';
import { join, relative } from 'node:path';

// UMD so the pre-flight and a `<script>` load it alike; no sourcemap, since nothing here reads one
const UMD_OUTPUT = { format: 'umd', name: 'E2E', esModule: false, sourcemap: false };

// the id must be a path UNDER THIS DIRECTORY: `nodeResolve` answers a bare `rxjs` relative to the
// importer, and a `\0` id has no directory at all
const VIRTUAL_ENTRY = join(HERE, '__entry__.mjs');
function entryPlugin({ exercise, entryGlobal }) {
  const spec = JSON.stringify(exercise);
  const body = entryGlobal ? `import 'core-js';\nexport { run } from ${ spec };\n` : `export { run } from ${ spec };\n`;
  return {
    name: 'e2e-entry',
    resolveId: source => source === VIRTUAL_ENTRY ? VIRTUAL_ENTRY : null,
    load: id => id === VIRTUAL_ENTRY ? body : null,
  };
}

// Text scan rather than `importSet` in transpiler-differential: avoids reparsing every module of a library graph twice.
const SPEC_RE = /\b(?:from|import|require\()\s*(?<q>["'])(?<spec>(?:core-js|@core-js\/pure)\/[^"']+)\k<q>/g;

// The recorder reads TEXT, so it answers for a specifier only while it is still spelled the way a
// provider wrote it - and it reads at two points, because no single one sees every provider. The
// unordered pass stands in front of `commonjs()` in the chain: by the post bucket, commonjs has turned
// every `require` in a CommonJS module into an import of a resolved `\0` id this scan cannot read, and
// that is where the babel-plugin and unplugin's `pre` write. The `post` pass is for unplugin's own
// `post`, which runs in that same bucket, ahead of it and after commonjs. Ids go posix so baselines
// compare across platforms.
function recorder() {
  const specifiers = new Set();
  const origins = new Map();
  function scan(code, id) {
    for (const m of code.matchAll(SPEC_RE)) {
      const spec = m.groups.spec.replace(/\.m?js$/, '');
      specifiers.add(spec);
      let where = origins.get(spec);
      if (!where) origins.set(spec, where = new Set());
      where.add(toPosix(relative(HERE, id)));
    }
    return null;
  }
  return {
    result: () => ({ injected: [...specifiers].sort(), origins }),
    plugins: [
      { name: 'injection-recorder', transform: scan },
      { name: 'injection-recorder-post', transform: { order: 'post', handler: scan } },
    ],
  };
}

// an injection rollup cannot resolve becomes an external `require`: the polyfill leaves the bundle and
// the pre-flight still passes, because node resolves what rollup would not
function noExternals({ chunk }, label) {
  if (chunk.imports.length) {
    throw new Error(`${ label }: bundle left ${ chunk.imports.length } import(s) external: ${ chunk.imports.join(', ') }`);
  }
}

// a build that injected nothing has verified nothing
function injected({ injected: specifiers, origins }, label) {
  for (const [specifier, files] of origins) {
    if ([...files].some(file => isExerciseChecker(join(HERE, file)))) {
      throw new Error(`${ label }: the shared checker injected ${ specifier }`);
    }
  }
  if (!specifiers.length) throw new Error(`${ label }: the provider injected 0 polyfills`);
}

// The checker uses baseline primitives and is outside the test surface. Keep post-phase
// injection out too, since the ES5 transform can synthesize helpers ahead of its code.
function exerciseProvider(cell) {
  return [unplugin.rollup(pluginOpts(cell))].flat().map(plugin => {
    const { transform } = plugin;
    return {
      ...plugin,
      transform: {
        ...transform,
        handler(code, id, options) {
          if (isExerciseChecker(id)) return null;
          return transform.handler.call(this, code, id, options);
        },
      },
    };
  });
}

// Silence circular dependency warnings inside `node_modules` (e.g. colorjs.io raw ESM sources).
function onwarn(warning, warn) {
  if (warning.code === 'CIRCULAR_DEPENDENCY' && warning.ids?.length
    && warning.ids.every(id => /[/\\]node_modules[/\\]/u.test(id))) {
    return;
  }
  strictWarn(warning, warn);
}

const PLAIN_NR_KEYS = new Set(['isRequire']);
const RESOLVED_NR_KEYS = new Set(['isRequire', 'resolved', 'importee']);

function resolveCacheKey(source, importer, options, allowResolved) {
  if (typeof importer !== 'string' || !importer || importer.includes('\0')) return null;
  if (typeof source !== 'string' || !source || source.includes('\0') || source.includes('?') || source.includes('#')) return null;
  if (options?.isEntry) return null;
  const attributes = options?.attributes;
  if (attributes && (typeof attributes !== 'object' || Object.keys(attributes).length)) return null;
  const custom = options?.custom;
  if (custom !== undefined && (!custom || typeof custom !== 'object' || Object.keys(custom).some(key => key !== 'node-resolve'))) return null;
  const nr = custom?.['node-resolve'];
  const allowed = allowResolved ? RESOLVED_NR_KEYS : PLAIN_NR_KEYS;
  if (nr !== undefined && (!nr || typeof nr !== 'object' || Object.keys(nr).some(key => !allowed.has(key)))) return null;
  return `${ nr?.isRequire ? 1 : 0 }\0${ importer }\0${ source }`;
}

function isPlainResolution(resolved) {
  return Boolean(resolved)
    && typeof resolved === 'object'
    && typeof resolved.id === 'string'
    && resolved.id.length > 0
    && !resolved.id.includes('\0')
    && !resolved.external
    && (resolved.moduleSideEffects === undefined || resolved.moduleSideEffects === null
      || typeof resolved.moduleSideEffects === 'boolean' || resolved.moduleSideEffects === 'no-treeshake')
    && Object.keys(resolved).every(key => key === 'id' || key === 'moduleSideEffects');
}

// Reuse one node-resolve instance per worker so `packageInfoCache` and `idToPackageInfo` survive
// across cells, and commit pure `{ id, moduleSideEffects }` lookups only after the outer `resolveId`
// returns successfully (no `meta`, no errors, no failed `resolveId` calls, no in-flight Promises;
// missing CJS wildcard targets still fail on `load`). On a hit, replay the re-entrant `this.resolve`
// handoff so sibling plugins (`commonjs`) attach fresh per-build `meta` and proxy ids.
function wrapNodeResolve(plugin, cache) {
  const { resolveId } = plugin;
  const pending = new Map();
  async function handler(source, importer, options) {
    const nr = options?.custom?.['node-resolve'];
    if (nr?.resolved) {
      if (source === nr.resolved.id && isPlainResolution(nr.resolved)) {
        const key = resolveCacheKey(nr.importee, importer, options, true);
        const slot = key ? pending.get(key) : undefined;
        if (slot && !slot.entry) {
          slot.entry = Object.hasOwn(nr.resolved, 'moduleSideEffects')
            ? { id: nr.resolved.id, moduleSideEffects: nr.resolved.moduleSideEffects }
            : { id: nr.resolved.id };
        }
      }
      return resolveId.handler.call(this, source, importer, options);
    }
    const key = resolveCacheKey(source, importer, options, false);
    if (!key) return resolveId.handler.call(this, source, importer, options);
    const cached = cache.get(key);
    if (cached) {
      const resolved = { ...cached };
      const next = await this.resolve(resolved.id, importer, {
        ...options,
        skipSelf: false,
        custom: { ...options?.custom, 'node-resolve': { ...nr, resolved, importee: source } },
      });
      if (next?.external) return false;
      if (next && next.id !== resolved.id) return next;
      return next ? { ...resolved, meta: next.meta } : resolved;
    }
    const slot = pending.get(key) ?? { count: 0, entry: null };
    slot.count++;
    pending.set(key, slot);
    try {
      const result = await resolveId.handler.call(this, source, importer, options);
      if (result && !result.external && slot.entry && !cache.has(key)) cache.set(key, slot.entry);
      return result;
    } finally {
      if (--slot.count === 0) pending.delete(key);
    }
  }
  return { ...plugin, resolveId: { ...resolveId, handler } };
}

const SHARED_NODE_RESOLVE = wrapNodeResolve(nodeResolve(), new Map());

let babelCacheGroup = null;
let babelCache = new Map();

// ONE provider per bundle: both would inject the union and the cell would describe neither. A graph may
// hold CommonJS - ml-matrix's implementation is one such file behind an ESM wrapper, and echarts'
// exercise reads the SVG with two such packages - and a provider writes a `require` into such a module
// rather than an import, which `commonjs()` then converts with the module's own; unplugin's `post` writes
// an import into the module it has already converted.
export async function buildCell(cell) {
  // Drop plain ES5 transforms on group change so peak memory stays bounded to one library/method.
  if (!cell.group || cell.group !== babelCacheGroup) {
    babelCache = new Map();
    babelCacheGroup = cell.group ?? null;
  }
  const cachePlainBabel = !cell.isReference && cell.method !== 'entry-global';
  const record = recorder();
  // `nodeResolve` LAST: asked first it answers a bare `htmlparser2` with the published JS; the
  // recorder's unordered pass in front of `commonjs()`, which rewrites what it has to read
  const bundle = await rollup({
    input: VIRTUAL_ENTRY,
    plugins: [
      entryPlugin({ exercise: cell.lib.exercise, entryGlobal: cell.method === 'entry-global' }),
      tsSources(),
      makeBabelPlugin(cell.isReference ? pluginOpts(cell) : null, cachePlainBabel ? babelCache : null),
      ...cell.isReference ? [] : exerciseProvider(cell),
      ...record.plugins,
      SHARED_NODE_RESOLVE,
      commonjs(),
    ],
    onwarn,
  });
  try {
    const [chunk] = (await bundle.generate(UMD_OUTPUT)).output;
    const result = { code: chunk.code, chunk, ...record.result() };
    noExternals(result, cell.label);
    assertES5(chunk.code, cell.label);
    assertWorkspacePayload(result, cell.label);
    injected(result, cell.label);
    return result;
  } finally {
    await closeRollupBundle(bundle);
  }
}
