await $`node tests/unit-node/array-filter.js`;
await $`node tests/unit-node/structured-clone.mjs`;

await Promise.all([
  ['packages/core-js/full/index', 'tests/bundles/unit-global'],
  ['packages/core-js/full/index', 'packages/core-js-bundle/index', 'tests/bundles/unit-global'],
  ['tests/bundles/unit-pure'],
  ['tests/bundles/e2e-usage-pure'],
].map(files => $`qunit --reporter ./tests/unit-node/quiet-reporter.js ${ files.map(file => `${ file }.js`) }`));
