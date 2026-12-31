import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { once } from 'node:events';
import { request } from 'node:http';
import { connect, createServer } from 'node:net';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import { CHROME } from './user-agent-fixtures.mjs';

const { writeFile, mkdir, mkdtemp, readdir, rename, rm, symlink, utimes, stat } = fs.promises;
const { join } = path;
const { tmpdir } = os;

const entry = new URL('../../packages/core-js-service-container/index.js', import.meta.url);
const fixtureEntry = new URL('./container-process-fixture.mjs', import.meta.url);
const directory = await mkdtemp(path.resolve(tmpdir(), 'core-js-container-process-'));
const children = new Set();
const validPath = join(directory, 'valid.json');
const cacheDir = join(directory, 'cache');
const digest = 'a'.repeat(64);
const cache = { CORE_JS_CACHE_DIR: cacheDir, CORE_JS_IMAGE_DIGEST: `sha256:${ digest }` };

try {
  await writeFile(validPath, '{"modules":["es.array.at","es.object.group-by"]}');
  await checkPassiveImport();
  await checkInvalidManifest();
  await checkBuildLimit();
  await checkSingleManifest();
  await checkVersionedReleases();
  await checkManifestRecovery();
  await checkLinkedEntry();
  await checkPlanFailure();
  await checkBucketFailure();
  await checkRequestFailures();
  await checkShutdownWithActiveRequests();
  await checkShutdownDuringPlan();
  await checkShutdownBeforeClose();
  await checkShutdownDuringListen();
  await checkListenerErrors();
} finally {
  const active = [...children];
  for (const child of active) child.kill('SIGKILL');
  await Promise.all(active.map(child => new Promise(resolve => child.once('exit', resolve))));
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
}

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function publishRelease(releases, release, modules, mtime) {
  const staged = join(releases, `${ release }.tmp`);
  await writeFile(staged, JSON.stringify({ modules }));
  if (mtime !== undefined) await utimes(staged, mtime, mtime);
  await rename(staged, join(releases, `${ release }.json`));
}

function launch(manifestPath, port, extra = {}, { script = entry, ipc = false, preload } = {}) {
  const child = spawn(process.execPath, [...preload ? ['--import', preload.href] : [], fileURLToPath(script)], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      CORE_JS_MANIFEST_PATH: manifestPath,
      // Keep the test processes out of any cache configured by the invoking shell.
      CORE_JS_CACHE_DIR: undefined,
      CORE_JS_MAX_PARALLEL_BUILDS: undefined,
      CORE_JS_IMAGE_DIGEST: undefined,
      CORE_JS_RELEASES_DIR: undefined,
      CORE_JS_RELEASE_RETENTION_SECONDS: undefined,
      ...extra,
    },
    stdio: ['ignore', 'ignore', 'pipe', ...ipc ? ['ipc'] : []],
    timeout: 60_000,
  });
  children.add(child);
  let errors = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { errors += chunk; });
  const exit = new Promise(resolve => child.once('exit', (code, signal) => {
    children.delete(child);
    resolve({ code, signal });
  }));
  return { child, exit, errors: () => errors };
}

function get(port, path, { headers = {}, timeout = 3000, agent } = {}) {
  return new Promise((resolve, reject) => {
    const client = request({ host: '127.0.0.1', port, path, headers, agent }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on('error', reject);
    });
    client.on('error', reject);
    client.setTimeout(timeout, () => client.destroy(new Error(`request timed out: ${ path }`)));
    client.end();
  });
}

async function statusOrNull(port, path) {
  try {
    return await get(port, path, { timeout: 1500 });
  } catch {
    return null;
  }
}

async function failOnExit(exit, label) {
  const result = await exit;
  throw new Error(`${ label }: container exited ${ JSON.stringify(result) }`);
}

async function until(port, predicate, label, exit, path = '/status') {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const outcome = await Promise.race([statusOrNull(port, path), failOnExit(exit, label)]);
    if (outcome && predicate(outcome)) return outcome;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`${ label }: timed out`);
}

async function within(promise, label, duration = 5000) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error(`${ label } timed out`)), duration);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

async function stop(instance) {
  instance.child.kill('SIGTERM');
  return within(instance.exit, 'container shutdown');
}

function isReady(response) {
  return response.status === 200 && JSON.parse(response.body).baselineReady;
}

function isFullyWarmed(response) {
  return response.status === 200 && JSON.parse(response.body).fullyWarmed;
}

async function checkPassiveImport() {
  const absent = join(directory, 'missing-entry.js');
  const importer = spawn(process.execPath, ['--input-type=module', '--eval', `process.argv[1] = ${ JSON.stringify(absent) }; await import(${ JSON.stringify(entry.href) });`], {
    stdio: ['ignore', 'ignore', 'pipe'],
    timeout: 5000,
  });
  let importError = '';
  importer.stderr.setEncoding('utf8');
  importer.stderr.on('data', chunk => { importError += chunk; });
  children.add(importer);
  const importExit = new Promise(resolve => importer.once('exit', code => {
    children.delete(importer);
    resolve(code);
  }));
  strictEqual(await within(importExit, 'passive entry import'), 0, `container-process-2 #15: ${ importError }`);
}

async function cachedFiles(root) {
  const files = (await readdir(root, { recursive: true })).filter(file => file.endsWith('.js')).sort();
  return Promise.all(files.map(async file => {
    const { ino, mtimeNs } = await stat(join(root, file), { bigint: true });
    return [file, ino, mtimeNs];
  }));
}

async function checkInvalidManifest() {
  const invalidPath = join(directory, 'invalid.json');
  await writeFile(invalidPath, '{"modules":["not.a.module"]}');
  const invalidPort = await freePort();
  const invalid = launch(invalidPath, invalidPort);
  const failed = await until(invalidPort, response => response.status === 200 &&
    JSON.parse(response.body).state === 'error', 'invalid manifest', invalid.exit);
  deepStrictEqual(JSON.parse(failed.body), { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: 'manifest_invalid' }, 'container-process-1 #1');
  const unavailable = await get(invalidPort, '/polyfills.js');
  strictEqual(unavailable.status, 503, 'container-process-1 #2');
  strictEqual(unavailable.headers['cache-control'], 'no-store', 'container-process-1 #3');
  strictEqual((await get(invalidPort, '/status')).status, 200, 'container-process-1 #4');
  ok(invalid.errors().includes('not.a.module'), 'container-process-1 #5');
  deepStrictEqual(await stop(invalid), { code: 0, signal: null }, 'container-process-2 #1');

  const port = await freePort();
  const disconnected = launch(invalidPath, port);
  disconnected.child.stderr.destroy();
  const status = await until(port, response => JSON.parse(response.body).state === 'error', 'closed stderr', disconnected.exit);
  deepStrictEqual(JSON.parse(status.body), JSON.parse(failed.body), 'container-process-1: logging failure preserves the manifest error');
  strictEqual((await get(port, '/polyfills.js')).status, 503, 'container-process-1: still serving after stderr closes');
  deepStrictEqual(await stop(disconnected), { code: 0, signal: null }, 'container-process-2: shutdown after stderr closes');
}

async function checkBuildLimit() {
  const folder = join(directory, 'limited');
  await mkdir(folder);
  await publishRelease(folder, 'app', []);
  for (const versioned of [false, true]) {
    for (const limit of [undefined, 2]) {
      const instance = launch(versioned ? undefined : validPath, await freePort(), {
        CORE_JS_RELEASES_DIR: versioned ? folder : undefined,
        CORE_JS_MAX_PARALLEL_BUILDS: limit?.toString(),
        CONTAINER_REPORT_LIMIT: '1',
      }, { script: fixtureEntry, ipc: true });
      const [options] = await within(once(instance.child, 'message'), 'service configuration');
      strictEqual(options.maxParallelBuilds, limit, `warm-3: pass the build limit to the ${ versioned ? 'release' : 'single' } service`);
      await stop(instance);
    }
  }
}

async function checkSingleManifest() {
  const validPort = await freePort();
  const valid = launch(validPath, validPort, { ...cache, BROWSERSLIST: 'chrome 140' });
  const ready = await until(validPort, isReady, 'baseline readiness', valid.exit);
  strictEqual(JSON.parse(ready.body).state, 'ready', 'container-process-1 #6');
  const script = await get(validPort, '/polyfills.js', { headers: { 'accept-encoding': 'identity' } });
  strictEqual(script.status, 200, 'container-process-1 #7');
  strictEqual(script.headers['cache-control'], 'private, no-cache, no-transform', 'container-process-1 #8');
  const context = createContext();
  runInContext('delete Object.groupBy;', context);
  runInContext(script.body.toString(), context);
  strictEqual(runInContext('typeof Object.groupBy', context), 'function', 'container-process-1 #9: ignore the browsers of the project');
  const cached = await get(validPort, '/polyfills.js', { headers: { 'accept-encoding': 'identity', 'if-none-match': script.headers.etag } });
  strictEqual(cached.status, 304, 'container-process-1 #10');
  notStrictEqual(script.headers.etag, undefined, 'container-process-1 #11');
  const warmed = await until(validPort, isFullyWarmed, 'full warm-up', valid.exit);
  strictEqual(JSON.parse(warmed.body).state, 'ready', 'container-process-1 #12');
  ok((await readdir(join(cacheDir, digest))).length > 0, 'container-cache-1 #8');

  deepStrictEqual(await stop(valid), { code: 0, signal: null }, 'container-process-2 #4');
}

async function checkVersionedReleases() {
  const releases = join(directory, 'releases');
  const deployment = join(directory, 'deployment');
  await mkdir(join(deployment, 'current'), { recursive: true });
  await symlink(join(deployment, 'current'), join(directory, 'linked'));
  const releaseCache = join(deployment, 'cache', digest, 'releases');
  const versions = {
    BROWSERSLIST: 'chrome 140',
    CORE_JS_RELEASES_DIR: releases,
    CORE_JS_RELEASE_RETENTION_SECONDS: '3600',
    CORE_JS_MAX_PARALLEL_BUILDS: '1',
    ...cache,
    CORE_JS_CACHE_DIR: `${ directory }/linked/../cache`,
  };
  const versionedPort = await freePort();
  const versioned = launch(undefined, versionedPort, versions, {
    ipc: true,
    preload: new URL('./container-plan-gate.mjs', import.meta.url),
  });
  const initialized = await until(versionedPort, response => JSON.parse(response.body).state === 'error', 'missing releases directory', versioned.exit);
  deepStrictEqual(JSON.parse(initialized.body), { state: 'error', errorCode: 'releases_unavailable' }, 'container-releases-2 #1');
  await mkdir(releases);
  const olderThanRetention = Math.floor(Date.now() / 1000) - 7200;
  await publishRelease(releases, 'release-40', ['es.array.at'], olderThanRetention);
  await publishRelease(releases, 'release-41', ['es.object.group-by']);
  await publishRelease(releases, 'broken', ['unknown.module']);
  await until(versionedPort, isFullyWarmed, 'first release warm-up', versioned.exit, '/status/release-41');
  const broken = await until(versionedPort, response => response.status === 200 &&
    JSON.parse(response.body).state === 'error', 'invalid release', versioned.exit, '/status/broken');
  strictEqual(JSON.parse(broken.body).errorCode, 'manifest_invalid', 'container-releases-2 #2');
  const failedVersion = await get(versionedPort, '/polyfills/broken.js');
  strictEqual(failedVersion.status, 503, 'container-releases-2 #3');
  strictEqual(failedVersion.headers['cache-control'], 'no-store', 'container-releases-2 #4');
  const unknown = await get(versionedPort, '/polyfills/release-42.js');
  strictEqual(unknown.status, 404, 'container-releases-2 #5');
  strictEqual(unknown.headers['cache-control'], 'no-store', 'container-releases-2 #6');
  strictEqual((await get(versionedPort, '/polyfills.js')).status, 404, 'container-releases-1 #7');

  const identity = { 'accept-encoding': 'identity' };
  await until(versionedPort, isFullyWarmed, 'pinned release', versioned.exit, '/status/release-40');
  const pinned = await get(versionedPort, '/polyfills/release-40.js', { headers: identity });
  strictEqual(pinned.status, 200, 'container-releases-3 #9');
  const modern = await get(versionedPort, '/polyfills/release-40.js', { headers: { ...identity, 'user-agent': CHROME } });
  strictEqual(modern.status, 200, 'container-releases-3: the same URL serves a modern browser');
  notStrictEqual(modern.headers.etag, pinned.headers.etag, 'container-releases-3: browser-specific validators');
  for (const [response, expected] of [[pinned, 'function'], [modern, 'undefined']]) {
    const context = createContext();
    runInContext('delete Array.prototype.at;', context);
    runInContext(response.body.toString(), context);
    strictEqual(runInContext('typeof Array.prototype.at', context), expected, 'container-releases-3: select by browser on a versioned URL');
  }
  const oldScript = await get(versionedPort, '/polyfills/release-41.js', { headers: identity });
  const planning = new Promise(resolve => versioned.child.once('message', resolve));
  await publishRelease(releases, 'release-42', ['es.array.to-reversed']);
  strictEqual(await within(Promise.race([planning, failOnExit(versioned.exit, 'release-42 planning')]), 'release-42 worker plan', 10000), 'planning', 'container-plan-worker-1 #5');
  const serving = await get(versionedPort, '/polyfills/release-41.js', { headers: identity });
  strictEqual(serving.status, 200, 'container-plan-worker-1 #6: previous release serves during planning');
  deepStrictEqual(serving.body, oldScript.body, 'container-plan-worker-1 #7');
  const revalidated = await get(versionedPort, '/polyfills/release-41.js', {
    headers: { ...identity, 'if-none-match': oldScript.headers.etag },
  });
  strictEqual(revalidated.status, 304, 'container-plan-worker-1 #8: previous validator works during planning');
  versioned.child.send('resume');
  await until(versionedPort, isReady, 'second release', versioned.exit, '/status/release-42');
  const newScript = await get(versionedPort, '/polyfills/release-42.js', {
    headers: { ...identity, 'if-none-match': oldScript.headers.etag },
  });
  for (const [response, expected] of [[oldScript, ['function', 'undefined']], [newScript, ['undefined', 'function']]]) {
    strictEqual(response.status, 200, 'container-releases-4 #1');
    strictEqual(response.headers['cache-control'], 'private, no-cache, no-transform', 'container-releases-4 #2');
    deepStrictEqual(response.headers.vary.toLowerCase().split(/, */).sort(), ['accept-encoding', 'user-agent'], 'container-releases-4 #3');
    const context = createContext();
    runInContext('delete Object.groupBy; delete Array.prototype.toReversed;', context);
    runInContext(response.body.toString(), context);
    deepStrictEqual([
      runInContext('typeof Object.groupBy', context),
      runInContext('typeof Array.prototype.toReversed', context),
    ], expected, 'container-releases-2 #7');
  }
  const current = await get(versionedPort, '/polyfills/release-42.js', {
    headers: { ...identity, 'if-none-match': newScript.headers.etag },
  });
  strictEqual(current.status, 304, 'container-releases-4 #4');
  ok((await readdir(releaseCache)).includes('release-42'), 'container-releases-4 #5');

  const seconds = Math.floor(Date.now() / 1000);
  await writeFile(join(releases, `release-41.retired.${ seconds - 3600 }`), '');
  await until(versionedPort, response => response.status === 404, 'expired release', versioned.exit, '/status/release-41');
  const expired = await get(versionedPort, '/polyfills/release-41.js', {
    headers: { ...identity, 'if-none-match': oldScript.headers.etag },
  });
  strictEqual(expired.status, 404, 'container-releases-3 #1');
  strictEqual(expired.headers['cache-control'], 'no-store', 'container-releases-3 #2');
  await until(versionedPort, isFullyWarmed, 'second release warm-up', versioned.exit, '/status/release-42');
  deepStrictEqual(await stop(versioned), { code: 0, signal: null }, 'container-releases-3 #3');

  const cached = join(releaseCache, 'release-42');
  const before = await cachedFiles(cached);
  ok(before.length > 0, 'container-cache-1: the release has cached bundles');
  const restartPort = await freePort();
  const restarted = launch(undefined, restartPort, versions);
  await until(restartPort, isReady, 'second release after restart', restarted.exit, '/status/release-42');
  const restartedScript = await get(restartPort, '/polyfills/release-42.js', { headers: identity });
  strictEqual(restartedScript.headers.etag, newScript.headers.etag, 'container-releases-4 #6');
  deepStrictEqual(restartedScript.body, newScript.body, 'container-releases-4 #7');
  await until(restartPort, isFullyWarmed, 'second release warm-up after restart', restarted.exit, '/status/release-42');
  deepStrictEqual(await cachedFiles(cached), before, 'container-cache-1: a restart reuses the release bundles');
  strictEqual((await get(restartPort, '/polyfills/release-41.js')).status, 404, 'container-releases-3 #4');
  await until(restartPort, isReady, 'pinned release after restart', restarted.exit, '/status/release-40');
  const restartedPinned = await get(restartPort, '/polyfills/release-40.js', { headers: identity });
  strictEqual(restartedPinned.status, 200, 'container-releases-3 #10');
  deepStrictEqual(restartedPinned.body, pinned.body, 'container-releases-3 #11');
  deepStrictEqual(await stop(restarted), { code: 0, signal: null }, 'container-releases-3 #5');
}

async function checkManifestRecovery() {
  const recoveryDirectory = join(directory, 'recovery');
  await mkdir(recoveryDirectory);
  const recoveryLink = join(recoveryDirectory, 'retry.json');
  const recoveryTarget = join(recoveryDirectory, 'retry.target');
  await writeFile(recoveryTarget, '{"modules":["es.array.at"]}');
  await symlink('retry.target', recoveryLink);
  for (const versionedMode of [true, false]) {
    const recoveryPort = await freePort();
    const recovery = launch(versionedMode ? undefined : recoveryLink, recoveryPort, {
      CORE_JS_RELEASES_DIR: versionedMode ? recoveryDirectory : undefined,
      CONTAINER_DISAPPEARING_MANIFEST: recoveryLink,
    }, { script: fixtureEntry });
    const statusPath = versionedMode ? '/status/retry' : '/status';
    const fault = await until(recoveryPort, response => response.status === 200 && JSON.parse(response.body).state === 'error', 'manifest read failure', recovery.exit, statusPath);
    strictEqual(
      JSON.parse(fault.body).errorCode,
      versionedMode ? 'manifest_unavailable' : 'manifest_invalid',
      'container-releases-2 #29: filesystem read error in the selected mode',
    );
    await rename(`${ recoveryTarget }.hidden`, recoveryTarget);
    if (versionedMode) {
      const recovered = await until(recoveryPort, isReady, 'manifest read recovery', recovery.exit, statusPath);
      strictEqual(JSON.parse(recovered.body).errorCode, undefined, 'container-releases-2 #30: the versioned container prepares the same release after recovery');
    }
    deepStrictEqual(await stop(recovery), { code: 0, signal: null }, 'container-process-2 #16');
  }
}

async function checkLinkedEntry() {
  const linkPath = join(directory, 'container-entry.js');
  await symlink(fileURLToPath(entry), linkPath);
  const linkedPort = await freePort();
  const linked = launch(validPath, linkedPort, { HOST: 'localhost' }, { script: pathToFileURL(linkPath) });
  const linkedStatus = await until(linkedPort, isReady, 'linked entry readiness', linked.exit);
  strictEqual(JSON.parse(linkedStatus.body).state, 'ready', 'container-process-2 #13');
  const addresses = new Set(['127.0.0.1']);
  for (const { address } of await lookup('localhost', { all: true })) addresses.add(address);
  const partial = [];
  try {
    for (const address of addresses) {
      const upgrade = connect(linkedPort, address);
      try {
        try {
          await within(once(upgrade, 'connect'), 'localhost connection');
        } catch (error) {
          // Fastify can skip a secondary address when the host has IPv6 disabled.
          if (address !== '127.0.0.1' && ['EADDRNOTAVAIL', 'EAFNOSUPPORT', 'ECONNREFUSED'].includes(error.code)) continue;
          throw error;
        }
        upgrade.write('GET /status HTTP/1.1\r\nHost: localhost\r\nConnection: Upgrade\r\nUpgrade: h2c\r\n\r\n');
        let status = '';
        upgrade.setEncoding('utf8');
        while (!status.includes('\r\n')) {
          const [chunk] = await within(once(upgrade, 'data'), 'localhost upgrade response');
          status += chunk;
        }
        ok(status.startsWith('HTTP/1.1 200'), `container-process-2: ignore unsupported upgrades on ${ address }`);
      } finally {
        upgrade.destroy();
      }
      const socket = connect(linkedPort, address);
      partial.push(socket);
      socket.write('GET /status HTTP/1.1\r\nHost: localhost\r\n\r\nGET /status HTTP/1.1\r\n');
      await within(once(socket, 'data'), 'status before incomplete headers');
    }
    deepStrictEqual(await stop(linked), { code: 0, signal: null }, 'container-process-2 #14');
  } finally {
    for (const socket of partial) socket.destroy();
  }
}

async function checkPlanFailure() {
  const planPort = await freePort();
  const plan = launch(validPath, planPort, { CONTAINER_PLAN_FAILURE: '1' }, { script: fixtureEntry, ipc: true });
  const messages = [];
  plan.child.on('message', message => messages.push(message));
  const [message] = await within(once(plan.child, 'message'), 'manifest read');
  strictEqual(message, 'manifest read', 'container-process-1: read the manifest before planning');
  const planStatus = await until(planPort, response => JSON.parse(response.body).state === 'error', 'plan failure', plan.exit);
  deepStrictEqual(JSON.parse(planStatus.body), { state: 'error', baselineReady: false, fullyWarmed: false, errorCode: 'plan_failed' }, 'container-process-1 #13');
  const planScript = await get(planPort, '/polyfills.js');
  strictEqual(planScript.status, 503, 'container-process-1 #14');
  strictEqual(planScript.headers['cache-control'], 'no-store', 'container-process-1 #15');
  ok(plan.errors().includes('fixture plan failure'), 'container-process-1 #16');
  deepStrictEqual(await stop(plan), { code: 0, signal: null }, 'container-process-2 #11');
  deepStrictEqual(messages, ['manifest read'], 'container-process-1: read the single manifest once through shutdown');
}

async function checkBucketFailure() {
  const releases = join(directory, 'bucket-failure');
  await mkdir(releases);
  await publishRelease(releases, 'v7', ['es.array.at']);
  for (const versioned of [false, true]) {
    const port = await freePort();
    const instance = launch(versioned ? undefined : join(releases, 'v7.json'), port, {
      CORE_JS_RELEASES_DIR: versioned ? releases : undefined,
      CONTAINER_BUCKET_FAILURE: '1',
    }, { script: fixtureEntry });
    const status = await until(
      port,
      response => response.status === 200 && JSON.parse(response.body).state === 'error',
      'failed bucket',
      instance.exit,
      versioned ? '/status/v7' : '/status',
    );
    deepStrictEqual(JSON.parse(status.body), {
      state: 'error',
      baselineReady: true,
      fullyWarmed: false,
      errorCode: 'bundle_build_failed',
    }, 'container-lifecycle-3: keep a failed bucket out of the ready state');
    const script = await get(port, versioned ? '/polyfills/v7.js' : '/polyfills.js');
    strictEqual(script.status, 200, 'container-lifecycle-2: fall back to the baseline');
    const drained = once(instance.child.stderr, 'end');
    await stop(instance);
    await drained;
    const incidents = instance.errors().split('\n').filter(line => line.includes('fixture compression failed') || line.includes('bundle_build_failed'));
    strictEqual(incidents.length, 1, 'container-lifecycle-4: one log entry per failed build');
    ok(incidents[0].includes('bundle_build_failed'), 'container-lifecycle-4: identify the incident');
    ok(incidents[0].includes('fixture compression failed'), 'container-lifecycle-4: include the cause');
    ok(/\b[\da-f]{16}\b/.test(incidents[0]), 'container-lifecycle-4: include the bundle ID');
    if (versioned) ok(incidents[0].includes('[v7]'), 'container-lifecycle-4: identify the release');
  }
}

async function checkRequestFailures() {
  for (const phase of ['before_headers', 'after_headers']) {
    const failurePort = await freePort();
    const failure = launch(validPath, failurePort, { CONTAINER_REQUEST_FAILURE: phase }, { script: fixtureEntry });
    await until(failurePort, response => JSON.parse(response.body).baselineReady, `${ phase } request failure readiness`, failure.exit);
    if (phase === 'before_headers') {
      const response = await get(failurePort, '/polyfills.js');
      strictEqual(response.status, 500, 'container-http-3 #14');
      strictEqual(response.headers['cache-control'], 'no-store', 'container-http-3 #15');
    } else {
      await new Promise((resolve, reject) => {
        const client = request({ host: '127.0.0.1', port: failurePort, path: '/polyfills.js' }, response => {
          response.on('aborted', resolve);
          response.on('error', error => error.code === 'ECONNRESET' ? resolve() : reject(error));
          response.on('end', () => reject(new Error('partial response completed')));
          response.resume();
        });
        client.on('error', error => error.code === 'ECONNRESET' ? resolve() : reject(error));
        client.setTimeout(3000, () => client.destroy(new Error('response did not finish')));
        client.end();
      });
    }
    strictEqual((await get(failurePort, '/status')).status, 200, 'container-http-3 #16');
    deepStrictEqual(await stop(failure), { code: 0, signal: null }, 'container-http-3 #17');
    strictEqual(failure.errors().split('fixture script failed').length - 1, 1, 'container-http-3 #18');
  }
}

async function checkShutdownWithActiveRequests() {
  const heldPort = await freePort();
  const held = launch(validPath, heldPort, { CONTAINER_REPORT_SHUTDOWN: '1' }, { script: fixtureEntry, ipc: true });
  await until(heldPort, response => JSON.parse(response.body).baselineReady, 'held handler readiness', held.exit);
  const socket = connect({ host: '127.0.0.1', port: heldPort, allowHalfOpen: true });
  try {
    await once(socket, 'connect');
    let responses = '';
    socket.setEncoding('utf8').on('data', chunk => { responses += chunk; });
    const ended = once(socket, 'end');
    const paths = ['/polyfills.js?first', '/polyfills.js?second'];
    for (const path of paths) {
      const accepted = once(held.child, 'message');
      socket.write(`GET ${ path } HTTP/1.1\r\nHost: localhost\r\n\r\n`);
      strictEqual((await within(accepted, 'accepted request'))[0], 'accepted', 'container-process-2 #2');
    }
    // Leave a response larger than the socket buffers unread until after shutdown starts.
    const slow = request({ host: '127.0.0.1', port: heldPort, path: '/polyfills.js?large' });
    slow.end();
    const [large] = await within(once(slow, 'response'), 'large response headers');
    const shuttingDown = once(held.child, 'message');
    held.child.kill('SIGINT');
    strictEqual((await within(shuttingDown, 'shutdown signal'))[0], 'warm-up stopped', 'container-process-2 #12');
    let received = 0;
    large.on('data', chunk => { received += chunk.length; });
    await within(once(large, 'end'), 'large response body');
    strictEqual(received, 8 * 1024 * 1024, 'container-process-2 #21: finish sending the entire response');
    const firstResponse = once(socket, 'data');
    held.child.send(paths[0]);
    await within(firstResponse, 'first pipelined response');
    held.child.send(paths[1]);
    await within(ended, 'last pipelined response');
    strictEqual(responses.match(/HTTP\/1\.1 200 OK/g)?.length, 2, 'container-process-2 #3');
    strictEqual(responses.match(/accepted request completed/g)?.length, 2, 'container-process-2 #9');
    deepStrictEqual(await within(held.exit, 'held container shutdown'), { code: 0, signal: null }, `container-process-2 #10: ${ held.errors() }`);
  } finally {
    socket.destroy();
  }
}

async function checkShutdownDuringPlan() {
  const releases = join(directory, 'stop-plan');
  await mkdir(releases);
  await publishRelease(releases, 'release-42', ['es.array.to-reversed']);
  const planning = launch(undefined, await freePort(), { CORE_JS_RELEASES_DIR: releases }, {
    ipc: true,
    preload: new URL('./container-plan-gate.mjs', import.meta.url),
  });
  strictEqual((await within(once(planning.child, 'message'), 'worker plan', 10000))[0], 'planning', 'container-plan-worker-2: plan in progress');
  deepStrictEqual(await stop(planning), { code: 0, signal: null }, 'container-plan-worker-2: shutdown settles the pending plan');
  ok(!planning.errors().includes('plan_failed'), 'container-lifecycle-4: shutdown does not report a failed plan');
}

async function checkShutdownBeforeClose() {
  const releases = join(directory, 'stop-scan');
  await mkdir(releases);
  const port = await freePort();
  const instance = launch(undefined, port, { CORE_JS_RELEASES_DIR: releases, CONTAINER_HOLD_CLOSE: '1' }, { script: fixtureEntry, ipc: true });
  const messages = [];
  instance.child.on('message', message => messages.push(message));
  await until(port, response => JSON.parse(response.body).state === 'ready', 'initial scan', instance.exit);
  const closing = new Promise(resolve => instance.child.on('message', message => {
    if (message === 'closing') resolve();
  }));
  instance.child.kill('SIGINT');
  await within(closing, 'hold the listener open after shutdown');
  ok(messages.includes('scan'), 'container-process-2: the catalog was scanned');
  await rejects(get(port, '/status', { agent: false }), { code: 'ECONNRESET' }, 'container-process-2: drop new connections before the listener closes');
  // Keep the listener open past the next one-second catalog poll.
  await new Promise(resolve => setTimeout(resolve, 1250));
  strictEqual(messages.at(-1), 'closing', 'container-process-2: no further scans during shutdown');
  instance.child.send('close');
  deepStrictEqual(await within(instance.exit, 'close after shutdown'), { code: 0, signal: null }, 'container-process-2: stop the listener');
}

async function checkShutdownDuringListen(occupiedPort) {
  const starting = launch(validPath, occupiedPort ?? await freePort(), {
    HOST: 'localhost',
    CONTAINER_HOLD_LOOKUP: '1',
    CONTAINER_PLAN_FAILURE: '1',
  }, { script: fixtureEntry, ipc: true });
  strictEqual((await within(once(starting.child, 'message'), 'DNS lookup'))[0], 'lookup', 'container-process-2 #17');
  const signalled = once(starting.child, 'message');
  starting.child.kill('SIGINT');
  strictEqual((await within(signalled, 'startup signal'))[0], 'shutdown received', 'container-process-2 #18');
  const messages = [];
  starting.child.on('message', message => messages.push(message));
  starting.child.send('resume lookup');
  if (occupiedPort) {
    deepStrictEqual(await within(starting.exit, 'listen failure during shutdown'), { code: 1, signal: null }, 'container-process-2: startup failed');
    deepStrictEqual(messages, ['EADDRINUSE'], 'container-process-2: report only the original listen error');
    return;
  }
  deepStrictEqual(await within(starting.exit, 'shutdown during listen'), { code: 0, signal: null }, `container-process-2 #19: ${ starting.errors() }`);
  deepStrictEqual(messages, [], 'container-process-2: shutdown skips reading the manifest');
  ok(!starting.errors().includes('plan_failed'), 'container-process-2 #20: shutdown skips manifest preparation');
}

async function checkListenerErrors() {
  const badConfig = launch(validPath, await freePort(), { PORT: 'invalid' });
  const outcome = await within(badConfig.exit, 'invalid configuration exit');
  notStrictEqual(outcome.code, 0, 'container-process-2 #5');
  ok(badConfig.errors().includes('PORT'), 'container-process-2 #6');

  const occupied = createServer();
  await new Promise((resolve, reject) => occupied.once('error', reject).listen(0, '127.0.0.1', resolve));
  try {
    await checkShutdownDuringListen(occupied.address().port);
    const listener = launch(validPath, occupied.address().port);
    const result = await within(listener.exit, 'listener failure exit');
    notStrictEqual(result.code, 0, 'container-process-2 #7');
    ok(listener.errors().includes('EADDRINUSE'), 'container-process-2 #8');
  } finally {
    await new Promise((resolve, reject) => occupied.close(error => error ? reject(error) : resolve()));
  }
}
