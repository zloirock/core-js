import { deepStrictEqual, rejects, strictEqual, throws } from 'node:assert/strict';
import { mock } from 'node:test';
import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';
import createWarn, { runtimeWarn } from '../../packages/core-js-service/internals/infrastructure/warn.js';

// Repeated requests must not repeat the same warning.
const reported = [];
const warn = createWarn(message => reported.push(message));

strictEqual(warn('bundles:no-disk', 'disk unavailable'), true, 'the first warning is emitted');
strictEqual(warn('bundles:no-disk', 'disk unavailable'), false, 'a repeated warning is suppressed');
strictEqual(warn('bundles:no-disk', 'a different message, same condition'), false, 'warning deduplication uses the condition');
strictEqual(warn('serve:cold-baseline', 'baseline missing'), true, 'a different condition emits a warning');

deepStrictEqual(reported, [
  '[core-js] disk unavailable',
  '[core-js] baseline missing',
], 'emitted warnings include the core-js prefix');

// Each service tracks its own warnings.
const reportedAgain = [];
const second = createWarn(message => reportedAgain.push(message));

strictEqual(second('bundles:no-disk', 'disk unavailable'), true, 'each service tracks its own conditions');
strictEqual(reportedAgain.length, 1, 'the second service emits the warning once');

const failure = new Error('logger unavailable');
function fail() {
  throw failure;
}

const options = { scope: [], targets: { ie: '11' } };
throws(() => createService({ ...options, warn: true }), /warn/, 'reject an invalid warning handler at setup');
throws(() => createService({ ...options, typo: true, warn: fail }), failure, 'an application can reject setup warnings');

const invalidPlan = { scope: [], targets: [], warn: fail };
throws(() => createService(invalidPlan), error => error === failure, 'planning warnings can reject setup');
await rejects(createServiceWithPlanner(invalidPlan, createBuildPlan), error => error === failure, 'planning warnings can reject container setup');

const warnings = [];
const planned = await createServiceWithPlanner({ ...options, directory: import.meta.filename, warn: message => warnings.push(message) }, createBuildPlan);
await planned.start().warmed;
strictEqual(warnings.some(message => message.includes('in memory')), true, 'bundles-2: the planner preserves the application warning handler');

const fallback = mock.method(console, 'warn', () => undefined);
try {
  createWarn()('example', 'omitted');
  createWarn(null)('example', 'explicit null');
  deepStrictEqual(
    fallback.mock.calls.map(call => call.arguments[0]),
    ['[core-js] omitted', '[core-js] explicit null'],
    'default warnings go to console.warn',
  );
  for (const sink of [fail, () => Promise.reject(failure)]) {
    const report = runtimeWarn(createWarn(sink));
    report('example', 'first');
    report('example', 'repeat');
  }
  await Promise.resolve();
  deepStrictEqual(
    fallback.mock.calls.slice(2).map(call => call.arguments[0]),
    ['[core-js] first', '[core-js] first'],
    'preserve the prefix and suppress repeats when the sink fails',
  );

  for (const sink of [fail, () => Promise.reject(failure)]) {
    // A regular file cannot be a cache directory.
    const service = createService({ ...options, directory: import.meta.filename, warn: sink });
    const { ready, warmed } = service.start();
    await ready;
    deepStrictEqual((await warmed).failed, [], 'bundles-2: a broken logger cannot prevent warm-up');
    strictEqual(await service.bundles.has(service.plan.baseline.bundleId), true, 'bundles-2: baseline remains in memory');
  }
  strictEqual(fallback.mock.calls.filter(call => call.arguments[0].includes('in memory')).length, 2, 'report both failed disk writes');
} finally {
  fallback.mock.restore();
}
