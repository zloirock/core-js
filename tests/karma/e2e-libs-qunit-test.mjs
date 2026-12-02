// Exercise the frame handoff and the formatter karma-qunit uses for failed assertions.
import { deepEqual, match, notStrictEqual, strictEqual } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { dump } from 'qunit';

const harness = new URL('../e2e-libs/harness/', import.meta.url);
const [trap, shared, frame] = await Promise.all(['trap.js', 'shared.js', 'frame.js'].map(file => readFile(new URL(file, harness), 'utf8')));
for (const mode of ['current', 'legacy', 'without-error-brand']) {
  const legacy = mode === 'legacy';
  let reads = 0;
  function getter() {
    reads++;
    throw new Error('diagnostic accessor');
  }
  const data = { count: 1, length: 1, get item() { return getter(); } };
  const node = { get nodeType() { return getter(); } };
  const tag = { [Symbol.toStringTag]: 'Date', amount: 42 };
  const symbol = Symbol('slot');
  Object.defineProperty(data, symbol, { get: getter, enumerable: true });
  let enumerations = 0;
  const actual = legacy ? data : new Proxy(data, {
    ownKeys(target) {
      if (++enumerations > 1) throw new Error('repeated enumeration');
      return Reflect.ownKeys(target);
    },
  });
  const pattern = /ab/gi;
  const otherPattern = /cd/;
  if (legacy) for (const [regexp, source, flag] of [[pattern, 'ab', true], [otherPattern, 'cd', false]]) {
    Object.defineProperties(regexp, {
      source: { value: source },
      global: { value: flag },
      ignoreCase: { value: flag },
      multiline: { value: false },
    });
  }
  const error = new AggregateError([new TypeError('inner')], 'detail', { cause: new RangeError('reason') });
  const inheritedAccessor = Object.create(Error.prototype, { name: { get: getter } });
  const builtin = {
    date: Object.setPrototypeOf(new Date(0), null),
    pattern: Object.setPrototypeOf(pattern, null),
    otherPattern,
    error,
    rootlessError: Object.setPrototypeOf(new AggregateError([5], 'rootless error', { cause: 7 }), null),
    hiddenErrorName: Object.setPrototypeOf(new Error('hidden name'), inheritedAccessor),
  };
  let tagReads = 0;
  if (mode === 'without-error-brand') {
    Object.defineProperty(builtin.rootlessError, Symbol.toStringTag, { value: 'Custom' });
    builtin.impostor = new Proxy(Object.defineProperty({}, 'message', { value: 'hidden message' }), {
      get(target, key, receiver) {
        if (key !== Symbol.toStringTag) return Reflect.get(target, key, receiver);
        tagReads++;
        return 'Error';
      },
    });
  }
  function first() { /* diagnostic operand */ }
  function second() { /* diagnostic operand */ }
  if (legacy) for (const fn of [first, second]) {
    delete fn.name;
    Object.defineProperty(fn, 'toString', { get: getter });
  }
  const hiddenName = Object.defineProperty(() => 1, 'name', { get: getter });
  Object.defineProperty(hiddenName, 'length', { get: getter });
  const unary = { convert(value) { return value; } };
  const binary = { convert(left, right) { return left + right; } };
  const checks = [
    { label: 'missing', pass: false, difference: { path: '[extra]', missing: 'expected', pair: [{ actual, node, tag }, undefined] } },
    { label: 'manual', pass: false, actual: node, expected: builtin },
    { label: 'array', pass: false, difference: { pair: [[1], { 0: 1, length: 1 }] } },
    { label: 'function', pass: false, difference: { pair: [first, second] } },
    { label: 'arity', pass: false, difference: { pair: [unary.convert, binary.convert] } },
    { label: 'function name accessor', pass: false, actual: hiddenName, expected: '' },
  ];
  if (!legacy) {
    const partial = new Proxy(binary.convert, {
      getOwnPropertyDescriptor(target, key) {
        if (key === 'length') throw new Error('unavailable length');
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    });
    const partialObject = new Proxy({ before: 1, opaque: 0, price: 17 }, {
      getOwnPropertyDescriptor(target, key) {
        if (key === 'opaque') throw new Error('unavailable property');
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    });
    const partialArray = new Proxy([10, 20], {
      getOwnPropertyDescriptor(target, key) {
        if (key === 'length' || key === '1') throw new Error('unavailable slot');
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    });
    const opaqueLengthArray = new Proxy([10, 20], {
      get(_target, key) { throw new Error(`unavailable ${ String(key) } read`); },
      getOwnPropertyDescriptor(target, key) {
        if (key === 'length') throw new Error('unavailable length descriptor');
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    });
    const descriptorLengthArray = new Proxy([10, 20], {
      get(_target, key) { throw new Error(`unavailable ${ String(key) } read`); },
    });
    checks.push(
      { label: 'partial function', pass: false, actual: partial, expected: null },
      { label: 'partial object', pass: false, actual: partialObject, expected: null },
      { label: 'partial array', pass: false, actual: partialArray, expected: null },
      { label: 'opaque length array', pass: false, actual: opaqueLengthArray, expected: null },
      { label: 'descriptor length array', pass: false, actual: descriptorLengthArray, expected: null },
    );
  }
  const { promise, resolve } = Promise.withResolvers();
  const window = {
    E2E_CELL: { expected: checks.map(check => check.label), label: 'cell', timeout: 1000 },
    parent: { e2eFrameDone: (...args) => resolve(args) },
    e2eAfterRejections: queueMicrotask,
  };
  const E2E = { run: () => ({ checks }) };
  const setup = legacy ? `
    Reflect = Symbol = Object.getOwnPropertySymbols = Error.isError = undefined;
    Object.defineProperty(RegExp.prototype, 'source', { value: '(?:)' });
  ` : mode === 'without-error-brand' ? 'Error.isError = undefined;' : '';
  const replaceMethods = `
    var OriginalError = Error;
    String.prototype.charAt = function () { return 'X'; };
    RegExp.prototype.exec = function () { throw new OriginalError('bundle replaced exec'); };
    Function.prototype.call = function () { throw new OriginalError('bundle replaced call'); };
    Error = TypeError = String = function () { throw new OriginalError('bundle replaced constructor'); };
    Object.prototype.value = 17;
  `;
  runInNewContext([setup, shared, replaceMethods, frame].join('\n'), { E2E, window, setTimeout, clearTimeout });
  data.count = 2;
  const [label, expected, , rows, reason] = await promise;
  strictEqual(reason, null);
  strictEqual(label, 'cell');
  deepEqual(expected, checks.map(check => check.label));
  const result = window.e2eCheckResult(rows[0]);
  strictEqual(result.expected, '<missing>');
  match(result.message, /\[extra\]/u);
  const output = dump.parse(result.actual);
  for (const field of ['item', 'nodeType']) match(output, new RegExp(`${ field }": "<accessor>"`, 'u'));
  match(output, /count": 1/u);
  match(output, /amount": 42/u);
  if (!legacy) match(output, /\[Symbol\(slot\)\]": "<accessor>"/u);
  match(dump.parse(window.e2eCheckResult(rows[1]).actual), /nodeType": "<accessor>"/u);
  const nativeOutput = dump.parse(window.e2eCheckResult(rows[1]).expected);
  match(nativeOutput, /1970/u);
  if (legacy) {
    match(nativeOutput, /source": "ab"/u);
    match(nativeOutput, /global": true/u);
    match(nativeOutput, /ignoreCase": true/u);
    match(nativeOutput, /multiline": false/u);
    match(nativeOutput, /source": "cd"/u);
  } else {
    match(nativeOutput, /\/ab\/gi/u);
    match(nativeOutput, /\/cd\//u);
  }
  match(nativeOutput, /name": "<accessor>"/u);
  const { '.rootlessError': rootless } = window.e2eCheckResult(rows[1]).expected;
  strictEqual(rootless['.message'], 'rootless error');
  strictEqual(rootless['.cause'], 7);
  strictEqual(rootless['.errors']['.0'], 5);
  strictEqual(tagReads, 0);
  if (mode === 'without-error-brand') {
    const { '.impostor': impostor } = window.e2eCheckResult(rows[1]).expected;
    strictEqual(Object.hasOwn(impostor, '.message'), false);
  }
  for (const text of [/detail/u, /AggregateError/u, /TypeError/u, /RangeError/u, /errors/u, /cause/u, /inner/u, /reason/u]) {
    match(nativeOutput, text);
  }
  const array = window.e2eCheckResult(rows[2]);
  match(dump.parse(array.actual), /\[\[Array\]\]/u);
  notStrictEqual(dump.parse(array.actual), dump.parse(array.expected));
  const functions = window.e2eCheckResult(rows[3]);
  match(dump.parse(functions.actual), /first/u);
  match(dump.parse(functions.expected), /second/u);
  const arity = window.e2eCheckResult(rows[4]);
  match(dump.parse(arity.actual), /length": 1/u);
  match(dump.parse(arity.expected), /length": 2/u);
  const hidden = window.e2eCheckResult(rows[5]).actual;
  match(dump.parse(hidden), /\[\[Function\]\]/u);
  strictEqual(Object.hasOwn(hidden, '.length'), false);
  if (!legacy) {
    match(dump.parse(window.e2eCheckResult(rows[6]).actual), /convert/u);
    const partialOutput = dump.parse(window.e2eCheckResult(rows[7]).actual);
    match(partialOutput, /before": 1/u);
    match(partialOutput, /price": 17/u);
    match(partialOutput, /opaque": "<uninspectable>"/u);
    const partialArrayOutput = dump.parse(window.e2eCheckResult(rows[8]).actual);
    match(partialArrayOutput, /\[\[Array\]\]/u);
    match(partialArrayOutput, /length": 2/u);
    match(partialArrayOutput, /0": 10/u);
    match(partialArrayOutput, /1": "<uninspectable>"/u);
    const opaqueLengthOutput = dump.parse(window.e2eCheckResult(rows[9]).actual);
    match(opaqueLengthOutput, /\[\[Array\]\]/u);
    match(opaqueLengthOutput, /length": "<uninspectable>"/u);
    match(opaqueLengthOutput, /0": 10/u);
    match(opaqueLengthOutput, /1": 20/u);
    const descriptorLengthOutput = dump.parse(window.e2eCheckResult(rows[10]).actual);
    match(descriptorLengthOutput, /\[\[Array\]\]/u);
    match(descriptorLengthOutput, /length": 2/u);
    match(descriptorLengthOutput, /0": 10/u);
    match(descriptorLengthOutput, /1": 20/u);
  }
  strictEqual(reads, 0);
  strictEqual(enumerations, legacy ? 0 : 1);
}

for (const scheduler of ['promise', 'microtask', 'timer']) {
  const { promise, resolve } = Promise.withResolvers();
  const window = {
    E2E_CELL: { expected: ['date', 'invalid date'], label: 'nested', timeout: 1000 },
    addEventListener() { /* No unhandled events in this frame. */ },
    parent: { e2eFrameDone: (...args) => resolve(args) },
  };
  const checks = [
    { label: 'date', pass: false, actual: new Date(0), expected: new Date(1) },
    { label: 'invalid date', pass: false, actual: new Date(NaN), expected: null },
  ];
  // eslint-disable-next-line unicorn/no-thenable -- exercise a nested resolution through the real trap
  const nested = { then: ready => ready({ checks }) };
  // eslint-disable-next-line unicorn/no-thenable -- supply the inner thenable during resolution
  const outer = { then: ready => ready(nested) };
  const E2E = { run: () => outer };
  const setup = scheduler === 'promise'
    ? 'window.Promise = Promise;'
    : scheduler === 'microtask' ? 'window.queueMicrotask = function (job) { schedule(job); };' : '';
  const replacePromise = scheduler === 'promise' ? `
    function BundlePromise() { throw new OriginalError('bundle replaced Promise'); }
    BundlePromise.prototype = { constructor: BundlePromise };
    Object.defineProperty(BundlePromise, Symbol.species, {
      get: function () { throw new OriginalError('bundle Promise species'); },
    });
    Object.defineProperty(window.Promise, Symbol.species, {
      get: function () { throw new OriginalError('native species replaced'); },
    });
    delete window.Promise.prototype.constructor;
    Object.setPrototypeOf(window.Promise.prototype, BundlePromise.prototype);
    window.Promise = BundlePromise;
    Object.defineProperty(Object.prototype, Symbol.species, {
      configurable: true,
      get: function () { throw new OriginalError('polluted Object.prototype[Symbol.species]'); },
    });
  ` : '';
  const replaceMethods = `
    var OriginalError = Error;
    ${ replacePromise }
    Function.prototype.call = function () { throw new OriginalError('bundle replaced call'); };
    setTimeout = function () { throw new OriginalError('bundle replaced setTimeout'); };
  `;
  runInNewContext([setup, trap, shared, replaceMethods, frame].join('\n'), { E2E, window, setTimeout, schedule: queueMicrotask });
  const [, rows, reason] = (await promise).slice(2);
  strictEqual(reason, null);
  const date = window.e2eCheckResult(rows[0]);
  notStrictEqual(dump.parse(date.actual), dump.parse(date.expected));
  match(dump.parse(window.e2eCheckResult(rows[1]).actual), /Invalid Date/u);
}

// Pre-@@species engines call this.constructor directly inside Promise.prototype.then.
{
  let nativeConstructed = 0;
  let ran = false;
  const window = { addEventListener() { /* unused */ } };
  const setup = `
    Symbol = undefined;
    function PreSpeciesPromise(executor) {
      onConstruct();
      executor(function () {});
    }
    PreSpeciesPromise.prototype.then = function (onFulfilled) {
      var C = this.constructor;
      return new C(function (resolve) {
        schedule(function () { onFulfilled(); resolve(); });
      });
    };
    window.Promise = PreSpeciesPromise;
  `;
  const replaceAndRun = `
    function BundlePromise() { throw new Error('bundle replaced pre-species Promise'); }
    BundlePromise.prototype = { constructor: BundlePromise };
    delete window.Promise.prototype.constructor;
    Object.setPrototypeOf(window.Promise.prototype, BundlePromise.prototype);
    window.Promise = BundlePromise;
    window.e2eQueueJob(function () { onJob(); });
  `;
  const { promise, resolve } = Promise.withResolvers();
  runInNewContext([setup, trap, replaceAndRun].join('\n'), {
    window,
    setTimeout,
    schedule: queueMicrotask,
    onConstruct: () => { nativeConstructed++; },
    onJob: () => { ran = true; resolve(); },
  });
  await promise;
  strictEqual(ran, true);
  strictEqual(nativeConstructed, 2);
}
