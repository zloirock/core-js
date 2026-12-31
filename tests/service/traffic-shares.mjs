import { deepStrictEqual } from 'node:assert/strict';
import { createRequire } from 'node:module';
import trafficShares from '../../packages/core-js-service/internals/infrastructure/traffic-shares.js';

// Use the same release of the traffic data as the service.
const service = createRequire(import.meta.resolve('@core-js/service'));
const { agents } = createRequire(service.resolve('browserslist'))('caniuse-lite');

const sources = {
  android: ['android'],
  chrome: ['chrome'],
  'chrome-android': ['and_chr'],
  edge: ['edge'],
  firefox: ['firefox'],
  'firefox-android': ['and_ff'],
  ie: ['ie', 'ie_mob'],
  ios: ['ios_saf'],
  opera: ['opera'],
  'opera-android': ['op_mob'],
  safari: ['safari'],
  samsung: ['samsung'],
};

for (const [engine, names] of Object.entries(sources)) {
  const expected = names.flatMap(name => Object.entries(agents[name].usage_global))
    .filter(([version, share]) => /^\d/.test(version) && share > 0)
    .map(([version, share]) => [version.split('-', 1)[0], share]);

  deepStrictEqual(trafficShares(engine).toSorted(), expected.toSorted(), `buckets-1 #5: ${ engine } traffic shares`);
}

for (const engine of ['quest', 'rhino', 'node']) {
  deepStrictEqual(trafficShares(engine), [], `buckets-1 #6: ${ engine } has no traffic data`);
}
