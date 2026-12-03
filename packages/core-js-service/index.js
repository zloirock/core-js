import data from '@core-js/compat/data' with { type: 'json' };
import buildPlan from './internals/application/build-plan.js';
import createChooseBundle from './internals/application/choose-bundle.js';
import configure from './internals/application/configure.js';
import createGetBundle from './internals/application/get-bundle.js';
import createWarm from './internals/application/warm.js';
import createResolver from './internals/domain/resolver.js';
import createBuilder from './internals/infrastructure/builder.js';
import createBundles from './internals/infrastructure/bundles.js';
import createListModules from './internals/infrastructure/compat-modules.js';
import resolveVersions from './internals/infrastructure/resolve-versions.js';
import trafficShares from './internals/infrastructure/traffic-shares.js';
import parseUserAgent from './internals/infrastructure/ua-bowser.js';
import createWarn from './internals/infrastructure/warn.js';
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

// the composition root: the only file that knows every module, and the only one where a port meets
// its implementation
export default function createService({ warn: warnSink, ...options } = {}) {
  const warn = createWarn(warnSink);
  const config = configure(options, { warn, resolveVersions });
  const plan = buildPlan(config, {
    data,
    trafficShares,
    listModules: createListModules(config),
    warn,
  });
  const { activate, getRepresentations, ...bundles } = createBundles({
    directory: config.directory,
    generation: plan.generation,
    compression: config.compression,
    retain: config.retain,
    warn,
  });
  const identify = createResolver({ parseUserAgent });
  const warm = createWarm(plan, { bundles, build: createBuilder(config), warn });
  const getBundle = createGetBundle(plan, getRepresentations);
  const chooseBundle = createChooseBundle(plan, { resolve: identify });
  const scriptUrl = `${ config.route }/${ SCRIPT_NAME }`;
  function urlOf(bundleId) {
    return `${ config.route }/${ bundleId }.js`;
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
    // who the service takes the visitor for, which is the whole of what decides their bundle. it is
    // public because the answer is otherwise unobservable: a page can be told which bundle it got,
    // and no more than that
    identify,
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
      chooseBundle,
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
