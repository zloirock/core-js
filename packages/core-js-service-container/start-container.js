import fastify from 'fastify';
import { lookup } from 'node:dns/promises';
import { readFile } from 'node:fs/promises';
import { sep } from 'node:path';
import createService, { createServiceWithPlanner } from '@core-js/service/container';
import { loadManifest } from './manifest.js';
import { configFromEnv } from './config.js';
import createLifecycle from './lifecycle.js';
import createReleasePlanner from './release-planner.js';
import createReleases from './releases.js';
import createServer from './server.js';

export async function loadConfig() {
  const { env } = process;
  const cacheKey = env.CORE_JS_CACHE_DIR && env.CORE_JS_IMAGE_DIGEST === undefined ? await loadCacheKey() : undefined;
  return configFromEnv(env, cacheKey);
}

export default async function startContainer(config, serviceFactory = createService) {
  const { manifestPath, releases, cacheDirectory, maxParallelBuilds, host, port } = config;
  const shutdownController = new AbortController();
  const { signal } = shutdownController;
  const listeners = [];
  const planner = releases && serviceFactory === createService ? createReleasePlanner() : undefined;
  const registry = releases && createReleases({ ...releases, createLifecycle: lifecycleFor, log: logIncident });
  const lifecycle = registry ? undefined : lifecycleFor(manifestPath);
  const listening = listen();
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  try {
    await listening;
  } catch (error) {
    shutdownController.abort();
    await close();
    process.off('SIGTERM', shutdown);
    process.off('SIGINT', shutdown);
    throw error;
  }
  if (!signal.aborted) (registry ?? lifecycle).start();

  async function listen() {
    // Fastify silently ignores failed secondary binds for localhost, including port conflicts.
    const addresses = host === 'localhost' ? (await lookup(host, { all: true })).map(record => record.address) : [host];
    let unavailable;
    for (const address of new Set(addresses)) {
      const app = fastify({ logger: false });
      createServer({ lifecycle, releases: registry, fastify: app, log: error => logIncident('request_failed', error) });
      trackConnections(app.server, signal);
      try {
        await app.listen({ host: address, port });
        listeners.push(app);
      } catch (error) {
        if (error.code !== 'EAFNOSUPPORT' && error.code !== 'EADDRNOTAVAIL') throw error;
        unavailable = error;
      }
    }
    if (!listeners.length) throw unavailable ?? new Error('No listener address');
  }

  function lifecycleFor(path, release) {
    const versioned = release !== undefined;
    const directory = cacheDirectory && versioned ? `${ cacheDirectory }${ sep }releases${ sep }${ release }` : cacheDirectory;
    const log = versioned ? (code, detail) => logIncident(code, `[${ release }] ${ detail }`) : logIncident;
    return createLifecycle({
      load: () => loadManifest(path),
      retryManifestRead: versioned,
      signal,
      createService(scope, onBucketFailure) {
        const options = {
          scope,
          maxParallelBuilds,
          directory,
          delivery: 'fixed',
          route: '/',
          ignoreBrowserslistConfig: true,
          warn: warning => log('warning', warning),
        };
        return planner
          ? createServiceWithPlanner(options, planner.plan, onBucketFailure)
          : serviceFactory(options, onBucketFailure);
      },
      log,
    });
  }

  async function shutdown() {
    if (signal.aborted) return;
    shutdownController.abort();
    registry?.stop();
    try {
      await listening;
    } catch {
      // Startup reports the listen error.
      return;
    }
    await close();
  }

  async function close() {
    try {
      await Promise.all([...listeners.map(app => app.close()), planner?.close()]);
    } catch (error) {
      logIncident('shutdown_failed', error);
      process.exitCode = 1;
    }
  }
}

function logIncident(code, detail) {
  process.stderr.write(`service container ${ code }: ${ detail }\n`);
}

async function loadCacheKey() {
  try {
    const key = await readFile(new URL('./cache-key', import.meta.url), 'utf8');
    return `sha256:${ key.trim() }`;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function trackConnections(server, signal) {
  const lastResponse = new Map();
  server.on('connection', socket => {
    if (signal.aborted) return socket.destroy();
    lastResponse.set(socket, null);
    socket.once('close', () => lastResponse.delete(socket));
  });
  server.prependListener('request', ({ socket }, response) => {
    lastResponse.set(socket, response);
    response.once('finish', () => {
      // HTTP/1.1 sends pipelined responses in request order.
      if (lastResponse.get(socket) !== response) return;
      lastResponse.set(socket, null);
      if (signal.aborted) socket.destroySoon();
    });
  });
  // Server.close() can discard writes after end() and wait on incomplete request headers.
  server.closeIdleConnections = () => {
    for (const [socket, response] of lastResponse) {
      if (!response) socket.destroySoon();
    }
  };
}
