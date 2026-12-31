const suites = [
  'container-http.mjs',
  'container-image.mjs',
  'container-lifecycle.mjs',
  'container-manifest.mjs',
  'container-plan-worker.mjs',
  'container-releases.mjs',
  'container-config.mjs',
  'target.mjs',
  'user-agents.mjs',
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
  'warn.mjs',
  'types.mjs',
];

// Windows terminates children when sent SIGINT or SIGTERM through child_process.kill.
if (process.platform === 'win32') echo('Skipping container process tests on Windows (signal handling)');
else suites.push('container-process.mjs');
if (process.env.RUN_SERVICE_DOCKER_TEST !== '1') echo('Skipping Docker image tests (set RUN_SERVICE_DOCKER_TEST=1 to include them)');

const failures = [];
for (const suite of suites) {
  function unfinished() {
    console.error(`Service test did not finish: ${ suite }`);
    process.exitCode = 1;
  }
  process.once('beforeExit', unfinished);
  try {
    await import(`./${ suite }`);
  } catch (error) {
    console.error(suite, error);
    failures.push(suite);
  } finally {
    process.off('beforeExit', unfinished);
  }
}

if (failures.length) throw new Error(`Service tests failed: ${ failures.join(', ') }`);
echo(chalk.green('service tested'));
