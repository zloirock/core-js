# Service load tests

The driver, Express fixture and Node generator use Node `^22.18.0 || >=24.11.0`. Run the driver from the repository root through `npm run test-service-load`. See [README.md](README.md) for the local Linux and macOS Docker setup and measurements.

Keep load tests out of the regular service and CI suites. Use `npm run zxi -- tests/service/load/check.mjs` for offline checks without Docker or traffic. The 25- and 216-module fixtures exercise realistic warm-up costs. Reuse the service's public entry points and the existing User-Agent corpus.

When setting a CFS quota, set service CPU affinity as well because build concurrency depends on available parallelism. Prefer disjoint physical cores for comparison runs and flag shared placement.

Keep generated traffic on loopback. Probe effective limits in the Docker engine and keep metric collection outside the service cgroup. Preserve direct Linux measurements and distinguish VM and container network counters in portable reports.

Measure versioned startup and rollouts with the production release planner in its worker.
