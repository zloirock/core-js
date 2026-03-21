// Skip `--with-deps`: Karma CI runs on `windows-2022`, which already has the
// checked Media Foundation DLLs; otherwise each runner reinstalls the feature.
await $`playwright install chromium firefox webkit`;

$.quote = it => `'${ it }'`;

await Promise.all([
  ['packages/core-js-bundle/index', 'tests/bundles/unit-global'],
  ['packages/core-js-bundle/minified', 'tests/bundles/unit-global'],
  ['tests/bundles/unit-pure'],
  ['tests/bundles/e2e-usage-pure'],
].map(files => $`karma start -f=${ files.map(file => `../../${ file }.js`).join(',') }`));
