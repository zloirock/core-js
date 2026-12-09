import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { deepEqual } from 'node:assert/strict';
import { censusWalkTruncations } from '@core-js/polyfill-provider/detect-usage/mutations';
import { pathToFileURL } from 'node:url';
import { KNOWN_BUNDLERS, isChunkLoaderBundler } from '../../packages/core-js-unplugin/internals/plugin-helpers.js';
import './runtime-tests.mjs';
import { bundlers } from './bundlers.mjs';
import { METHODS as methods, phasesFor, pluginOpts as matrixPluginOpts } from './matrix.mjs';
import { withTmpDir, verifyInNode, verifyPhases, verifyDynamic, verifySplitDynamic } from './runtime.mjs';
import { viteHandoff } from './vite-handoff.mjs';
import { hostBoundaries } from './host-boundaries.mjs';
import { assetExternals } from './asset-externals.mjs';
import { compiledHelpers } from './compiled-helpers.mjs';
import { leadingCommentsAndMaps } from './leading-comments-maps.mjs';

const { readFile, writeFile } = fs;
const { dirname, join, resolve } = path;
const { cyan, green, red, yellow } = chalk;

const testDir = import.meta.dirname;
const unpluginPath = resolve(testDir, '../../packages/core-js-unplugin/index.js');

function inputOf(method) {
  return resolve(testDir, `input-${ method }.js`);
}

// explicit targets, so a cell never depends on the browserslist of the working directory
function pluginOpts(method, phase) {
  const options = matrixPluginOpts(method, phase, { targets: { ie: 11 } });
  // the control: the input installs isRawJSON unless a provider expands the entry and excludes it
  if (method === 'entry-global') options.exclude = ['es.json.is-raw-json'];
  return options;
}

// every cell of every leg goes through `runLeg`, so this is the run's denominator. `failures`
// counts what went WRONG and never what was attempted, so a phase / builder / method list that
// stops yielding prints the same final line and exits 0 (measured: 19 cells instead of 93).
// Missing or outdated Bun skips its seven cells; every other cell remains required.
let cells = 0;
const CELL_FLOOR = 254;

const expected = {
  clamp: 4,
  cooked: 'hello',
};

// bun-mode output mixes CJS/ESM and isn't loadable by node - verify inside bun instead.
// usage-pure exports results; global methods patch globals.
async function verifyInBun(code, label, method) {
  await withTmpDir(async dir => {
    const bundle = join(dir, 'bundle.js');
    await writeFile(bundle, code);
    const script = join(dir, 'verify.mjs');
    const url = JSON.stringify(pathToFileURL(bundle).href);
    const exp = JSON.stringify(expected);
    const body = method === 'usage-pure' ? `
      const mod = await import(${ url });
      deepEqual(mod.clamp, exp.clamp);
      equal(mod.cooked, exp.cooked);
    ` : `
      ${ method === 'entry-global' ? 'delete JSON.isRawJSON;' : '' }
      await import(${ url });
      ${ method === 'entry-global' ? "equal(typeof JSON.isRawJSON, 'undefined');" : '' }
      deepEqual(2.0.clamp(4, 6), exp.clamp);
      equal(String.cooked\`hello\`, exp.cooked);
    `;
    await writeFile(script, `
      import { deepEqual, equal } from 'node:assert/strict';
      const exp = ${ exp };${ body }
    `);
    try {
      await $({ quiet: true, cwd: dir })`bun ./verify.mjs`;
    } catch (error) {
      throw new Error(`${ label }: ${ error.stderr ?? error.message }`, { cause: error });
    }
  }, "transpiler bun's test-");
}

// --- builders ---
// each returns { code, ext?, map?, chunks?, verifier? }, as `bundlers.mjs` describes. verifier
// defaults to verifyInNode.

const unplugin = await import('@core-js/unplugin');

// sibling plugin for the pre+post contract legs: registered WITHOUT enforce (the "normal"
// slot our pre/post stages must straddle), it mangles the phases-input's mutation spelling
// into a computed key the post pass cannot read. if the bundler does not order our pre
// BEFORE this sibling, the mutation goes unrecorded and the runtime observes a pristine
// ponyfill instead of the user patch - which `verifyPhases` fails on
const { createUnplugin } = await import('unplugin');
const siblingMangler = createUnplugin(() => ({
  name: 'integration-sibling-mangler',
  transform(code) {
    if (!code.includes('PatchedMap')) return null;
    // two jobs, both scoped to the phases input by its class marker:
    //   1. ORDER discrimination - a RAW mutation spelling means our pre pass has not run yet,
    //      so mangle the key into a reassigned-`let` no pass can read (const aliases and
    //      literal concats fold in the resolver, so those would not discriminate). with the
    //      correct pre -> sibling -> post interleave the spelling is already rewritten and
    //      this leg no-ops
    //   2. INJECTION into sibling-introduced code - replace the marker with a polyfillable
    //      call, which only the POST pass can ever see. it must be substituted AND have its
    //      temps declared, or the bundle dies with `X is not defined` at runtime
    let out = code.replace(/(?<![\w$.])globalThis\.Map =/, "let __mangledKey = 'Ma'; __mangledKey += 'p'; globalThis[__mangledKey] =");
    out = out.replace("'SIBLING_INJECTS_HERE'", "['before', 'sib'].at(-1)");
    return out === code ? null : { code: out, map: null };
  },
}));

const globalSibling = createUnplugin(() => ({
  name: 'integration-global-sibling',
  transform(code) {
    if (!code.includes('GLOBAL_SIBLING_INJECTS_HERE')) return null;
    return {
      code: code.replace('Array.from([1]);', '').replace("'GLOBAL_SIBLING_INJECTS_HERE'", '[4].at(0)'),
      map: null,
    };
  },
}));

// The bundler axis is kept by hand here and in the plugin, so the lists are compared: an adapter
// without a leg entry is a green grid with no cells on that leg. Against the named exports, which
// are what the package advertises; bun builds in a spawned process and has a builder below instead.
const targeted = Object.keys(unplugin).filter(name => KNOWN_BUNDLERS.has(name) && name !== 'bun');
const adapters = Object.keys(bundlers);
const missingAdapter = targeted.filter(name => !adapters.includes(name));
const unknownAdapter = adapters.filter(name => !KNOWN_BUNDLERS.has(name));
if (missingAdapter.length || unknownAdapter.length) {
  throw new Error('the bundler axis disagrees with @core-js/unplugin:'
    + `${ missingAdapter.length ? ` the plugin exports an adapter for ${ missingAdapter.join(', ') } and this suite has none;` : '' }`
    + `${ unknownAdapter.length ? ` the plugin does not know ${ unknownAdapter.join(', ') };` : '' }`
    + ' every bundler core-js ships an entry pair for gets a cell here');
}

// every chunk-loader adapter has a split dynamic-import cell
const SPLIT_DYNAMIC_LEG = new Set(['webpack', 'rspack', 'rsbuild', 'farm']);
const differentChunkLoaders = adapters.filter(name => isChunkLoaderBundler(name) !== SPLIT_DYNAMIC_LEG.has(name));
if (differentChunkLoaders.length) {
  throw new Error(`chunk-loader classification disagrees with the split dynamic-import cells: ${ differentChunkLoaders.join(', ') }`);
}

// every bundler is driven the same way here - unplugin's binding for that tool, plus whatever
// sibling the leg registers beside it - so the matrix is derived rather than spelled out
const throughUnplugin = Object.fromEntries(Object.keys(bundlers).map(name => [name, (input, method, phase, extra = {}) => {
  const plugins = [...extra.siblings ?? [], unplugin[name](pluginOpts(method, phase))];
  return bundlers[name](input, plugins, extra);
}]));

const builders = {
  // babel-plugin has no `phase` option - receives base opts regardless
  async babel(input, method) {
    const { transformAsync } = await import('@babel/core');
    const source = await readFile(input, 'utf8');
    const { code } = await transformAsync(source, {
      filename: input,
      plugins: [['@core-js', pluginOpts(method)]],
      configFile: false,
      babelrc: false,
    });
    return bundlers.esbuild({ stdin: { contents: code, resolveDir: dirname(input), loader: 'js' } });
  },

  ...throughUnplugin,

  // build in bun (Bun.build API only available in bun runtime, so spawn bun),
  // then verify in bun (output mixes CJS/ESM and can't be loaded by node)
  async bun(input, method, phase) {
    return withTmpDir(async dir => {
      const buildScript = join(dir, 'build.mjs');
      await writeFile(buildScript, `
        import { bun as plugin } from ${ JSON.stringify(pathToFileURL(unpluginPath).href) };
        // Resolve the workspace core-js version from the project for the shared node_modules option.
        process.chdir(${ JSON.stringify(testDir) });
        const result = await Bun.build({
          entrypoints: [${ JSON.stringify(input) }],
          outdir: ${ JSON.stringify(dir) },
          target: 'node',
          naming: 'bundle.js',
          plugins: [plugin(${ JSON.stringify(pluginOpts(method, phase)) })],
        });
        for (const log of result.logs) console.error(log);
        if (!result.success) process.exitCode = 1;
      `);
      // Native paths go through cwd, not shell quoting; the directory exercises spaces and quotes.
      const { stderr } = await $({ quiet: true, cwd: dir })`bun ./build.mjs`;
      if (stderr.trim()) console.warn(stderr.trimEnd());
      return { code: await readFile(join(dir, 'bundle.js'), 'utf8'), verifier: 'bun' };
    }, "transpiler bun's test-");
  },
};

// --- run ---

// a bun old enough to miss `file://` import specifiers goes to the npm registry for a package
// named `file:` and fails ALL SEVEN of its cells - with a stack pointing at the plugin's import
// line and no mention of bun, so the row reads as an unplugin defect while 86 cells keep the
// floor green. the version is read, not assumed: three bun binaries can sit on one PATH and the
// Cellar directory name is not the binary's version
const BUN_FLOOR = [1, 0, 0];
const bunBinary = await which('bun', { nothrow: true });
const bunVersion = bunBinary ? (await $({ quiet: true, nothrow: true })`bun --version`).stdout.trim() : null;
const bunTooOld = !!bunVersion && !meetsFloor(bunVersion, BUN_FLOOR);
const hasBun = !!bunBinary && !bunTooOld;

function meetsFloor(version, floor) {
  const parts = version.split('.').map(Number);
  for (const [i, want] of floor.entries()) {
    const got = parts[i] ?? 0;
    if (got !== want) return got > want;
  }
  return true;
}
let failures = 0;

// structural check on the bundler's final sourcemap - confirms our per-module maps
// chain through correctly (rollup/vite merge them into a single output map)
function assertMapShape(label, map) {
  if (!map) throw new Error('expected a sourcemap but got none');
  if (map.version !== 3) throw new Error(`map version ${ map.version } (expected 3)`);
  if (!Array.isArray(map.sources)) throw new Error('map.sources is not an array');
  if (typeof map.mappings !== 'string') throw new Error('map.mappings is not a string');
}

// every leg goes through here: a builder that reports failure by killing the process instead of
// rejecting takes the whole matrix with it - no row for the leg, none of the legs after it, and
// an exit code with nothing printed. turning the exit into a throw keeps that a named red row.
// the WHOLE leg runs inside, not the builder call alone: the verifiers import the built bundle
// into THIS process, and a sibling-plugin factory builds an adapter - either can reach the same
// exit, and both used to sit outside the window (the factory because arguments are evaluated
// before the call they belong to). what still escapes is an exit delivered from a callback
// OUTSIDE the awaited chain: it surfaces as an uncaught exception, and catching those here would
// swallow genuine crashes rather than name one leg
async function trapExit(name, work) {
  const realExit = process.exit;
  function exitTrap(code) {
    throw new Error(`${ name } called process.exit(${ code })`);
  }
  process.exit = exitTrap;
  try {
    return await work();
  } finally {
    process.exit = realExit;
  }
}

function runLeg(name, work) {
  cells++;
  return trapExit(name, work);
}

for (const name of Object.keys(builders)) {
  if (name === 'bun' && !hasBun) {
    echo(`${ cyan('bun') }: ${ yellow(bunTooOld
      ? `skipped (bun ${ bunVersion } is under the ${ BUN_FLOOR.join('.') } floor - its failures name the plugin, not bun)`
      : 'skipped (not installed)') }`);
    continue;
  }
  for (const method of methods) {
    const phases = phasesFor(method, name === 'babel' ? 'babel-plugin' : 'unplugin');
    async function runCell(phase) {
      const label = [name, method, phase].filter(Boolean).join('/');
      try {
        await runLeg(name, async () => {
          const { code, ext, map, verifier } = await builders[name](inputOf(method), method, phase);
          if (verifier === 'bun') await verifyInBun(code, label, method);
          else await verifyInNode(code, label, ext, method);
          if (name === 'rollup' || name === 'vite') assertMapShape(label, map);
        });
        echo(`${ cyan(label) } ${ green('passed') }`);
      } catch (error) {
        echo(red(`${ cyan(label) } failed: ${ error.message }`));
        failures++;
      }
    }
    for (const phase of phases) await runCell(phase);
  }
}

// --- pre+post contract legs ---
// only bundlers where pre+post ordering is expressible run this leg: esbuild / bun fall back
// to single-mode 'post' by design (see PRE_POST_UNSAFE_BUNDLERS in the plugin) and would
// legitimately miss the pre-recorded mutation; babel-plugin has no phases at all
const phasesInput = resolve(testDir, 'input-phases.js');
for (const name of ['rollup', 'rolldown', 'vite', 'webpack', 'rspack', 'rsbuild', 'farm']) {
  const label = `${ name }/usage-pure/pre+post contract`;
  try {
    await runLeg(name, async () => {
      const { code, ext } = await builders[name](phasesInput, 'usage-pure', 'pre+post', { siblings: [siblingMangler[name]()] });
      await verifyPhases(code, label, ext);
    });
    echo(`${ cyan(label) } ${ green('passed') }`);
  } catch (error) {
    echo(red(`${ cyan(label) } failed: ${ error.message }`));
    failures++;
  }
  const globalLabel = `${ name }/usage-global/pre+post contract`;
  try {
    await runLeg(name, async () => {
      const input = resolve(testDir, 'input-phases-global.js');
      const { code, ext = '.mjs' } = await builders[name](input, 'usage-global', 'pre+post', { siblings: [globalSibling[name]()] });
      await withTmpDir(async dir => {
        const file = join(dir, `bundle${ ext }`);
        await writeFile(file, code);
        // The bundler bootstrap precedes module imports and owns its host globals. Strip
        // feature methods here; the differential separately checks global-root injection.
        // Load .cjs bundles via CommonJS require so Node 22 reads module.exports even when
        // a bundler guards Object.defineProperty exports inside conditionals (Farm 2).
        const sourceType = ext === '.cjs' ? 'script' : undefined;
        deepEqual(await runInWorker(file, { stripGlobals: [], sourceType }), 'OK|[3,4]|[]', globalLabel);
      });
    });
    echo(`${ cyan(globalLabel) } ${ green('passed') }`);
  } catch (error) {
    echo(red(`${ cyan(globalLabel) } failed: ${ error.message }`));
    failures++;
  }
}

// --- dynamic-import legs ---
// usage-global exercises the chunk-loader machinery (dynamic import wrapped in the bundler's
// chunk fetch promises); the lazy module's own body must come out polyfilled too
// bun stays out: its builder runs in a spawned Bun.build script that cannot thread the
// single-file forcing, and bun is not a chunk-loader bundler (no Promise.all wrapper)
const dynamicInput = resolve(testDir, 'input-dynamic.js');
for (const name of adapters) {
  const label = `${ name }/usage-global/dynamic-import`;
  try {
    await runLeg(name, async () => {
      const splitDynamic = SPLIT_DYNAMIC_LEG.has(name);
      const bundle = await builders[name](dynamicInput, 'usage-global', undefined, { inlineDynamic: !splitDynamic, splitDynamic });
      // Farm 2's own runtime calls `Object.fromEntries` in `__farm_ms__.sd(...)` before the entry
      // or core-js executes, so the stripped worker keeps only that static host dependency for Farm.
      if (splitDynamic) await verifySplitDynamic(bundle, label, name === 'farm' ? { keepStatics: ['Object.fromEntries'] } : undefined);
      else await verifyDynamic(bundle.code, label, bundle.ext);
    });
    echo(`${ cyan(label) } ${ green('passed') }`);
  } catch (error) {
    echo(red(`${ cyan(label) } failed: ${ error.message }`));
    failures++;
  }
}

const splitLabel = 'rollup/usage-global/dynamic-import split';
try {
  await runLeg('rollup', async () => {
    const bundle = await builders.rollup(dynamicInput, 'usage-global', undefined, { splitDynamic: true });
    await verifySplitDynamic(bundle, splitLabel, { nativeImport: true });
  });
  echo(`${ cyan(splitLabel) } ${ green('passed') }`);
} catch (error) {
  echo(red(`${ cyan(splitLabel) } failed: ${ error.message }`));
  failures++;
}

// --- id-flow legs ---
// Every leg above hands its builder an ordinary module id. A bundler also mints ids whose
// ADMISSION depends on the phase - the sub-blocks a framework plugin splits a component into,
// the component's own bare id, an inline `<script>` lifted out of an .html file, a worker's own
// source - and the table for those (`shouldTransform`) is otherwise held only against strings
// written by hand in `tests/unplugin/unit.mjs`, which cannot see whether a bundler produces such
// an id at all, at which stage, or spelled how. These legs run the real vite pipeline over a
// project that provokes each shape and hold the ACTUAL id stream to that table.
//
// The verdict is read off the plugin's OWN hook rather than by asking the predicate again:
// unplugin's adapter applies `transformInclude` INSIDE the transform wrapper and returns without
// calling the handler when it refuses, so an `undefined` result means REFUSED and any other
// result - `null` included, which is what a pre pass deferring to post returns - means the
// handler ran. A form whose id never reaches a stage fails the leg instead of passing it
// silently, so a cell cannot go green having observed nothing.
const idFlowDir = resolve(testDir, 'id-flow');

// one row per id form. `pre` / `post` are the admission the unit table declares for the shape;
// `injects` names a core-js module only THAT form's body can pull in, which is what proves the
// admitted handler reached the author's code rather than merely being offered the id
const idFlowForms = [
  {
    label: 'ordinary module',
    match: /\/main\.js$/,
    modes: ['build', 'serve'],
    pre: true,
    post: true,
    injects: 'es.object.has-own',
  },
  { label: 'html source file', match: /\/index\.html$/, modes: ['build'], pre: false, post: false },
  {
    label: 'html inline script',
    match: /\/index\.html\?html-proxy&index=\d+\.js$/,
    modes: ['build', 'serve'],
    pre: true,
    post: true,
    injects: 'es.array.at',
  },
  { label: 'SFC source file', match: /\/App\.vue$/, modes: ['build', 'serve'], pre: false, post: true },
  {
    label: 'SFC script block',
    match: /\/App\.vue\?vue&type=script&setup=true&lang\.ts$/,
    modes: ['build'],
    pre: true,
    post: true,
    injects: 'es.string.replace-all',
  },
  { label: 'SFC style block', match: /\/App\.vue\?vue&type=style&/, modes: ['build'], pre: false, post: false },
  {
    label: 'SFC template block',
    match: /\/tpl\.html\?vue&type=template&/,
    modes: ['build', 'serve'],
    pre: false,
    post: true,
    injects: 'es.object.from-entries',
  },
  { label: 'worker wrapper', match: /\/worker-wrapper\.js\?worker$/, modes: ['build', 'serve'], pre: false, post: false },
  {
    label: 'worker source',
    match: /\/worker-source\.js\?worker_file&type=module$/,
    modes: ['serve'],
    pre: true,
    post: true,
    injects: 'es.array.flat',
  },
];

// wrap the sub-plugins the adapter just built: `offered` is the raw stream reaching each stage,
// `ran` the ids whose handler the include gate actually let through, `emitted` what it returned,
// `warned` any parse/host warning emitted through `this.warn`, and `threw` any hook exception
function watchIdFlow(plugins, seen) {
  for (const plugin of plugins) {
    const phase = plugin.enforce;
    const { transform } = plugin;
    plugin.transform = async function (code, id, ...rest) {
      seen.offered[phase].add(id);
      const hasContext = Boolean(this && typeof this.warn === 'function');
      const hadOwnWarn = hasContext && Object.hasOwn(this, 'warn');
      const previousWarn = hasContext ? this.warn : undefined;
      if (hasContext) {
        // Patch `warn` in place to keep the exact `this` identity Vite dev uses to pair phases.
        this.warn = function (warning, ...args) {
          if (!seen.warned[phase].has(id)) {
            seen.warned[phase].set(id, typeof warning === 'string' ? warning : warning?.message ?? String(warning));
          }
          return previousWarn.call(this, warning, ...args);
        };
      }
      try {
        const result = await transform.call(this, code, id, ...rest);
        if (result !== undefined) seen.ran[phase].add(id);
        if (result?.code) seen.emitted[phase].set(id, result.code);
        return result;
      } catch (error) {
        seen.threw[phase].set(id, error?.message ?? String(error));
        throw error;
      } finally {
        if (hasContext) {
          if (hadOwnWarn) this.warn = previousWarn;
          else delete this.warn;
        }
      }
    };
  }
  return plugins;
}

async function runIdFlow(mode) {
  const seen = {
    offered: { pre: new Set(), post: new Set() },
    ran: { pre: new Set(), post: new Set() },
    emitted: { pre: new Map(), post: new Map() },
    warned: { pre: new Map(), post: new Map() },
    threw: { pre: new Map(), post: new Map() },
    requestErrors: new Map(),
    missed: [],
  };
  const vue = (await import('@vitejs/plugin-vue')).default;
  const plugins = [vue(), ...watchIdFlow(unplugin.vite(pluginOpts('usage-global', 'pre+post')), seen)];
  const entry = join(idFlowDir, 'index.html');
  if (mode === 'build') {
    const { build } = await import('vite');
    await build({
      root: idFlowDir,
      logLevel: 'silent',
      build: { write: false, minify: false, rollupOptions: { input: entry } },
      plugins,
    });
  } else {
    const { createServer } = await import('vite');
    // the dev pipeline is the only one that mints a worker SOURCE id: a build bundles the worker
    // in a nested pass keyed on the clean path instead. `transformIndexHtml` first, or the inline
    // block's proxy id has nothing behind it
    // `watch: null` is not tidiness: the file watcher this leg never consults is native, and its
    // teardown loses a race with `close()` often enough to matter - measured at 4 runs in 15, each
    // one leaving a REFERENCED libuv async handle that no JS handle backs, so the finished process
    // hangs with nothing to name. Behind a pipe that never closes - the stdin every `run-s` member
    // gets - that is a runner reporting success and then living for over an hour
    const server = await createServer({
      root: idFlowDir,
      logLevel: 'silent',
      server: { middlewareMode: true, hmr: false, watch: null },
      optimizeDeps: { noDiscovery: true, include: [] },
      plugins,
    });
    try {
      // a url the pipeline no longer serves is RECORDED, not rethrown: thrown, it would red
      // every form of this run rather than the one whose id went missing. the record rides
      // along to whichever leg then finds its form absent, so the cause is still named
      const parentErrors = new Map();
      async function request(label, action, formLabel = null) {
        try {
          const result = await action();
          if (!result) {
            const message = `${ label } (empty result)`;
            seen.missed.push(message);
            parentErrors.set(label, message);
            if (formLabel) seen.requestErrors.set(formLabel, message);
          }
          return result;
        } catch (error) {
          const message = `${ label } (${ error.message.split('\n', 1)[0] })`;
          seen.missed.push(message);
          parentErrors.set(label, message);
          if (formLabel) seen.requestErrors.set(formLabel, message);
          return null;
        }
      }
      const entryHtml = await readFile(entry, 'utf8');
      const html = await request('/index.html', () => server.transformIndexHtml('/index.html', entryHtml));
      // read derived specifiers (html-proxy, external SFC template, worker source/wrapper) from
      // the compiled parent modules instead of requesting hand-written query strings
      const main = await request('/src/main.js', () => server.environments.client.transformRequest('/src/main.js'), 'ordinary module');
      const tpl = await request('/src/Tpl.vue', () => server.environments.client.transformRequest('/src/Tpl.vue'));
      const derived = [
        ['html inline script', '/index.html', html, /src="(?<id>\/[^"]*html-proxy[^"]*)"/u.exec(html ?? '')?.groups.id.replaceAll('&amp;', '&')],
        ['SFC template block', '/src/Tpl.vue', tpl, /["'](?<id>\/[^"']*[&?]type=template[^"']*)["']/u.exec(tpl?.code ?? '')?.groups.id],
        ['worker source', '/src/main.js', main, /["'](?<id>\/[^"']*worker-source\.js[^"']*)["']/u.exec(main?.code ?? '')?.groups.id],
        ['worker wrapper', '/src/main.js', main, /["'](?<id>\/[^"']*worker-wrapper\.js[^"']*)["']/u.exec(main?.code ?? '')?.groups.id],
      ];
      const requests = [['/src/App.vue', 'SFC source file']];
      for (const [name, parent, compiled, id] of derived) {
        if (id) requests.push([id, name]);
        else {
          const message = compiled
            ? `${ name } (not emitted by ${ parent })`
            : parentErrors.get(parent) ?? `${ name } (parent ${ parent } failed)`;
          if (compiled) seen.missed.push(message);
          seen.requestErrors.set(name, message);
        }
      }
      for (const [url, formLabel] of requests) {
        await request(url, () => server.environments.client.transformRequest(url), formLabel);
      }
    } finally {
      await server.close();
    }
  }
  return seen;
}

function assertIdFlowForm(seen, form, label) {
  for (const phase of ['pre', 'post']) {
    const ids = [...seen.offered[phase]].filter(id => form.match.test(id));
    if (!ids.length) {
      const cause = seen.missed.length ? `; unserved: ${ seen.missed.join(', ') }` : '';
      throw new Error(`${ label }: no id of this form reached the ${ phase } stage${ cause }`);
    }
    for (const id of ids) {
      if (seen.threw[phase].has(id)) {
        throw new Error(`${ label }: ${ phase } threw on ${ id }: ${ seen.threw[phase].get(id) }`);
      }
      if (seen.warned[phase].has(id)) {
        throw new Error(`${ label }: ${ phase } warned on ${ id }: ${ seen.warned[phase].get(id) }`);
      }
      const ran = seen.ran[phase].has(id);
      if (ran !== form[phase]) {
        throw new Error(`${ label }: ${ phase } ${ ran ? 'transformed' : 'refused' } ${ id }, table says ${ form[phase] ? 'admit' : 'refuse' }`);
      }
    }
  }
  if (seen.requestErrors.has(form.label)) {
    throw new Error(`${ label }: serve request failed: ${ seen.requestErrors.get(form.label) }`);
  }
  if (!form.injects) return;
  // an admitted id proves the gate; only the injection proves the handler reached the body behind
  // it. either phase may carry it - the pre pass defers to post whenever both run
  const carriers = ['pre', 'post'].flatMap(phase => [...seen.emitted[phase]]
    .filter(([id]) => form.match.test(id)).map(([, code]) => code));
  if (carriers.every(code => !code.includes(`core-js/modules/${ form.injects }`))) {
    throw new Error(`${ label }: nothing injected \`${ form.injects }\` into this form's body`);
  }
}

// the two runs happen once each; a run that throws reds every form it was carrying, one row apiece
const idFlowSeen = {};
for (const mode of ['build', 'serve']) {
  try {
    idFlowSeen[mode] = { seen: await trapExit(`vite:${ mode }/id-flow`, () => runIdFlow(mode)) };
  } catch (error) {
    idFlowSeen[mode] = { error };
  }
}
for (const form of idFlowForms) {
  for (const mode of form.modes) {
    const label = `vite:${ mode }/id-flow/${ form.label }`;
    try {
      await runLeg('vite', () => {
        const { seen, error } = idFlowSeen[mode];
        if (error) throw error;
        assertIdFlowForm(seen, form, label);
      });
      echo(`${ cyan(label) } ${ green('passed') }`);
    } catch (error) {
      echo(red(`${ cyan(label) } failed: ${ error.message }`));
      failures++;
    }
  }
}

for (const suite of [hostBoundaries, assetExternals, compiledHelpers, leadingCommentsAndMaps, viteHandoff]) {
  await suite(async (label, action) => {
    try {
      await runLeg(label, action);
      echo(`${ cyan(label) } ${ green('passed') }`);
    } catch (error) {
      failures++;
      echo(red(`${ label } failed: ${ error.message }`));
    }
  });
}

// the escape census carries a step CEILING under a walk that cannot converge, and truncating there
// costs a degraded answer no output diff can show - the shape stays legal, it is just derived from
// less. this run is the one that feeds the plugin a real framework runtime, so it is where that
// backstop is read: free, and it does not care how fast the machine is. a non-zero count is a
// converge regression in the analysis, not a slow machine
const truncated = censusWalkTruncations();
if (truncated) throw new Error(`the escape census truncated ${ truncated } walk(s) at its step ceiling`);
const requiredCells = CELL_FLOOR - (hasBun ? 0 : 7);
if (cells < requiredCells) throw new Error(`integration matrix collapsed: ${ cells } cells ran, under the floor of ${ requiredCells }`);
if (failures) throw new Error(`${ failures } integration test(s) failed`);
echo(green(`\nIntegration: ${ cells } cells passed${ hasBun ? '' : '; 7 bun cells skipped' }`));
