import { execFile as execFileCallback } from 'node:child_process';
import { access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFile = promisify(execFileCallback);
const root = fileURLToPath(new URL('..', import.meta.url));

function green(text) {
  return `\u001B[32m${ text }\u001B[0m`;
}
function red(text) {
  return `\u001B[31m${ text }\u001B[0m`;
}
function yellow(text) {
  return `\u001B[33m${ text }\u001B[0m`;
}
function cyan(text) {
  return `\u001B[36m${ text }\u001B[0m`;
}

function collectTargets() {
  const targets = [];
  const seen = new Set();
  function add(name, value) {
    if (value !== null && (typeof value == 'object' || typeof value == 'function') && !seen.has(value)) {
      seen.add(value);
      targets.push([name, value]);
    }
  }

  for (const name of Object.getOwnPropertyNames(globalThis)) {
    if (/^(?:Buffer|console|exports|global|globalThis|module|process|require)$/.test(name)) continue;
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    if (!('value' in descriptor)) continue;
    const { value } = descriptor;
    add(name, value);
    if (typeof value == 'function') try {
      add(`${ name }.prototype`, value.prototype);
    } catch { /* empty */ }
  }

  const intrinsics = [
    ['Array.prototype[Symbol.unscopables]', () => Array.prototype[Symbol.unscopables]],
    ['%TypedArray%', () => Object.getPrototypeOf(Int8Array)],
    ['%TypedArray%.prototype', () => Object.getPrototypeOf(Int8Array.prototype)],
    ['%IteratorPrototype%', () => Object.getPrototypeOf(Object.getPrototypeOf([].keys()))],
    ['%ArrayIteratorPrototype%', () => Object.getPrototypeOf([].keys())],
    ['%StringIteratorPrototype%', () => Object.getPrototypeOf(''[Symbol.iterator]())],
    ['%MapIteratorPrototype%', () => Object.getPrototypeOf(new Map().keys())],
    ['%SetIteratorPrototype%', () => Object.getPrototypeOf(new Set().keys())],
    ['%RegExpStringIteratorPrototype%', () => Object.getPrototypeOf(/./[Symbol.matchAll](''))],
    ['%GeneratorFunction.prototype%', () => Object.getPrototypeOf(function * () { /* empty */ })],
    ['%GeneratorPrototype%', () => Object.getPrototypeOf(function * () { /* empty */ }).prototype],
    ['%AsyncFunction.prototype%', () => Object.getPrototypeOf(async () => { /* empty */ })],
    ['%AsyncGeneratorPrototype%', () => Object.getPrototypeOf(async function * () { /* empty */ }).prototype],
    ['%AsyncIteratorPrototype%', () => Object.getPrototypeOf(Object.getPrototypeOf(async function * () { /* empty */ }).prototype)],
  ];

  for (const [name, get] of intrinsics) try {
    add(name, get());
  } catch { /* empty */ }

  return targets;
}

function runWorker(args) {
  let hasFastProperties;
  try {
    // eslint-disable-next-line no-new-func -- keep V8 native syntax out of the AST
    hasFastProperties = Function('it', 'return %HasFastProperties(it)');
  } catch {
    console.log(JSON.stringify({ unavailable: true }));
    return;
  }

  const require = createRequire(import.meta.url);
  const targets = collectTargets();
  const before = targets.map(([, value]) => hasFastProperties(value));
  const keysBefore = targets.map(([, value]) => Reflect.ownKeys(value).length);

  for (const arg of args) {
    if (arg === '--broken-number') {
      // the wrapper of `Number` is installed when the native one does not parse binary literals;
      // a proxy shares the native prototype without assigning it as a `.prototype` of one more function
      globalThis.Number = new Proxy(Number, {
        apply: (target, that, params) => params[0] === '0b1' ? NaN : Reflect.apply(target, that, params),
      });
    } else {
      // eslint-disable-next-line import/no-dynamic-require -- entry paths are passed from parent process
      require(resolve(root, arg));
    }
  }

  const slow = [];
  for (let i = 0; i < targets.length; i++) {
    const [name, value] = targets[i];
    if (before[i] && !hasFastProperties(value)) {
      slow.push(`${ name } (${ keysBefore[i] } -> ${ Reflect.ownKeys(value).length } keys)`);
    }
  }

  console.log(JSON.stringify({ slow }));
}

if (process.argv[2] === '--worker') {
  runWorker(process.argv.slice(3));
} else {
  const script = import.meta.filename;
  const bundle = 'packages/core-js-bundle/minified.js';
  const cases = [
    ['core-js', ['packages/core-js/index.js']],
    ['core-js/full', ['packages/core-js/full/index.js']],
    ['core-js/stable', ['packages/core-js/stable/index.js']],
    ['@core-js/pure', ['packages/core-js-pure/index.js']],
    ['@core-js/pure/full', ['packages/core-js-pure/full/index.js']],
    ['@core-js/pure/stable', ['packages/core-js-pure/stable/index.js']],
    ['core-js (replaced Number)', ['--broken-number', 'packages/core-js/index.js']],
  ];

  try {
    await access(resolve(root, bundle));
    cases.push(
      ['@core-js/bundle/minified (prebuilt)', [bundle]],
      ['core-js + @core-js/bundle/minified (prebuilt)', ['packages/core-js/index.js', bundle]],
    );
  } catch {
    console.log(yellow(`skipped ${ bundle } (not built)`));
  }

  const results = await Promise.all(cases.map(async ([label, args]) => {
    const { stdout } = await execFile(process.execPath, ['--allow-natives-syntax', script, '--worker', ...args], { timeout: 60_000 });
    return [label, JSON.parse(stdout.trim())];
  }));

  if (results.some(([, result]) => result.unavailable)) {
    console.log(yellow('V8 %HasFastProperties intrinsic is unavailable'));
  } else {
    let clean = true;
    for (const [label, { slow }] of results) {
      if (slow.length) {
        clean = false;
        console.log(red(`built-ins switched to V8 dictionary mode in ${ label }:`));
        for (const item of slow) console.log(cyan(item));
      }
    }
    if (clean) console.log(green('built-ins stayed in V8 fast properties mode'));
  }
}
