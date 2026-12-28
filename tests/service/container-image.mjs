import { deepStrictEqual, match, notStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { runInNewContext } from 'node:vm';

const { chmod, copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } = fs.promises;
const { dirname, join } = path;
const { tmpdir } = os;

if (process.env.RUN_SERVICE_DOCKER_TEST === '1') {
  const directory = await mkdtemp(path.resolve(tmpdir(), 'core-js-container-image-'));
  const dockerfilePath = 'packages/core-js-service-container/Dockerfile';
  const testDockerfile = join(directory, dockerfilePath);
  const image = `core-js-service-smoke-${ randomUUID() }`;
  const contextImage = `${ image }-context`;
  const changedImage = `${ image }-changed`;
  const volume = `${ image }-cache`;
  const cacheRoot = '/var/cache/core-js';
  const manifestPath = join(directory, 'manifest.json');
  // The image runs as node, which may have a different UID from the test runner.
  async function writeManifest(file, contents) {
    await writeFile(file, contents);
    await chmod(file, 0o644);
  }

  let container;
  try {
    const readme = await readFile('packages/core-js-service-container/README.md', 'utf8');
    const [, example] = readme.split('```json\n', 2);
    ok(example, 'container README must show a manifest');
    const [manifest] = example.split('\n```', 1);
    await writeManifest(manifestPath, manifest);
    await $`docker build -f ${ dockerfilePath } -t ${ image } .`;
    // Keep the Dockerfile and its ignore file at the same paths relative to the build context.
    await mkdir(dirname(testDockerfile), { recursive: true });
    await copyFile(`${ dockerfilePath }.dockerignore`, `${ testDockerfile }.dockerignore`);
    await writeFile(join(directory, 'app-modules.json'), manifest);
    await writeFile(testDockerfile, `FROM ${ image }
COPY . /context/
RUN test -f /context/manifest.json && test ! -e /context/app-modules.json
`);
    await $`docker build -f ${ testDockerfile } -t ${ contextImage } ${ directory }`;
    const generated = await $`docker run --rm --entrypoint node ${ image } -e ${ `
      const fs = require('node:fs');
      const path = require('node:path');
      const root = '/app';
      if (process.getuid() !== 1000 || process.getgid() !== 1000) throw Error('Expected UID and GID 1000');
      if (fs.existsSync('/manifest.json')) throw Error('Application manifest baked into image');
      for (const name of ['tests', 'scripts', 'website', 'docs', 'app-modules.json', 'package-lock.json',
        'packages/core-js-babel-plugin', 'packages/core-js-unplugin', 'node_modules/zx',
        'node_modules/eslint', 'node_modules/@babel/core',
        'packages/core-js/AGENTS.md', 'packages/core-js/package.tpl.json',
        'packages/core-js/modules/README.md', 'packages/core-js/internals/README.md',
        'packages/core-js-pure', 'packages/core-js-compat/src', 'packages/core-js-compat/built-in-definitions.json',
        'packages/core-js-builder/README.md', 'packages/core-js-service/AGENTS.md', 'packages/core-js-service/agents',
        'packages/core-js-service-container/AGENTS.md', 'packages/core-js-service-container/agents']) {
        if (fs.existsSync(path.join(root, name))) throw Error('Unexpected image file: ' + name);
      }
      for (const name of ['LICENSE', 'packages/core-js-service-container/LICENSE',
        'node_modules/rolldown', 'node_modules/@swc/core',
        'packages/core-js/modules/es.array.from.js', 'packages/core-js-compat/data.json']) {
        fs.accessSync(path.join(root, name), fs.constants.R_OK);
      }
      console.log(fs.readFileSync(path.join(root, 'packages/core-js-service-container/cache-key'), 'utf8'));
    ` }`;

    const cacheKey = generated.stdout.trim();
    match(cacheKey, /^[\da-f]{64}$/, 'container-config-3 #5');
    const cacheDirectory = `${ cacheRoot }/${ cacheKey }`;

    const dockerfile = await readFile(dockerfilePath, 'utf8');
    const changedDockerfile = dockerfile.replace(
      /^RUN\s+(?:.*\\\r?\n)*.*service-container\/cache-key/m,
      'RUN echo >> ./packages/core-js/modules/es.array.from.js\n$&',
    );
    notStrictEqual(changedDockerfile, dockerfile, 'container-config-3 #9: change a packaged polyfill');
    await writeFile(testDockerfile, changedDockerfile);
    await $`docker build -f ${ testDockerfile } -t ${ changedImage } .`;
    const keyPath = '/app/packages/core-js-service-container/cache-key';
    const changedArtifact = await $`docker run --rm --entrypoint cat ${ changedImage } ${ keyPath }`;
    const changedKey = changedArtifact.stdout.trim();
    match(changedKey, /^[\da-f]{64}$/, 'container-config-3 #10');
    notStrictEqual(changedKey, cacheKey, 'container-config-3 #11: a changed polyfill rotates the key');

    function get(port, path, headers = {}) {
      return new Promise((resolve, reject) => {
        const client = request({ host: '127.0.0.1', port, path, headers }, response => {
          const chunks = [];
          response.on('data', chunk => chunks.push(chunk));
          response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
          response.on('error', reject);
        });
        client.on('error', reject);
        client.setTimeout(5000, () => client.destroy(new Error(`image request timed out: ${ path }`)));
        client.end();
      });
    }

    async function waitForWarm(port, path) {
      let failure = 'timed out';
      const deadline = Date.now() + 60000;
      while (Date.now() < deadline) {
        try {
          const status = await get(port, path);
          const state = JSON.parse(status.body);
          if (status.status === 200 && state.fullyWarmed) return port;
          if (status.status === 200 && state.state === 'error') {
            failure = state.errorCode;
            break;
          }
        } catch { /* The container may not have started listening yet. */ }
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      const logs = await $`docker logs ${ container }`.nothrow();
      throw new Error(`image warm-up failed: ${ failure }\n${ logs.stdout }${ logs.stderr }`);
    }

    async function start({
      source = manifestPath,
      mount = '/manifest.json',
      setting = 'CORE_JS_MANIFEST_PATH',
      status = '/status',
    } = {}) {
      const started = await $`docker run -d --rm -p 127.0.0.1::3000 \
        -e ${ `${ setting }=${ mount }` } -e ${ `CORE_JS_CACHE_DIR=${ cacheRoot }` } \
        -v ${ `${ source }:${ mount }:ro` } -v ${ `${ volume }:${ cacheRoot }` } ${ image }`;
      container = started.stdout.trim();
      const published = await $`docker port ${ container } 3000/tcp`;
      return waitForWarm(Number(published.stdout.trim().split(':').at(-1)), status);
    }

    async function stop() {
      await $`docker stop ${ container }`;
      container = undefined;
    }

    async function cachedFiles() {
      const { stdout } = await $`docker exec ${ container } node -e ${ `
        const { readdirSync, statSync } = require('node:fs');
        const { join } = require('node:path');
        const root = process.argv[1];
        const files = readdirSync(root, { recursive: true }).filter(file => /\\.js(?:\\.gz)?$|\\.json$/.test(file));
        console.log(JSON.stringify(Object.fromEntries(files.map(file => {
          const { ino, mtimeNs } = statSync(join(root, file), { bigint: true });
          return [file, ino + ':' + mtimeNs];
        }))));
      ` } ${ cacheDirectory }`;
      return JSON.parse(stdout);
    }

    const port = await start();
    const headers = { 'accept-encoding': 'identity' };
    const script = await get(port, '/polyfills.js', headers);
    strictEqual(script.status, 200, 'container-http-2 #39: image serves /polyfills.js');
    const context = {};
    runInNewContext('delete Array.from; delete this.Promise;', context);
    runInNewContext(script.body.toString(), context);
    strictEqual(runInNewContext('Array.from({ 0: 3, length: 1 })[0]', context), 3, 'image bundle polyfills Array.from');
    strictEqual(runInNewContext('typeof Promise', context), 'function', 'image bundle polyfills Promise');
    ok(script.headers.etag, 'container-http-2 #40: image returns an ETag');
    const cached = await get(port, '/polyfills.js', { ...headers, 'if-none-match': script.headers.etag });
    strictEqual(cached.status, 304, 'container-http-2 #41: image revalidates the script');

    const originalFiles = await cachedFiles();
    const missing = Object.keys(originalFiles).find(file => file.endsWith('.js.gz'));
    ok(missing, 'container-cache-1 #1: a fresh container writes bundles to the volume');
    await stop();

    const { modules } = JSON.parse(manifest);
    await writeManifest(manifestPath, JSON.stringify({ modules: modules.toReversed() }));
    const restartedPort = await start();
    deepStrictEqual(await cachedFiles(), originalFiles, 'container-cache-1 #2');
    const restartedScript = await get(restartedPort, '/polyfills.js', headers);
    strictEqual(restartedScript.status, 200, 'container-cache-1 #3');
    deepStrictEqual(restartedScript.body, script.body, 'container-cache-1 #4');
    strictEqual(restartedScript.headers.etag, script.headers.etag, 'container-cache-1 #5');

    await $`docker exec ${ container } rm ${ `${ cacheDirectory }/${ missing }` }`;
    await stop();
    await start();
    const repairedFiles = await cachedFiles();
    deepStrictEqual(Object.keys(repairedFiles).toSorted(), Object.keys(originalFiles).toSorted(), 'container-cache-1 #6');
    const changed = Object.keys(repairedFiles).filter(file => repairedFiles[file] !== originalFiles[file]);
    const stem = missing.slice(0, -'.js.gz'.length);
    ok(changed.includes(missing), 'container-cache-1 #7: rebuild the missing representation');
    ok(changed.every(file => file.startsWith(`${ stem }.`)), 'container-cache-1 #7: leave other bundles untouched');
    await stop();

    const releases = join(directory, 'releases');
    await mkdir(releases);
    await chmod(releases, 0o755);
    await writeManifest(join(releases, 'release-1.json'), manifest);
    const versioned = await start({
      source: releases,
      mount: '/releases',
      setting: 'CORE_JS_RELEASES_DIR',
      status: '/status/release-1',
    });
    const first = await get(versioned, '/polyfills/release-1.js', headers);
    strictEqual(first.status, 200, 'container-releases-4 #8');
    deepStrictEqual(first.body, script.body, 'container-releases-4 #9');

    const pending = join(releases, 'release-2.tmp');
    await writeManifest(pending, JSON.stringify({ modules: [] }));
    await rename(pending, join(releases, 'release-2.json'));
    await waitForWarm(versioned, '/status/release-2');
    const second = await get(versioned, '/polyfills/release-2.js', {
      ...headers,
      'if-none-match': first.headers.etag,
    });
    strictEqual(second.status, 200, 'container-releases-4 #10');
    ok(!second.body.equals(first.body), 'container-releases-4 #11');
    const previous = await get(versioned, '/polyfills/release-1.js', {
      ...headers,
      'if-none-match': first.headers.etag,
    });
    strictEqual(previous.status, 304, 'container-releases-4 #12');
    const releaseFiles = Object.keys(await cachedFiles());
    ok(releaseFiles.some(file => file.startsWith('releases/release-1/') && file.endsWith('.js')), 'container-cache-1 #8');
  } finally {
    try {
      if (container) await $`docker stop ${ container }`.nothrow();
    } finally {
      try {
        await $`docker volume rm ${ volume }`.nothrow();
        await $`docker image rm ${ contextImage } ${ changedImage } ${ image }`.nothrow();
      } finally {
        try {
          await rm(directory, { recursive: true, force: true });
        } catch (error) {
          console.warn(`could not remove ${ directory }: ${ error.message }`);
        }
      }
    }
  }
}
