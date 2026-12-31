import { join, resolve, sep } from 'node:path';

const POSITIVE_DECIMAL = /^[1-9]\d*$/;

// Appending a separator to a bare drive would change C: into the drive root.
function directoryPath(value) {
  return sep === '\\' && /^[a-z]:$/i.test(value) ? resolve(value) : value;
}

export function configFromEnv(env, builtCacheKey) {
  const manifestPath = env.CORE_JS_MANIFEST_PATH;
  const releasesDir = env.CORE_JS_RELEASES_DIR;
  const retention = env.CORE_JS_RELEASE_RETENTION_SECONDS;
  const limit = env.CORE_JS_MAX_PARALLEL_BUILDS;
  const cacheRoot = env.CORE_JS_CACHE_DIR;
  const host = env.HOST === undefined ? '0.0.0.0' : env.HOST;
  const portValue = env.PORT === undefined ? '3000' : env.PORT;

  let releases;
  if (releasesDir !== undefined) {
    if (typeof releasesDir !== 'string' || !releasesDir || manifestPath !== undefined) {
      throw new TypeError('CORE_JS_RELEASES_DIR must be a nonempty string and used without CORE_JS_MANIFEST_PATH');
    }
    if (retention !== undefined && (typeof retention !== 'string' ||
      !POSITIVE_DECIMAL.test(retention) || !Number.isSafeInteger(Number(retention)))) {
      throw new TypeError('CORE_JS_RELEASE_RETENTION_SECONDS must be a positive decimal integer');
    }
    releases = { directory: directoryPath(releasesDir), retentionSeconds: retention === undefined ? 7 * 24 * 60 * 60 : Number(retention) };
  } else if (manifestPath === undefined) {
    throw new TypeError('Set CORE_JS_MANIFEST_PATH or CORE_JS_RELEASES_DIR');
  } else if (typeof manifestPath !== 'string' || !manifestPath) {
    throw new TypeError('CORE_JS_MANIFEST_PATH must be a nonempty string');
  } else if (retention !== undefined) {
    throw new TypeError('CORE_JS_RELEASE_RETENTION_SECONDS requires CORE_JS_RELEASES_DIR');
  }
  if (limit !== undefined && (typeof limit !== 'string' || !POSITIVE_DECIMAL.test(limit) || !Number.isSafeInteger(Number(limit)))) {
    throw new TypeError('CORE_JS_MAX_PARALLEL_BUILDS must be a positive safe decimal integer without leading zeros');
  }
  if (typeof host !== 'string' || !host) {
    throw new TypeError('HOST must be a nonempty string');
  }
  if (typeof portValue !== 'string' || !POSITIVE_DECIMAL.test(portValue) || Number(portValue) > 65535) {
    throw new TypeError('PORT must be a decimal integer from 1 to 65535');
  }

  let cacheDirectory = null;
  if (cacheRoot !== undefined) {
    if (typeof cacheRoot !== 'string' || !cacheRoot) {
      throw new TypeError('CORE_JS_CACHE_DIR must be a nonempty string');
    }
    const cacheKey = env.CORE_JS_IMAGE_DIGEST === undefined ? builtCacheKey : env.CORE_JS_IMAGE_DIGEST;
    if (typeof cacheKey !== 'string' || !/^sha256:[\da-f]{64}$/.test(cacheKey)) {
      throw new TypeError('CORE_JS_CACHE_DIR requires a built cache key or a valid CORE_JS_IMAGE_DIGEST');
    }
    const digest = cacheKey.slice('sha256:'.length);
    cacheDirectory = sep === '/' && cacheRoot.split('/').includes('..') ? `${ cacheRoot }/${ digest }` : join(directoryPath(cacheRoot), digest);
  }

  return {
    ...releases ? { releases } : { manifestPath },
    ...limit === undefined ? null : { maxParallelBuilds: Number(limit) },
    cacheDirectory,
    host,
    port: Number(portValue),
  };
}
