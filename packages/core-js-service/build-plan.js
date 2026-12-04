import data from '@core-js/compat/data' with { type: 'json' };
import buildPlan from './internals/application/build-plan.js';
import createListModules from './internals/infrastructure/compat-modules.js';
import trafficShares from './internals/infrastructure/traffic-shares.js';

export default function createBuildPlan(config, warn) {
  return buildPlan(config, {
    data,
    trafficShares,
    listModules: createListModules(config),
    warn,
  });
}
