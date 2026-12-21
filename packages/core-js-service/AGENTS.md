# @core-js/service

Node `^22.18.0 || >=24.11.0`, ESM. The service prepares bundles before requests and selects one for each visitor.

## Architecture

- `index.js` exports the synchronous factory. `express.js` exports the middleware. Compose dependencies in `service.js`.
- Keep `build-plan.js` usable in a worker without loading the builder or HTTP handlers.
- Under `internals/`, dependencies point from `ui/` to `application/` to `domain/`. Define each port in its consumer. Inject adapters for compat data, UA parsing, builds and storage from `infrastructure/`.
- **layers-1** - Keep `config.js` independent of the environment. Read CPU capacity in the warm-up code.
- The baseline covers the application scope across all declared targets. A bucket groups targets needing the same modules. A generation identifies a plan and its stored bundles. A representation holds one bundle in one content encoding.

## Read on demand

For changes, tests and reviews, read the guides for the affected decisions.

- [Planning](agents/planning.md) - configuration, browser floors, buckets, IDs and compilation targets
- [Browser selection](agents/browser-selection.md) - UA parsing, version bounds, matching and fallback
- [Warm-up and storage](agents/warm-up-and-storage.md) - startup, compression, cache reuse and pruning
- [Script delivery](agents/script-delivery.md) - URL modes, headers, negotiation and revalidation
- [HTML and Express](agents/html-and-express.md) - script placement, CSP and response handling
- [Standalone container](../core-js-service-container/AGENTS.md) - consumers of the container entry points

## Checks

- Use `Uint8Array` for public bundle bytes. The TypeScript consumer test compiles with `types: []`.
- Run `npm run test-service` following the [service test conventions](../../tests/service/AGENTS.md).
