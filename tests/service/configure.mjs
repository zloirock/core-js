import { deepStrictEqual, ok, strictEqual, throws } from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { constants as zlib } from 'node:zlib';
import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';
import configure from '../../packages/core-js-service/internals/application/configure.js';

const { mkdtemp, realpath, rm, writeFile } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const versions = { coreJS: '4.0.0', compat: '4.0.0' };

function resolve(options) {
  const warned = [];
  const config = configure(options, {
    warn: (condition, message) => warned.push([condition, message]),
    resolveVersions: () => versions,
  });
  return { config, warned };
}

function withBrowserslist(query, run) {
  const previous = process.env.BROWSERSLIST;
  try {
    process.env.BROWSERSLIST = query;
    return run();
  } finally {
    if (previous === undefined) delete process.env.BROWSERSLIST;
    else process.env.BROWSERSLIST = previous;
  }
}

function planWithDifferentEnvironment(config, warn) {
  return withBrowserslist('firefox 110', () => createBuildPlan(structuredClone(config), warn));
}

// a misspelled option means the service runs on a default nobody asked for. there is no way to
// tell "not set" from "set, spelled wrong" after the fact
const misspelled = resolve({ scope: ['es.array.at'], targests: 'defaults' });

deepStrictEqual(misspelled.warned.map(([condition]) => condition), ['configure:unknown:targests'], 'configure-1 #1');
strictEqual(resolve({ scope: [], targets: 'defaults', exclude: [], minify: false })
  .warned.length, 0, 'configure-1 #2');

// the scope is part of the input, not a refinement of it
throws(() => resolve({}), /`scope` is required/, 'configure-3 #1');
throws(() => resolve({ scope: 'es.array.at' }), /`scope` is required/, 'configure-3 #2');
throws(() => resolve({ scope: [Symbol('es.array.at')] }), /`scope` is required/, 'configure-3 #3');
// an empty scope is a legitimate answer from a build that found nothing, and not the same thing
strictEqual(resolve({ scope: [] }).config.scope.length, 0, 'configure-3 #4');

throws(() => resolve({ scope: [], exclude: 'es.array.at' }), /`exclude`/, 'exclude requires an array');
throws(() => resolve({ scope: [], minify: 'yes' }), /`minify`/, 'minify requires a boolean');

for (const create of [createService, options => createServiceWithPlanner(options, createBuildPlan)]) {
  const warnings = [];
  const settings = {
    scope: ['es.array.at'],
    targets: { ie: '11' },
    retain: null,
    route: '/shop',
    delivery: 'fixed',
    warn: message => warnings.push(message),
  };
  const reads = [];
  const prototype = {};
  for (const [key, value] of Object.entries(settings)) {
    Object.defineProperty(prototype, key, {
      get() {
        reads.push(key);
        return value;
      },
    });
  }
  const options = Object.create(prototype);
  Object.defineProperty(options, 'unused', { enumerable: true, get() { throw new Error('unexpected read'); } });
  const service = await create(options);
  const expected = await create(settings);
  deepStrictEqual(reads.toSorted(), Object.keys(settings).sort(), 'configure-1: read each declared option once');
  strictEqual(warnings.length, 1, 'configure-1: warn once about the unused option');
  ok(warnings[0].includes('unused'), 'configure-1: identify the unused option');
  strictEqual(service.srcFor({}), expected.srcFor({}), 'serve-5: inherit route and delivery');
  deepStrictEqual(service.plan.baseline, expected.plan.baseline, 'build-plan-1: inherit scope and targets');
  strictEqual(service.config.retain, null, 'bundles-4: inherit unlimited retention');

  for (const targets of [['chrome 80'], { browsers: ['chrome 80'] }, { browsers: { chrome: '80' } }]) {
    const instance = await create({ scope: settings.scope, targets });
    const browsers = targets.browsers ?? targets;
    const original = structuredClone(browsers);
    if (Array.isArray(browsers)) browsers[0] = 'chrome 120';
    else browsers.chrome = '120';
    deepStrictEqual(instance.config.targets.browsers, original, 'configure-2: snapshot browser declarations');
    deepStrictEqual(createBuildPlan(instance.config, settings.warn).baseline, instance.plan.baseline, 'configure-2: diagnostics reproduce the plan');
  }
}

for (const encoding of ['gzip', 'br']) {
  const settings = Object.create({ chunkSize: 1024, chunkBytes: 512 });
  const { config, warned } = resolve({ scope: [], compression: { [encoding]: settings } });
  strictEqual(config.compression[encoding].chunkSize, 1024, 'configure-4: use the inherited codec option');
  deepStrictEqual(warned.map(([code]) => code), [`configure:unknown:compression.${ encoding }.chunkBytes`], 'configure-1: report inherited typos');
}

for (const browsers of [false, 0, 42, ['ie 11', 1], [null]]) {
  throws(() => createService({ scope: [], targets: { Browsers: browsers } }), /targets.browsers/, 'configure-2: reject invalid nested queries');
}
for (const esmodules of ['false', 'intersct', 1]) {
  throws(() => createService({ scope: [], targets: { ESModules: esmodules, browsers: 'ie 11' } }), /targets.esmodules/, 'configure-2: reject invalid module modes');
}
const emptyEntry = 'es/object/create';
deepStrictEqual(createService({ scope: [emptyEntry], ignoreBrowserslistConfig: true }).plan.baseline.modules, [], 'configure-3: an empty entry adds nothing');
const excludedEmpty = createService({ scope: ['es.array.at'], exclude: [emptyEntry], targets: { ie: '11' } });
deepStrictEqual(excludedEmpty.plan.baseline.modules, ['es.array.at'], 'configure-3: an empty entry excludes nothing');

const inheritedOptions = Object.create({ get unknown() { throw new Error('ignored option'); } });
inheritedOptions.scope = [];
deepStrictEqual(resolve(inheritedOptions).warned.map(([code]) => code), ['configure:unknown:unknown'], 'configure-1: inherited unknown option');

for (const pair of [{ ConfigPath: '.', configPath: '.' }, { configPath: '.', ConfigPath: '.' }]) {
  const warnings = [];
  createService({ scope: [], targets: { chrome: '100', ...pair }, warn: message => warnings.push(message) });
  strictEqual(warnings.length, 1, 'targets-1: warn about a misspelled config setting in either order');
  ok(warnings[0].includes('ConfigPath'), 'targets-1: identify the misspelled key');
}

const hidden = { get browsers() { throw new Error('overridden targets'); } };
deepStrictEqual(createService({ scope: [], targets: Object.assign(hidden, { Browsers: { ie: 11 } }) }).plan.baseline.targets, { ie: '11' }, 'configure-2: visible browsers');
createService({ scope: [], targets: { get browsers() { throw new Error('ignored targets'); }, esmodules: true } });

class LimitedBuilds {
  scope = [];
  get maxParallelBuilds() { return 1; }
}
strictEqual(createService(new LimitedBuilds()).config.maxParallelBuilds, 1, 'warm-3: read a limit from a getter');
const limited = await createServiceWithPlanner(new LimitedBuilds(), createBuildPlan);
strictEqual(limited.config.maxParallelBuilds, 1, 'warm-3: preserve a getter limit with a delegated planner');

for (const maxParallelBuilds of [null, false, 0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '2']) {
  throws(() => resolve({ scope: [], maxParallelBuilds }), /maxParallelBuilds/, 'warm-3: reject an invalid build limit');
}
strictEqual(resolve({ scope: [], maxParallelBuilds: 2 }).config.maxParallelBuilds, 2, 'warm-3: keep the requested limit');
strictEqual(resolve({ scope: [] }).config.retain, 1, 'bundles-4 #55: retain defaults to 1');
strictEqual(resolve({ scope: [], retain: null }).config.retain, null, 'bundles-4 #56');
strictEqual(resolve({ scope: [], retain: 0 }).config.retain, 0, 'bundles-4 #57');
throws(() => resolve({ scope: [], retain: -1 }), /`retain` has to be/, 'retain rejects negative numbers');
throws(() => resolve({ scope: [], retain: '1' }), /`retain` has to be/, 'retain rejects strings');
throws(() => resolve({ scope: [], retain: 1.5 }), /`retain` has to be/, 'retain rejects fractional numbers');

for (const version of ['package.json', '4.1', null]) {
  const result = resolve({ scope: [], version });
  deepStrictEqual(result.warned.map(([condition]) => condition), ['configure:unknown:version'], 'configure-1: unsupported version option');
  deepStrictEqual(result.config.versions, versions, 'configure-2: keep the resolved versions');
}

// Pass all forms of targets to the compat parser together with the Browserslist options.
deepStrictEqual(
  resolve({ scope: [], targets: { chrome: '110' }, configPath: '/app' }).config.targets,
  { chrome: '110', configPath: '/app', ignoreBrowserslistConfig: false },
  'configure-2 #19',
);
deepStrictEqual(
  resolve({ scope: [], targets: 'last 2 versions', browserslistEnv: 'production' }).config.targets,
  { browsers: 'last 2 versions', browserslistEnv: 'production', ignoreBrowserslistConfig: false },
  'configure-2 #20',
);
deepStrictEqual(
  resolve({ scope: [], targets: ['chrome 110', 'firefox 100'] }).config.targets,
  { browsers: ['chrome 110', 'firefox 100'], ignoreBrowserslistConfig: false },
  'configure-2 #13',
);

for (const invalid of [
  { directory: '' },
  { targets: 123 },
  { targets: ['chrome 110', 123] },
  { configPath: 123 },
  { browserslistEnv: 123 },
  { targets: { configPath: 123 } },
  { targets: { browserslistEnv: 123 } },
  { ignoreBrowserslistConfig: 'false' },
]) {
  throws(() => resolve({ scope: [], ...invalid }), /\[core-js\]/, 'configure-2: reject malformed options before lookup');
}
const unknownOptions = resolve({ scope: [], target: [], dir: '' }).warned;
deepStrictEqual(unknownOptions.map(([code]) => code).toSorted(), ['configure:unknown:dir', 'configure:unknown:target'], 'configure-1: report each unknown option');

const explicitTargets = Object.freeze({ browsers: ['chrome 110', 'firefox 100'], configPath: '/app', browserslistEnv: 'development' });
deepStrictEqual(
  resolve({ scope: [], targets: explicitTargets, browserslistEnv: 'production' }).config.targets,
  { ...explicitTargets, browserslistEnv: 'production', ignoreBrowserslistConfig: false },
  'configure-2 #5',
);

// the route is pasted in front of `/<id>.js`, so trailing slashes are stripped down to the empty
// string: a route of `'/'` would otherwise produce `//<id>.js`, a protocol-relative URL that sends
// the browser to a HOST named after the bundle instead of to us
strictEqual(resolve({ scope: [], route: '/' }).config.route, '', 'serve-5 #17');
strictEqual(resolve({ scope: [], route: '/100%' }).config.route, '/100%25', 'serve-5: encode a trailing percent sign');
strictEqual(resolve({ scope: [], route: '/%2/%2f/' }).config.route, '/%252/%2f', 'serve-5: preserve complete escapes');
strictEqual(resolve({ scope: [], route: '//' }).config.route, '', 'serve-5 #18');
strictEqual(resolve({ scope: [], route: '/a/b/' }).config.route, '/a/b', 'serve-5 #19');
strictEqual(resolve({ scope: [] }).config.route, '/__core-js', 'configure-2 #21: route defaults to /__core-js');
strictEqual(resolve({ scope: [], route: '/assets/..//app/' }).config.route, '/app', 'serve-5 #13');
throws(() => resolve({ scope: [], route: 'core-js' }), /`route`/, 'serve-5 #20');

strictEqual(resolve({ scope: [] }).config.delivery, 'bundle', 'configure-2 #22: delivery defaults to bundle');
strictEqual(resolve({ scope: [], delivery: 'fixed' }).config.delivery, 'fixed', 'delivery accepts fixed');
throws(() => resolve({ scope: [], delivery: 'single' }), /`delivery` has to be one of 'bundle', 'fixed'/, 'delivery rejects an unknown mode');
throws(() => resolve({ scope: [], delivery: null }), /`delivery`/, 'delivery rejects null');

// with no declaration the project browserslist config becomes one, and it is resolved HERE:
// compat left to find it on its own would find it while building the baseline alone, leaving a
// baseline narrower than the plan around it
const directory = await realpath(await mkdtemp(path.resolve(tmpdir(), 'core-js-service-')));

const variables = ['NODE_ENV', 'BROWSERSLIST', 'BROWSERSLIST_CONFIG', 'BROWSERSLIST_ENV', 'BROWSERSLIST_STATS', 'BROWSERSLIST_ROOT_PATH'];
const environment = variables.map(key => [key, process.env[key]]);
try {
  for (const key of variables) delete process.env[key];
  process.env.BROWSERSLIST_ROOT_PATH = directory;
  const resolved = resolve({ scope: ['es.array.at'], configPath: directory });

  strictEqual(resolved.config.minify, true, 'configure-2 #2: minify defaults to true');
  ok(Object.isFrozen(resolved.config.scope), 'configure-2 #3');
  strictEqual(resolved.config.targets, null, 'configure-2 #4');

  // The application and the builder may have different copies of core-js.
  const app = join(directory, 'app');
  const builder = join(app, 'node_modules/@core-js/builder');
  await fs.symlink(path.resolve('node_modules'), join(directory, 'node_modules'), 'junction');
  await fs.copy('packages/core-js-service', app, { filter: file => path.basename(file) !== 'node_modules' });
  await fs.copy('packages/core-js-builder', builder, { filter: file => path.basename(file) !== 'node_modules' });
  const manifest = join(builder, 'package.json');
  await fs.writeJson(manifest, { ...await fs.readJson(manifest), version: '4.0.8-alpha.3' });
  await fs.outputJson(join(builder, 'node_modules/core-js/package.json'), { version: '4.0.7-alpha.2' });
  const { default: installedService } = await import(pathToFileURL(join(app, 'index.js')));
  const installedOptions = { scope: ['es.array.at'], targets: { ie: '11' } };
  const instance = installedService(installedOptions);
  const installed = instance.config.versions;
  const versionWarnings = [];
  const ignored = installedService({ ...installedOptions, version: '3.0.0', warn: message => versionWarnings.push(message) });
  deepStrictEqual(ignored.plan, instance.plan, 'configure-2: a caller cannot override the installed version');
  strictEqual(versionWarnings.length, 1, 'configure-1: warn once for the removed version option');
  ok(versionWarnings[0].includes('version'), 'configure-1: name the removed version option');
  strictEqual(installed.coreJS, '4.0.7-alpha.2', 'configure-2: use the builder dependency');
  strictEqual(installed.builder, '4.0.8-alpha.3', 'configure-2: identify the installed builder');
  strictEqual(installed.compat, (await fs.readJson('packages/core-js-compat/package.json')).version, 'configure-2: identify installed compat');

  const external = join(directory, 'external');
  await writeFile(external, 'chrome 101');
  process.env.BROWSERSLIST_CONFIG = external;
  deepStrictEqual(resolve({ scope: [], configPath: directory }).config.targets, { chrome: '101' }, 'configure-2: use an explicit config file');
  delete process.env.BROWSERSLIST_CONFIG;

  const project = await mkdtemp(join(directory, 'project-'));
  await writeFile(join(project, 'browserslist-stats.json'), JSON.stringify({ chrome: { 110: 90 } }));
  await writeFile(join(project, '.browserslistrc'), 'chrome 100\n[mobile]\nop_mini all\n[stats]\n> 1% in my stats\n');

  deepStrictEqual(resolve({ scope: [], configPath: project }).config.targets, { chrome: '100' }, 'configure-2 #23');
  strictEqual(resolve({ scope: [], configPath: project, ignoreBrowserslistConfig: true }).config.targets, null, 'configure-2 #24');
  // an explicit declaration wins over the config, and says so by carrying the lookup along
  strictEqual(resolve({ scope: [], targets: { chrome: '110' }, configPath: project }).config.targets.chrome, '110', 'configure-2 #25');

  // A planner can run later, with a different Browserslist environment.
  for (const [options, expected] of [
    [{}, { chrome: '100' }],
    [{ targets: {} }, { chrome: '100' }],
    [{ targets: '' }, { chrome: '100' }],
    [{ targets: { esmodules: 'intersect' } }, { chrome: '100' }],
    [{ targets: [] }, null],
    [{ targets: {}, ignoreBrowserslistConfig: true }, null],
    [{ targets: {}, configPath: directory }, null],
    [{ targets: '', configPath: directory }, null],
    [{ targets: { browsers: '' }, configPath: directory }, null],
    [{ targets: { configPath: directory, ignoreBrowserslistConfig: true } }, { chrome: '100' }],
    [{ targets: { configPath: project, browserslistEnv: 'stats' }, configPath: null, browserslistEnv: null, ignoreBrowserslistConfig: null }, { chrome: '110' }],
    [{ targets: { chrome: '110' } }, { chrome: '110' }],
    [{ browserslistEnv: 'stats' }, { chrome: '110' }],
    [{ targets: { browserslistEnv: 'stats', configPath: project }, configPath: undefined }, { chrome: '110' }],
  ]) {
    const warnings = [];
    const service = await createServiceWithPlanner({ scope: [], configPath: project, ...options, warn: message => warnings.push(message) }, planWithDifferentEnvironment);
    const context = `configure-2: ${ JSON.stringify(options) }`;
    deepStrictEqual(service.plan.baseline.targets, expected, `${ context } baseline targets`);
    deepStrictEqual(service.plan.byEngine.keys().toArray(), Object.keys(expected ?? {}), `${ context } engine index`);
    strictEqual(warnings.length, expected === null ? 1 : 0, `${ context } warning count`);
  }

  let reads = 0;
  const inherited = Object.create({
    get configPath() { reads++; return project; },
    get browserslistEnv() { reads++; return 'stats'; },
  });
  const selected = createService({ scope: ['es.array.at'], targets: inherited });
  deepStrictEqual(selected.plan.baseline.targets, { chrome: '110' }, 'configure-2: use the selected environment');
  const overridden = createService({ scope: [], targets: inherited, configPath: project, browserslistEnv: 'production' });
  deepStrictEqual(overridden.plan.baseline.targets, { chrome: '100' }, 'configure-2: use the overriding environment');
  strictEqual(reads, 2, 'configure-2: read only effective Browserslist settings once');

  const mobile = { scope: ['es.array.at'], configPath: project, browserslistEnv: 'mobile' };
  const warnings = [];
  const configured = createService({ ...mobile, warn: message => warnings.push(message) });
  const explicit = createService({ ...mobile, targets: 'op_mini all', warn() { /* expected empty range */ } });
  deepStrictEqual(configured.plan, explicit.plan, 'configure-2 #14');
  strictEqual(configured.plan.byEngine.size, 0, 'build-plan-1 #2');
  strictEqual(warnings.length, 1, 'targets-1 #1');
  const planned = await createServiceWithPlanner({ ...mobile, warn() { /* expected empty range */ } }, planWithDifferentEnvironment);
  deepStrictEqual(planned.plan, explicit.plan, 'configure-2 #17');

  const fromEnv = withBrowserslist('op_mini all', () => createService({ scope: mobile.scope, warn() { /* expected empty range */ } }));
  deepStrictEqual(fromEnv.plan, explicit.plan, 'configure-2 #18');

  const fullRange = await createServiceWithPlanner({ scope: [], configPath: directory }, planWithDifferentEnvironment);
  strictEqual(fullRange.plan.baseline.targets, null, 'build-plan-1 #3');
  ok(fullRange.plan.byEngine.has('chrome'), 'build-plan-1 #4');

  // A launcher can restore its working directory while the project's plan is still pending.
  const parent = { scope: [], targets: { ie: '11' }, directory: join(directory, 'cache') };
  const child = { scope: ['es.array.at'], targets: { ie: '11' }, directory: 'cache', retain: 0 };
  const owner = createService(parent);
  await owner.start().warmed;
  const cwd = process.cwd();
  const tempKey = process.platform === 'win32' ? 'TEMP' : 'TMPDIR';
  const previous = process.env[tempKey];
  try {
    // The builder asks for a temporary directory after the launcher changes cwd.
    process.env[tempKey] = directory;
    process.chdir(project);
    const stats = await mkdtemp(join(directory, 'stats-'));
    await writeFile(join(stats, 'browserslist-stats.json'), JSON.stringify({ chrome: { 120: 90 } }));
    for (const options of [
      { targets: '> 1% in my stats', configPath: stats },
      { targets: { browsers: ['> 1% in my stats'], configPath: stats } },
      { targets: { browsers: '> 1% in my stats', esmodules: 'intersect' }, configPath: stats },
    ]) {
      const plannedService = await createServiceWithPlanner({ scope: [], ...options }, planWithDifferentEnvironment);
      deepStrictEqual(plannedService.plan.baseline.targets, { chrome: '120' }, `configure-2: use project statistics for ${ JSON.stringify(options.targets) }`);
    }

    const pending = createServiceWithPlanner(child, createBuildPlan);
    process.chdir(directory);
    const service = await pending;
    await service.start().warmed;
    strictEqual(await createService(parent).bundles.has(owner.plan.baseline.bundleId), true, 'bundles-4 #73: pruning the project cache preserves the parent cache');
    if (path.sep === '/') {
      await fs.mkdir(join(project, 'nested'));
      await fs.symlink(join(project, 'nested'), 'current');
      const linked = createService({ ...child, directory: 'current/../cache' });
      const warmup = linked.start();
      strictEqual(await warmup.ready, false, 'bundles-4: follow the link before resolving its parent');
      await warmup.warmed;
      ok(await createService(parent).bundles.has(owner.plan.baseline.bundleId), 'bundles-4: leave the unrelated cache untouched');
    }
    const reopened = createService({ ...child, directory: join(project, 'cache') });
    strictEqual(await reopened.bundles.has(service.plan.baseline.bundleId), true, 'bundles-4 #74: the project can reuse its own cache');
  } finally {
    process.chdir(cwd);
    if (previous === undefined) delete process.env[tempKey];
    else process.env[tempKey] = previous;
  }
} finally {
  for (const [key, value] of environment) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    await rm(directory, { force: true, recursive: true });
  } catch (error) {
    // a leftover temporary directory cannot break a run; a failure to remove it must not speak for
    // the assertions above
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}

// which representations are stored is a whole setting, not a brotli switch: what it names is what
// the store writes, what `bundles.encodings` reports and what a client can be answered with. every
// encoding is resolved to the same shape - its compressor options - so nothing downstream branches
deepStrictEqual(resolve({ scope: [] }).config.compression, { identity: {}, gzip: {} }, 'configure-4 #1');
deepStrictEqual(
  resolve({ scope: [], compression: { identity: true, gzip: { level: 9 }, br: true } }).config.compression,
  { identity: {}, gzip: { level: 9 }, br: {} },
  'configure-4 #2',
);
// `false` drops an encoding rather than storing it disabled
deepStrictEqual(resolve({ scope: [], compression: { identity: true, gzip: false } }).config.compression, { identity: {} }, 'configure-4 #3');
// the settings are frozen, like the rest of what the plan is built from
ok(Object.isFrozen(resolve({ scope: [] }).config.compression), 'configure-4 #4');

const dictionaryBytes = Uint8Array.of(0, 17, 42, 255);
const params = { 1: 4 };
const compression = {
  gzip: { dictionary: dictionaryBytes.subarray(1, 3) },
  br: Object.create({ params }),
};
const settings = resolve({ scope: [], compression }).config.compression;
dictionaryBytes.fill(0);
params[1] = 0;
settings.gzip.dictionary.fill(0);
deepStrictEqual([...settings.gzip.dictionary], [17, 42], 'configure-4 #14: copy visible dictionary bytes');
deepStrictEqual(settings.br.params, { 1: 4 }, 'configure-4 #15: capture Brotli parameters');

const gzip = runInNewContext('({ strategy: 0, level: 9 })');
const options = { scope: [], targets: { ie: '11' }, compression: { gzip } };
const direct = createService(options);
const delegated = await createServiceWithPlanner(options, (config, warn) => createBuildPlan(structuredClone(config), warn));
strictEqual(direct.plan.generation, delegated.plan.generation, 'buckets-4 #12');

const notices = [];
const noisy = await createServiceWithPlanner({
  ...options,
  compression: { gzip: { ...gzip, compressionLevel: 1, helper() { return 1; }, get unused() { throw new Error('read unknown option'); } } },
  warn: message => notices.push(message),
}, (config, warn) => createBuildPlan(structuredClone(config), warn));
strictEqual(noisy.plan.generation, direct.plan.generation, 'configure-4: only codec options affect the generation');
ok(notices.some(message => message.includes('gzip.compressionLevel')), 'configure-4: report the unsupported option');

for (const invalid of [{ gzip: { level: 10 } }, { gzip: { windowBits: 8 } }, { br: { params: { quality: 4 } } }, { br: { params: 123 } }]) {
  throws(() => createService({ scope: [], compression: invalid }), /level|params|quality|windowBits/, 'configure-4: validate options before warm-up');
}

throws(() => resolve({ scope: [], compression: { identity: true, gzip: undefined } }), /`compression.gzip`/, 'configure-4: explicitly undefined encoding');
// a typo in an encoding name is a store that quietly holds less than asked
throws(() => resolve({ scope: [], compression: { gzpi: true } }), /`compression.gzpi`/, 'configure-4 #5');
throws(() => resolve({ scope: [], compression: [] }), /`compression`/, 'configure-4 #6');
throws(() => resolve({ scope: [], compression: null }), /`compression`/, 'configure-4 #7');
// nothing to store is one 406 per request, so it is refused at startup
throws(() => resolve({ scope: [], compression: {} }), /at least one encoding/, 'configure-4 #8');
throws(() => resolve({ scope: [], compression: { identity: false, gzip: false } }), /at least one encoding/, 'configure-4 #9');
// the uncompressed form is the bytes themselves - there is nothing to configure about it
throws(() => resolve({ scope: [], compression: { identity: { level: 9 } } }), /`compression.identity`/, 'configure-4 #10');
throws(() => resolve({ scope: [], compression: { gzip: 9 } }), /`compression.gzip`/, 'configure-4 #11');

for (const [encoding, finishFlush, error] of [
  ['gzip', zlib.Z_SYNC_FLUSH, /compression\.gzip\.finishFlush.*Z_FINISH/],
  ['br', zlib.BROTLI_OPERATION_FLUSH, /compression\.br\.finishFlush.*BROTLI_OPERATION_FINISH/],
]) {
  throws(() => createService({ scope: [], compression: { [encoding]: { finishFlush } } }), error, 'configure-4 #16');
}
throws(() => createService({ scope: [], compression: { br: { flush: zlib.BROTLI_OPERATION_EMIT_METADATA } } }), /compression\.br\.flush.*BROTLI_OPERATION_EMIT_METADATA/, 'configure-4 #20');
throws(() => createService({ scope: [], compression: { br: { dictionary: Uint8Array.of(1) } } }), /compression\.br\.dictionary/, 'configure-4 #17');
for (const largeWindow of [{ [zlib.BROTLI_PARAM_LARGE_WINDOW]: true }, { '06': 1 }]) {
  throws(() => createService({ scope: [], compression: { br: { params: largeWindow } } }), /compression\.br\.params.*BROTLI_PARAM_LARGE_WINDOW/, 'configure-4 #18');
}
const wireOptions = {
  gzip: { finishFlush: zlib.Z_FINISH },
  br: {
    finishFlush: zlib.BROTLI_OPERATION_FINISH,
    params: { [zlib.BROTLI_PARAM_LARGE_WINDOW]: false },
    dictionary: new Uint8Array(),
  },
};
deepStrictEqual(createService({ scope: [], compression: wireOptions }).config.compression, wireOptions, 'configure-4 #19');
