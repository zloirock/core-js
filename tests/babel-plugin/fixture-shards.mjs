// process-level sharding for the transpiler-fixture runners (babel-plugin / unplugin),
// mirroring the transpiler-differential parent/shard protocol: the parent re-forks its own
// zx script N times with `FIXTURE_SHARD=k/N`, each child runs a deterministic slice and
// reports its result over the fork IPC channel; failure / rewrite lines stream
// through the buffered child output. children run through the zx CLI so the runner scripts
// keep their zx globals without a zxi round-trip (deps are already installed by the parent's zxi)
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { loadBabelOptions } from './fixture-options.mjs';

export const { FIXTURE_SHARD } = process.env;

// deterministic slice of this shard's fixtures; the list must arrive identically sorted in
// every process (the runners sort their directory walks)
export function shardSlice(list) {
  const found = /^(?<index>\d+)\/(?<total>\d+)$/u.exec(FIXTURE_SHARD);
  const index = Number(found?.groups.index);
  const total = Number(found?.groups.total);
  if (!Number.isSafeInteger(total) || index >= total) {
    throw new Error(`invalid FIXTURE_SHARD '${ FIXTURE_SHARD }': expected index/total with 0 <= index < total`);
  }
  return list.filter((_, i) => i % total === index);
}

// Keep results separate from stdout: diagnostics can print arbitrary fixture text.
export function emitShardSummary(payload, failed = false) {
  if (process.send) process.send(payload);
  else {
    console.log(JSON.stringify(payload));
    if (failed) process.exitCode = 1;
  }
}

function zxCliPath() {
  const req = createRequire(import.meta.url);
  const pkg = req('zx/package.json');
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin.zx;
  return path.join(path.dirname(req.resolve('zx/package.json')), bin);
}

// Project fixtures may link packages. Follow a directory link unless it points back into this walk.
async function linkedDirectory(directory, ancestors) {
  try {
    const target = await fs.realpath(directory);
    if (!(await fs.stat(target)).isDirectory()) return false;
    const parents = await Promise.all(ancestors.map(ancestor => fs.realpath(ancestor)));
    return !parents.includes(target);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ELOOP') return false;
    throw error;
  }
}

// Collect sorted fixture directories for both plugin runners and shared invariants;
// shard slices must be identical across processes. Validate source size and plugin
// configuration before either skipping or regeneration can hide an invalid fixture.
export async function visitFixtures(directory, visit, insideFixture = false, ancestors = []) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const isFixture = entries.some(entry => entry.name === 'input.mjs');
  if (isFixture) {
    const source = await fs.readFile(path.join(directory, 'input.mjs'), 'utf8');
    checkFixtureSize(source, directory);
    const options = await loadBabelOptions(directory);
    if (!Array.isArray(options?.plugins) || options.plugins.every(plugin => !Array.isArray(plugin) || plugin[0] !== '@core-js')) {
      throw new Error(`fixture options: ${ directory } must declare plugins: [["@core-js", { ... }]]`);
    }
    await visit(directory, source, options);
  }
  const directories = [];
  ancestors.push(directory);
  for (const entry of entries) {
    const subdirectory = path.join(directory, entry.name);
    if (entry.isDirectory() || (entry.isSymbolicLink() && await linkedDirectory(subdirectory, ancestors))) directories.push(subdirectory);
  }
  let count = Number(isFixture);
  for (const subdirectory of directories.sort()) count += await visitFixtures(subdirectory, visit, insideFixture || isFixture, ancestors);
  ancestors.pop();
  // Fixtures can ship local packages and other test assets alongside their input.
  if (!insideFixture && !isFixture && !directories.length) throw new Error(`fixture tree: ${ directory } holds no input.mjs and no fixture below it`);
  return count;
}

// Shard coordinators retain paths only. A single-pass consumer can use the validated input directly.
export async function collectFixtures(directory, out = []) {
  await visitFixtures(directory, fixture => out.push(fixture));
  return out;
}

// Count source lines, including trivia, before any skip or OVERWRITE path can admit a fixture.
// An exception carries its own ceiling so an indivisible regression cannot grow unchecked.
export function checkFixtureSize(source, directory) {
  const rows = source.split(/\r\n|[\n\r\u{2028}\u{2029}]/u);
  const lines = source ? rows.length - Number(/[\n\r\u{2028}\u{2029}]$/u.test(source)) : 0;
  const [first] = rows;
  const directive = /^\/\/ fixture-size: (?<maxLines>\d+) -- \S.*$/u.exec(first);
  const limit = directive ? Number(directive.groups.maxLines) : 30;
  if (/^\/\/\s*fixture-size\b/u.test(first) && (!directive || !Number.isSafeInteger(limit) || limit <= 30)) {
    throw new Error(`fixture size: ${ directory } has an invalid fixture-size directive`);
  }
  if (lines <= 30) {
    if (directive) throw new Error(`fixture size: ${ directory } no longer needs a fixture-size directive`);
    return;
  }
  if (lines > limit) {
    throw new Error(`fixture size: ${ directory } has ${ lines } lines (limit ${ limit }); split independent claims`);
  }
}

export function defaultShardCount(fixtureCount) {
  const wanted = Number(process.env.FIXTURE_SHARDS) || Math.max(1, Math.floor(os.cpus().length / 2));
  // no point forking more shards than a sensible minimum slice per process - the child pays
  // a full plugin-stack import either way
  return Math.max(1, Math.min(wanted, Math.ceil(fixtureCount / 200)));
}

// fork one child per shard through the zx CLI, merge what they report - counters add up, lists
// concatenate in shard order, anything else is refused by name - replay each child's
// buffered output (only failures and real rewrites are printed by the runners). a child
// that dies without reporting fails the run loudly instead of vanishing from the totals.
// runner parameters travel via `extraEnv`, not CLI args - the zx CLI keeps the script name
// in `argv._`, so positional args would land off-by-one against the zxi-invoked parent
export async function runShards({ script, shards, extraEnv = {}, print = echo }) {
  if (!Number.isSafeInteger(shards) || shards < 1) throw new Error(`expected a positive integer shard count, got ${ shards }`);
  const cli = zxCliPath();
  const runs = Array.from({ length: shards }, (_, index) => new Promise((resolve, reject) => {
    const child = fork(cli, [script], {
      execArgv: [],
      env: { ...process.env, ...extraEnv, FIXTURE_SHARD: `${ index }/${ shards }`, FORCE_COLOR: '1' },
      stdio: ['ignore', 'pipe', 'inherit', 'ipc'],
    });
    let output = '';
    let payload;
    let duplicate = false;
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', data => { output += data; });
    child.on('message', message => {
      if (payload !== undefined) duplicate = true;
      payload = message;
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      const shard = `fixture shard ${ index }/${ shards }`;
      let problem;
      if (payload === undefined) problem = `${ shard } produced no result (code ${ code }, signal ${ signal })`;
      else if (code !== 0) problem = `${ shard } failed after reporting (code ${ code }, signal ${ signal })`;
      else if (duplicate || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
        problem = `${ shard } must report exactly one result object`;
      }
      resolve({ shard, payload, output, problem });
    });
  }));
  const results = await Promise.all(runs);
  for (const { output } of results) {
    if (output.trim()) print(output.trimEnd());
  }
  const totals = Object.create(null);
  for (const { shard, payload, problem } of results) {
    if (problem) throw new Error(problem);
    for (const [key, value] of Object.entries(payload)) {
      const previous = totals[key];
      if (Number.isSafeInteger(value) && value >= 0 && (previous === undefined || typeof previous === 'number')) {
        totals[key] = (previous ?? 0) + value;
      } else if (Array.isArray(value) && (previous === undefined || Array.isArray(previous))) {
        totals[key] = (previous ?? []).concat(value);
      } else throw new Error(`${ shard }: incompatible values for shard key \`${ key }\` - only numbers and arrays of the same kind merge`);
    }
  }
  return { ...totals };
}
