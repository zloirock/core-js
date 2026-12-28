# Container runtime

## Configuration and manifests

- **container-config-1** - Default to `0.0.0.0:3000`. Preserve valid overrides and pass the port as a number.
- **container-config-2** - Validate listener settings and the selected input path before listening. See [config.js](../config.js) for accepted values.
- **container-manifest-1** - Accept an empty module list. Deduplicate in first-occurrence order.
- **container-manifest-2** - Require a readable JSON object with only a `modules` array of exact names from compat data. Reject malformed input and unknown modules. Never expand bad input to the full scope.
- In single-manifest mode read the file once. A replacement instance picks up changes. For directory mode follow the [release rules](releases.md).

## Startup and shutdown

- **container-process-1** - Listen before loading the manifest or creating the service so startup failures remain observable. Pass the validated scope to the service with fixed delivery, the root route and project Browserslist lookup disabled.
- **container-lifecycle-1** - Start preparation once per registration. Observe both startup promises immediately. Mark the baseline ready as soon as it succeeds. Set `fullyWarmed` only after successful, uninterrupted warm-up.
- **container-lifecycle-2** - Enable script delivery at baseline readiness. Keep it available on later bucket failure.
- **container-lifecycle-3** - Report the failing stage and readiness flags. Keep exception details and filesystem paths out of status responses. See the [readiness contract](../README.md#check-readiness) for error codes.
- **container-lifecycle-4** - Log each incident once with its cause or failed bundle IDs. Fall back to stderr if logging throws. Script requests never retry preparation.
- **container-process-2** - Exit nonzero on configuration or listen failure. On termination stop scheduling work and let accepted requests finish. Support execution through a symlink and keep imports inert.

## HTTP

- **container-http-1** - Return status as JSON with 200 and `no-store` even after preparation fails. Check the readiness fields before routing traffic. A registered script returns 503 with `no-store` until its baseline is ready.
- **container-http-2** - Expose GET only, including on status routes. Hand the raw request and response to `serveScript` after taking ownership from Fastify. Preserve the service's [fixed URL semantics](../../core-js-service/agents/script-delivery.md).
- **container-http-3** - Log a script handler error once. Before sending headers, clear pending headers and return 500 with `no-store`. After committing headers destroy the socket. Terminate the response even if logging fails.

## Image and cache

- Before each container release, check the pinned Node image and locked Fastify version for security updates.
- Build from the repository root with a pinned supported Node release and locked dependencies. Generate the required inputs during the build.
- Run as the unprivileged `node` user. Ship only runtime files, licenses and production dependencies. Keep application manifests, development tools and the project's test fixtures out of the final image. Leave production dependencies intact.
- **container-config-3** - Scope optional disk caching by the image's runtime-file digest. Validate both the built-in key and explicit override before using either as a directory name.
- **container-cache-1** - Use a private writable cache per replica. Reuse complete bundles across sequential starts on the same volume for the same image and plan. Rebuild incomplete bundles. Isolate versioned caches by release.
- Keep the [deployment instructions](../README.md) and [image smoke test](../../../tests/service/container-image.mjs) aligned on the build context, read-only input mounts and a writable cache.
