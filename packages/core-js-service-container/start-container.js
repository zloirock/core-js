import fastify from 'fastify';
// eslint-disable-next-line node/no-unsupported-features/node-builtins -- Available on all supported Node versions.
import { tracingChannel } from 'node:diagnostics_channel';
import { readFile } from 'node:fs/promises';
import { sep } from 'node:path';
import createService, { createServiceWithPlanner } from '@core-js/service/container';
import { loadManifest } from './manifest.js';
import { configFromEnv } from './config.js';
import createLifecycle from './lifecycle.js';
import createReleasePlanner from './release-planner.js';
import createReleases from './releases.js';
import createServer from './server.js';

export default async function startContainer({ createService: serviceFactory = createService } = {}) {
  const { env } = process;
  const cacheKey = env.CORE_JS_CACHE_DIR && env.CORE_JS_IMAGE_DIGEST === undefined ? await loadCacheKey() : undefined;
  const { manifestPath, releases, cacheDirectory, maxParallelBuilds, host, port } = configFromEnv(env, cacheKey);
  const shutdownController = new AbortController();
  const { signal } = shutdownController;
  const app = fastify({ logger: false });
  const planner = releases && serviceFactory === createService ? createReleasePlanner() : undefined;
  const registry = releases && createReleases({ ...releases, createLifecycle: lifecycleFor, log: logIncident });
  const lifecycle = registry ? undefined : lifecycleFor(manifestPath);
  createServer({ lifecycle, releases: registry, fastify: app, log: error => logIncident('request_failed', error) });

  const listening = listen(app, { host, port }, signal);
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  try {
    await listening;
  } catch (error) {
    process.off('SIGTERM', shutdown);
    process.off('SIGINT', shutdown);
    throw error;
  }
  if (!signal.aborted) (registry ?? lifecycle).start();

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
    try {
      await Promise.all([planner?.close(), app.close()]);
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

async function listen(app, options, signal) {
  trackConnections(app.server, signal);
  if (options.host !== 'localhost') return app.listen(options);

  // Fastify may open a second listener for localhost. Both use the same request handler.
  const opening = tracingChannel('net.server.listen').asyncStart;
  function trackSecondary({ server }) {
    if (server === app.server || !server.listeners('request').includes(app.routing)) return;
    // Fastify forwards upgrades to a primary listener that has no upgrade handler.
    server.removeAllListeners('upgrade');
    trackConnections(server, signal);
  }
  opening.subscribe(trackSecondary);
  try {
    return await app.listen(options);
  } finally {
    opening.unsubscribe(trackSecondary);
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
