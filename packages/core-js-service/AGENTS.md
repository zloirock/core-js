# @core-js/service

The service runs on Node `^22.18.0 || >=24.11.0` as ESM. `@core-js/builder` compiles the browser bundles for their target engines.

## Architecture

- `index.js` exports the synchronous service factory. `express.js` exports the middleware.
- `service.js` wires the runtime dependencies. Keep `build-plan.js` independent of the builder and HTTP handlers.
- Under `internals/`, dependencies point inward from `ui/` to `application/` to `domain/`. Define each port in the layer that consumes it and inject its implementation. `infrastructure/` supplies adapters for compat data, UA parsing, bundle builds and storage.
- Keep `config.js` limited to environment-independent constants.

## Implementation and tests

- Before editing `internals/`, read the relevant section of [INVARIANTS.md](INVARIANTS.md). Document each new invariant and use its identifier in the test assertion.
- Keep the HTML fast path linear. Check character references for source matching only in script `src` values. Use the HTML parser for ambiguous syntax.
- Use `Uint8Array` for bundle bytes in public declarations. The TypeScript consumer test compiles with `types: []`.
- Run `npm run test-service` from the repository root. Follow the [service test conventions](../../tests/service/AGENTS.md).
