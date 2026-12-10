import { ok, strictEqual } from 'node:assert/strict';
import { createContext, runInContext } from 'node:vm';
import createBuilder from '../../packages/core-js-service/internals/infrastructure/builder.js';

const build = createBuilder({ minify: true });
const modules = ['es.array.at', 'es.object.group-by'];

function loadBundle(script) {
  const context = createContext();
  runInContext('delete Array.prototype.at; delete Object.groupBy;', context);
  runInContext(script, context);
  return context;
}

// Every target in the bucket governs both module selection and the emitted syntax.
for (const targets of [{ ie: '11' }, { chrome: '120', ie: '11' }]) {
  const script = await build({ modules, targets });
  const context = loadBundle(script);
  const bucket = JSON.stringify(targets);

  strictEqual(runInContext('[1, 2, 3].at?.(-1)', context), 3, `builder-1 #1: ${ bucket }`);
  strictEqual(runInContext('Object.groupBy?.([2], String)[2][0]', context), 2, `builder-1 #2: ${ bucket }`);
  ok(!/=>/.test(script), `builder-2 #1: ${ bucket }`);
  ok(!/\bconst\b/.test(script), `builder-2 #2: ${ bucket }`);
  ok(!/`/.test(script), `builder-2 #3: ${ bucket }`);
}

const modern = await build({ modules, targets: { chrome: '120' } });
const empty = await build({ modules: [], targets: { ie: '11' } });

ok(empty.length, 'buckets-2 #8: an empty bucket has a bundle');
for (const [bucket, script] of [['Chrome 120', modern], ['empty scope', empty]]) {
  const context = loadBundle(script);
  ok(runInContext('Array.prototype.at === undefined && Object.groupBy === undefined', context),
    `builder-1 #3: ${ bucket }`);
}
