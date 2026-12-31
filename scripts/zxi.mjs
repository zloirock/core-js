const { dirname, resolve } = path;
const { pathExists } = fs;
const { cwd, env } = process;
const entry = typeof __filename === 'string' ? __filename : process.argv[1];
const self = process.argv.findIndex(arg => resolve(arg) === entry);
// Keep arguments after -- literal, including numbers and flags.
const literal = self !== -1 && process.argv.includes('--', self + 1);
if (literal) updateArgv(process.argv.slice(self + 1), { '--': true });
const { _: args } = argv;
const { cyan, green } = chalk;
const options = { cd: false, time: false };

while (options[args[0]] === false) options[args.shift()] = true;

if (literal) args.push(...argv['--']);
const FILE = args.shift();
const DIR = dirname(FILE);

$.verbose = true;

if (await pathExists(`${ DIR }/package.json`)) {
  await $({ cwd: DIR })`npm install \
    --no-audit \
    --no-fund \
    --lockfile-version=3 \
    --loglevel=error \
    --force \
  `;

  $.preferLocal = [resolve(DIR), cwd()];
}

if (options.cd) cd(DIR);

env.FORCE_COLOR = '1';

// --- idle stdin ---
// Node materializes `process.stdin` REF'd, and a transient read anywhere in a run's dependency
// graph leaves that handle ref'd with no consumer on it. Behind a pipe that never closes - the
// stdin every `run-s` member is handed - the finished process then stays up on an input it is not
// reading, which is measured: a runner printing its own success and then living for over an hour.
// No script started this way takes input, so the bootstrap releases an idle stdin once the script
// is done; a stream something is still reading is left exactly as it is
function releaseIdleStdin() {
  const { stdin } = process;
  if (stdin.readableFlowing === true) return;
  if (stdin.listenerCount('data') || stdin.listenerCount('readable')) return;
  stdin.unref?.();
}

// Node only checks for unsettled top-level await in its entry point, which is zx.
function reportUnfinishedScript() {
  process.stderr.write(`Unsettled top-level await in ${ FILE }\n`);
  process.exitCode ||= 13;
}

// The script can resume after beforeExit. Wait for exit to report a pending import.
function onBeforeExit() {
  process.prependOnceListener('exit', reportUnfinishedScript);
}

process.once('beforeExit', onBeforeExit);
const start = Date.now();

try {
  await import(`../${ FILE }`);
} finally {
  process.off('beforeExit', onBeforeExit);
  process.off('exit', reportUnfinishedScript);
  releaseIdleStdin();
}

if (options.time) echo(green(`\n${ FILE } took ${ cyan((Date.now() - start) / 1000) } seconds`));
