const suites = [
  'container-http.mjs',
  'container-image.mjs',
  'container-lifecycle.mjs',
  'container-manifest.mjs',
  'container-plan-worker.mjs',
  'container-releases.mjs',
  'container-settings.mjs',
  'target.mjs',
  'user-agents.mjs',
  'invariants.mjs',
  'targets.mjs',
  'buckets.mjs',
  'matcher.mjs',
  'resolver.mjs',
  'traffic-shares.mjs',
  'configure.mjs',
  'builder.mjs',
  'bundles.mjs',
  'warm.mjs',
  'build-plan.mjs',
  'serve.mjs',
  'script-tag.mjs',
  'adapter-express.mjs',
  'warn.mjs',
  'types.mjs',
];

// Windows terminates children when sent SIGINT or SIGTERM through child_process.kill.
if (process.platform !== 'win32') suites.push('container-process.mjs');

const failures = [];
for (const suite of suites) {
  try {
    await import(`./${ suite }`);
  } catch (error) {
    failures.push(new Error(suite, { cause: error }));
  }
}

if (failures.length) throw new AggregateError(failures, 'Service tests failed');
echo(chalk.green('service tested'));
