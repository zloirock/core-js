import { parseArgs } from 'node:util';
import { parseLimits } from './resources.mjs';

export const READY_TIMEOUT_MS = 120_000;
export const DOCKER_TIMEOUT_MS = 60_000;

export function durationSeconds(duration) {
  return Number.parseInt(duration, 10) * (duration.endsWith('m') ? 60 : 1);
}

export function generatorTimeout(duration, rollout) {
  const ms = durationSeconds(duration) * 1000;
  return DOCKER_TIMEOUT_MS + (rollout ? 2 * ms + READY_TIMEOUT_MS : ms);
}

export const releaseNames = ['first', 'second'];
export function releasePath(id) {
  return `/polyfills/${ id }.js`;
}

const supportedModes = ['express-bundle', 'express-fixed', 'container', 'releases'];
const supportedScenarios = ['200', '304', 'html', 'cold', 'rollout', 'rollout-304'];

export function isExpress(mode) {
  return mode.startsWith('express-');
}

export function parseConfig(args) {
  const config = readOptions(args);
  config.scenarios ??= config.mode === 'express-bundle' ? '200' : '200,304';
  const scenarios = parseChoices(config.scenarios, supportedScenarios, 'scenarios');
  const rates = parseRates(config.rates);
  const vus = positiveInteger(config.vus, 'vus');
  if (!/^[1-9]\d*[ms]$/.test(config.duration)) throw new Error('Duration must be a positive number of seconds or minutes');
  if (generatorTimeout(config.duration, scenarios.some(name => name.startsWith('rollout'))) > 2 ** 31 - 1) {
    throw new Error('Duration exceeds the Docker timer range');
  }
  const { cache } = config;
  if (cache !== 'disk' && cache !== 'memory') throw new Error('Cache must be disk or memory');

  // Preserve the original CLI values in report.json.
  const plans = buildPlans(config, scenarios, rates);
  const repeat = positiveInteger(config.repeat, 'repeat');
  const limits = parseLimits(config);
  const hasTraffic = plans.some(plan => plan.warm.length || plan.rollouts.length);
  return { config, plans, rates, vus, repeat, limits, hasTraffic };
}

function buildPlans(config, scenarios, rates) {
  const selected = config.mode === 'all' ? supportedModes : parseChoices(config.mode, supportedModes, 'mode');
  const plans = [];
  const unused = new Set(scenarios);
  for (const mode of selected) {
    const warm = [];
    const starts = [];
    const rollouts = [];
    for (const scenario of scenarios) {
      if (!supportsScenario(mode, scenario)) continue;
      unused.delete(scenario);
      if (scenario === 'cold') {
        starts.push({ scenario });
        if (config.cache === 'disk') starts.push({ scenario: 'restart' });
        continue;
      }
      const steps = scenario.startsWith('rollout') ? rollouts : warm;
      for (const rate of rates) {
        if (scenario === 'html') steps.push({ scenario: 'html-control', rate });
        steps.push({ scenario, rate });
      }
    }
    if (warm.length || starts.length || rollouts.length) plans.push({ mode, warm, starts, rollouts });
    else if (config.mode !== 'all') throw new Error(`No selected scenario runs in ${ mode }`);
  }
  if (unused.size) throw new Error(`No selected mode supports ${ [...unused].join(', ') }`);
  return plans;
}

function supportsScenario(mode, scenario) {
  if (scenario === '304') return mode !== 'express-bundle';
  if (scenario === 'html') return isExpress(mode);
  if (scenario.startsWith('rollout')) return mode === 'releases';
  return true;
}

function readOptions(args) {
  const options = {
    cpus: { type: 'string' },
    memory: { type: 'string' },
    mode: { type: 'string', default: 'all' },
    scenarios: { type: 'string' },
    'require-complete': { type: 'boolean' },
    repeat: { type: 'string', default: '1' },
    rates: { type: 'string', default: '50,200,400' },
    duration: { type: 'string', default: '15s' },
    vus: { type: 'string', default: '128' },
    'service-cpus': { type: 'string' },
    'load-cpus': { type: 'string' },
    cache: { type: 'string', default: 'memory' },
    manifest: { type: 'string' },
    output: { type: 'string', default: `.work/service-load/${ new Date().toISOString().replaceAll(':', '-') }` },
    'reuse-images': { type: 'boolean' },
  };
  return parseArgs({ args, options }).values;
}

function parseChoices(value, allowed, name) {
  const list = value.split(',');
  if (list.some(item => !allowed.includes(item)) || new Set(list).size !== list.length) {
    throw new Error(`${ name } must use distinct values from ${ allowed.join(', ') }`);
  }
  return list;
}

function positiveInteger(value, name) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(+value) || +value < 1) throw new Error(`Invalid ${ name }`);
  return +value;
}

function parseRates(value) {
  const rates = value.split(',').map(rate => positiveInteger(rate, 'rate'));
  if (new Set(rates).size !== rates.length) throw new Error('Rates must be unique');
  return rates;
}
