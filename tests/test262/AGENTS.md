# Test262

Run `npm run bundle-package` before `npm run test262`. The Node harness loads the generated global bundle as its prelude. Refresh the generated indexes and pure copy with `npm run prepare` first after runtime changes.

- Check `preprocessor.js` and `expected-failures.js` before drawing conclusions. The default run covers selected built-ins. An excluded directory needs a direct harness run comparing native, baseline and changed bundles.
- Pass quoted patterns relative to `tests/test262/` after `npm run test262 --`. A match only confirms the file was found. `check-selection.js` still applies the same exclusions. Verify the cases actually executed.
- Keep selection checks in `tests.mjs`. The runner executes them before invoking the suite.
