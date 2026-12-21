# @core-js/service-container

Standalone Fastify server. Node `^22.18.0 || >=24.11.0`, ESM.

- The application supplies complete module lists and controls the proxy and rollout. The image supplies core-js and builds the bundles.
- Keep Fastify in the container and the Express adapter in the library. Delegate planning, building and script delivery to [the service](../core-js-service/AGENTS.md). Never start a build on a visitor request.

## Read on demand

For changes, tests and reviews, read the guides for the affected decisions.

- [Runtime](agents/runtime.md) - configuration, manifests, readiness, HTTP, shutdown and the image
- [Versioned releases](agents/releases.md) - directory scans, retirement, warm-up order and the planning worker

## Checks

- Run `npm run test-service` following the [service test conventions](../../tests/service/AGENTS.md).
- For image changes run `RUN_SERVICE_DOCKER_TEST=1 npm run test-service` with Docker available.
