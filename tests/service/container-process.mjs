import { deepStrictEqual, notStrictEqual, ok, rejects, strictEqual } from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { once } from 'node:events';
import { Agent, request } from 'node:http';
import { connect, createServer } from 'node:net';
import { json } from 'node:stream/consumers';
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

let interrupted = false;
function terminate() {
  interrupted = true;
  for (const child of children) child.kill('SIGKILL');
  process.exitCode = 1;
}

process.on('SIGINT', terminate);
process.on('SIGTERM', terminate);

try {
  await writeFile(validPath, '{"modules":["es.array.at","es.object.group-by"]}');
  await checkPassiveImport();
  await checkInvalidManifest();
  await checkBuildLimit();
  await checkSingleManifest();
  await checkDiskFailure();
  await checkVersionedReleases();
  await checkManifestRecovery();
  await checkLinkedEntry();
  await checkLocalhostBindings();
  await checkClosedSockets();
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
  await Promise.all(active.map(child => new Promise(resolve => child.once('close', resolve))));
  try {
    await rm(directory, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ directory }: ${ error.message }`);
  }
  process.off('SIGINT', terminate);
  process.off('SIGTERM', terminate);
}

async function freePort(host) {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen({ port: 0, host }, resolve));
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
  if (interrupted) throw new Error('Container tests interrupted');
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
  const exit = new Promise(resolve => child.once('close', (code, signal) => {
    children.delete(child);
    resolve({ code, signal });
  }));
  return { child, exit, errors: () => errors };
}

function get(port, path, { headers = {}, timeout = 3000, host = '127.0.0.1' } = {}) {
  return new Promise((resolve, reject) => {
    const client = request({ host, port, path, headers, agent: false }, response => {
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

async function statusOrNull(port, path, host) {
  try {
    return await get(port, path, { timeout: 1500, host });
  } catch {
    return null;
  }
}

async function failOnExit(exit, label) {
  const result = await exit;
  throw new Error(`${ label }: container exited ${ JSON.stringify(result) }`);
}

async function until(port, predicate, label, exit, path = '/status', hosts = [undefined]) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    for (const host of hosts) {
      const outcome = await Promise.race([statusOrNull(port, path, host), failOnExit(exit, label)]);
      if (outcome && predicate(outcome)) return { ...outcome, host };
    }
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

// A connection can fail while the test is waiting for a different socket or an IPC message.
function observeTransport() {
  const failure = Promise.withResolvers();
  Promise.allSettled([failure.promise]);

  function watch(stream) {
    stream.on('error', failure.reject);
    return stream;
  }

  function wait(promise, label) {
    return within(Promise.race([failure.promise, promise]), label);
  }

  return { watch, wait };
}

async function stop(instance, wait = within) {
  instance.child.kill('SIGTERM');
  return wait(instance.exit, 'container shutdown');
}

function isReady(response) {
  return response.status === 200 && JSON.parse(response.body).baselineReady;
}

function isFullyWarmed(response) {
  return response.status === 200 && JSON.parse(response.body).fullyWarmed;
}

async function checkPassiveImport() {
  if (interrupted) throw new Error('Container tests interrupted');
  const absent = join(directory, 'missing-entry.js');
  const importer = spawn(process.execPath, ['--input-type=module', '--eval', `process.argv[1] = ${ JSON.stringify(absent) }; await import(${ JSON.stringify(entry.href) });`], {
    stdio: ['ignore', 'ignore', 'pipe'],
    timeout: 5000,
  });
  let importError = '';
  importer.stderr.setEncoding('utf8');
  importer.stderr.on('data', chunk => { importError += chunk; });
  children.add(importer);
  const importExit = new Promise(resolve => importer.once('close', code => {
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
  strictEqual(unavailable.status, 503, 'container-http-1: invalid manifest');
  strictEqual(unavailable.headers['cache-control'], 'no-store', 'container-http-1: do not cache a manifest failure');
  strictEqual((await get(invalidPort, '/status')).status, 200, 'container-process-1 #4');
  deepStrictEqual(await stop(invalid), { code: 0, signal: null }, 'container-process-2 #1');
  ok(invalid.errors().includes('not.a.module'), 'container-process-1 #5');

  const port = await freePort();
  const disconnected = launch(invalidPath, port);
  disconnected.child.stderr.destroy();
  const status = await until(port, response => JSON.parse(response.body).state === 'error', 'closed stderr', disconnected.exit);
  deepStrictEqual(JSON.parse(status.body), JSON.parse(failed.body), 'container-process-1: logging failure preserves the manifest error');
  strictEqual((await get(port, '/polyfills.js')).status, 503, 'container-http-1: return 503 before readiness after stderr closes');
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
      deepStrictEqual(await stop(instance), { code: 0, signal: null }, 'container-process-2: shutdown with a configured build limit');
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

async function checkDiskFailure() {
  const port = await freePort();
  const instance = launch(validPath, port, { ...cache, CORE_JS_CACHE_DIR: validPath });
  await until(port, isFullyWarmed, 'memory fallback', instance.exit);
  strictEqual((await get(port, '/polyfills.js')).status, 200, 'container-cache-1: serve with an unwritable cache');
  deepStrictEqual(await stop(instance), { code: 0, signal: null }, 'container-process-2: shutdown after disk failure');
  ok(instance.errors().includes('service container warning: [core-js]'), 'container-cache-1: forward service warnings');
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
  strictEqual(failedVersion.status, 503, 'container-http-1: a broken release has no baseline');
  strictEqual(failedVersion.headers['cache-control'], 'no-store', 'container-http-1: do not cache the failure');
  const unknown = await get(versionedPort, '/polyfills/release-42.js');
  strictEqual(unknown.status, 404, 'container-releases-4: unknown release');
  strictEqual(unknown.headers['cache-control'], 'no-store', 'container-releases-4: do not cache an unknown release');
  strictEqual((await get(versionedPort, '/polyfills.js')).status, 404, 'container-releases-4: no fixed route in release mode');

  const identity = { 'accept-encoding': 'identity' };
  await until(versionedPort, isFullyWarmed, 'pinned release', versioned.exit, '/status/release-40');
  const pinned = await get(versionedPort, '/polyfills/release-40.js', { headers: identity });
  strictEqual(pinned.status, 200, 'container-releases-3 #9');
  const modern = await get(versionedPort, '/polyfills/release-40.js', { headers: { ...identity, 'user-agent': CHROME } });
  strictEqual(modern.status, 200, 'container-releases-4: the same URL serves a modern browser');
  notStrictEqual(modern.headers.etag, pinned.headers.etag, 'container-releases-4: browser-specific validators');
  for (const [response, expected] of [[pinned, 'function'], [modern, 'undefined']]) {
    const context = createContext();
    runInContext('delete Array.prototype.at;', context);
    runInContext(response.body.toString(), context);
    strictEqual(runInContext('typeof Array.prototype.at', context), expected, 'container-releases-4: select by browser on a versioned URL');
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
    ], expected, 'container-releases-4: serve only the requested release');
  }
  const current = await get(versionedPort, '/polyfills/release-42.js', {
    headers: { ...identity, 'if-none-match': newScript.headers.etag },
  });
  strictEqual(current.status, 304, 'container-releases-4 #4');
  ok((await readdir(releaseCache)).includes('release-42'), 'container-cache-1: isolate the new release cache');

  const seconds = Math.floor(Date.now() / 1000);
  await writeFile(join(releases, `release-41.retired.${ seconds - 3600 }`), '');
  await until(versionedPort, response => response.status === 404, 'expired release', versioned.exit, '/status/release-41');
  const expired = await get(versionedPort, '/polyfills/release-41.js', {
    headers: { ...identity, 'if-none-match': oldScript.headers.etag },
  });
  strictEqual(expired.status, 404, 'container-releases-3 #1');
  strictEqual(expired.headers['cache-control'], 'no-store', 'container-releases-4: do not cache an expired release');
  await until(versionedPort, isFullyWarmed, 'second release warm-up', versioned.exit, '/status/release-42');
  deepStrictEqual(await stop(versioned), { code: 0, signal: null }, 'container-process-2: stop the versioned server');

  const cached = join(releaseCache, 'release-42');
  const before = await cachedFiles(cached);
  ok(before.length > 0, 'container-cache-1: the release has cached bundles');
  ok(versioned.errors().includes('service container releases_unavailable:'), 'container-releases-2: log catalog failure');
  ok(versioned.errors().includes('service container manifest_invalid: [broken]'), 'container-releases-2: identify the invalid release');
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
  deepStrictEqual(await stop(restarted), { code: 0, signal: null }, 'container-process-2: stop the restarted server');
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

async function localhostAddresses() {
  const addresses = new Set((await lookup('localhost', { all: true })).map(record => record.address));
  // DNS may list a disabled family. A refused connection alone cannot establish that.
  for (const address of addresses) {
    try {
      await freePort(address);
    } catch (error) {
      if (error.code !== 'EADDRNOTAVAIL' && error.code !== 'EAFNOSUPPORT') throw error;
      addresses.delete(address);
    }
  }
  ok(addresses.size, 'container-process-1: localhost has a usable address');
  return addresses;
}

async function readStatus({ agent, host, port, watch, detach }) {
  const probe = watch(request({ agent, host, port, path: '/status', setDefaultHeaders: false, headers: { host: 'localhost' } }));
  probe.once('socket', watch);
  probe.end();
  const [response] = await once(probe, 'response');
  const client = response.socket;
  // The agent can hide a reset once the idle socket returns to its pool.
  if (detach) client.emit('agentRemove');
  const closing = /(?:^|,)\s*close\s*(?:,|$)/i.test(response.headers.connection ?? '');
  const end = detach && new Promise(resolve => client.once(closing ? 'close' : 'end', resolve));
  const status = await json(watch(response));
  strictEqual(response.statusCode, 200, 'container-process-2: receive status on the accepted connection');
  return { client, end, status, closing };
}

async function checkLocalhostBindings() {
  const unavailable = launch(validPath, await freePort(), {
    HOST: 'localhost',
    CONTAINER_BIND: 'all unavailable',
    CONTAINER_REPORT_LIMIT: '1',
  }, { script: fixtureEntry, ipc: true });
  const services = [];
  unavailable.child.on('message', options => services.push(options));
  deepStrictEqual(await within(unavailable.exit, 'no listener'), { code: 1, signal: null }, 'container-process-2: fail when no address is available');
  ok(unavailable.errors().includes('EADDRNOTAVAIL'), 'container-process-2: report the unavailable address');
  deepStrictEqual(services, [], 'container-process-1: do not warm up without a listener');

  for (const mode of ['first unavailable', 'last unavailable', 'conflict', 'conflict during shutdown']) {
    const port = await freePort();
    const conflict = mode.startsWith('conflict');
    const instance = launch(validPath, port, { HOST: 'localhost', CONTAINER_BIND: mode }, { script: fixtureEntry, ipc: conflict });
    if (conflict) {
      await within(once(instance.child, 'message'), 'first listener');
      const { watch, wait } = observeTransport();
      const agent = new Agent({ keepAlive: true });
      try {
        const options = { agent, host: '127.0.0.1', port, watch, detach: true };
        const { status, end } = await wait(readStatus(options), 'status during bind');
        await wait(end, 'finish the response after the failed bind');
        strictEqual(status.baselineReady, false, 'container-process-1: no warm-up before all listeners are ready');
        strictEqual((await wait(instance.exit, 'rollback after partial bind')).code, 1, 'container-process-2: exit after the last response');
      } finally {
        agent.destroy();
      }
      ok(instance.errors().includes('EADDRINUSE'), 'container-process-2: preserve the bind error');
    } else {
      await until(port, isReady, mode, instance.exit);
      strictEqual((await stop(instance)).code, 0, 'container-process-2: use the available address once regardless of DNS order');
    }
  }
}

async function checkLinkedEntry() {
  const linkPath = join(directory, 'container-entry.js');
  await symlink(fileURLToPath(entry), linkPath);
  const linkedPort = await freePort();
  const linked = launch(validPath, linkedPort, { HOST: 'localhost' }, { script: pathToFileURL(linkPath) });
  const addresses = await localhostAddresses();
  const linkedStatus = await until(linkedPort, isReady, 'linked entry readiness', linked.exit, '/status', addresses);
  strictEqual(JSON.parse(linkedStatus.body).state, 'ready', 'container-process-2 #13');
  const { watch, wait } = observeTransport();
  const partial = [];
  try {
    for (const address of addresses) {
      const upgrade = connect(linkedPort, address);
      try {
        await within(once(upgrade, 'connect'), 'localhost connection');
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
      const socket = watch(connect(linkedPort, address));
      partial.push(socket);
      socket.write('GET /status HTTP/1.1\r\nHost: localhost\r\n\r\nGET /status HTTP/1.1\r\n');
      await wait(once(socket, 'data'), 'status before incomplete headers');
    }
    deepStrictEqual(await stop(linked, wait), { code: 0, signal: null }, 'container-process-2 #14');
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
  strictEqual(planScript.status, 503, 'container-http-1: failed plan');
  strictEqual(planScript.headers['cache-control'], 'no-store', 'container-http-1: do not cache a plan failure');
  deepStrictEqual(await stop(plan), { code: 0, signal: null }, 'container-process-2 #11');
  ok(plan.errors().includes('fixture plan failure'), 'container-process-1 #16');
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
    const url = versioned ? '/polyfills/v7.js' : '/polyfills.js';
    const headers = { 'accept-encoding': 'identity' };
    const baseline = await get(port, url, { headers });
    strictEqual(baseline.status, 200, 'container-lifecycle-2: serve the baseline to an unknown browser');
    const fallback = await get(port, url, { headers: { ...headers, 'user-agent': CHROME } });
    strictEqual(fallback.status, 200, 'container-lifecycle-2: serve Chrome after its bucket failed');
    deepStrictEqual(fallback.body, baseline.body, 'container-lifecycle-2: send the baseline bytes');
    strictEqual(fallback.headers.etag, baseline.headers.etag, 'serve-3: validate the fallback as the baseline');
    deepStrictEqual(await stop(instance), { code: 0, signal: null }, 'container-process-2: shutdown after a failed bucket');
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
        const client = request({ host: '127.0.0.1', agent: false, port: failurePort, path: '/polyfills.js' }, response => {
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
    deepStrictEqual(await stop(failure), { code: 0, signal: null }, 'container-process-2: shutdown after a failed request');
    strictEqual(failure.errors().split('fixture script failed').length - 1, 1, 'container-http-3 #18');
  }
}

async function checkClosedSockets() {
  const port = await freePort();
  const instance = launch(validPath, port, { CONTAINER_REPORT_CLOSED: '1' }, { script: fixtureEntry, ipc: true });
  await until(port, isReady, 'socket cleanup readiness', instance.exit);
  const closed = once(instance.child, 'message');
  await get(port, '/status');
  await within(closed, 'release the closed connection');
  deepStrictEqual(await stop(instance), { code: 0, signal: null }, 'container-process-2: leave closed connections alone');
  ok(!instance.errors().includes('already closed'), 'container-process-2: discard closed sockets before shutdown');
}

async function checkShutdownWithActiveRequests() {
  const heldPort = await freePort();
  const held = launch(validPath, heldPort, { HOST: 'localhost', CONTAINER_REPORT_SHUTDOWN: '1' }, { script: fixtureEntry, ipc: true });
  const addresses = await localhostAddresses();
  const { host } = await until(heldPort, response => JSON.parse(response.body).baselineReady, 'held handler readiness', held.exit, '/status', addresses);
  const { watch, wait } = observeTransport();
  const idle = [];
  const agent = new Agent({ keepAlive: true });
  let slow;
  const socket = watch(connect({ host, port: heldPort, allowHalfOpen: true }));
  try {
    await once(socket, 'connect');
    let responses = '';
    socket.setEncoding('utf8').on('data', chunk => { responses += chunk; });
    const ended = new Promise(resolve => socket.once('end', resolve));
    const paths = ['/polyfills.js?first', '/polyfills.js?second'];
    for (const path of paths) {
      const accepted = once(held.child, 'message');
      socket.write(`GET ${ path } HTTP/1.1\r\nHost: localhost\r\n\r\n`);
      strictEqual((await wait(accepted, 'accepted request'))[0], 'accepted', 'container-process-2 #2');
    }
    // Leave a response larger than the socket buffers unread until after shutdown starts.
    slow = watch(request({ host, agent: false, port: heldPort, path: '/polyfills.js?large' }));
    slow.once('response', watch);
    slow.end();
    const [large] = await wait(once(slow, 'response'), 'large response headers');
    for (const address of addresses) {
      const options = { agent, host: address, port: heldPort, watch };
      const first = await wait(readStatus(options), `status on ${ address }`);
      ok(!first.closing, `container-process-2: allow a second request on ${ address }`);
      const second = await wait(readStatus({ ...options, detach: true }), `reuse status connection on ${ address }`);
      idle.push({ client: second.client, end: second.end, address });
      ok(second.client === first.client, `container-process-2: reuse the same connection on ${ address }`);
      ok(!second.closing, `container-process-2: keep the status connection open on ${ address }`);
    }
    for (const { client, address } of idle) {
      strictEqual(client.readableEnded, false, `container-process-2: no EOF on ${ address } before SIGINT`);
      strictEqual(client.destroyed, false, `container-process-2: idle connection on ${ address } before SIGINT`);
    }
    const shuttingDown = once(held.child, 'message');
    held.child.kill('SIGINT');
    strictEqual((await wait(shuttingDown, 'shutdown signal'))[0], 'warm-up stopped', 'container-process-2 #12');
    held.child.kill('SIGTERM');
    await wait(Promise.all(idle.map(({ end }) => end)), 'close idle listeners while requests are still active');
    let received = 0;
    large.on('data', chunk => { received += chunk.length; });
    await wait(once(large, 'end'), 'large response body');
    strictEqual(received, 8 * 1024 * 1024, 'container-process-2 #21: finish sending the entire response');
    const firstResponse = once(socket, 'data');
    held.child.send(paths[0]);
    await wait(firstResponse, 'first pipelined response');
    held.child.send(paths[1]);
    await wait(ended, 'last pipelined response');
    strictEqual(responses.match(/HTTP\/1\.1 200 OK/g)?.length, 2, 'container-process-2 #3');
    strictEqual(responses.match(/accepted request completed/g)?.length, 2, 'container-process-2 #9');
    deepStrictEqual(await wait(held.exit, 'held container shutdown'), { code: 0, signal: null }, `container-process-2 #10: ${ held.errors() }`);
  } finally {
    agent.destroy();
    slow?.destroy();
    for (const { client } of idle) client.destroy();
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
  await rejects(get(port, '/status'), { code: 'ECONNRESET' }, 'container-process-2: drop new connections before the listener closes');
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
  const missing = launch(undefined, 3000);
  strictEqual((await within(missing.exit, 'missing manifest')).code, 1, 'container-process-2: reject missing input');
  ok(missing.errors().includes('CORE_JS_MANIFEST_PATH'), 'container-config-2: name the manifest option');
  ok(missing.errors().includes('CORE_JS_RELEASES_DIR'), 'container-config-2: name the releases option');
  const unkeyed = launch(validPath, 3000, { CORE_JS_CACHE_DIR: cacheDir });
  strictEqual((await within(unkeyed.exit, 'missing cache key')).code, 1, 'container-config-3: no built key outside the image');
  ok(unkeyed.errors().includes('CORE_JS_IMAGE_DIGEST'), 'container-config-3: explain how to supply the digest');
  const badConfig = launch(validPath, 3000, { PORT: 'invalid' });
  const outcome = await within(badConfig.exit, 'invalid configuration exit');
  notStrictEqual(outcome.code, 0, 'container-process-2 #5');
  ok(badConfig.errors().includes('PORT'), 'container-process-2 #6');

  ok(badConfig.errors().includes('config_invalid'), 'container-config-2: identify a configuration error');

  const primary = (await lookup('localhost')).address;
  const secondary = (await lookup('localhost', { all: true })).find(({ address }) => address !== primary);
  const occupied = createServer();
  try {
    await once(occupied.listen(0, secondary?.address ?? primary), 'listening');
  } catch (error) {
    if (!secondary || !['EADDRNOTAVAIL', 'EAFNOSUPPORT'].includes(error.code)) throw error;
    await once(occupied.listen(0, primary), 'listening');
  }
  try {
    await checkShutdownDuringListen(occupied.address().port);
    const listener = launch(validPath, occupied.address().port, { HOST: occupied.address().address });
    const result = await within(listener.exit, 'listener failure exit');
    notStrictEqual(result.code, 0, 'container-process-2 #7');
    ok(listener.errors().includes('listener_failed'), 'container-process-2: identify a listen failure');
    ok(listener.errors().includes('EADDRINUSE'), 'container-process-2 #8');
    if (occupied.address().address === primary) return;
    const local = launch(validPath, occupied.address().port, { HOST: 'localhost' });
    strictEqual((await within(local.exit, 'occupied loopback address')).code, 1, 'container-process-2: reject partial binds');
    ok(local.errors().includes('EADDRINUSE'), 'container-process-2: report the occupied address');
  } finally {
    await new Promise((resolve, reject) => occupied.close(error => error ? reject(error) : resolve()));
  }
}
