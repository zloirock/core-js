// Probes of the child-process realms, run by `suite-tests.mjs` under a bare `node`.
import { deepEqual, match, rejects } from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preflight } from './preflight.mjs';
import { rawChecks } from './raw-exercise.mjs';
import { runStripped, strippedFails, strippedLeg } from './stripped-realm.mjs';

const { run: highlight } = await import('./exercises/highlight.mjs');
const hljs = createRequire(new URL('./exercises/highlight.mjs', import.meta.url))('highlight.js');
hljs.unregisterLanguage('ada');
const grammar = highlight().checks.find(check => check.label === 'grammar_registry');
deepEqual(grammar.actual, { missing: ['ada'], unexpected: [] });
deepEqual(grammar.pass, false);
hljs.getLanguage('abnf').unicodeRegex = true;
const compiled = highlight().checks.find(check => check.label === 'compiled');
deepEqual(compiled.actual.skipped, ['abnf', 'haskell', 'python', 'xml']);
deepEqual(compiled.pass, false);

// a bundle may leave a timer running and compare what IPC cannot carry
const cyclic = 'const value = { large: 1n }; value.self = value;'
  + 'this.E2E = { run() { setInterval(() => {}, 60000); return { checks: [{ label: "ok", pass: true, actual: value, expected: value }] }; } };';
deepEqual(await preflight(cyclic, 'ipc'), [{ label: 'ok', pass: true, failure: null }]);
await rejects(preflight('this.E2E = { run() { return { checks: [{ label:"x", pass: Object(true) }] }; } };', 'type'), /malformed check/);
await rejects(preflight('this.E2E = { run() { Promise.reject(new Error("late")); return { checks: [] }; } };', 'reject'), /unhandled rejection - late/);

const scratch = await mkdtemp(join(process.argv[2] || tmpdir(), 'core-js-e2e-probe-'));
let caseId = 0;
async function raw(source, options) {
  const file = join(scratch, `case-${ ++caseId }.mjs`);
  await writeFile(file, source);
  return rawChecks(file, options);
}
try {
  const ok = 'return { checks: [{ label: "ok", pass: true }] };';
  await rejects(() => raw('export function run() { process.exit(23); }'), /exited with code 23 without a result/);
  // Windows reports a numeric exit code when a process terminates itself with SIGTERM.
  if (process.platform !== 'win32') {
    await rejects(() => raw('export function run() { process.kill(process.pid, "SIGTERM"); }'), /exited with SIGTERM without a result/);
  }
  // an exercise's own messages do not settle the run
  deepEqual(await raw(`export function run() { process.send({ type: "progress" }); ${ ok } }`), [{ label: 'ok', pass: true, failure: null }]);
  await rejects(() => raw('export function run() { for (;;) {} }', { timeout: 500 }), /run\(\) did not finish within 500ms/);
  await rejects(() => raw('export const walk = 1;'), /does not export run\(\)/);
  await rejects(() => raw('export function run() { return { checks: [] }; }'), /returned no checks/);
  const checker = `import { checker } from ${ JSON.stringify(new URL('./exercises/checks.mjs', import.meta.url).href) };`;
  deepEqual(
    await raw(`${ checker } export function run() { const result = checker(); result.check("red", [1, 2], [1, 3]); return result; }`),
    [{ label: 'red', pass: false, failure: 'red actual=at [1] 2 expected=at [1] 3' }],
  );
  // two runs in one process must agree: on the verdicts and on the values, a mutated first result included
  deepEqual(await raw(`export function run() { ${ ok } }`, { repeat: true }), [{ label: 'ok', pass: true, failure: null }]);
  for (const body of [
    'let n = 0; export function run() { return { checks: [{ label: "row", pass: true, actual: ++n }] }; }',
    'let pass = false; export function run() { pass = !pass; return { checks: [{ label: "row", pass, actual: 1 }] }; }',
    'const actual = { n: 0 }; export function run() { actual.n++; return { checks: [{ label: "row", pass: true, actual }] }; }',
    'let n = 0; export function run() { const row = { label: "row", pass: true }; return { checks: n++ ? [row, { label: "more", pass: true }] : [row] }; }',
  ]) {
    await rejects(() => raw(body, { repeat: true }), /is not deterministic/);
  }
} finally {
  try {
    await rm(scratch, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ scratch }: ${ error.message }`);
  }
}

const expected = ['ok'];
function run(code, timeout) {
  return strippedLeg(code, 'probe', expected, timeout);
}
const expired = /probe in the stripped realm did not finish within 500ms/;
const timeout = await run('for (;;) {}', 500);
match(timeout.reason, expired);
deepEqual(strippedFails(timeout, 'pre'), true);
const startupOptions = process.env.NODE_OPTIONS;
try {
  process.env.NODE_OPTIONS = `${ startupOptions || '' } --import="data:text/javascript,await new Promise(r=>setTimeout(r,750))"`;
  const afterStartup = await run('this.E2E={run:function(){Array.from([]);}}', 500);
  match(afterStartup.reason, /Array.from is not a function/);
} finally {
  if (startupOptions === undefined) delete process.env.NODE_OPTIONS;
  else process.env.NODE_OPTIONS = startupOptions;
}
const helperError = await run('this.E2E = {run: function () { Array.from([]); }}');
match(helperError.reason, /Array.from is not a function/);
deepEqual(strippedFails(helperError, 'pre'), false);
deepEqual(strippedFails(helperError, 'post'), true);
match((await run('this.E2E = {run: function () { for (;;) {} }}', 500)).reason, expired);
const unsettled = 'this.E2E = {run: function () { return {then: function () {}}; }}';
match((await run(unsettled, 500)).reason, expired);
const valid = 'this.E2E = {run: function () { return {then: function (resolve) {'
  + 'setInterval(function () {}, 60000); setTimeout(function () { resolve({checks:[{label:"ok",pass:true}]}); }, 0);'
  + '}}; }}';
deepEqual(await run(valid), { ok: true, count: 1 });
const missingQueueMicrotask = 'this.E2E={run:function(){queueMicrotask(function(){});'
  + 'return {checks:[{label:"ok",pass:true}]};}}';
await rejects(runStripped(missingQueueMicrotask, 'probe', expected), { name: 'ReferenceError', message: /queueMicrotask is not defined/ });
match((await run(missingQueueMicrotask)).reason, /queueMicrotask is not defined/);
const late = 'this.E2E={run:function(){function later(n){'
  + 'if(n)setTimeout(function(){later(n-1);},0);else setInterval(function(){},60000);'
  + '}later(3);return {checks:[{label:"ok",pass:true}]};}}';
deepEqual(await run(late), { ok: true, count: 1 });
const callbackError = 'this.E2E={run:function(){setTimeout(function(){setTimeout(function(){setTimeout(function(){'
  + 'setTimeout(function(){setTimeout(function(){Promise.resolve();},0);},0);},0);},0);},0);'
  + 'return {checks:[{label:"ok",pass:true}]};}}';
match((await run(callbackError)).reason, /Promise is not defined/);
const fifthTurnRejection = 'this.E2E={run:function(){setTimeout(function(){setTimeout(function(){setTimeout(function(){'
  + 'setTimeout(function(){setTimeout(function(){onunhandledrejection({reason:new Error("queued pure rejection")});'
  + '},0);},0);},0);},0);},0);return {checks:[{label:"ok",pass:true}]};}}';
match((await run(fifthTurnRejection)).reason, /unhandled rejection - queued pure rejection/);
const timerError = 'this.E2E={run:function(){setTimeout(function(){throw Error("queued timer")},0);'
  + 'return {checks:[{label:"ok",pass:true}]};}}';
match((await run(timerError)).reason, /queued timer/);
await rejects(preflight(timerError, 'timer'), /queued timer/);
const latePromise = 'this.E2E={run:function(){'
  + '(async function () { for (var i = 0; i < 25; i++) await 0; setInterval(function () {}, 60000); })();'
  + 'return {checks:[{label:"ok",pass:true}]};}}';
deepEqual(await run(latePromise), { ok: true, count: 1 });
const stalledMicrotask = 'this.E2E={run:function(){return {then:function(){for (;;) {}}};}}';
match((await run(stalledMicrotask, 500)).reason, expired);
// A raw Promise read would succeed in the pre-flight, but the stripped realm removes it.
for (const schedule of ['setTimeout', 'setInterval']) {
  const broken = `this.E2E={run:function(){return {then:function(){${
    schedule }(function(){Promise.resolve();},0);`
    + '}};}}';
  match((await run(broken)).reason, /Promise is not defined/);
  const stalled = `this.E2E={run:function(){return {then:function(){${
    schedule }(function(){for (;;) {}},0);`
    + '}};}}';
  match((await run(stalled, 500)).reason, expired);
}
// the failed checks are counted by index: the array and its methods belong to the realm of the bundle
const hiding = 'Array.prototype.filter=function(){return [];};'
  + 'this.E2E={run:function(){return {checks:[{label:"ok",pass:false,actual:1,expected:2}]};}}';
const hidden = await run(hiding);
deepEqual([strippedFails(hidden, 'pre'), hidden.reason], [true, '1/1 failed']);
const truncated = 'this.E2E={run:function(){return {checks:[]};}}';
const loss = await run(truncated);
match(loss.reason, /expected "ok" from the raw exercise, got no check/);
deepEqual(strippedFails(loss, 'pre'), true);
const malformed = 'this.E2E={run:function(){return {checks:[{label:"ok",pass:"false"}]};}}';
const bad = await run(malformed);
match(bad.reason, /malformed check at index 0/);
deepEqual(strippedFails(bad, 'pre'), true);
deepEqual(await run(valid), { ok: true, count: 1 });
