import createService, * as service from '@core-js/service';
import createContainerService, { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';
import polyfillService from '@core-js/service/express';
import { strictEqual, throws } from 'node:assert/strict';

// Compile the public consumer and the layers-1 defaults without ambient Node types.
await $({ cwd: import.meta.dirname, quiet: true })`tsc --project types`;

for (const helper of ['createBuildPlan', 'createServiceWithPlanner']) {
  strictEqual(Object.hasOwn(service, helper), false, `${ helper } belongs to the container entry points`);
}

for (const entry of ['@core-js/service/config.js', '@core-js/service/service.js']) {
  throws(() => import.meta.resolve(entry), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
}

const options = { scope: [], targets: { chrome: '120' } };
const planned = await createServiceWithPlanner(options, createBuildPlan);
for (const instance of [createService(options), createContainerService(options), polyfillService(options).service, planned]) {
  strictEqual('warn' in instance, false, 'warning keys are internal');
  for (const name of ['put', 'prune', 'activate', 'getRepresentations']) {
    strictEqual(name in instance.bundles, false, `bundles-1: ${ name } is internal`);
  }
}
