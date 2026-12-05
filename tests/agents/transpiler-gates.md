# The final gates of transpiler work

What to run last after work on `@core-js/polyfill-provider`, `@core-js/babel-plugin`, `@core-js/unplugin` or their suites. The suites themselves are mapped in `tests/AGENTS.md`.

At final handoff run, once, the members of `npm run test-transpiling` that execute the changed code, then, when the change can move the cost the perf cells measure, the performance gate. About the composite:

- Its e2e member is the NODE leg alone (`test-e2e-usage-pure` delegates to `test-e2e-usage-pure-node`): use `test-e2e-usage-pure-karma` to build and run the browser leg separately. `npm test` reuses the bundles from its Node run in `test-e2e-usage-pure-karma-run`
- The stripped Babel and pre+post legs also run with a synthetic window, so they exercise window-present branches without native features. Full-environment window branches, single pre/post window branches and real browser host behavior still require the karma script
- It is a VERY heavy run and the final gate of transpiler work that reaches what its members share: one pass, right before the work is handed off - a single plugin's fixtures cannot see a regression that shifts both emitters the same way - and a superset, so putting a member on the same invocation line runs that suite twice. Work confined to one emitter or one host's adapter ends with the members that execute it instead
- The edit loop takes the suite nearest the change instead, and the differential is normally scoped there by its combinable tokens: `pure` skips the usage-global leg, `babel` / `unplugin` runs one emitter - `npm run test-transpiler-differential pure babel` is the typical loop shape for emitter work
- The perf gates are not in it: they are measured by the clock, and CI resources swing enough that a matrixed cell goes red on noise alone, so there they get a job of their own. Locally they run right after the composite - in `npm test`, and at the end of transpiler work that can move the cost they measure
- `e2e-libs/` is part of neither it nor `npm test`: it verifies the same emitters against code nobody wrote for them, at a cost no composite should carry, and the leg that decides the real floor there is the browser one of the `e2e-libs` CI job. Run `npm run test-e2e-libs` by hand after work on an emitter or on that suite; even then a plugin change can be green in everything you ran and red in CI

For routine agent perf checks, including the final check of work unrelated to performance, use `npm run test-transpiler-perf-smoke` (1 measured pass, no warmup), also used by the local composite. The bare `test-transpiler-perf` command defaults to warmup and 3 measured passes, as used in CI and for performance investigations and before/after timing conclusions; see `tests/transpiler-perf/AGENTS.md`.
