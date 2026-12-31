import { deepStrictEqual, strictEqual, throws } from 'node:assert/strict';
import { configFromEnv } from '../../packages/core-js-service-container/config.js';

const { join } = path;

deepStrictEqual(configFromEnv({ CORE_JS_MANIFEST_PATH: '/app/manifest.json' }), {
  manifestPath: '/app/manifest.json',
  cacheDirectory: null,
  host: '0.0.0.0',
  port: 3000,
}, 'container-config-1 #1');
deepStrictEqual(configFromEnv({ CORE_JS_MANIFEST_PATH: 'manifest.json', HOST: 'localhost', PORT: '65535' }), {
  manifestPath: 'manifest.json',
  cacheDirectory: null,
  host: 'localhost',
  port: 65535,
}, 'container-config-1 #2');
deepStrictEqual(configFromEnv({ CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '1' }), {
  manifestPath: 'manifest.json',
  cacheDirectory: null,
  host: '0.0.0.0',
  port: 1,
}, 'container-config-1 #3');

for (const [label, env] of [
  ['container-config-2 #1', {}],
  ['container-config-2 #2', { CORE_JS_MANIFEST_PATH: '' }],
  ['container-config-2 #3', { CORE_JS_MANIFEST_PATH: 12 }],
  ['container-config-2 #4', { CORE_JS_MANIFEST_PATH: 'manifest.json', HOST: '' }],
  ['container-config-2 #5', { CORE_JS_MANIFEST_PATH: 'manifest.json', HOST: 12 }],
  ['container-config-2 #6', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '0' }],
  ['container-config-2 #7', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '65536' }],
  ['container-config-2 #8', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '3.1' }],
  ['container-config-2 #9', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: 'abc' }],
  ['container-config-2 #10', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: ' 3000' }],
  ['container-config-2 #11', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '3000 ' }],
  ['container-config-2 #12', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '-1' }],
  ['container-config-2 #13', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '01' }],
  ['container-config-2 #14', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: 3000 }],
  ['container-config-2 #15', { CORE_JS_MANIFEST_PATH: 'manifest.json', PORT: '' }],
]) {
  throws(() => configFromEnv(env), TypeError, label);
}

const cache = { CORE_JS_MANIFEST_PATH: 'manifest.json', CORE_JS_CACHE_DIR: '/var/cache/core-js' };
const digest = 'a'.repeat(64);
if (process.platform === 'win32') {
  for (const root of ['C:', 'C:\\', '\\\\server\\share']) {
    const config = configFromEnv({ CORE_JS_CACHE_DIR: root, CORE_JS_RELEASES_DIR: root }, `sha256:${ digest }`);
    strictEqual(config.cacheDirectory, path.resolve(root, digest), 'container-config-3: cache on a Windows drive');
    strictEqual(join(config.releases.directory, 'app.json'), path.resolve(root, 'app.json'), 'container-config-2: release on a Windows drive');
  }
}
deepStrictEqual(configFromEnv({ ...cache, CORE_JS_IMAGE_DIGEST: `sha256:${ digest }` }), {
  manifestPath: 'manifest.json',
  cacheDirectory: join(cache.CORE_JS_CACHE_DIR, digest),
  host: '0.0.0.0',
  port: 3000,
}, 'container-config-3 #1');
throws(() => configFromEnv(cache), /CORE_JS_IMAGE_DIGEST/, 'container-config-3 #2');
throws(() => configFromEnv({ ...cache, CORE_JS_IMAGE_DIGEST: `sha256:../${ digest }` }), /CORE_JS_IMAGE_DIGEST/, 'container-config-3 #3');
throws(() => configFromEnv({ ...cache, CORE_JS_CACHE_DIR: '', CORE_JS_IMAGE_DIGEST: `sha256:${ digest }` }), /CORE_JS_CACHE_DIR/, 'container-config-3 #4');
if (path.sep === '/') {
  const linked = { ...cache, CORE_JS_CACHE_DIR: 'current/../cache' };
  strictEqual(configFromEnv(linked, `sha256:${ digest }`).cacheDirectory, `current/../cache/${ digest }`, 'container-config-3: preserve symlink traversal');
}
deepStrictEqual(configFromEnv(cache, `sha256:${ digest }`).cacheDirectory, join(cache.CORE_JS_CACHE_DIR, digest), 'container-config-3 #6');
deepStrictEqual(configFromEnv({ ...cache, CORE_JS_IMAGE_DIGEST: `sha256:${ digest }` }, `sha256:${ 'b'.repeat(64) }`).cacheDirectory, join(cache.CORE_JS_CACHE_DIR, digest), 'container-config-3 #7');
throws(() => configFromEnv(cache, `sha256:../${ digest }`), /CORE_JS_IMAGE_DIGEST/, 'container-config-3 #8');
const invalidDigests = [digest.slice(1), `${ digest }0`, `${ digest.slice(1) }g`, digest.toUpperCase(), `../${ digest.slice(3) }`];
for (const key of [`xsha256:${ digest }`, ...invalidDigests.map(value => `sha256:${ value }`)]) {
  throws(() => configFromEnv(cache, key), /CORE_JS_IMAGE_DIGEST/, 'container-config-3: reject an invalid built-in key');
  throws(() => configFromEnv({ ...cache, CORE_JS_IMAGE_DIGEST: key }), /CORE_JS_IMAGE_DIGEST/, 'container-config-3: reject an invalid override');
}

const versioned = { CORE_JS_RELEASES_DIR: 'deploy/releases' };
for (const input of [{ CORE_JS_MANIFEST_PATH: 'manifest.json' }, versioned]) {
  deepStrictEqual(configFromEnv({ ...input, CORE_JS_MAX_PARALLEL_BUILDS: '2' }).maxParallelBuilds, 2, 'container-config-2: parse the build limit');
  for (const value of ['', '0', '-1', '01', '1.5', '1e3', ' 2', '9007199254740992', 2]) {
    throws(() => configFromEnv({ ...input, CORE_JS_MAX_PARALLEL_BUILDS: value }), /CORE_JS_MAX_PARALLEL_BUILDS/, 'container-config-2: invalid build limit');
  }
}

deepStrictEqual(configFromEnv(versioned), {
  releases: { directory: 'deploy/releases', retentionSeconds: 604800 },
  cacheDirectory: null,
  host: '0.0.0.0',
  port: 3000,
}, 'container-releases-1 #1');
deepStrictEqual(configFromEnv({ ...versioned, CORE_JS_RELEASE_RETENTION_SECONDS: '1' }).releases, { directory: 'deploy/releases', retentionSeconds: 1 }, 'container-releases-1 #2');
throws(() => configFromEnv({ ...versioned, ...cache }), /CORE_JS_MANIFEST_PATH/, 'container-releases-1 #3');
throws(() => configFromEnv({ CORE_JS_RELEASES_DIR: '' }), /CORE_JS_RELEASES_DIR/, 'container-releases-1 #4');
throws(() => configFromEnv({ ...cache, CORE_JS_RELEASE_RETENTION_SECONDS: '1' }), /CORE_JS_RELEASES_DIR/, 'container-releases-1 #5');

for (const value of ['', '0', '-1', '01', '1e3', ' 60', '9007199254740992', 60]) {
  throws(() => configFromEnv({ ...versioned, CORE_JS_RELEASE_RETENTION_SECONDS: value }), /CORE_JS_RELEASE_RETENTION_SECONDS/, `container-releases-1 #6: ${ value }`);
}
