# Polyfill service load tests

Run from the repository root with Git, the project's Node and npm dependencies, and a local Docker daemon with Linux containers, BuildKit and cgroup v2. Use standard (rootful) Docker Engine on Linux or Docker Desktop on macOS. Rootless Docker and remote daemons are unsupported.

Docker uses bind mounts for the checkout and results. Keep colons out of both paths, including `--output`. The container's `node` user needs read access to the files in `tests/service/load` and permission to traverse that directory. The generator writes results as the user running the benchmark.

```sh
npm run test-service-load
```

The default run measures warmed script delivery across all four modes at 50, 200 and 400 requests per second for 15 seconds each. To check all scenarios at low traffic (21 steps, including disk restarts), run

```sh
npm run test-service-load -- --mode=all --scenarios=200,304,html,cold,rollout,rollout-304 \
  --cpus=1 --memory=1g --cache=disk --rates=10 --duration=2s --repeat=1 --require-complete
```

Run `npm run zxi -- tests/service/load/check.mjs` offline to check scheduling, metrics, report checkpoints and failure handling without Docker or traffic. Use the 21-step run above to check image builds, mounts, networking and delivery together.

## Select a workload

Both `--mode` and `--scenarios` accept comma-separated lists. Each explicit selection needs at least one compatible counterpart. The default `--mode=all` skips incompatible modes.

| Mode | Script URL | Default scenarios | Optional scenarios |
| --- | --- | --- | --- |
| `express-bundle` | Immutable URL from the page | `200` | `html,cold` |
| `express-fixed` | `/__core-js/polyfills.js` | `200,304` | `html,cold` |
| `container` | `/polyfills.js` | `200,304` | `cold` |
| `releases` | `/polyfills/first.js` and `/polyfills/second.js` | `200,304` | `cold,rollout,rollout-304` |

`200` sends unconditional GETs. `304` sends matching ETags. The Node generator preopens keep-alive connections and rotates through seven client profiles with their own User-Agent and Accept-Encoding headers. Calibration fetches each script once. The generator sends conditional requests during warm-up and measurement for revalidation workloads. Each response must match the calibrated status, ETag, encoding and wire body size. Functional service tests cover polyfill selection and bundle contents.

**HTML.** Each Express rate pairs `html-control` (before middleware) with `html` (through the adapter) in one warmed process. Both serve the same buffered and streamed pages without compression. The generator compares page bytes with the calibrated HTML. Compare pairs at the same delivered rate. The cost includes routing and the injected tag. HTML-only runs also skip script calibration.

**Startup.** `cold` starts one fresh process per mode and trial without traffic. With `--cache=disk`, `cold` starts with an empty volume and `restart` mounts the same volume in a new container. Times include Docker startup and polling at roughly 50 ms intervals. The driver records the first successful status response (`statusMs`), baseline readiness (`baselineMs`) and full warm-up (`warmedMs`) for each release. The console and HTML report show the latest time across releases for each milestone. The driver samples CPU and memory after warm-up without fetching scripts or pages. Functional tests cover bundle reuse and repair.

**Publication.** Each rollout starts two warmed releases and alternates requests between them. After `--duration`, the generator publishes a third copy of the manifest and continues until full readiness plus another `--duration`. Use `rollout` for GETs or `rollout-304` for revalidation. After warm-up the driver checks the new route against the first release's ETag for the Chrome profile. Disk rollouts use a fresh volume per step. Warm traffic always uses memory.

## Compare configurations

```sh
npm run test-service-load -- --mode=releases --scenarios=200 \
  --manifest=tests/service/load/manifest-three.json --cpus=2 --memory=2g \
  --rates=11000,12000,13000 --duration=30s --repeat=3 --vus=512
```

- `--manifest` accepts the container manifest format. The driver validates module names and removes duplicates before building images. The default fixture has 25 modules. The larger fixture uses the modules from the Three.js demo that are available in core-js v4.
- `--rates` sets target requests per second. `--duration` accepts whole seconds or minutes. `--vus` limits concurrent requests across workers (default 128). `--repeat` repeats the entire plan (default 1).
- Run each resource configuration separately. By default the driver requests no CPU quota or memory limit. The HTML report lists requested limits. See `runs[].limits` in `report.json` for the container settings and any visible parent cgroup limits. `--cpus` accepts fractional quotas and pins the service to the rounded-up CPU count unless you supply a wider mask with `--service-cpus`. `--memory` accepts MiB or GiB (`512m`, `2g`) and disables swap.
- Automatic placement splits physical cores between service and generator, keeping SMT siblings together when possible. Startup alone reserves no generator cores. Use `--service-cpus=0,1` and/or `--load-cpus=2-3` to pin CPU IDs. Check placement warnings and effective limits before comparing results.
- For disk startup and publication steps, the driver rejects a run if the service logs a fallback to memory-only caching.
- `--reuse-images` skips builds. Use it only when source and dependencies are unchanged. The driver resolves local image tags once and starts containers by image ID. Rebuild once if your Express image predates the runtime ID label.

The standalone service, generator and probes share the [production image](../../../packages/core-js-service-container/Dockerfile). Express modes build a [second image](Dockerfile) from that local image and install the locked test dependencies inside Docker. Both Dockerfiles use [symbolic COPY modes](https://docs.docker.com/reference/dockerfile/#copy---chmod) from Dockerfile syntax 1.14 or later. Run one benchmark at a time and avoid rebuilding these images during a run. Use a builder with access to the local image store. Rebuild without `--reuse-images` if the runtime changed since the last Express build.

The driver bypasses the HTTP proxy for `127.0.0.1` during readiness checks and calibration. It preserves existing proxy exclusions.

On **Linux** with readable container cgroups, the driver uses host networking and reads host metrics directly. Otherwise, including **macOS with Docker Desktop**, share the checkout and output directory with Docker. Prefer native images. The driver publishes a random loopback port for calibration and readiness. Measured traffic stays on the service's container loopback. An external observer needs access to its PID and network namespaces and `--cgroupns=host`. The driver checks the service limits and visible parent cgroup quotas. Unverifiable requested limits stop the run. VM CPU IDs cannot guarantee physical isolation on the host.

## Read the results

Open `report.html` in the new `--output` directory (default under `.work/service-load/`). The driver atomically replaces `report.json` after every step and verifies the complete plan before rendering HTML. Raw generator summaries stay alongside the report.

With at least two trials, the highest passing rate requires **every trial** to deliver all requests correctly, reach 99% of target over the whole step including drain time (`correctRate`), and keep HTTP p99 at or below 50 ms in every phase. This ranks tested rates only.

- `scriptMs` and `htmlMs` include errors and timeouts. `scheduledMs` includes dispatch delay. Drops reflect a missed 100 ms dispatch deadline (`schedulerMiss`) or exhausted slots (`concurrencyMiss`). Check generator CPU usage before attributing drops to the service.
- `generator.cpuCores` averages CPU usage from the 100 ms start delay until the traffic window has ended and all worker results have arrived.
- Rollout windows group requests by scheduled send time. The middle window includes discovery, planning and builds. The production planning worker's `workerMs` overlaps this interval.
- Resource samples are about 500 ms apart. Memory peaks cover the container lifetime. Native `hostDelta` includes unrelated activity. Portable reports separate VM CPU pressure (`vmDelta`) from service network counters (`networkDelta`).
- Unexpected responses, zero completed requests or missing traffic to either original release in any phase fail the command. `--require-complete` also fails on drops. A sampling failure cancels traffic.

Docker commands have a 60-second deadline. Each image build gets 20 minutes. Generator deadlines add the traffic duration, including both intervals and a 120-second readiness allowance for rollouts. Observer requests time out after 10 seconds.
