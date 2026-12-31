import data from '@core-js/compat/data' with { type: 'json' };
import external from '@core-js/compat/external' with { type: 'json' };
import createBuildPlan from './build-plan.js';
import { preparePlannerConfig } from './internals/application/build-plan.js';
import createChooseBundle from './internals/application/choose-bundle.js';
import configure from './internals/application/configure.js';
import createGetBundle from './internals/application/get-bundle.js';
import createWarm from './internals/application/warm.js';
import createResolver from './internals/domain/resolver.js';
import createBuilder from './internals/infrastructure/builder.js';
import createBundles from './internals/infrastructure/bundles.js';
import createListModules from './internals/infrastructure/compat-modules.js';
import resolveVersions from './internals/infrastructure/resolve-versions.js';
import parseUserAgent from './internals/infrastructure/ua-bowser.js';
import createWarn, { runtimeWarn } from './internals/infrastructure/warn.js';
import normalizeHeaders from './internals/ui/normalize-headers.js';
import createServe, { createServeScript } from './internals/ui/serve.js';
import { SCRIPT_NAME } from './config.js';

export default function createRuntime(options = {}, { loadRetained = true, onBucketFailure } = {}) {
  const { config, warn } = configureService(options);
  return assembleService(config, createBuildPlan(config, warn), warn, { loadRetained, onBucketFailure });
}

export async function createServiceWithPlanner(options, preparePlan, onBucketFailure) {
  const { config, warn } = configureService(options);
  const plannerConfig = preparePlannerConfig(config, warn);
  const plan = await preparePlan(plannerConfig, warn);
  return assembleService(config, plan, warn, { onBucketFailure }).service;
}

function configureService(options) {
  const warn = createWarn(options.warn);
  return { config: configure(options, { warn, resolveVersions }), warn };
}

function assembleService(config, plan, report, { loadRetained = true, onBucketFailure }) {
  const warn = runtimeWarn(report);
  const plannedModules = new Map(plan.buckets.map(bucket => [bucket.bundleId, bucket.modules]));
  plannedModules.set(plan.baseline.bundleId, plan.baseline.modules);
  const bundles = createBundles({
    directory: config.directory,
    generation: plan.generation,
    plannedModules,
    loadRetained: loadRetained || config.delivery !== 'fixed',
    compression: config.compression,
    retain: config.retain,
    warn,
  });
  const resolve = createResolver({ parseUserAgent });
  const warm = createWarm(plan, {
    bundles,
    build: createBuilder(config),
    maxParallelBuilds: config.maxParallelBuilds,
    warn,
    onBucketFailure,
  });
  const chooseFromNormalizedHeaders = createChooseBundle(plan, { resolve, data, external, listModules: createListModules(config) });
  const scriptUrl = `${ config.route }/${ SCRIPT_NAME }`;
  const serveOptions = {
    getBundle: createGetBundle(plannedModules, bundles.getRepresentations),
    encodings: bundles.encodings,
    baselineId: plan.baseline.bundleId,
    warn,
  };
  let started;

  function urlOf(bundleId) {
    return `${ config.route }/${ bundleId }.js`;
  }

  function chooseBundle(headers) {
    return chooseFromNormalizedHeaders(normalizeHeaders(headers));
  }

  function start(options = {}) {
    if (started) return started;
    // An option getter can call start() again. Publish the promises before reading it.
    const settings = Promise.withResolvers();
    const ready = startBaseline(settings.promise);
    const warmed = warmAndPrune(ready, settings.promise);
    markHandled(ready);
    markHandled(warmed);
    started = { ready, warmed };
    try {
      const { beforeBuckets, signal } = options;
      settings.resolve({ beforeBuckets, signal });
    } catch (error) {
      started = undefined;
      settings.reject(error);
      throw error;
    }
    return started;
  }

  async function startBaseline(settings) {
    await settings;
    const built = await warm.baseline();
    await bundles.activate();
    return built;
  }

  async function warmAndPrune(ready, settings) {
    await ready;
    const { beforeBuckets, signal } = await settings;
    if (beforeBuckets) await beforeBuckets();
    const result = await warm.buckets(signal);
    if (!signal?.aborted && result.failed.length === 0) {
      const confirmed = await bundles.complete(signal);
      if (confirmed && !signal?.aborted) await bundles.prune();
    }
    return result;
  }

  const { encodings, generation, has, get, modules } = bundles;
  const service = {
    config,
    plan,
    bundles: { encodings, generation, has, get, modules },
    urlOf,
    scriptUrl,
    srcFor(headers) {
      return config.delivery === 'fixed' ? scriptUrl : urlOf(chooseBundle(headers));
    },
    identify(headers) {
      return resolve(normalizeHeaders(headers));
    },
    chooseBundle,
    serve: createServe(serveOptions),
    serveScript: createServeScript({ ...serveOptions, chooseBundle: chooseFromNormalizedHeaders, generation: plan.generation }),
    start,
  };

  return { service, bundles };
}

async function markHandled(promise) {
  try {
    await promise;
  } catch { /* Callers still observe rejection on the original promise. */ }
}
