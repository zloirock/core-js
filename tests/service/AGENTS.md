# Service tests

Node `^22.18.0 || >=24.11.0` through `npm run zxi`. The zx globals are ambient.

- Run `npm run test-service` for the library and standalone container. Set `RUN_SERVICE_DOCKER_TEST=1` to include the image build and smoke tests.
- When testing an invariant, include its identifier in the assertion message. For other checks, describe the expected behavior.
- Use fixed fixtures for bucket and threshold counts. Check module-list monotonicity against the installed compat data and traffic shares against the installed `caniuse-lite`.
- Keep real builds in functional tests small. Use two or three modules and one or two targets.

## Read on demand

- For library behavior, follow the [service guides](../../packages/core-js-service/AGENTS.md#read-on-demand).
- For process, HTTP and image tests, follow the [container guides](../../packages/core-js-service-container/AGENTS.md#read-on-demand).
- Before changing browser detection or its fixtures, read the [UA corpus rules](agents/user-agents.md).
- For benchmarks and large manifests, follow the [load test guide](load/AGENTS.md).
