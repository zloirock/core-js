// The exercises run raw - no bundler, no polyfills, full node realm - so a red artifact can be blamed
// on the toolchain rather than on the fixture. Each exercise runs in a child process under a deadline.
//
// Usage:  npm run test-e2e-libs-check-exercise [exercisePathOrLibName]
import './suite-tests.mjs';
import { errorReason } from './diagnostics.mjs';
import { librariesMatching } from './libraries.mjs';
import { resolveExercisePath } from './paths.mjs';
import { rawChecks } from './raw-exercise.mjs';

const { basename } = path;
const { cyan, green, red } = chalk;

process.on('unhandledRejection', reason => {
  throw new Error(`unhandled rejection - ${ errorReason(reason) }`, { cause: reason });
});

const [arg] = argv._.map(String);
// a separator decides: an absolute path cannot be without one, and a library name cannot carry one
const looksLikePath = arg !== undefined && /[/\\]/.test(arg);
const targets = looksLikePath ? [await resolveExercisePath(arg)] : librariesMatching(arg).map(lib => lib.exercise);

if (arg !== undefined) echo(red(`SCOPED RUN: ${ cyan(arg) } only - not a full verification`));
echo(green(`exercises (raw): ${ cyan(targets.length) } target(s) - ${ cyan(targets.map(target => basename(target)).join(', ')) }`));

let total = 0;
let failing = 0;
const broken = [];
for (const target of targets) {
  const name = basename(target);
  echo(green(`\n${ cyan(name) }`));
  let checks;
  try {
    checks = await rawChecks(target, { repeat: true });
  } catch (error) {
    broken.push(name);
    echo(red(`FAIL ${ cyan(name) } did not run: ${ errorReason(error) }`));
    continue;
  }
  const failingChecks = checks.filter(check => !check.pass);
  total += checks.length;
  failing += failingChecks.length;
  for (const check of checks) {
    echo((check.pass ? green : red)(check.pass ? `ok   ${ cyan(check.label) }` : `FAIL ${ check.failure }`));
  }
  echo((failingChecks.length ? red : green)(`${ cyan(checks.length) } checks, ${ cyan(failingChecks.length) } failing`));
}

echo((failing || broken.length ? red : green)(`\ntotal: ${ cyan(total) } checks across `
  + `${ cyan(targets.length) } exercise(s), ${ cyan(failing) } failing`
  + `${ broken.length ? `, ${ cyan(broken.length) } exercise(s) did not run: ${ cyan(broken.join(', ')) }` : '' }`));
if (failing || broken.length) process.exitCode = 1;
