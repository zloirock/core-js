import { withCleanup } from './cleanup.mjs';
import { coversBothReleases } from './rollout.mjs';

const { join } = path;
const P99_LIMIT_MS = 50;

export async function readRevision(signal) {
  signal.throwIfAborted();
  const quiet = $({ quiet: true, signal });
  const commit = (await quiet`git rev-parse HEAD`).stdout.trim();
  signal.throwIfAborted();
  const gitStatus = (await quiet`git status --short`).stdout.trimEnd();
  return { commit, gitStatus };
}

export async function openReport(options, { output, resources, images, architectures, manifest, signal, commit, gitStatus }) {
  signal.throwIfAborted();
  const { config, hasTraffic, rates } = options;
  const host = { cpu: os.cpus()[0]?.model, platform: process.platform, arch: process.arch };
  const traffic = hasTraffic ? { generator: 'node', rates } : {};
  const report = { methodVersion: 2, commit, gitStatus, config, resources, images, architectures, ...traffic, manifest, host, runs: [] };

  await saveReport(output, report);
  console.log(`Results: ${ output }`);
  return { record, finish };

  async function record(run) {
    signal.throwIfAborted();
    report.runs.push(run);
    await saveReport(output, report);
    logRun(run);
  }

  async function finish() {
    signal.throwIfAborted();
    report.repeated = highestPassingRates(report.runs, options);
    await saveReport(output, report);
    signal.throwIfAborted();
    const html = join(output, 'report.html');
    await fs.promises.writeFile(html, renderReport(report));
    signal.throwIfAborted();
    console.log(`Report: ${ html }`);
    return { failed: hasFailedSteps(report) };
  }
}

// A failed checkpoint must leave the previous complete JSON file readable.
async function saveReport(output, report) {
  const { rename, rm, writeFile } = fs.promises;
  const temporary = join(output, 'report.json.tmp');
  await withCleanup(async () => {
    await writeFile(temporary, `${ JSON.stringify(report, null, 2) }\n`, { flush: true });
    await rename(temporary, join(output, 'report.json'));
  }, () => rm(temporary, { force: true }));
}

function hasFailedSteps({ config, runs }) {
  return runs.some(run => {
    if (!isTrafficStep(run)) return false;
    if (run.iterations === 0 || run.unexpectedRate > 0 || !coversBothReleases(run)) return true;
    return config['require-complete'] && !run.fullDelivery;
  });
}

export function highestPassingRates(runs, options) {
  verifyCompletedSteps(runs, options);
  if (options.repeat < 2) return [];
  const groups = Map.groupBy(runs.filter(isTrafficStep), run => `${ run.mode }/${ run.scenario }`);
  return Array.from(groups, ([group, steps]) => {
    let highest = null;
    for (const [rate, trials] of Map.groupBy(steps, run => run.rate)) {
      if (trials.every(meetsRateCriteria)) highest = Math.max(highest ?? 0, rate);
    }
    return { group, highest };
  });
}

// Only the final report must be complete. Keep partial JSON available after each step.
function verifyCompletedSteps(runs, { plans, repeat }) {
  if (!runs.length) throw new Error('No load steps completed');
  const remaining = new Set(runs.map(({ mode, scenario, rate, trial }) => JSON.stringify([mode, scenario, rate, trial])));
  if (remaining.size !== runs.length) throw new Error('Duplicate load step');

  for (let trial = 1; trial <= repeat; trial++) {
    for (const { mode, warm, starts, rollouts } of plans) {
      for (const { scenario, rate } of [...warm, ...starts, ...rollouts]) {
        const key = JSON.stringify([mode, scenario, rate, trial]);
        if (!remaining.delete(key)) throw new Error(`Missing load step ${ key }`);
      }
    }
  }
  if (remaining.size) throw new Error(`Unexpected load step ${ remaining.values().next().value }`);
}

function meetsRateCriteria(run) {
  const windows = run.windows ? Object.values(run.windows) : [run];
  return run.fullDelivery && coversBothReleases(run) && run.correctRate >= run.rate * 0.99
    && windows.every(step => step.iterations > 0 && p99(step) <= P99_LIMIT_MS);
}

function isTrafficStep({ scenario }) {
  return scenario !== 'cold' && scenario !== 'restart';
}

function p99(step) {
  return (step.htmlMs ?? step.scriptMs)?.['p(99)'];
}

function startupTimes({ readiness }) {
  const statuses = Object.values(readiness);
  return ['statusMs', 'baselineMs', 'warmedMs'].map(field => Math.max(...statuses.map(status => status[field])));
}

function logRun(run) {
  const label = `Trial ${ run.trial } ${ run.mode } ${ run.scenario }`;
  if (!isTrafficStep(run)) {
    const [status, baseline, warm] = startupTimes(run);
    console.log(`${ label }: status ${ status } ms, baseline ${ baseline } ms, fully warm ${ warm } ms`);
    return;
  }
  if (!coversBothReleases(run)) console.error('Insufficient traffic to both releases. Increase the rate.');
  console.log(`${ label } ${ run.rate }/s: ${ run.correct }/${ run.scheduled } correct, ${ run.dropped } dropped, `
    + `avg ${ (run.htmlMs ?? run.scriptMs).avg?.toFixed(2) ?? '-' } ms, p99 ${ p99(run)?.toFixed(2) ?? '-' } ms`);
}

export function renderReport(report) {
  const { config, resources, manifest, commit, gitStatus, runs, repeated } = report;
  const traffic = runs.filter(isTrafficStep);
  const rollouts = traffic.filter(run => run.publication);
  const starts = runs.filter(run => !isTrafficStep(run));
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Polyfill service load test</title>
${ STYLE }
<h1>Polyfill service load test</h1>
<p>${ commit.slice(0, 10) }${ gitStatus ? ' + local changes' : '' } &middot; ${ manifest.modules } modules
${ traffic.length ? `&middot; ${ config.vus } VUs` : '' } &middot; ${ config.repeat } trial(s) &middot; <a href="report.json">Raw data</a></p>
${ environmentSection(report) }
<p>Service CPUs ${ resources.serviceCpus.join(', ') } ${ traffic.length ? `&middot; Generator CPUs ${ resources.loadCpus.join(', ') }` : '' }
&middot; Requested CPU quota ${ config.cpus ?? 'none' } &middot; Requested memory limit ${ config.memory ?? 'none' }</p>
${ resources.warnings.map(warning => `<p><strong>${ warning }</strong></p>`).join('') }
${ repeated.length ? repeatedSection(repeated) : '' }
${ traffic.length ? trafficSection(traffic) : '' }
${ rollouts.length ? rolloutSection(rollouts, config) : '' }
${ starts.length ? startupSection(starts, config) : '' }
</html>\n`;
}

function table(headers, rows) {
  function row(values, tag) {
    const cells = values.map(value => `<${ tag }>${ value ?? '-' }</${ tag }>`).join('');
    return `<tr>${ cells }</tr>`;
  }
  const body = rows.map(values => row(values, 'td')).join('\n');
  return `<div><table><thead>${ row(headers, 'th') }</thead>\n<tbody>${ body }</tbody></table></div>`;
}

function trafficSection(traffic) {
  const droppedRequests = traffic.reduce((total, run) => total + run.dropped, 0);
  const stepsWithErrors = traffic.filter(run => run.unexpectedRate > 0).length;
  const rows = [];
  for (const run of traffic) {
    for (const [phase, step] of Object.entries({ ...run.windows, all: run })) {
      rows.push([run.mode, run.scenario, run.trial, run.rate, phase, step.correctRate.toFixed(1),
        `${ step.correct }/${ step.scheduled }`, step.dropped, step.iterations - step.correct,
        p99(step)?.toFixed(2), step.scheduledMs?.['p(99)']?.toFixed(2)]);
    }
  }
  return `<h2>Traffic</h2>
<p>${ traffic.length } steps &middot; ${ droppedRequests } dropped requests &middot; ${ stepsWithErrors } steps with unexpected results</p>
${ traffic.every(coversBothReleases) ? '' : '<p>Insufficient samples. At least one step or phase missed an existing release.</p>' }
${ traffic.some(run => run.scenario === 'html') ? '<p>Compare html-control (plain Express) with html (adapter enabled) at the same rate. Each request fetches only uncompressed HTML.</p>' : '' }
<p>Latency in milliseconds. Scheduled p99 includes dispatch delay.</p>
<details${ rows.length <= 12 ? ' open' : '' }><summary>Traffic by trial and phase</summary>
${ table(['Mode', 'Workload', 'Trial', 'Target/s', 'Phase', 'Correct/s', 'Correct/planned', 'Drops', 'Failures', 'HTTP p99', 'Scheduled p99'], rows) }
</details>`;
}

function environmentSection({ methodVersion, host, architectures, resources }) {
  const images = [...new Set(Object.values(architectures))].join(', ');
  const memoryGiB = (resources.dockerMemoryBytes / 1024 ** 3).toFixed(1);
  const source = resources.portable ? 'Container loopback, separate metrics probe' : 'Host network, direct Linux metrics';
  return `<p>Method ${ methodVersion } &middot; ${ host.platform }/${ host.arch } &middot; Images ${ images }
&middot; Docker sees ${ resources.cores.flat().length } CPUs and ${ memoryGiB } GiB &middot; ${ source }</p>`;
}

function repeatedSection(repeated) {
  return `<h2>Highest passing step</h2>
<p>A rate passes only if every trial delivers all requests correctly, reaches &ge;99% of the target rate including drain time,
and keeps HTTP p99 at or below ${ P99_LIMIT_MS } ms in each phase.
Only tested rates qualify. A dash means no rate passed.</p>
${ table(['Mode / workload', 'Target RPS'], repeated.map(({ group, highest }) => [group, highest])) }`;
}

function rolloutSection(rollouts, config) {
  const rows = rollouts.map(({ scenario, trial, rate, publication }) => {
    const { statusMs, workerMs, baselineMs, warmedMs } = publication;
    return [scenario, trial, rate, statusMs, workerMs.toFixed(1), baselineMs, warmedMs];
  });
  return `<h2>Third release</h2>
<p>Publication is scheduled ${ config.duration } after traffic starts. The <code>before</code> phase ends at actual publication and may include extra requests.
The <code>during</code> phase ends when the service reports full warm-up. The <code>after</code> phase lasts ${ config.duration }.
Times in ms from publication, except worker duration which includes sending the plan back. Cache uses ${ config.cache }.</p>
${ table(['Workload', 'Trial', 'Target/s', 'Discovered', 'Worker duration', 'Baseline', 'Fully warm'], rows) }`;
}

function startupSection(starts, config) {
  const rows = starts.map(run => {
    const { cpu, peakMemoryBytes } = run.resources;
    const peak = peakMemoryBytes === undefined ? '-' : (peakMemoryBytes / 1024 ** 2).toFixed(1);
    return [run.mode, run.trial, run.scenario, ...startupTimes(run), (cpu.usage_usec / 1000).toFixed(1), peak];
  });
  return `<h2>Startup</h2>
<p>Milliseconds from Docker start until all releases report status, have a baseline and finish warming up. Cache uses ${ config.cache }.</p>
${ table(['Mode', 'Trial', 'Workload', 'Status', 'Baseline', 'Fully warm', 'CPU ms', 'Peak MiB'], rows) }`;
}

const STYLE = `<style>
body{font:15px/1.5 system-ui;color:#1c3044;margin:3% auto;padding:0 2%;max-width:1200px}
summary{cursor:pointer;font-weight:600}h1,h2{letter-spacing:-.025em;margin-bottom:.2em}p{margin-top:.3em}div{overflow:auto}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;white-space:nowrap}
td,th{padding:.45em .7em;text-align:right;border-bottom:1px solid #dce5eb}th{background:#e8f3f5}
tr:hover{background:#f2f8fa}td:first-child,th:first-child{text-align:left}
</style>`;
