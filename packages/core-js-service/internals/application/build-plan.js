import buildBuckets from '../domain/buckets.js';
import collectTargets, { resolveBrowserRange } from '../domain/targets.js';

export function preparePlannerConfig(config, warn) {
  if (config.targets === null) return config;
  // A browsers object, even an empty one, bypasses the worker's Browserslist config.
  const browsers = resolveBrowserRange(config.targets, warn);
  return { ...config, targets: { browsers } };
}

export default function buildPlan(config, { data, trafficShares, listModules, warn }) {
  const targets = collectTargets({ data, declaredTargets: config.targets, shares: trafficShares, warn });

  return buildBuckets({
    targets,
    listModules,
    versions: config.versions,
    minify: config.minify,
    scope: config.scope,
    exclude: config.exclude,
    compression: config.compression,
  });
}
