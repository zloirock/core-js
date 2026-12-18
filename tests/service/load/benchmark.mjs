import { createHash } from 'node:crypto';
import { withCleanup } from './cleanup.mjs';
import { releaseNames, releasePath } from './config.mjs';
import { collectRequestFixtures, fetchWithStatus } from './clients.mjs';
import { checkServiceLogs, runGenerator, runWithReadyService, withCacheVolume } from './containers.mjs';
import { measureLoad } from './metrics.mjs';

const { chmod, mkdir, rm, writeFile } = fs.promises;
const { dirname, join } = path;

export async function runPlan(benchmark, { mode, warm, starts, rollouts }, trial, record) {
  const directory = join(benchmark.output, mode, benchmark.repeat > 1 ? `trial-${ trial }` : '');
  const run = { ...benchmark, mode, trial, directory, record };

  if (warm.length) await benchmarkTraffic(run, warm);
  if (starts.length) await withCacheVolume(run, volume => benchmarkStartup({ ...run, volume }, starts));
  for (const step of rollouts) await benchmarkRollout(run, step);
}

async function benchmarkTraffic(run, steps) {
  const { directory, mode, signal, trial, rollout } = run;
  await mkdir(directory, { recursive: true });
  await runWithReadyService(run, async (service, stats) => {
    if (rollout) await fetchWithStatus(service.url, '/status/third', {}, 404, signal);
    const fixtures = await collectRequestFixtures(service.url, mode, steps, signal);
    for (const [name, clients] of Object.entries(fixtures)) {
      signal.throwIfAborted();
      await writeFile(join(directory, `${ name }.json`), JSON.stringify(clients));
    }
    for (const step of steps) {
      signal.throwIfAborted();
      const traffic = await measureLoad(stats, samplingSignal => {
        const cancel = AbortSignal.any([signal, samplingSignal]);
        return runGenerator({ ...run, signal: cancel }, { ...service, directory, ...step });
      });
      if (rollout) traffic.publication.workerMs = await verifyPublication(run, service, fixtures.cases[0]);
      await run.record({ trial, mode, ...step, readiness: service.readiness, limits: stats.limits, ...traffic });
    }
  });
}

async function benchmarkStartup(run, starts) {
  const { mode, volume, trial } = run;
  for (const { scenario } of starts) {
    await runWithReadyService(run, async ({ id, readiness }, stats) => {
      const resources = await stats.sample();
      if (volume) await checkServiceLogs(run, id);
      await run.record({ trial, mode, scenario, readiness, limits: stats.limits, resources });
    });
  }
}

// Each publication needs a fresh service, volume and release directory state.
async function benchmarkRollout(run, step) {
  run.signal.throwIfAborted();
  const directory = join(run.directory, `${ step.scenario }-${ step.rate }`);
  const pendingManifest = join(run.releasesDir, 'third.tmp');
  const publishedManifest = join(run.releasesDir, 'third.json');
  await withCleanup(async () => {
    await writeManifest(pendingManifest, run.manifestText);
    await withCacheVolume(run, volume => benchmarkTraffic({ ...run, directory, volume, rollout: true }, [step]));
  }, () => rm(pendingManifest, { force: true }), () => rm(publishedManifest, { force: true }));
}

async function verifyPublication(run, service, client) {
  const publishedScript = await fetchWithStatus(service.url, releasePath('third'), client.headers, 200, run.signal);
  if (publishedScript.headers.get('etag') !== client.etag) throw new Error('Published script differs from the first release');
  const logs = await checkServiceLogs(run, service.id);
  const planDurations = logs.split('\n').filter(line => line.startsWith('load-plan-ms ')).map(line => Number(line.split(' ', 2)[1]));
  if (planDurations.length !== releaseNames.length + 1 || !planDurations.every(Number.isFinite)) {
    throw new Error('Expected one worker plan per release');
  }
  return planDurations.at(-1);
}

// Docker mounts only input. Its node user can have a different UID from the driver.
export async function prepareManifests(output, modules, signal) {
  signal.throwIfAborted();
  await mkdir(dirname(output), { recursive: true });
  signal.throwIfAborted();
  await mkdir(output, { mode: 0o700 });
  const input = join(output, 'input');
  const releasesDir = join(input, 'releases');
  await mkdir(releasesDir, { recursive: true });
  await chmod(input, 0o755);
  await chmod(releasesDir, 0o755);
  const manifestText = `${ JSON.stringify({ modules }, null, 2) }\n`;
  const manifest = { modules: modules.length, sha256: createHash('sha256').update(manifestText).digest('hex') };
  await writeManifest(join(input, 'manifest.json'), manifestText);
  for (const id of releaseNames) await writeManifest(join(releasesDir, `${ id }.json`), manifestText);
  return { input, releasesDir, manifestText, manifest };
}

async function writeManifest(file, text) {
  await writeFile(file, text);
  await chmod(file, 0o644);
}
