import createService, * as service from '@core-js/service';
import fromIndex from '@core-js/service/index.js';
import createContainerService, { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';
import { deepStrictEqual, strictEqual, throws } from 'node:assert/strict';

strictEqual(fromIndex, createService, 'the index.js entry point exports the service factory');

// Compile the public consumer and the layers-1 defaults without ambient Node types.
const output = await fs.promises.mkdtemp(path.resolve(os.tmpdir(), 'core-js-service-types-'));
try {
  const compile = $({ cwd: import.meta.dirname, quiet: true });
  await compile`tsc --project types --module NodeNext --moduleResolution NodeNext --exactOptionalPropertyTypes --noUncheckedIndexedAccess`;
  await compile`tsc --project types --noEmit false --emitDeclarationOnly --rootDir ../.. --outDir ${ output }`;
} finally {
  try {
    await fs.promises.rm(output, { recursive: true, force: true });
  } catch (error) {
    console.warn(error);
  }
}

for (const helper of ['createBuildPlan', 'createServiceWithPlanner']) {
  strictEqual(Object.hasOwn(service, helper), false, `${ helper } belongs to the container entry points`);
}

for (const entry of ['@core-js/service/config.js', '@core-js/service/service.js']) {
  throws(() => import.meta.resolve(entry), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }, 'internal files are not public entry points');
}

const options = { scope: [], targets: { chrome: '120' } };
const planned = await createServiceWithPlanner(options, createBuildPlan);
for (const instance of [createService(options), createContainerService(options), planned]) {
  deepStrictEqual(instance.bundles.encodings.toSorted(), ['gzip', 'identity'], 'bundles-1: expose the enabled encodings');
  strictEqual(instance.bundles.generation, instance.plan.generation, 'bundles-1: expose the generation being served');
  strictEqual('warn' in instance, false, 'warning keys are internal');
  for (const name of ['put', 'prune', 'activate', 'complete', 'getRepresentations']) {
    strictEqual(name in instance.bundles, false, `bundles-1: ${ name } is internal`);
  }
}
