# @core-js/service-container

Standalone service container. Node `^22.18.0 || >=24.11.0`, ESM.

The manifest names only modules present in `@core-js/compat/data`; reject unknown names instead of silently narrowing the bundle. Tests run with `npm run test-service`. To verify the Docker image as well, run `RUN_SERVICE_DOCKER_TEST=1 npm run test-service` with Docker available.
