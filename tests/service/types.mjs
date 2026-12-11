import * as service from '@core-js/service';
import { strictEqual } from 'node:assert/strict';

// Compile the public consumer and the layers-1 defaults without ambient Node types.
await $({ cwd: import.meta.dirname, quiet: true })`tsc --project types`;

for (const helper of ['createBuildPlan', 'createServiceWithPlanner']) {
  strictEqual(Object.hasOwn(service, helper), false, `${ helper } belongs to the container entry points`);
}
