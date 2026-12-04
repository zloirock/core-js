// An exercise as it is written: no bundler, no polyfills, the full node realm. Its labels are what
// every other realm is held to, and a second run in the same process is what shows a fixture that
// keeps state between runs.
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspect } from 'node:util';
import { runWithDeadline } from './deadline.mjs';
import { checkResultProblem, checkRows, renderPair } from './diagnostics.mjs';

const RUN_DEADLINE_MS = 60_000;
const CHECK_FLOOR = 520;

export function assertRawCheckFloor(count, scoped = false) {
  const minimum = scoped ? 1 : CHECK_FLOOR;
  if (count < minimum) throw new Error(`raw exercise run compared ${ count } checks, under the floor of ${ minimum }`);
}

export function rawChecks(target, { repeat = false, timeout = RUN_DEADLINE_MS } = {}) {
  const name = basename(target);
  return runWithDeadline(import.meta.url, 'runRaw', [target, name, repeat], { ms: repeat ? 2 * timeout : timeout, what: `${ name } run()` });
}

async function oneRun(run, name) {
  const checks = (await run())?.checks;
  const problem = checkResultProblem(checks);
  if (problem) throw new Error(`${ name }: ${ problem }`);
  if (!checks.length) throw new Error(`${ name } returned no checks`);
  return checks;
}

// the whole row, untruncated: two runs are compared through this text
function fingerprint(check) {
  return inspect(check, { depth: Infinity, maxArrayLength: Infinity, maxStringLength: Infinity, breakLength: Infinity });
}

// Runs in the child. The comparison and the formatting stay here too, since a compared value may be
// one IPC cannot carry.
export async function runRaw(target, name, repeat) {
  const { run } = await import(pathToFileURL(target).href);
  if (typeof run !== 'function') throw new Error(`${ name } does not export run()`);
  const checks = await oneRun(run, name);
  const rows = checkRows(checks);
  if (repeat) {
    // rendered before the second run, which may change what the first one returned
    const first = checks.map(fingerprint);
    const second = (await oneRun(run, name)).map(fingerprint);
    for (let index = 0; index < Math.max(first.length, second.length); index++) {
      if (first[index] !== second[index]) {
        const [was, now] = renderPair(first[index], second[index]);
        throw new Error(`${ name } is not deterministic: check #${ index + 1 } gave ${ was } on the first run and ${ now } on the second`);
      }
    }
  }
  return rows;
}
