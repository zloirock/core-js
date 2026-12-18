import { loadManifest } from '@core-js/service-container/manifest.js';
import { prepareManifests, runPlan } from './benchmark.mjs';
import { bypassLoopbackProxy } from './clients.mjs';
import { parseConfig } from './config.mjs';
import { probeDockerHost } from './containers.mjs';
import { prepareImages } from './docker.mjs';
import { openReport, readRevision } from './report.mjs';
import { resolveResources } from './resources.mjs';

$.verbose = false;
const shutdown = new AbortController();
process.once('SIGINT', () => shutdown.abort());
process.once('SIGTERM', () => shutdown.abort());

const options = parseConfig(argv['--'] ?? []);
const { signal } = shutdown;
const modules = await loadManifest(options.config.manifest ?? path.join(import.meta.dirname, 'manifest.json'));
const revision = await readRevision(signal);
const images = await prepareImages(options, signal);
const benchmark = await prepareBenchmark(images);
const report = await openReport(options, benchmark);

bypassLoopbackProxy(process.env);
for (let trial = 1; trial <= options.repeat; trial++) {
  for (const plan of options.plans) {
    signal.throwIfAborted();
    await runPlan(benchmark, plan, trial, report.record);
  }
}

const { failed } = await report.finish();
if (failed) process.exitCode = 1;

async function prepareBenchmark(imageInfo) {
  const { config, limits, vus, repeat, hasTraffic } = options;
  const output = path.resolve(config.output);
  const resources = resolveResources(limits, await probeDockerHost(imageInfo.runtimeImageId, signal), hasTraffic);
  const { serviceCpus, loadCpus } = resources;
  const generatorPlacement = hasTraffic ? `, generator CPUs ${ loadCpus }` : '';
  console.log(`Service CPUs ${ serviceCpus }${ generatorPlacement }, CPU quota ${ config.cpus ?? 'none' }, memory limit ${ config.memory ?? 'none' }`);
  for (const warning of resources.warnings) console.warn(warning);

  const manifests = await prepareManifests(output, modules, signal);
  return { ...imageInfo, ...revision, ...manifests, resources, cache: config.cache, duration: config.duration, vus, repeat, signal, output };
}
