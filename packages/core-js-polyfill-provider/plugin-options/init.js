import { validateOptions } from './validate.js';
import { buildShouldInjectPolyfill, buildTargetsNeedPolyfill, resolveTargets } from './targets.js';
import { createDebugOutputFactory } from './debug-output.js';

// Resolve targets only after the entire option set has passed validation.
export function initPluginOptions(options, { getBabelTargets } = {}) {
  const {
    browserslistEnv,
    configPath,
    debug,
    ignoreBrowserslistConfig,
    shouldInjectPolyfill: userCallback,
    targets,
    ...rest
  } = validateOptions(options ?? {});
  const parsedTargets = resolveTargets({ targets, configPath, ignoreBrowserslistConfig, browserslistEnv, getBabelTargets });
  const { method, include, exclude } = rest;
  return {
    ...rest,
    createDebugOutput: debug ? createDebugOutputFactory({ method, parsedTargets }) : null,
    shouldInjectPolyfill: buildShouldInjectPolyfill({ include, exclude, parsedTargets, userCallback }),
    targetsNeedPolyfill: buildTargetsNeedPolyfill(parsedTargets),
  };
}
