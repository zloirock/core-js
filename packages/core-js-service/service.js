import createBuildPlan from './build-plan.js';
import { preparePlannerConfig } from './internals/application/build-plan.js';
import createChooseBundle from './internals/application/choose-bundle.js';
import configure from './internals/application/configure.js';
import createGetBundle from './internals/application/get-bundle.js';
import createWarm from './internals/application/warm.js';
import createResolver from './internals/domain/resolver.js';
import createBuilder from './internals/infrastructure/builder.js';
import createBundles from './internals/infrastructure/bundles.js';
import resolveVersions from './internals/infrastructure/resolve-versions.js';
import parseUserAgent from './internals/infrastructure/ua-bowser.js';
import createWarn from './internals/infrastructure/warn.js';
import normalizeHeaders from './internals/ui/normalize-headers.js';
import createScriptTag from './internals/ui/script-tag.js';
import createServe, { createServeScript } from './internals/ui/serve.js';
import { SCRIPT_NAME } from './config.js';

async function warmAndPrune(ready, warm, bundles, beforeBuckets) {
  await ready;
  if (beforeBuckets) await beforeBuckets();

  const warmed = await warm.buckets();

  if (warmed.failed.length === 0) await bundles.prune();

  return warmed;
}

// the caller is free to await neither promise, and an unobserved rejection takes the process down
// on its own. the failure itself still reaches whoever does await `ready` or `warmed`
async function markHandled(promise) {
  try {
    await promise;
  } catch { /* the awaiter sees it */ }
}

function configureService({ warn: warnSink, ...options }) {
  const warn = createWarn(warnSink);
  return { config: configure(options, { warn, resolveVersions }), warn };
}

function assembleService(config, plan, warn) {
  const plannedIds = new Set([plan.baseline.bundleId, ...plan.buckets.map(bucket => bucket.bundleId)]);
  const { activate, getRepresentations, ...bundles } = createBundles({
    directory: config.directory,
    generation: plan.generation,
    plannedIds,
    compression: config.compression,
    retain: config.retain,
    warn,
  });
  const resolve = createResolver({ parseUserAgent });
  const warm = createWarm(plan, { bundles, build: createBuilder(config), warn });
  const getBundle = createGetBundle(plannedIds, getRepresentations);
  const selectBundle = createChooseBundle(plan, { resolve });
  const scriptUrl = `${ config.route }/${ SCRIPT_NAME }`;
  function urlOf(bundleId) {
    return `${ config.route }/${ bundleId }.js`;
  }

  function chooseBundle(headers) {
    return selectBundle(normalizeHeaders(headers));
  }

  async function startBaseline() {
    const built = await warm.baseline();
    await activate();
    return built;
  }

  let started = null;

  return {
    config,
    plan,
    bundles,
    warn,
    urlOf,
    // the fixed address, the same for every browser - answered by `serveScript`
    scriptUrl,
    // what the tag points at: the bundle's own address, or the fixed one, which the HTML then no
    // longer varies by
    srcFor(headers) {
      return config.delivery === 'fixed' ? scriptUrl : urlOf(chooseBundle(headers));
    },
    identify(headers) {
      return resolve(normalizeHeaders(headers));
    },
    chooseBundle,
    scriptTag: createScriptTag({ warn }),
    serve: createServe({
      getBundle,
      encodings: bundles.encodings,
      baselineId: plan.baseline.bundleId,
      urlOf,
      warn,
    }),
    serveScript: createServeScript({
      getBundle,
      encodings: bundles.encodings,
      baselineId: plan.baseline.bundleId,
      chooseBundle: selectBundle,
      generation: plan.generation,
      warn,
    }),

    // started by whoever installs the service, and idempotently: `ready` is the baseline, which
    // requests wait for, and `warmed` is the rest of the plan, which nothing waits for
    start({ beforeBuckets } = {}) {
      if (started === null) {
        const ready = startBaseline();
        const warmed = warmAndPrune(ready, warm, bundles, beforeBuckets);

        markHandled(ready);
        markHandled(warmed);
        started = { ready, warmed };
      }

      return started;
    },
  };
}

export default function createService(options = {}) {
  const { config, warn } = configureService(options);
  return assembleService(config, createBuildPlan(config, warn), warn);
}

export async function createServiceWithPlanner(options, preparePlan) {
  const { config, warn } = configureService(options);
  const plannerConfig = preparePlannerConfig(config, warn);
  const plan = await preparePlan(plannerConfig, warn);
  return assembleService(config, plan, warn);
}
