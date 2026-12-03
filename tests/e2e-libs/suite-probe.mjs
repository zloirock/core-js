import { deepEqual, doesNotMatch, match, rejects, throws } from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preflight } from './preflight.mjs';
import { CHILD_STOP_TIMEOUT_MS, runWithDeadline, waitWithin } from './deadline.mjs';
import { errorReason } from './diagnostics.mjs';
import { rawChecks, runRaw } from './raw-exercise.mjs';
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

const getter = 'this.E2E={run(){let reads=0; return {checks:[{label:"x",get pass(){return reads++ > 0;}}]};}};';
deepEqual((await preflight(getter, 'single-read'))[0].pass, false);
deepEqual((await strippedLeg(getter, 'single-read', ['x'])).checksFailed, true);
const longLabel = '\u{1F30D}'.repeat(40_000);
const bundle = 'console.log("library ready"); const value = { large: 1n }; value.self = value;'
  + `this.E2E = { run() { setInterval(() => {}, 60000); return { checks: [{ label: ${
    JSON.stringify(longLabel) }, pass: true, actual: value, expected: value }] }; } };`;
deepEqual(await preflight(bundle, 'ipc'), [{ label: longLabel, pass: true, failure: null }]);
await rejects(preflight('this.E2E = { run() { return { checks: [{ label:"x", pass: Object(true) }] }; } };', 'type'), /malformed check/);
await rejects(preflight('this.E2E = { run() { Promise.reject(new Error("late")); return { checks: [] }; } };', 'reject'), /unhandled rejection - late/);

const scratch = await mkdtemp(join(process.argv[2] || tmpdir(), process.argv[2] ? 'deadline-' : 'core-js-e2e-probe-'));
try {
  const stalled = join(scratch, 'stalled.mjs');
  await writeFile(stalled, 'export function run() { process.exit(23); }');
  await rejects(rawChecks(stalled), /exited with code 23 without a result/);
  // Windows reports a numeric exit code when a process terminates itself with SIGTERM.
  if (process.platform !== 'win32') {
    await writeFile(stalled, 'export function run() { process.kill(process.pid, "SIGTERM"); }');
    await rejects(rawChecks(stalled), /exited with SIGTERM without a result/);
  }
  const progress = join(scratch, 'progress.mjs');
  await writeFile(progress, 'export function run() { process.send({ action: "progress" });'
    + 'return { checks: [{ label: "ok", pass: true }] }; }');
  deepEqual(await rawChecks(progress), [{ label: 'ok', pass: true, failure: null }]);
  await writeFile(stalled, 'export function run() { process.send({ waiting: process.pid });'
    + 'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30000); }');
  const supervised = fork(new URL('./deadline-child.mjs', import.meta.url), { execArgv: [] });
  const exited = once(supervised, 'exit');
  const waiting = new Promise(resolve => supervised.on('message', message => {
    if (message.waiting) resolve(message.waiting);
  }));
  let exercisePid;
  try {
    supervised.send({ module: pathToFileURL(stalled).href, method: 'run', args: [] });
    exercisePid = await waitWithin(waiting, 5000);
    if (!exercisePid) throw new Error('exercise never entered the blocking call');
    supervised.disconnect();
    deepEqual(await waitWithin(exited, CHILD_STOP_TIMEOUT_MS), [0, null]);
    throws(() => process.kill(exercisePid, 0), { code: 'ESRCH' });
    exercisePid = undefined;
  } finally {
    if (supervised.exitCode === null && supervised.signalCode === null) supervised.kill('SIGKILL');
    if (exercisePid) {
      try {
        process.kill(exercisePid, 'SIGKILL');
      } catch (error) {
        if (error.code !== 'ESRCH') console.warn('could not stop supervised exercise:', error.message);
      }
    }
    await exited;
  }
  const observed = join(scratch, 'observed.mjs');
  let caseId = 0;
  // Pure snapshot/determinism cases run in-process on unique files so ESM caching never shares state across calls.
  async function runRawSource(source, { repeat = false, name = 'observed.mjs' } = {}) {
    const file = join(scratch, `case-${ ++caseId }.mjs`);
    await writeFile(file, source);
    return runRaw(file, name, repeat, () => { /* repeat hook unused in in-process probe */ });
  }
  deepEqual(await runRawSource('export function run() { let reads = 0; const actual = new Proxy([1], {'
    + ' get(target, key) { if (key === "length" && ++reads > 1) throw Error("read length twice"); return target[key]; }'
    + ' }); return { checks: [{ label: "array", pass: true, actual }] }; }', { repeat: true }), [{ label: 'array', pass: true, failure: null }]);
  await rejects(() => runRawSource('let length = 0; export function run() { const observedLength = length++;'
    + 'const actual = new Proxy([42], { get(target, key) { return key === "length" ? observedLength : target[key]; } });'
    + 'return { checks: [{ label: "array", pass: true, actual }] }; }', { repeat: true }), /at .*length.*0 on the first run and at .*length.*1 on the second/);
  await writeFile(observed, 'export function run() { const actual = new Array(0xffffffff);'
    + 'Object.defineProperty(actual, 42, { value: 1 });'
    + 'return { checks: [{ label: "sparse", pass: true, actual }] }; }');
  deepEqual(await rawChecks(observed, { repeat: true, timeout: 2000 }), [{ label: 'sparse', pass: true, failure: null }]);
  await writeFile(observed, 'const names = Object.getOwnPropertyNames; const actual = []; let reads = 0;'
    + 'for (let i = 0; i < 1024; i++) actual[i * 2048] = { nested: { n: i } };'
    + 'Object.getOwnPropertyNames = value => {'
    + 'if (value === actual && ++reads > 8) throw Error("repeated sparse enumeration"); return names(value); };'
    + 'export function run() { return { checks: [{ label: "records", pass: true, actual }] }; }');
  deepEqual(await rawChecks(observed, { repeat: true }), [{ label: 'records', pass: true, failure: null }]);
  // One accessor can add a distant slot. Finding it must not require probing every hole.
  await writeFile(observed, 'const actual = []; let version = 0;'
    + 'for (let i = 0; i < 1024; i++) actual[i * 1024] = i;'
    + 'Object.defineProperty(actual, 0, { get() { actual[900001] = version; return 0; } });'
    + 'const descriptor = Object.getOwnPropertyDescriptor; let probes = 0;'
    + 'Object.getOwnPropertyDescriptor = (target, key) => {'
    + 'if (target === actual && ++probes > 8192) throw Error("unbounded sparse probes"); return descriptor(target, key); };'
    + 'export function run() { version++; return { checks: [{ label: "sparse getter", pass: true, actual }] }; }');
  await rejects(rawChecks(observed, { repeat: true }), /900001.*1 on the first run.*2 on the second/);
  for (const actualCode of [
    'new Proxy([1, ++value], { ownKeys: () => ["0", "length"] })',
    'Object.defineProperty(Array(2), "0", { get() { this[1] = ++value; return 1; } })',
    'Object.assign(Array(0xffffffff), { 0: { inner: { get field() { actual[1] = ++value; return null; } } } })',
    'Object.assign(Array(0xffffffff), { 0: { toJSON() { actual[1] = ++value; return null; } } })',
  ]) {
    await writeFile(observed, `let value = 1; export function run() { const actual = ${ actualCode
    }; return { checks: [{ label: "index", pass: true, actual }] }; }`);
    await rejects(rawChecks(observed, { repeat: true, timeout: 2000 }), /index.*at \[1\] 2 on the first run and at \[1\] 3 on the second/);
  }
  await rejects(() => runRawSource('let count = 0; export function run() { const actual = new Array(1000000);'
    + 'if (++count === 2) Object.defineProperty(actual, 42, { value: undefined });'
    + 'return { checks: [{ label: "sparse", pass: true, actual }] }; }', { repeat: true }), /'sparse' gave.*42.*<missing>.*undefined/);
  const tagUnavailable = 'export function run() {'
    + 'const actual = { get [Symbol.toStringTag]() { throw Error("tag unavailable"); } };'
    + 'return { checks: [{ label: "mismatch", pass: false, actual, expected: {} }] }; }';
  deepEqual(await runRawSource(tagUnavailable, { repeat: true }), await runRawSource(tagUnavailable));
  const checkerImport = `import { checker } from ${
    JSON.stringify(new URL('./exercises/checks.mjs', import.meta.url).href) };`;
  for (const label of ['cost', 'Symbol.for("cost")']) {
    const key = label === 'cost' ? 'cost' : `[${ label }]`;
    const [row] = await runRawSource(`${ checkerImport }export function run() { const result = checker();`
      + ` result.check("price", { get ${ key }() { throw Error("unreadable cost"); } }, {}); return result; }`, { repeat: true });
    deepEqual(row.pass, false);
    match(row.failure, /price.*cost.*<accessor>.*<missing>/);
  }
  await rejects(() => runRawSource(`${ checkerImport }let price = 0; export function run() { const result = checker();`
    + ' result.check("price", { price: ++price, get cost() { throw Error("unreadable"); } }, { price: 0, cost: null });'
    + ' return result; }', { repeat: true }), /price.*1 on the first run.*2 on the second/);
  deepEqual(await runRawSource('export function run() { let reads = 0; const difference = {'
    + ' get pair() { if (++reads > 1) throw Error("read the recorded pair twice"); return [1, 2]; } };'
    + ' return { checks: [{ label: "captured", pass: false, difference }] }; }', { repeat: true }), [{ label: 'captured', pass: false, failure: 'captured actual=1 expected=2' }]);
  // The checker observes a different price each run. Both later snapshots read the same value.
  await rejects(() => runRawSource(`${ checkerImport }let version = 0; export function run() { const result = checker(); let reads = 0; version++;`
    + ' result.check("quote", { get price() { return ++reads === 1 ? version : 7; } }, { price: 0 });'
    + ' return result; }', { repeat: true }), /quote.*reported at \[price\].*1 on the first run.*2 on the second/);
  await rejects(() => runRawSource(`${ checkerImport }let version = 0; export function run() { const result = checker(); let reads = 0; version++;`
    + ' result.check("quote", { get price() { return ++reads === 1 ? "x".repeat(4096) + version : "stable"; } }, { price: 0 });'
    + ' return result; }', { repeat: true }), /quote.*reported.*offset 4096.*1.*first run.*offset 4096.*2.*second/);
  const stable = await runRawSource(`${ checkerImport }let version = 0; export function run() { const result = checker();`
    + ' const extra = ++version === 1 ? { a: 1, b: 2 } : { b: 2, a: 1 };'
    + ' result.check("order", { extra }, {}); result.check("error", { extra: new Error("bad input") }, {}); return result; }', { repeat: true });
  deepEqual(stable.map(check => check.pass), [false, false]);
  match(stable[1].failure, /bad input/);
  // Replaying the root getter changes the object the checker already observed.
  const replayGetter = `${ checkerImport }export function run() { const result = checker(); const item = { price: 1 }; let reads = 0;`
    + ' result.check("price", { get item() { if (++reads > 1) item.price = 2; return item; } }, { item: null }); return result; }';
  const originalPrice = await runRawSource(replayGetter);
  match(originalPrice[0].failure, /price: 1/);
  deepEqual(await runRawSource(replayGetter, { repeat: true }), originalPrice);
  const partialSource = `${ checkerImport }let version = 0; export function run() { const result = checker(); let reads = 0;`
    + ' const item = new Proxy({ before: 1, opaque: 0, price: ++version }, { getOwnPropertyDescriptor(target, key) {'
    + ' if (key === "opaque") throw Error("unavailable descriptor"); return Reflect.getOwnPropertyDescriptor(target, key); } });'
    + ' result.check("partial", { get item() { return ++reads === 1 ? item : 7; } }, { item: null }); return result; }';
  const [partial] = await runRawSource(partialSource);
  match(partial.failure, /before: 1/);
  match(partial.failure, /price: 1/);
  await rejects(() => runRawSource(partialSource, { repeat: true }), /partial.*price.*1 on the first run.*2 on the second/);
  // Reuse the same backing store so a live view cannot preserve the first run's bytes.
  await rejects(() => runRawSource(`${ checkerImport }const bytes = new Uint8Array(1); export function run() { const result = checker();`
    + ' bytes[0]++; result.check("binary", { extra: bytes.buffer }, {}); return result; }', { repeat: true }), /binary.*1 on the first run.*2 on the second/);
  for (const failingRun of [1, 2]) {
    await rejects(() => runRawSource(`let version = 0; export function run() { const actual = ++version === ${ failingRun
    } ? { toJSON() { throw Error("projection unavailable"); } } : { price: 7 };`
      + ' return { checks: [{ label: "projection", pass: false, actual, difference: { pair: [1, 2] } }] }; }', { repeat: true }), error => {
      const first = failingRun === 1 ? '<uninspectable>' : 'price: 7';
      const second = failingRun === 2 ? '<uninspectable>' : 'price: 7';
      match(error.message, new RegExp(`projection.*${ first }.*first run.*${ second }.*on the second`));
      return true;
    });
  }
  await rejects(() => runRawSource('let version = 0; export function run() {'
    + ' const array = new Proxy([++version], { ownKeys: () => ["length"] });'
    + ' return { checks: [{ label: "hidden index", pass: false, difference: { pair: [array, null] } }] }; }', { repeat: true }), /hidden index.*\[0\] 1 on the first run.*2 on the second/);
  await rejects(() => runRawSource('let version = 0; export function run() {'
    + ' const array = new Proxy([++version], { ownKeys: () => ["length"],'
    + ' getOwnPropertyDescriptor(target, key) { const desc = Reflect.getOwnPropertyDescriptor(target, key);'
    + ' return key === "length" ? { ...desc, value: 0 } : desc; } });'
    + ' return { checks: [{ label: "observed length", pass: false, difference: { pair: [array, null] } }] }; }', { repeat: true }), /observed length.*\[0\] 1 on the first run.*2 on the second/);
  // A sparse Proxy array whose observed length drifts must surface in snapshotOperand too.
  for (const lengthSource of [
    'let version = 0; export function run() {'
      + ' const array = new Proxy([], { get(target, key, receiver) { return key === "length" ? ++version : Reflect.get(target, key, receiver); } });'
      + ' return { checks: [{ label: "length drift", pass: false, difference: { pair: [array, null] } }] }; }',
    `${ checkerImport }let version = 0; export function run() { const result = checker(); let reads = 0;`
      + ' const array = new Proxy([], { get(target, key, receiver) { return key === "length" ? version : Reflect.get(target, key, receiver); } });'
      + ' version++; result.check("length drift", { get item() { return ++reads === 1 ? array : 7; } }, { item: null }); return result; }',
  ]) {
    const [lengthRow] = await runRawSource(lengthSource);
    match(lengthRow.failure, /<1 empty item>/);
    await rejects(() => runRawSource(lengthSource, { repeat: true }), /length drift.*\[length\] 1 on the first run.*2 on the second/);
  }
  // Throwing ownKeys on a Proxy array must not discard already-captured indices in snapshotOperand.
  for (const opaqueKeysSource of [
    'let version = 0; export function run() {'
      + ' const array = new Proxy([++version], { ownKeys() { throw Error("opaque keys"); } });'
      + ' return { checks: [{ label: "opaque keys array", pass: false, difference: { pair: [array, null] } }] }; }',
    `${ checkerImport }let version = 0; export function run() { const result = checker(); let reads = 0;`
      + ' const array = new Proxy([++version], { ownKeys() { throw Error("opaque keys"); } });'
      + ' result.check("opaque keys array", { get item() { return ++reads === 1 ? array : 7; } }, { item: null }); return result; }',
  ]) {
    const [opaqueKeysRow] = await runRawSource(opaqueKeysSource);
    match(opaqueKeysRow.failure, /1.*'\[\[OwnKeys\]\]': '<uninspectable>'/);
    await rejects(() => runRawSource(opaqueKeysSource, { repeat: true }), /opaque keys array.*\[0\] 1 on the first run.*2 on the second/);
  }
  await rejects(() => runRawSource(`${ checkerImport }let version = 0; export function run() { const result = checker();`
    + ' const opaque = { toJSON() { throw Error("nested projection"); } };'
    + ' result.check("nested projection", { first: 0, price: ++version, opaque }, { first: 1, price: 0, opaque: {} });'
    + ' return result; }', { repeat: true }), /nested projection.*\[price\] 1 on the first run.*2 on the second/);
  for (const ownKeys of ['["0", "length"]', '["0", "1", "length"]', 'null']) {
    await rejects(() => runRawSource('let n = 0; export function run() { const actual = new Proxy([++n, 0], {'
      + ` ownKeys() { const keys = ${ ownKeys }; if (keys) return keys; throw Error("opaque keys"); },`
      + ' getOwnPropertyDescriptor(target, key) { if (key === "1") throw Error("opaque slot");'
      + ' return Reflect.getOwnPropertyDescriptor(target, key); } });'
      + ' return { checks: [{ label: "proxy slot", pass: false, actual, difference: { pair: [1, 2] } }] }; }', { repeat: true }), /proxy slot.*\[0\] 1 on the first run.*2 on the second/);
  }
  await rejects(() => runRawSource('let n = 0; export function run() { const expected = new Proxy({ price: ++n, opaque: 0 }, {'
    + ' getOwnPropertyDescriptor(target, key) { if (key === "opaque") throw Error("opaque field");'
    + ' return Reflect.getOwnPropertyDescriptor(target, key); } });'
    + ' return { checks: [{ label: "proxy field", pass: false, expected, difference: { pair: [1, 2] } }] }; }', { repeat: true }), /proxy field.*expected at \[price\] 1 on the first run.*2 on the second/);
  await rejects(() => runRawSource('export function run() { const actual = new Proxy([1, 0], {'
    + ' getOwnPropertyDescriptor(target, key) { if (key === "1") throw Error("opaque passing slot");'
    + ' return Reflect.getOwnPropertyDescriptor(target, key); } });'
    + ' return { checks: [{ label: "passing slot", pass: true, actual }] }; }', { repeat: true }), /opaque passing slot/);
  for (const [operand, diagnostic, before, after] of [
    ['version === 1 ? new Uint8Array([1]) : new Int8Array([1])', /Uint8Array/, /Uint8Array/, /Int8Array/],
    ['new Number(version)', /Number.*1/, /1$/, /2 on the second$/],
  ]) {
    const operandSource = 'let version = 0; export function run() { version++;'
      + ` return { checks: [{ label: "operand type", pass: false, difference: { pair: [${ operand }, null] } }] }; }`;
    const [row] = await runRawSource(operandSource);
    match(row.failure, diagnostic);
    await rejects(() => runRawSource(operandSource, { repeat: true }), error => {
      const [first, second] = error.message.split(' on the first run and ', 2);
      match(first, before);
      match(second, after);
      return true;
    });
  }
  for (const [label, oobView, emptyView] of [
    ['view bounds', 'new Uint8Array(buffer, 1, 1)', 'new Uint8Array(0)'],
    ['data view bounds', 'new DataView(buffer, 1, 1)', 'new DataView(new ArrayBuffer(0))'],
  ]) {
    await rejects(() => runRawSource('let version = 0; export function run() { const buffer = new ArrayBuffer(2, { maxByteLength: 2 });'
      + ` const view = ${ oobView }; buffer.resize(0);`
      + ` const operand = ++version === 1 ? view : ${ emptyView };`
      + ` return { checks: [{ label: ${ JSON.stringify(label) }, pass: false, difference: { pair: [operand, null] } }] }; }`, { repeat: true }), new RegExp(`${ label }.*<uninspectable>.*first run.*byteLength: 0.*second`, 'u'));
  }
  await rejects(() => runRawSource('let version = 0; export function run() {'
    + ' const array = [, { get opaque() { throw Error("hidden"); } }]; array[1].self = array;'
    + ' Object.defineProperty(array[1], Symbol.toStringTag, { enumerable: true, get() { throw Error("hidden tag"); } });'
    + ' const actual = ++version === 1 ? { projection: new Map([["cycle", array]]) } : {};'
    + ' return { checks: [{ label: "display projection", pass: false, actual, difference: { pair: [1, 2] } }] }; }', { repeat: true }), error => {
    match(error.message, /display projection.*\[\[Map\]\].*<uninspectable>.*<unreadable toStringTag>.*<missing>/s);
    doesNotMatch(error.message, /Symbol\((?:array|collection kind|unavailable snapshot|unreadable toStringTag)\)/);
    return true;
  });
  for (const key of ['Symbol("array")', '"Symbol(collection kind)"']) {
    await rejects(() => runRawSource(`const key = ${ key }; let version = 0; export function run() {`
      + ' const actual = { [key]: ++version };'
      + ' return { checks: [{ label: "user path key", pass: false, actual, difference: { pair: [1, 2] } }] }; }', { repeat: true }), /user path key.*at \[Symbol\((?:array|collection kind)\)\] 1 on the first run/);
  }
  const viewSource = 'const bytes = new Uint8Array(3); const view = new DataView(bytes.buffer, 1, 1);'
    + ' export function run() { view.setUint8(0, view.getUint8(0) + 1);'
    + ' return { checks: [{ label: "view", pass: false, difference: { pair: [view, null] } }] }; }';
  const [view] = await runRawSource(viewSource);
  match(view.failure, /DataView.*byteOffset: 1.*byteLength: 1.*Uint8Array/);
  await rejects(() => runRawSource(viewSource, { repeat: true }), /view.*1 on the first run.*2 on the second/);
  const [report] = await runRawSource('export function run() { return { checks: [{ label: "report", pass: false,'
    + ' difference: { pair: [[1, 2], { get cost() { throw Error("unreadable cost"); } }] } }] }; }');
  deepEqual(report.failure, "report actual=[ 1, 2 ] expected={ cost: '<accessor>' }");
  const [pattern] = await runRawSource('export function run() { const pair = [/first/i, /second/i];'
    + ' for (const regexp of pair) Object.defineProperty(regexp, "source", { value: "metadata", enumerable: true });'
    + ' return { checks: [{ label: "pattern", pass: false, difference: { pair } }] }; }');
  match(pattern.failure, /actual=.*first.*source: 'metadata'.*expected=.*second.*source: 'metadata'/);
  await rejects(() => runRawSource('let version = 0; export function run() { const path = ++version === 1 ? "[field][a]" : "[field][b]";'
    + ' return { checks: [{ label: "path drift", pass: false, difference: { path, pair: [1, 2] } }] }; }', { repeat: true }), {
    message: "observed.mjs is not deterministic: 'path drift' reported at [field][a] on the first run and at [field][b] on the second",
  });
  await rejects(() => runRawSource('let version = 0; export function run() { const path = ++version === 1 ? "" : undefined;'
    + ' return { checks: [{ label: "empty path", pass: false, difference: { path, pair: [1, 2] } }] }; }', { repeat: true }), /empty path.*with path "" on the first run and without a path on the second/);
  // Formatting the first failure would read the tag and change the second exercise.
  deepEqual((await runRawSource(`${ checkerImport }let formatted = 0; export function run() { const result = checker();`
    + ' const extra = Object.defineProperty({}, Symbol.toStringTag, { get() { formatted++; return "Tag"; } }); result.check("tag read", { extra }, {});'
    + ' result.check("before formatting", formatted, 0); return result; }', { repeat: true })).map(check => check.pass), [false, true]);
  await rejects(() => runRawSource(`${ checkerImport }let version = 0; let touched = false; export function run() { const result = checker();`
    + ' if (touched) throw Error("observer invoked an accessor");'
    + ' const record = { get hidden() { touched = true; }, text: "x".repeat(4096) + ++version };'
    + ' record.self = record; let reads = 0;'
    + ' result.check("record", { get field() { return ++reads === 1 ? record : 7; } }, { field: null }); return result; }', { repeat: true }), /record.*reported.*text.*offset 4096.*1.*first run.*2.*second/);
  for (const operand of [
    'new Map([[1, new Set([version])]])',
    'new Date(version)',
    'new RegExp(String(version))',
    'version === 1 ? new TypeError("invalid") : new RangeError("invalid")',
  ]) {
    await rejects(() => runRawSource(`${ checkerImport }let version = 0; export function run() { const result = checker(); let reads = 0;`
      + ` version++; result.check("builtin", { get field() { return ++reads === 1 ? (${ operand }) : 7; } }, { field: null });`
      + ' return result; }', { repeat: true }), /builtin.*reported.*first run.*second/);
  }
  await rejects(() => runRawSource('export function run() { return { checks: [{ label: "price", pass: true,'
    + ' actual: { get cost() { throw Error("unreadable passing value"); } } }] }; }', { repeat: true }), /unreadable passing value/);
  await rejects(() => runRawSource('let runCount = 0; export function run() { const tag = String(++runCount);'
    + 'const actual = { get [Symbol.toStringTag]() { return tag; } };'
    + 'return { checks: [{ label: "tag", pass: true, actual }] }; }', { repeat: true }), /'tag' gave.*"1".*first run.*"2".*second/);
  deepEqual(await runRawSource('let reversed = false; export function run() { let reads = 0;'
    + 'const actual = new Proxy([0, 0], { ownKeys() { return reversed ? ["1", "0", "length"] : ["0", "1", "length"]; },'
    + 'get(target, key) { return key === "0" || key === "1" ? ++reads : Reflect.get(target, key); } });'
    + 'reversed = !reversed; return { checks: [{ label: "proxy order", pass: true, actual }] }; }', { repeat: true }), [{ label: 'proxy order', pass: true, failure: null }]);
  const mutating = join(scratch, 'mutating.mjs');
  await rejects(() => runRawSource('const check = { label: "ok", pass: true, actual: { n: 0 } };'
    + 'export function run() { check.actual.n++; return { checks: [check] }; }', { repeat: true, name: 'mutating.mjs' }), /not deterministic: 'ok' gave .*1.*first run.*2.*second/);
  await rejects(() => runRawSource('let n = 0; export function run() { return { checks: [{ label: "svg".repeat(100), pass: true,'
    + ' actual: "x".repeat(4096) + (++n === 1 ? "red" : "green") }] }; }', { repeat: true, name: 'mutating.mjs' }), error => {
    match(errorReason(error), /offset 4096 .*red.*first run.*offset 4096 .*green.*second/);
    return true;
  });
  for (const collection of [
    'new Set([n])',
    'new Map([["key", n]])',
    'Object.setPrototypeOf(new Set([n]), null)',
    'Object.setPrototypeOf(new Map([["key", n]]), null)',
    'new (class extends Set { *[Symbol.iterator]() {} })([n])',
    'new (class extends Map { *[Symbol.iterator]() {} })([["key", n]])',
    'new Map([[new Date(0), n], [new Date(0).toISOString(), 0]])',
    'new Set(n === 1 ? [1, 2] : [2, 1])',
    'Object.assign(new Map(), { map: n })',
    'Object.assign(new Set(), { set: n })',
    'Object.assign(new Map(), { [Symbol.for("note")]: n })',
    'Object.assign(new Set(), { [Symbol.for("note")]: n })',
    'Object.assign([], { [Symbol.for("note")]: n })',
    '({ [Symbol.for("note")]: n })',
  ]) {
    await rejects(() => runRawSource(`let n = 0; export function run() { n++; return { checks: [{ label: "collection", pass: true, actual: ${
      collection } }] }; }`, { repeat: true, name: 'mutating.mjs' }), /collection.*1.*first run.*2.*second/);
  }
  await rejects(() => runRawSource('let n = 0; export function run() { const actual = ++n === 1 ? new Set([1])'
    + ' : { entries: [1], properties: {} }; return { checks: [{ label: "brand", pass: true, actual }] }; }', { repeat: true, name: 'mutating.mjs' }), /not deterministic: 'brand' gave/);
  deepEqual(await runRawSource(
    'const actual = { toJSON() { if (this !== actual) throw Error("projected twice"); return this; } };'
    + ' export function run() { return { checks: [{ label: "projection", pass: true, actual }] }; }',
    { repeat: true, name: 'mutating.mjs' },
  ), [{ label: 'projection', pass: true, failure: null }]);
  const graphFixture = 'let n = 0; export function run() { let node = { value: LEAF };'
    + ' for (let i = 0; i < 28; i++) node = { left: node, right: node };'
    + ' return { checks: [{ label: "graph", pass: true, expected: node }] }; }';
  await writeFile(mutating, graphFixture.replace('LEAF', '1'));
  deepEqual(await rawChecks(mutating, { repeat: true, timeout: 5000 }), [{ label: 'graph', pass: true, failure: null }]);
  await writeFile(mutating, graphFixture.replace('LEAF', '++n'));
  await rejects(rawChecks(mutating, { repeat: true, timeout: 5000 }), /'graph' expected .*1 on the first run and .*2 on the second/);
  const projectedFixture = graphFixture.replace('node = { left: node, right: node }', 'node = { next: node, toJSON() { return { left: this.next, right: this.next }; } }');
  await writeFile(mutating, projectedFixture.replace('LEAF', '1'));
  deepEqual(await rawChecks(mutating, { repeat: true, timeout: 5000 }), [{ label: 'graph', pass: true, failure: null }]);
  await writeFile(mutating, projectedFixture.replace('LEAF', '++n'));
  await rejects(rawChecks(mutating, { repeat: true, timeout: 5000 }), /'graph' expected .*1 on the first run and .*2 on the second/);
  const changedKey = graphFixture.replace('LEAF', '1').replace('expected: node', 'expected: { node, [++n === 1 ? "before" : "after"]: 0 }');
  await writeFile(mutating, changedKey);
  await rejects(rawChecks(mutating, { repeat: true, timeout: 5000 }), /expected at \[before\] 0 on the first run and at \[before\] <missing>/);
  await rejects(() => runRawSource('let pass = false; export function run() { pass = !pass; return { checks: [{ label: "ok", pass, actual: 1 }] }; }', { repeat: true, name: 'mutating.mjs' }), /pass changed from true to false/);
  await rejects(() => runRawSource('let n = 0; export function run() { return { checks: [{ label: "row", actual: 0, expected: ++n, pass: false }] }; }', { repeat: true, name: 'mutating.mjs' }), /'row' expected 1 on the first run and 2 on the second/);
  await writeFile(stalled, 'export function run() { for (;;) {} }');
  await rejects(rawChecks(stalled, { timeout: 500 }), /stalled\.mjs run\(\) did not finish within 500ms/);
  const twice = join(scratch, 'twice.mjs');
  await writeFile(twice, 'export async function run() { await new Promise(resolve => setTimeout(resolve, 400));'
    + 'return { checks: [{ label: "ok", pass: true }] }; }');
  deepEqual(await rawChecks(twice, { repeat: true, timeout: 700 }), [{ label: 'ok', pass: true, failure: null }]);
  const blocked = join(scratch, 'blocked.mjs');
  const nested = join(scratch, 'nested.cjs');
  // The socket closes on process exit. If the test dies, the peer disconnects and the helper exits.
  await writeFile(nested, 'const socket = require("node:net").connect(Number(process.argv[2]), "127.0.0.1",'
    + ' () => process.send("ready")); socket.on("close", () => process.exit());');
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    for (const [body, problem, detached] of [
      ['Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);', /did not finish within 500ms/, true],
      ['process.exit(23);', /exited with code 23 without a result/, process.platform === 'win32'],
      ['return "done";', null, true],
    ]) {
      const launch = 'import { fork } from "node:child_process"; import { once } from "node:events";'
        + `const child = fork(${ JSON.stringify(nested) }, [${ JSON.stringify(String(server.address().port)) }],`
        + ` { execArgv: [], detached: ${ detached } }); await once(child, "message");`;
      await writeFile(blocked, `${ launch }export function run() { ${ body } }`);
      let peer;
      const connected = (async () => {
        const [socket] = await once(server, 'connection');
        peer = socket;
        // Forced process termination may reset the socket on Windows. Its close is the observation.
        socket.on('error', () => { /* expected on forced reset */ });
        return { closed: new Promise(resolve => socket.once('close', resolve)) };
      })();
      try {
        const result = runWithDeadline(pathToFileURL(blocked).href, 'run', [], { ms: 500, what: 'nested command' });
        if (problem) await rejects(result, problem);
        else deepEqual(await result, 'done');
        const connection = await waitWithin(connected, 5000);
        if (!connection) throw new Error('nested process did not connect');
        if (await waitWithin(connection.closed, 5000) === null) throw new Error(`nested process survived: ${ body }`);
      } finally {
        peer?.destroy();
      }
    }
  } finally {
    server.close();
  }
  const preload = join(scratch, 'cleanup-failure.mjs');
  await writeFile(preload, 'import { setTimeout } from "node:timers/promises";'
    + 'process.send("starting"); await setTimeout(500);');
  const earlyDisconnect = fork(new URL('./deadline-child.mjs', import.meta.url), {
    execArgv: ['--import', pathToFileURL(preload).href],
  });
  const earlyExit = once(earlyDisconnect, 'exit');
  try {
    const [message] = await once(earlyDisconnect, 'message', { signal: AbortSignal.timeout(5000) });
    deepEqual(message, 'starting');
    earlyDisconnect.disconnect();
    deepEqual(await waitWithin(earlyExit, CHILD_STOP_TIMEOUT_MS + 500), [0, null]);
  } finally {
    if (earlyDisconnect.exitCode === null && earlyDisconnect.signalCode === null) earlyDisconnect.kill('SIGKILL');
    await earlyExit;
  }
  await writeFile(preload, 'import childProcess from "node:child_process"; import { syncBuiltinESMExports } from "node:module";'
    + 'childProcess.execFile = (...args) => args.at(-1)(new Error("process lookup failed")); syncBuiltinESMExports();');
  const options = process.env.NODE_OPTIONS;
  try {
    process.env.NODE_OPTIONS = `${ options || '' } --import=${ pathToFileURL(preload).href }`.trim();
    await rejects(rawChecks(progress), /could not stop the exercise process tree for progress.mjs/);
    await writeFile(preload, 'import cp from "node:child_process"; import { syncBuiltinESMExports } from "node:module";'
      + 'const fork = cp.fork; cp.fork = (file, opts) => fork(file, { ...opts, execPath: process.execPath + ".missing" });'
      + 'syncBuiltinESMExports();');
    await rejects(rawChecks(progress), { name: 'Error', code: 'ENOENT', syscall: /^spawn / });
    const spawnFailure = await strippedLeg('', 'spawn failure', []);
    match(spawnFailure.reason, /ENOENT/);
    deepEqual(strippedFails(spawnFailure, 'pre'), true);
    const stoppedBranch = join(scratch, 'stopped-branch');
    await writeFile(preload, 'import cp from "node:child_process"; import { EventEmitter } from "node:events";'
      + 'import { writeFileSync } from "node:fs"; import { syncBuiltinESMExports } from "node:module";'
      + 'Object.defineProperty(process, "platform", { value: "win32" });'
      + 'const child = Object.assign(new EventEmitter(), { pid: 100, connected: false, exitCode: 23, signalCode: null });'
      + 'cp.fork = () => { setImmediate(() => child.emit("exit", 23, null)); return child; };'
      + 'cp.execFile = (file, args, options, callback) => {'
      + 'if (file !== "powershell.exe") { callback(new Error("unexpected cleanup command: " + file)); return; }'
      + 'if (!(options.signal instanceof AbortSignal)) { callback(new Error("missing cleanup signal")); return; }'
      + 'const script = Buffer.from(args[3], "base64").toString("utf16le");'
      + `writeFileSync(${ JSON.stringify(stoppedBranch) }, script);`
      + 'callback(null, "", ""); };'
      + 'syncBuiltinESMExports();');
    await rejects(rawChecks(progress), /exited with code 23 without a result/);
    const branchScript = await readFile(stoppedBranch, 'utf8');
    match(branchScript, /= 100\b/);
    doesNotMatch(branchScript, /taskkill/i);
  } finally {
    if (options === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = options;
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
const truncated = 'this.E2E={run:function(){return {checks:[]};}}';
const loss = await run(truncated);
match(loss.reason, /expected "ok" from the raw exercise, got no check/);
deepEqual(loss.checksFailed, true);
const malformed = 'this.E2E={run:function(){return {checks:[{label:"ok",pass:"false"}]};}}';
const bad = await run(malformed);
match(bad.reason, /malformed check at index 0/);
deepEqual(bad.checksFailed, true);
deepEqual(await run(valid), { ok: true, count: 1 });
