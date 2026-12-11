import fastify from 'fastify';
import { ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import { loadManifest } from './manifest.js';
import { configFromEnv } from './config.js';
import createLifecycle from './lifecycle.js';
import createReleasePlanner, { PLANNER_CLOSED } from './release-planner.js';
import createReleases from './releases.js';
import createServer from './server.js';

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

function createHttpServer(signal) {
  const lastResponse = new WeakMap();
  class ContainerResponse extends ServerResponse {
    constructor(request, options) {
      super(request, options);
      const { socket } = request;
      lastResponse.set(socket, this);
      this.once('finish', () => {
        // HTTP/1.1 sends pipelined responses in request order.
        if (lastResponse.get(socket) !== this) return;
        lastResponse.delete(socket);
        if (signal.aborted) socket.destroySoon();
      });
    }
  }
  return fastify({ logger: false, http: { ServerResponse: ContainerResponse } });
}

export default async function startContainer({ createService: serviceFactory = createService } = {}) {
  const { env } = process;
  const cacheKey = env.CORE_JS_CACHE_DIR && env.CORE_JS_IMAGE_DIGEST === undefined ? await loadCacheKey() : undefined;
  const { manifestPath, releases, cacheDirectory, host, port } = configFromEnv(env, cacheKey);
  const shutdownController = new AbortController();
  const { signal } = shutdownController;
  const app = createHttpServer(signal);
  const planner = releases && serviceFactory === createService ? createReleasePlanner() : undefined;
  function lifecycleFor(path, release) {
    const versioned = release !== undefined;
    const directory = cacheDirectory && versioned ? join(cacheDirectory, 'releases', release) : cacheDirectory;
    const log = versioned ? (code, detail) => {
      if (detail !== PLANNER_CLOSED) logIncident(code, `[${ release }] ${ detail }`);
    } : logIncident;
    return createLifecycle({
      load: () => loadManifest(path),
      retryManifestRead: versioned,
      signal,
      createService(scope) {
        const options = { scope, directory, delivery: 'fixed', route: '/',
          ignoreBrowserslistConfig: true, warn: warning => log('warning', warning) };
        return planner ? createServiceWithPlanner(options, planner.plan) : serviceFactory(options);
      },
      log,
    });
  }
  const registry = releases && createReleases({ ...releases, createLifecycle: lifecycleFor, log: logIncident });
  const lifecycle = registry ? undefined : lifecycleFor(manifestPath);
  createServer({ lifecycle, releases: registry, fastify: app, log: error => logIncident('request_failed', error) });

  const listening = app.listen({ host, port });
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
}
